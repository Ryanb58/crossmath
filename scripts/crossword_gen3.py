#!/usr/bin/env python3
"""
Cross Math (math crossword) generator — 11x11.

Generates a *fully solved* puzzle grid first (numbers + operators + '=' + blocks).
A later step can remove some numbers to create the playable puzzle; see
`make_unsolved_from_solved(...)` placeholder.

Grid cells contain:
- int  : a number cell (1..99 by default)
- str  : one of "+", "-", "*", "/", "="
- None : a block/empty cell (not part of the puzzle)

Equations are always 5 cells long:
  [A, OP, B, '=', C]
Horizontally or vertically. Intersections only happen on number cells.

Usage:
  python crossmath_gen.py --seed 42
"""

from __future__ import annotations

import argparse
import random
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple, Union, Iterable

Cell = Tuple[int, int]  # (row, col)
Token = Union[int, str, None]


@dataclass(frozen=True)
class Equation:
    a: Cell
    b: Cell
    c: Cell
    op_cell: Cell
    eq_cell: Cell
    op: str  # "+", "-", "*", "/"


class CrossMathGenerator:
    def __init__(
        self,
        size: int = 11,
        n_equations: int = 14,
        min_val: int = 1,
        max_val: int = 99,
        ops: Tuple[str, ...] = ("+", "-", "*", "/"),
        op_weights: Tuple[int, ...] = (5, 4, 3, 2),  # bias away from division a bit
        max_place_attempts: int = 4000,
    ) -> None:
        if size != 11:
            raise ValueError("This generator currently targets 11x11 as requested.")
        self.size = size
        self.n_equations = n_equations
        self.min_val = min_val
        self.max_val = max_val
        self.ops = ops
        self.op_weights = op_weights
        self.max_place_attempts = max_place_attempts

        # Grid of "types": None=block, "N"=number, "O"=operator, "="=equals
        self.types: List[List[Optional[str]]] = [[None for _ in range(size)] for _ in range(size)]
        self.eqns: List[Equation] = []
        self.op_map: Dict[Cell, str] = {}  # operator cells -> op char

        # Precompute possible (a,b,c) triplets for each op
        self.triplets = {op: self._precompute_triplets(op) for op in self.ops}

    # ---------------------------
    # Public API
    # ---------------------------

    def generate_solved(self, seed: Optional[int] = None) -> List[List[Token]]:
        if seed is not None:
            random.seed(seed)

        self._place_layout()
        assignment = self._solve_numbers()

        # Build solved token grid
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
                    raise RuntimeError(f"Unknown cell type: {t}")
        return grid

    # ---------------------------
    # Layout generation
    # ---------------------------

    def _place_layout(self) -> None:
        # reset
        self.types = [[None for _ in range(self.size)] for _ in range(self.size)]
        self.eqns = []
        self.op_map = {}

        placed = 0
        attempts = 0

        while placed < self.n_equations and attempts < self.max_place_attempts:
            attempts += 1
            horizontal = random.random() < 0.5
            if horizontal:
                r = random.randrange(0, self.size)
                c0 = random.randrange(0, self.size - 4)
                cells = [(r, c0 + i) for i in range(5)]
            else:
                c = random.randrange(0, self.size)
                r0 = random.randrange(0, self.size - 4)
                cells = [(r0 + i, c) for i in range(5)]

            a_cell, op_cell, b_cell, eq_cell, c_cell = cells

            if not self._can_place_equation(a_cell, op_cell, b_cell, eq_cell, c_cell):
                continue

            op = random.choices(self.ops, weights=self.op_weights, k=1)[0]

            # Commit cells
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
                )
            )
            placed += 1

        if placed < self.n_equations:
            raise RuntimeError(
                f"Could only place {placed}/{self.n_equations} equations. "
                f"Try lowering n_equations or increasing max_place_attempts."
            )

        # Optional: ensure we have a decent amount of intersections (crossword feel)
        if self._count_intersections() < max(2, self.n_equations // 4):
            # If too “disconnected”, regenerate layout once or twice
            for _ in range(3):
                self._place_layout()
                if self._count_intersections() >= max(2, self.n_equations // 4):
                    return

    def _can_place_equation(self, a: Cell, op_cell: Cell, b: Cell, eq_cell: Cell, c: Cell) -> bool:
        # Existing rules: operator/equals must be empty; number cells can overlap only numbers
        for cell in (op_cell, eq_cell):
            if self.types[cell[0]][cell[1]] is not None:
                return False

        for cell in (a, b, c):
            existing = self.types[cell[0]][cell[1]]
            if existing is None:
                continue
            if existing != "N":
                return False

        # Proposed types for this placement
        proposed: Dict[Cell, str] = {
            a: "N",
            op_cell: "O",
            b: "N",
            eq_cell: "=",
            c: "N",
        }

        # NEW: enforce valid adjacency for all affected cells
        for cell, t in proposed.items():
            if not self._adjacency_ok(cell, t, proposed):
                return False

        return True

    def _adjacency_ok(self, cell: Cell, t: str, proposed: Dict[Cell, str]) -> bool:
        r, c = cell
        for nr, nc in ((r-1, c), (r+1, c), (r, c-1), (r, c+1)):
            if not (0 <= nr < self.size and 0 <= nc < self.size):
                continue

            neighbor = (nr, nc)
            nt = proposed.get(neighbor, self.types[nr][nc])  # proposed overrides grid
            if nt is None:
                continue

            if not self._valid_pair(t, nt):
                return False
        return True

    @staticmethod
    def _valid_pair(t1: str, t2: str) -> bool:
        # Allowed local neighbor pairs in cross-math
        # N may touch O or '=' (or another N? NO)
        if t1 == "N":
            return t2 in ("O", "=")
        if t1 == "O":
            return t2 == "N"
        if t1 == "=":
            return t2 == "N"
        return False

    def _count_intersections(self) -> int:
        # Count number cells that participate in 2+ equations
        degree: Dict[Cell, int] = {}
        for e in self.eqns:
            for cell in (e.a, e.b, e.c):
                degree[cell] = degree.get(cell, 0) + 1
        return sum(1 for d in degree.values() if d >= 2)

    # ---------------------------
    # Number solving (CSP / backtracking)
    # ---------------------------

    def _solve_numbers(self) -> Dict[Cell, int]:
        number_cells = [
            (r, c) for r in range(self.size) for c in range(self.size) if self.types[r][c] == "N"
        ]
        assignment: Dict[Cell, int] = {}

        # Precompute adjacency: cell -> equations that include it
        cell_to_eqs: Dict[Cell, List[int]] = {cell: [] for cell in number_cells}
        for idx, e in enumerate(self.eqns):
            for cell in (e.a, e.b, e.c):
                cell_to_eqs[cell].append(idx)

        def consistent_all_related(changed_cells: Iterable[Cell]) -> bool:
            # Check that every equation touching any changed cell still has at least one possible completion.
            seen = set()
            for cell in changed_cells:
                for ei in cell_to_eqs.get(cell, []):
                    if ei in seen:
                        continue
                    seen.add(ei)
                    if not self._equation_has_support(self.eqns[ei], assignment):
                        return False
            return True

        def choose_next_equation() -> Optional[int]:
            # Pick an equation with the most assigned vars but not complete (good heuristic)
            best = None
            best_score = -1
            for i, e in enumerate(self.eqns):
                known = sum(1 for cell in (e.a, e.b, e.c) if cell in assignment)
                if known == 3:
                    continue
                if known > best_score:
                    best_score = known
                    best = i
            return best

        def backtrack() -> bool:
            # If all number cells assigned, we’re done
            if len(assignment) == len(number_cells):
                # Also ensure every equation is satisfied
                return all(self._equation_satisfied(e, assignment) for e in self.eqns)

            ei = choose_next_equation()
            if ei is None:
                return False

            e = self.eqns[ei]
            a_val = assignment.get(e.a)
            b_val = assignment.get(e.b)
            c_val = assignment.get(e.c)

            # Candidate triplets consistent with current partial assignment
            candidates = []
            for ta, tb, tc in self.triplets[e.op]:
                if a_val is not None and ta != a_val:
                    continue
                if b_val is not None and tb != b_val:
                    continue
                if c_val is not None and tc != c_val:
                    continue
                candidates.append((ta, tb, tc))

            random.shuffle(candidates)

            for ta, tb, tc in candidates:
                newly_set: List[Cell] = []

                def set_if_needed(cell: Cell, value: int) -> bool:
                    if cell in assignment:
                        return assignment[cell] == value
                    assignment[cell] = value
                    newly_set.append(cell)
                    return True

                if not set_if_needed(e.a, ta):
                    self._undo(newly_set, assignment)
                    continue
                if not set_if_needed(e.b, tb):
                    self._undo(newly_set, assignment)
                    continue
                if not set_if_needed(e.c, tc):
                    self._undo(newly_set, assignment)
                    continue

                if consistent_all_related(newly_set):
                    if backtrack():
                        return True

                self._undo(newly_set, assignment)

            return False

        ok = backtrack()
        if not ok:
            # If numbers couldn't be solved with this layout/ops, retry with a new layout
            for _ in range(10):
                self._place_layout()
                ok = backtrack()
                if ok:
                    break
        if not ok:
            raise RuntimeError("Failed to construct a solvable filled puzzle after retries.")
        return assignment

    @staticmethod
    def _undo(newly_set: List[Cell], assignment: Dict[Cell, int]) -> None:
        for cell in newly_set:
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
        raise ValueError(f"Unknown op {e.op}")

    def _equation_has_support(self, e: Equation, a: Dict[Cell, int]) -> bool:
        av = a.get(e.a)
        bv = a.get(e.b)
        cv = a.get(e.c)
        for ta, tb, tc in self.triplets[e.op]:
            if av is not None and ta != av:
                continue
            if bv is not None and tb != bv:
                continue
            if cv is not None and tc != cv:
                continue
            return True
        return False

    # ---------------------------
    # Triplet precomputation
    # ---------------------------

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
            for b in range(lo, hi + 1):
                for c in range(lo, hi + 1):
                    a = b * c
                    if lo <= a <= hi:
                        out.append((a, b, c))

        else:
            raise ValueError(f"Unknown op {op}")

        if not out:
            raise RuntimeError(f"No possible triplets for op={op} in range {lo}..{hi}")
        return out


# ---------------------------
# Helpers / printing
# ---------------------------

def print_grid(grid: List[List[Token]]) -> None:
    # Pretty-print for terminal debugging
    def fmt(x: Token) -> str:
        if x is None:
            return "  . "
        if isinstance(x, int):
            return f"{x:3d} "
        return f" {x}  "

    for row in grid:
        print("".join(fmt(x) for x in row))


def make_unsolved_from_solved(
    solved: List[List[Token]],
    remove_fraction: float = 0.35,
    seed: Optional[int] = None,
) -> Tuple[List[List[Token]], List[Tuple[Cell, int]]]:
    """
    Placeholder for step 2 (you said you'll add this next).
    Returns:
      - puzzle_grid: same shape as solved, but with some number cells replaced with None or 0 etc.
      - removed: list of ((r,c), value) removed, so the UI can present "missing pieces"
    NOTE: This does NOT yet enforce uniqueness/solvability of the reduced puzzle.
    """
    if seed is not None:
        random.seed(seed)

    size = len(solved)
    puzzle = [row[:] for row in solved]
    number_cells: List[Cell] = [
        (r, c) for r in range(size) for c in range(size) if isinstance(solved[r][c], int)
    ]
    random.shuffle(number_cells)

    k = int(len(number_cells) * remove_fraction)
    removed: List[Tuple[Cell, int]] = []
    for (r, c) in number_cells[:k]:
        removed.append(((r, c), int(solved[r][c])))  # type: ignore[arg-type]
        puzzle[r][c] = None

    return puzzle, removed

# pip install pillow
from PIL import Image, ImageDraw, ImageFont

def render_png(
    grid,
    out_path: str = "crossmath.png",
    cell_px: int = 90,
    margin_px: int = 30,
    block_color=(255, 255, 255),      # background for blocks (unused cells)
    cell_bg=(255, 255, 255),          # background for active cells
    border=(200, 60, 60),             # red-ish border like screenshots
    text=(40, 40, 40),
    fill_number_color=(250, 220, 120) # optional tint for number cells (set None to disable)
):
    """
    Renders a CrossMath token grid (ints / '+-*/=' / None) as a PNG.
    - None cells are blank background.
    - Non-None cells are drawn as squares with border and centered text.
    """
    n = len(grid)
    w = margin_px * 2 + n * cell_px
    h = margin_px * 2 + n * cell_px

    img = Image.new("RGB", (w, h), block_color)
    draw = ImageDraw.Draw(img)

    # Fonts (fallback safe)
    def load_font(size: int):
        for name in [
            "DejaVuSans.ttf",
            "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]:
            try:
                return ImageFont.truetype(name, size)
            except Exception:
                pass
        return ImageFont.load_default()

    font_num = load_font(int(cell_px * 0.38))
    font_op  = load_font(int(cell_px * 0.42))

    for r in range(n):
        for c in range(n):
            token = grid[r][c]
            if token is None:
                continue

            x0 = margin_px + c * cell_px
            y0 = margin_px + r * cell_px
            x1 = x0 + cell_px
            y1 = y0 + cell_px

            # Cell background
            bg = cell_bg
            if fill_number_color is not None and isinstance(token, int):
                bg = fill_number_color

            draw.rectangle([x0, y0, x1, y1], fill=bg, outline=border, width=max(2, cell_px // 25))

            # Text
            s = str(token)
            f = font_num if isinstance(token, int) else font_op

            # Center text
            bbox = draw.textbbox((0, 0), s, font=f)
            tw = bbox[2] - bbox[0]
            th = bbox[3] - bbox[1]
            tx = x0 + (cell_px - tw) / 2
            ty = y0 + (cell_px - th) / 2 - (cell_px * 0.02)

            draw.text((tx, ty), s, fill=text, font=f)

    img.save(out_path)
    return out_path

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=None)
    ap.add_argument("--equations", type=int, default=14)
    ap.add_argument("--min", dest="min_val", type=int, default=1)
    ap.add_argument("--max", dest="max_val", type=int, default=99)
    args = ap.parse_args()

    gen = CrossMathGenerator(
        size=11,
        n_equations=args.equations,
        min_val=args.min_val,
        max_val=args.max_val,
    )

    solved = gen.generate_solved(seed=args.seed)
    print("=== SOLVED 11x11 GRID ===")
    print_grid(solved)

    solved = gen.generate_solved(seed=args.seed)
    render_png(solved, "solved.png")
    print("Wrote solved.png")

    # Example placeholder call (not enforcing unique solvability yet):
    # puzzle, removed = make_unsolved_from_solved(solved, remove_fraction=0.35, seed=args.seed)
    # print("\n=== UNSOLVED (PLACEHOLDER) ===")
    # print_grid(puzzle)
    # print("\nRemoved cells:", removed)


if __name__ == "__main__":
    main()