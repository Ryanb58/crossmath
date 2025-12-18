import random
import time

# Example irregular grid pattern (7x7 crossword-like)
# '.' = fillable cell, '#' = black/blocked cell
pattern = [
    list("##...##"),
    list("#.....#"),
    list("..###.."),
    list("......."),
    list("..###.."),
    list("#.....#"),
    list("##...##")
]

rows, cols = len(pattern), len(pattern[0])

# Identify all entries (only length >= 2 for clues)
entries = []
clue_num = 1
for r in range(rows):
    for c in range(cols):
        if pattern[r][c] == '.':
            # Across entries
            if c == 0 or pattern[r][c-1] == '#':
                length = 0
                cc = c
                while cc < cols and pattern[r][cc] == '.':
                    length += 1
                    cc += 1
                if length >= 2:
                    entries.append(('across', clue_num, r, c, length))
                    clue_num += 1
            # Down entries
            if r == 0 or pattern[r-1][c] == '#':
                length = 0
                rr = r
                while rr < rows and pattern[rr][c] == '.':
                    length += 1
                    rr += 1
                if length >= 2:
                    entries.append(('down', clue_num, r, c, length))
                    clue_num += 1

# Sort by length descending (most constrained first – greatly improves speed)
entries.sort(key=lambda e: -e[4])

# The digit grid
grid = [[None for _ in range(cols)] for _ in range(rows)]

def get_positions(direction, r, c, length):
    if direction == 'across':
        return [(r, c + i) for i in range(length)]
    return [(r + i, c) for i in range(length)]

def place_number(num, positions, length):
    str_num = str(num).zfill(length)
    digits = list(str_num)
    for i, (pr, pc) in enumerate(positions):
        grid[pr][pc] = int(digits[i])

def remove_number(positions):
    for pr, pc in positions:
        grid[pr][pc] = None

def is_consistent(num, positions, length):
    str_num = str(num).zfill(length)
    if length > 1 and str_num[0] == '0':
        return False
    if len(str_num) != length:
        return False
    digits = list(str_num)
    for i, (pr, pc) in enumerate(positions):
        if grid[pr][pc] is not None and grid[pr][pc] != int(digits[i]):
            return False
    return True

def generate_clue(result):
    max_operand = 99
    
    # Prioritize addition (a <= b)
    for a in range(1, result // 2 + 1):
        b = result - a
        if b <= max_operand:
            return f"{a} + {b} = {result}"
    
    # Multiplication
    for a in range(2, int(result**0.5) + 1):
        if result % a == 0:
            b = result // a
            if b <= max_operand:
                return f"{a} × {b} = {result}"
    
    # Subtraction
    for b in range(1, max_operand + 1):
        a = result + b
        return f"{a} - {b} = {result}"
    
    # Division (integer only)
    for b in range(2, max_operand + 1):
        a = result * b
        if a <= 999:  # keep numbers reasonable
            return f"{a} ÷ {b} = {result}"
    
    # Fallback addition
    return f"1 + {result - 1} = {result}"

clues = {}

start_time = time.time()

def backtrack(idx):
    if idx == len(entries):
        # Grid complete – generate clues
        for direction, num, r, c, length in entries:
            positions = get_positions(direction, r, c, length)
            result = int(''.join(str(grid[pr][pc]) for pr, pc in positions))
            clues[num] = (direction.capitalize(), generate_clue(result))
        return True
    
    direction, num, r, c, length = entries[idx]
    positions = get_positions(direction, r, c, length)
    min_val = 10**(length - 1) if length > 1 else 1
    max_val = 10**length - 1
    
    # Try values in order from smallest to largest (fast and consistent)
    for val in range(min_val, max_val + 1):
        if is_consistent(val, positions, length):
            place_number(val, positions, length)
            if backtrack(idx + 1):
                return True
            remove_number(positions)
    return False

# Run the generator
if backtrack(0):
    print(f"Puzzle generated successfully in {time.time() - start_time:.2f} seconds!\n")
    
    print("Answer Key (filled grid):")
    for row in grid:
        print(' '.join(str(cell) if cell is not None else '#' for cell in row))
    
    print("\nClues:")
    for num in sorted(clues):
        direction, clue = clues[num]
        print(f"{num} {direction}: {clue}")
else:
    print("Failed to generate a puzzle with this pattern (unlikely with this setup).")