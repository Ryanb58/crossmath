#!/usr/bin/env python3
"""
Deterministic Cross Math (math crossword) generator — 11x11

- GROWTH-BASED layout: every new equation *attaches* to an existing number cell
  => no islands by construction.
- Deterministic: uses a local RNG (random.Random(seed)) passed everywhere.
- Generates a FULLY SOLVED grid first (ints / operators / '=' / None blocks).
- Rendering: writes a PNG that looks like the sample screenshots (floating islands).

Cells:
  int  : number
  str  : '+', '-', '*', '/', '='
  None : empty / block

Equation tokens (length 5):
  [A, OP, B, '=', C]
horizontal OR vertical

Run:
  uv run crossmath_grow_det.py --seed 42 --equations 16 --out solved.png
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple, Union, Iterable

import random
from PIL import Image, ImageDraw, ImageFont

Cell = Tuple[int, int]
Token = Union[int, str, None]


# ---------------------------
# Data model
# ---------------------------

@dataclass(frozen=True)
class Equation:
    a: Cell
    b: Cell
    c: Cell
    op_cell: Cell
    eq_cell: Cell
    op: str
    horizontal: bool


# ---------------------------
# Generator
# ---------------------------

class CrossMathGrowDeterministic:
    def __init__(
        self,
        size: int = 11,
        n_equations: int = 14,
        min_val: int = 1,
        max_val: int = 99,
        ops: Tuple[str, ...] = ("+", "-", "*", "/"),
        op_weights: Tuple[int, ...] = (5, 4, 3, 2),
        max_growth_attempts: int = 8000,
        max_retries: int = 80,
    ) -> None:
        if size != 11:
            raise ValueError("This script is tuned for 11x11. (Easy to generalize later.)")
        if len(ops) != len(op_weights):
            raise ValueError("ops and op_weights must be same length")
        self.size = size
        self.n_equations = n_equations
        self.min_val = min_val
        self.max_val = max_val
        self.ops = ops
        self.op_weights = op_weights
        self.max_growth_attempts = max_growth_attempts
        self.max_retries = max_retries

        # Grid types: None=empty, "N"=number, "O"=operator, "="=equals
        self.types: List[List[Optional[str]]] = [[None for _ in range(size)] for _ in range(size)]
        self.op_map: Dict[Cell, str] = {}
        self.eqns: List[Equation] = []

        # Fixed number pins (starter equation)
        self.fixed_numbers: Dict[Cell, int] = {}

        # Precompute arithmetic triplets for each op
        self.triplets: Dict[str, List[Tuple[int, int, int]]] = {
            op: self._precompute_triplets(op) for op in self.ops
        }

    # -----------------------
    # Public API
    # -----------------------

    def generate_solved(self, seed: Optional[int] = None) -> List[List[Token]]:
        rng = random.Random(seed)

        last_err: Optional[Exception] = None
        for _ in range(self.max_retries):
            try:
                self._reset()
                self._place_starter_equation(rng)
                self._grow_layout(rng)
                assignment = self._solve_numbers(rng)

                # Build final solved token grid
                grid: List[List[Token]] = [[None for _ in range(self.size)] for _ in range(self.size)]
                for r in range(self.size):
                    for c in range(self.size):
                        t = self.types[r][c]
                        if t is None:
                            grid[r][c] = None
                        elif t == "N":
                            grid[r][c] = assignment[(r, c)]
                        elif t == "O":
                            grid[r][c] = self.op_map[(r, c)]
                        elif t == "=":
                            grid[r][c] = "="
                        else:
                            raise RuntimeError(f"Unknown type: {t}")
                return grid
            except Exception as e:
                last_err = e
                # Deterministic retries: rng continues (no reseeding)
                continue

        raise RuntimeError(f"Failed to generate solvable puzzle after retries. Last error: {last_err}")

    # -----------------------
    # Layout: growth-based
    # -----------------------

    def _reset(self) -> None:
        self.types = [[None for _ in range(self.size)] for _ in range(self.size)]
        self.op_map = {}
        self.eqns = []
        self.fixed_numbers = {}

    def _place_starter_equation(self, rng: random.Random) -> None:
        """
        Place a simple, pinned starter equation near center.
        We pin the three number cells to ensure at least one reliable anchor.
        """
        starters = [
            ("*", 4, 2, 8),
            ("+", 3, 5, 8),
            ("-", 9, 4, 5),
            ("/", 8, 2, 4),
            ("*", 6, 3, 18),
            ("+", 7, 9, 16),
        ]
        op, a0, b0, c0 = rng.choice(starters)
        horizontal = rng.random() < 0.5

        mid = self.size // 2  # 5
        if horizontal:
            r = mid
            c_start = mid - 2
            run = [(r, c_start + i) for i in range(5)]
        else:
            c = mid
            r_start = mid - 2
            run = [(r_start + i, c) for i in range(5)]

        a_cell, op_cell, b_cell, eq_cell, c_cell = run

        # Commit structure (starter always safe: empty board)
        self._commit_equation_structure(
            a_cell=a_cell,
            op_cell=op_cell,
            b_cell=b_cell,
            eq_cell=eq_cell,
            c_cell=c_cell,
            op=op,
            horizontal=horizontal,
        )

        # Pin starter numbers
        self.fixed_numbers = {a_cell: a0, b_cell: b0, c_cell: c0}

    def _grow_layout(self, rng: random.Random) -> None:
        """
        Add equations that MUST share an existing number cell.
        Also ensure feasibility w.r.t pinned numbers (starter pins).
        """
        attempts = 0
        while len(self.eqns) < self.n_equations and attempts < self.max_growth_attempts:
            attempts += 1

            anchor = self._random_existing_number_cell(rng)
            if anchor is None:
                raise RuntimeError("No anchor number cell found (unexpected).")

            horizontal = rng.random() < 0.5
            slot_index = rng.choice([0, 2, 4])  # anchor is A, B, or C position in run
            run = self._run_cells_through_anchor(anchor, horizontal, slot_index)
            if run is None:
                continue

            a_cell, op_cell, b_cell, eq_cell, c_cell = run

            # Must attach via a number cell (anchor must be one of the N slots)
            if anchor not in (a_cell, b_cell, c_cell):
                continue

            # Structural validity (overlap, adjacency constraints)
            if not self._can_place_equation(a_cell, op_cell, b_cell, eq_cell, c_cell):
                continue

            # Choose an operator in a deterministic weighted way,
            # but ONLY accept one with triplet support under pinned numbers.
            op = self._choose_feasible_operator(rng, a_cell, b_cell, c_cell)
            if op is None:
                continue

            # Commit
            self._commit_equation_structure(
                a_cell=a_cell,
                op_cell=op_cell,
                b_cell=b_cell,
                eq_cell=eq_cell,
                c_cell=c_cell,
                op=op,
                horizontal=horizontal,
            )

        if len(self.eqns) < self.n_equations:
            raise RuntimeError(
                f"Could only grow to {len(self.eqns)}/{self.n_equations} equations "
                f"after {attempts} attempts."
            )

    def _random_existing_number_cell(self, rng: random.Random) -> Optional[Cell]:
        nums = [(r, c) for r in range(self.size) for c in range(self.size) if self.types[r][c] == "N"]
        return rng.choice(nums) if nums else None

    def _run_cells_through_anchor(
        self, anchor: Cell, horizontal: bool, slot_index: int
    ) -> Optional[Tuple[Cell, Cell, Cell, Cell, Cell]]:
        r, c = anchor
        if horizontal:
            start_c = c - slot_index
            end_c = start_c + 4
            if start_c < 0 or end_c >= self.size:
                return None
            cells = [(r, start_c + i) for i in range(5)]
        else:
            start_r = r - slot_index
            end_r = start_r + 4
            if start_r < 0 or end_r >= self.size:
                return None
            cells = [(start_r + i, c) for i in range(5)]
        return (cells[0], cells[1], cells[2], cells[3], cells[4])

    def _commit_equation_structure(
        self,
        a_cell: Cell,
        op_cell: Cell,
        b_cell: Cell,
        eq_cell: Cell,
        c_cell: Cell,
        op: str,
        horizontal: bool,
    ) -> None:
        self.types[a_cell[0]][a_cell[1]] = "N"
        self.types[b_cell[0]][b_cell[1]] = "N"
        self.types[c_cell[0]][c_cell[1]] = "N"
        self.types[op_cell[0]][op_cell[1]] = "O"
        self.types[eq_cell[0]][eq_cell[1]] = "="
        self.op_map[op_cell] = op
        self.eqns.append(
            Equation(
                a=a_cell,
                b=b_cell,
                c=c_cell,
                op_cell=op_cell,
                eq_cell=eq_cell,
                op=op,
                horizontal=horizontal,
            )
        )

    # -----------------------
    # Placement constraints
    # -----------------------

    def _can_place_equation(self, a: Cell, op_cell: Cell, b: Cell, eq_cell: Cell, c: Cell) -> bool:
        # Operator and '=' cells cannot overlap anything
        for cell in (op_cell, eq_cell):
            if self.types[cell[0]][cell[1]] is not None:
                return False

        # Number cells can overlap only number cells
        for cell in (a, b, c):
            existing = self.types[cell[0]][cell[1]]
            if existing is None:
                continue
            if existing != "N":
                return False

        proposed: Dict[Cell, str] = {a: "N", op_cell: "O", b: "N", eq_cell: "=", c: "N"}

        # Local adjacency: prevent N-N touching, O-O touching, etc.
        for cell, t in proposed.items():
            if not self._adjacency_ok(cell, t, proposed):
                return False

        return True

    def _adjacency_ok(self, cell: Cell, t: str, proposed: Dict[Cell, str]) -> bool:
        r, c = cell
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if not (0 <= nr < self.size and 0 <= nc < self.size):
                continue
            neighbor = (nr, nc)
            nt = proposed.get(neighbor, self.types[nr][nc])
            if nt is None:
                continue
            if not self._valid_pair(t, nt):
                return False
        return True

    @staticmethod
    def _valid_pair(t1: str, t2: str) -> bool:
        # Allowed orthogonal neighbor pairs:
        # N can touch O or '='
        # O can touch N
        # '=' can touch N
        if t1 == "N":
            return t2 in ("O", "=")
        if t1 == "O":
            return t2 == "N"
        if t1 == "=":
            return t2 == "N"
        return False

    # -----------------------
    # Feasibility filtering (pinned numbers)
    # -----------------------

    def _choose_feasible_operator(
        self, rng: random.Random, a_cell: Cell, b_cell: Cell, c_cell: Cell
    ) -> Optional[str]:
        """
        Deterministic weighted sampling with rejection:
        try a handful of weighted samples; accept first that has any triplet support
        given pinned numbers (starter pins).
        """
        # Try multiple draws; because rng is deterministic, this is deterministic.
        for _ in range(10):
            op = rng.choices(self.ops, weights=self.op_weights, k=1)[0]
            if self._has_triplet_support_for_proposed(op, a_cell, b_cell, c_cell):
                return op

        # Fallback: shuffle ops deterministically and pick first feasible
        ops_list = list(self.ops)
        rng.shuffle(ops_list)
        for op in ops_list:
            if self._has_triplet_support_for_proposed(op, a_cell, b_cell, c_cell):
                return op
        return None

    def _has_triplet_support_for_proposed(self, op: str, a_cell: Cell, b_cell: Cell, c_cell: Cell) -> bool:
        av = self.fixed_numbers.get(a_cell)
        bv = self.fixed_numbers.get(b_cell)
        cv = self.fixed_numbers.get(c_cell)

        for ta, tb, tc in self.triplets[op]:
            if av is not None and ta != av:
                continue
            if bv is not None and tb != bv:
                continue
            if cv is not None and tc != cv:
                continue
            return True
        return False

    # -----------------------
    # Solver (CSP backtracking)
    # -----------------------

    def _solve_numbers(self, rng: random.Random) -> Dict[Cell, int]:
        number_cells: List[Cell] = [
            (r, c) for r in range(self.size) for c in range(self.size) if self.types[r][c] == "N"
        ]

        assignment: Dict[Cell, int] = dict(self.fixed_numbers)

        # Build index: cell -> equations containing it
        cell_to_eqs: Dict[Cell, List[int]] = {cell: [] for cell in number_cells}
        for idx, e in enumerate(self.eqns):
            for cell in (e.a, e.b, e.c):
                cell_to_eqs[cell].append(idx)

        def equation_has_support(e: Equation) -> bool:
            av = assignment.get(e.a)
            bv = assignment.get(e.b)
            cv = assignment.get(e.c)
            for ta, tb, tc in self.triplets[e.op]:
                if av is not None and ta != av:
                    continue
                if bv is not None and tb != bv:
                    continue
                if cv is not None and tc != cv:
                    continue
                return True
            return False

        def consistent_related(changed: Iterable[Cell]) -> bool:
            seen = set()
            for cell in changed:
                for ei in cell_to_eqs.get(cell, []):
                    if ei in seen:
                        continue
                    seen.add(ei)
                    if not equation_has_support(self.eqns[ei]):
                        return False
            return True

        def choose_next_equation() -> Optional[int]:
            # Pick equation with most known vars but not complete
            best_i = None
            best_score = -1
            for i, e in enumerate(self.eqns):
                known = sum(1 for cell in (e.a, e.b, e.c) if cell in assignment)
                if known == 3:
                    continue
                if known > best_score:
                    best_score = known
                    best_i = i
            return best_i

        def backtrack() -> bool:
            if len(assignment) == len(number_cells):
                return all(self._equation_satisfied(e, assignment) for e in self.eqns)

            ei = choose_next_equation()
            if ei is None:
                return False
            e = self.eqns[ei]

            av = assignment.get(e.a)
            bv = assignment.get(e.b)
            cv = assignment.get(e.c)

            candidates: List[Tuple[int, int, int]] = []
            for ta, tb, tc in self.triplets[e.op]:
                if av is not None and ta != av:
                    continue
                if bv is not None and tb != bv:
                    continue
                if cv is not None and tc != cv:
                    continue
                candidates.append((ta, tb, tc))

            rng.shuffle(candidates)

            for ta, tb, tc in candidates:
                newly: List[Cell] = []

                def set_if_needed(cell: Cell, val: int) -> bool:
                    if cell in assignment:
                        return assignment[cell] == val
                    assignment[cell] = val
                    newly.append(cell)
                    return True

                if not set_if_needed(e.a, ta):
                    self._undo(newly, assignment)
                    continue
                if not set_if_needed(e.b, tb):
                    self._undo(newly, assignment)
                    continue
                if not set_if_needed(e.c, tc):
                    self._undo(newly, assignment)
                    continue

                if consistent_related(newly) and backtrack():
                    return True

                self._undo(newly, assignment)

            return False

        ok = backtrack()
        if not ok:
            raise RuntimeError("Failed to solve numbers for the grown layout.")
        return assignment

    @staticmethod
    def _undo(newly: List[Cell], assignment: Dict[Cell, int]) -> None:
        for cell in newly:
            assignment.pop(cell, None)

    def _equation_satisfied(self, e: Equation, a: Dict[Cell, int]) -> bool:
        if e.a not in a or e.b not in a or e.c not in a:
            return False
        av, bv, cv = a[e.a], a[e.b], a[e.c]
        if e.op == "+":
            return av + bv == cv
        if e.op == "-":
            return av - bv == cv
        if e.op == "*":
            return av * bv == cv
        if e.op == "/":
            return bv != 0 and av % bv == 0 and av // bv == cv
        raise ValueError(f"Unknown op: {e.op}")

    # -----------------------
    # Triplets
    # -----------------------

    def _precompute_triplets(self, op: str) -> List[Tuple[int, int, int]]:
        lo, hi = self.min_val, self.max_val
        out: List[Tuple[int, int, int]] = []

        if op == "+":
            for a in range(lo, hi + 1):
                for b in range(lo, hi + 1):
                    c = a + b
                    if lo <= c <= hi:
                        out.append((a, b, c))

        elif op == "-":
            for a in range(lo, hi + 1):
                for b in range(lo, hi + 1):
                    c = a - b
                    if lo <= c <= hi:
                        out.append((a, b, c))

        elif op == "*":
            for a in range(lo, hi + 1):
                for b in range(lo, hi + 1):
                    c = a * b
                    if lo <= c <= hi:
                        out.append((a, b, c))

        elif op == "/":
            # integer division only: a = b*c
            for b in range(lo, hi + 1):
                for c in range(lo, hi + 1):
                    a = b * c
                    if lo <= a <= hi:
                        out.append((a, b, c))

        else:
            raise ValueError(f"Unknown op: {op}")

        if not out:
            raise RuntimeError(f"No triplets for op={op} in range {lo}..{hi}")
        return out


# ---------------------------
# Rendering + printing
# ---------------------------

def render_png(
    grid: List[List[Token]],
    out_path: str,
    cell_px: int = 90,
    margin_px: int = 30,
    bg=(255, 255, 255),
    border=(200, 60, 60),
    text=(40, 40, 40),
    tint_numbers=(250, 220, 120),  # set None for no tint
) -> str:
    n = len(grid)
    w = margin_px * 2 + n * cell_px
    h = margin_px * 2 + n * cell_px

    img = Image.new("RGB", (w, h), bg)
    draw = ImageDraw.Draw(img)

    def load_font(size: int):
        # Common paths across macOS + Linux; fallback to default
        for name in [
            "DejaVuSans.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/System/Library/Fonts/Supplemental/Arial.ttf",
        ]:
            try:
                return ImageFont.truetype(name, size)
            except Exception:
                pass
        return ImageFont.load_default()

    font_num = load_font(int(cell_px * 0.38))
    font_op = load_font(int(cell_px * 0.44))
    stroke = max(2, cell_px // 25)

    for r in range(n):
        for c in range(n):
            token = grid[r][c]
            if token is None:
                continue

            x0 = margin_px + c * cell_px
            y0 = margin_px + r * cell_px
            x1 = x0 + cell_px
            y1 = y0 + cell_px

            fill = (255, 255, 255)
            if tint_numbers is not None and isinstance(token, int):
                fill = tint_numbers

            draw.rectangle([x0, y0, x1, y1], fill=fill, outline=border, width=stroke)

            s = str(token)
            f = font_num if isinstance(token, int) else font_op
            bbox = draw.textbbox((0, 0), s, font=f)
            tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
            tx = x0 + (cell_px - tw) / 2
            ty = y0 + (cell_px - th) / 2 - (cell_px * 0.02)
            draw.text((tx, ty), s, fill=text, font=f)

    img.save(out_path)
    return out_path


def print_grid(grid: List[List[Token]]) -> None:
    def fmt(x: Token) -> str:
        if x is None:
            return "  . "
        if isinstance(x, int):
            return f"{x:3d} "
        return f" {x}  "

    for row in grid:
        print("".join(fmt(x) for x in row))


# ---------------------------
# Main
# ---------------------------

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=None)
    ap.add_argument("--equations", type=int, default=14)
    ap.add_argument("--min", dest="min_val", type=int, default=1)
    ap.add_argument("--max", dest="max_val", type=int, default=99)
    ap.add_argument("--out", type=str, default="solved.png")
    args = ap.parse_args()

    gen = CrossMathGrowDeterministic(
        size=11,
        n_equations=args.equations,
        min_val=args.min_val,
        max_val=args.max_val,
    )

    solved = gen.generate_solved(seed=args.seed)
    print("=== SOLVED 11x11 GRID ===")
    print_grid(solved)

    render_png(solved, args.out)
    print(f"Wrote {args.out}")


if __name__ == "__main__":
    main()