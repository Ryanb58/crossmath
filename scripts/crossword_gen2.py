import random
from typing import List, Tuple, Dict, Optional

class CrossNumberGenerator:
    def __init__(self, seed: Optional[int] = None):
        if seed is not None:
            random.seed(seed)

    def generate_puzzle(self) -> Dict:
        """Generate a random small cross-number puzzle."""
        
        # Fixed layout with ALL rows exactly 11 characters
        grid_layout = [
            list(".....#....."),  # 11
            list(".###.#.###."),  # 11
            list("..#...#..#."),  # fixed: added trailing .
            list("#.#.#.#.#.#"),  # 11
            list("..#..#...#."),  # fixed: added trailing .
            list(".###.#.###."),  # 11
            list(".....#....."),  # 11
            list(".....#....."),  # 11
            list("#.#.#.#.#.#"),  # 11
            list("..#...#..#."),  # fixed: added trailing .
            list(".....#....."),  # 11
        ]
        
        # Validation to catch issues early
        rows = len(grid_layout)
        cols = len(grid_layout[0])
        for i, row in enumerate(grid_layout):
            if len(row) != cols:
                raise ValueError(f"Row {i} has length {len(row)}, expected {cols}")

        # Find all Across and Down entries
        across_entries = []
        down_entries = []
        numbering = {}  # (r,c) -> clue number
        clue_num = 1

        for r in range(rows):
            for c in range(cols):
                if grid_layout[r][c] == '.':
                    # Start of Across?
                    if (c == 0 or grid_layout[r][c-1] == '#') and (c + 1 < cols and grid_layout[r][c+1] == '.'):
                        length = 0
                        cc = c
                        while cc < cols and grid_layout[r][cc] == '.':
                            length += 1
                            cc += 1
                        if length >= 2:
                            across_entries.append((clue_num, r, c, length, True))
                            numbering[(r, c)] = clue_num
                            clue_num += 1

                    # Start of Down?
                    if (r == 0 or grid_layout[r-1][c] == '#') and (r + 1 < rows and grid_layout[r+1][c] == '.'):
                        length = 0
                        rr = r
                        while rr < rows and grid_layout[rr][c] == '.':
                            length += 1
                            rr += 1
                        if length >= 2:
                            down_entries.append((clue_num, r, c, length, False))
                            numbering[(r, c)] = clue_num
                            clue_num += 1

        all_entries = across_entries + down_entries
        all_entries.sort(key=lambda x: x[0])

        # Fill with random numbers
        solution_grid = [[' ' for _ in range(cols)] for _ in range(rows)]
        entry_values = {}

        for num, r, c, length, is_across in all_entries:
            min_val = 10 ** (length - 1)
            max_val = 10 ** length - 1
            value = random.randint(min_val, max_val)
            entry_values[num] = value

            val_str = str(value).zfill(length)  # in case, but shouldn't need
            if is_across:
                for i in range(length):
                    solution_grid[r][c + i] = val_str[i]
            else:
                for i in range(length):
                    solution_grid[r + i][c] = val_str[i]

        # Generate clues
        clues_across = {}
        clues_down = {}
        for num, _, _, _, is_across in all_entries:
            clue = self._make_clue(num, entry_values, all_entries)
            if is_across:
                clues_across[num] = clue
            else:
                clues_down[num] = clue

        puzzle_grid = [[' ' if grid_layout[r][c] == '.' else '#' for c in range(cols)] for r in range(rows)]

        return {
            "grid": puzzle_grid,
            "solution": solution_grid,
            "numbering": numbering,
            "across_clues": clues_across,
            "down_clues": clues_down,
            "rows": rows,
            "cols": cols
        }

    def _make_clue(self, current_num: int, entry_values: Dict[int, int], all_entries: List[Tuple]) -> str:
        ops = ["+", "-", "×"]
        op = random.choice(ops)
        other_nums = [e[0] for e in all_entries if e[0] != current_num]
        if len(other_nums) < 2:
            return "A mystery number"
        
        random.shuffle(other_nums)
        a_num, b_num = other_nums[0], other_nums[1]
        a, b = entry_values[a_num], entry_values[b_num]

        if op == "+":
            result = a + b
        elif op == "-":
            result = abs(a - b)
        else:
            result = a * b
            if result > 99999:  # avoid huge numbers
                return f"Square of {a_num} {'Across' if any(e[4] for e in all_entries if e[0]==a_num) else 'Down'}"

        # Determine direction label
        def dir_label(n):
            return 'Across' if any(e[4] for e in all_entries if e[0]==n) else 'Down'

        return f"{a_num} {dir_label(a_num)} {op} {b_num} {dir_label(b_num)}"

    def print_puzzle(self, puzzle: Dict):
        grid = puzzle["grid"]
        numbering = puzzle["numbering"]
        rows, cols = puzzle["rows"], puzzle["cols"]

        for r in range(rows):
            line = ""
            for c in range(cols):
                cell = grid[r][c]
                if cell == '#':
                    line += " ██ "
                else:
                    num = numbering.get((r, c), "")
                    if num:
                        line += f"{num:>2} "
                    else:
                        line += " . "
            print(line)

        print("\nAcross:")
        for num in sorted(puzzle["across_clues"]):
            print(f"{num}. {puzzle['across_clues'][num]}")

        print("\nDown:")
        for num in sorted(puzzle["down_clues"]):
            print(f"{num}. {puzzle['down_clues'][num]}")

        print("\nSolution:")
        for row in puzzle["solution"]:
            print(" ".join(cell if cell != ' ' else '.' for cell in row))


if __name__ == "__main__":
    gen = CrossNumberGenerator(seed=42)
    puzzle = gen.generate_puzzle()
    gen.print_puzzle(puzzle)