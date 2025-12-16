# Cross Math - Puzzle Generation

## Overview

Puzzle generation is critical for Cross Math. The generator must create puzzles that are:
- **Solvable** - Exactly one solution exists
- **Fair** - Solvable through logic, not guessing
- **Varied** - Each puzzle feels fresh
- **Appropriate** - Matches the stated difficulty

---

## Crossword Structure

Unlike a dense NxN grid, Cross Math puzzles consist of **equation strips** that intersect:

```
Strip 1 (horizontal): [3] [+] [?] [=] [7]
                            ↓
Strip 2 (vertical):        [?]
                           [×]
                           [2]
                           [=]
                           [8]
```

The `?` cell is shared—it must satisfy BOTH equations.

### Key Constraints

1. Each equation strip must evaluate to its result
2. Intersection cells must satisfy all crossing equations
3. The number pool contains exactly the numbers needed to complete the puzzle

---

## Generation Strategy

### Approach: Build from Layout → Fill → Extract

```
1. Design the strip layout (topology)
2. Fill with valid numbers and operators
3. Remove numbers to create empty cells
4. Extract the number pool from removed values
5. Verify unique solution exists
```

---

## Generation Algorithm

### Step 1: Generate Strip Layout

Define where equation strips will be placed:

```typescript
interface StripLayout {
  strips: StripDefinition[];
  intersections: Intersection[];
}

interface StripDefinition {
  id: string;
  direction: 'horizontal' | 'vertical';
  length: number;            // Number of number cells (2 or 3)
  startRow: number;
  startCol: number;
}

interface Intersection {
  stripA: string;
  stripB: string;
  cellRow: number;
  cellCol: number;
}

function generateLayout(difficulty: Difficulty): StripLayout {
  const config = difficultyConfig[difficulty];

  // Place horizontal strips first
  const horizontals = placeHorizontalStrips(config.stripCount / 2);

  // Place vertical strips to create intersections
  const verticals = placeVerticalStrips(horizontals, config.intersectionCount);

  // Identify intersection points
  const intersections = findIntersections(horizontals, verticals);

  return { strips: [...horizontals, ...verticals], intersections };
}
```

### Step 2: Fill with Valid Solution

```typescript
function fillSolution(layout: StripLayout, config: DifficultyConfig): FilledPuzzle {
  const { operators, numberRange } = config;

  // For each strip, we need: numbers and operators that produce a valid result
  // Intersections constrain which numbers can be used

  // Strategy: Fill non-intersection cells first, then solve for intersections
  for (const strip of layout.strips) {
    if (!hasIntersection(strip)) {
      fillIndependentStrip(strip, operators, numberRange);
    }
  }

  // Now fill intersection cells with constraint propagation
  for (const intersection of layout.intersections) {
    const value = findValidIntersectionValue(intersection, operators, numberRange);
    if (value === null) {
      // Backtrack and try different values
      return backtrackAndRetry(layout, config);
    }
    setCellValue(intersection.cellRow, intersection.cellCol, value);
  }

  // Calculate results for each strip
  for (const strip of layout.strips) {
    strip.result = evaluateStrip(strip);
  }

  return filledPuzzle;
}
```

### Step 3: Create Puzzle by Removing Numbers

```typescript
function createPuzzle(filled: FilledPuzzle, difficulty: Difficulty): Puzzle {
  const removableCount = calculateRemovableCount(filled, difficulty);
  const removed: number[] = [];

  // Prioritize removing non-intersection cells first (easier puzzles)
  // For harder puzzles, can remove intersection cells too

  const candidates = getCellsByRemovalPriority(filled, difficulty);

  for (const cell of candidates) {
    if (removed.length >= removableCount) break;

    // Temporarily remove
    const value = removeCellValue(filled, cell);

    // Check if puzzle still has unique solution
    if (hasUniqueSolution(filled)) {
      removed.push(value);
    } else {
      // Restore - this cell can't be removed
      restoreCellValue(filled, cell, value);
    }
  }

  return {
    ...filled,
    numberPool: removed,
    emptyCells: getEmptyCellPositions(filled)
  };
}
```

### Step 4: Verify Solvability

```typescript
function hasUniqueSolution(puzzle: Puzzle): boolean {
  const solutions = findAllSolutions(puzzle, { maxSolutions: 2 });
  return solutions.length === 1;
}

function isLogicallySolvable(puzzle: Puzzle): boolean {
  const solver = new LogicSolver(puzzle);

  while (!solver.isComplete()) {
    const progress = solver.applyLogicStep();
    if (!progress) {
      return false;  // Requires guessing
    }
  }

  return true;
}
```

---

## Logic Solving Techniques

### Technique 1: Forced Values (Single Equation)

If an equation has only one empty cell, calculate the required value:

```
[ 3 ] [+] [ ? ] [=] [ 7 ]

? must be 4
```

### Technique 2: Pool Elimination

If a number in the pool can only fit in one cell:

```
Pool: [4, 9]
Cell A needs: even number → 4
Cell B needs: must be 9 (only option left)
```

### Technique 3: Cross-Constraint (Intersections)

For intersection cells, find values that satisfy both equations:

```
Horizontal: [ ? ] [+] [3] [=] [8]  → ? ∈ {5}
Vertical:   [ ? ] [×] [2] [=] [10] → ? ∈ {5}

Both agree: ? = 5
```

### Technique 4: Constraint Propagation

When a value is placed, update possible values for related cells:

```typescript
function propagateConstraints(puzzle: Puzzle, placedCell: Cell): void {
  // Find all equations containing this cell
  const equations = getEquationsForCell(placedCell);

  for (const eq of equations) {
    // Recalculate possible values for other empty cells in this equation
    for (const cell of eq.emptyCells) {
      cell.possibleValues = calculatePossibleValues(cell, eq, puzzle.pool);
    }
  }
}
```

---

## Difficulty Calibration

### Metrics That Affect Difficulty

| Factor | Easy | Medium | Hard | Expert |
|--------|------|--------|------|--------|
| Strip count | 4-6 | 6-10 | 8-12 | 10-16 |
| Intersections | 2-4 | 4-8 | 6-12 | 10+ |
| Operators | +, − | +, −, × | +, −, ×, ÷ | All |
| Number range | 1-20 | 1-50 | 1-100 | 1-100+ |
| Empty cells | 30-40% | 40-55% | 55-70% | 70-85% |
| Given cells | 50-70% | 30-50% | 20-40% | 5-20% |
| Forced moves | Many | Some | Few | Minimal |

### Difficulty Score Calculation

```typescript
function calculateDifficultyScore(puzzle: Puzzle): number {
  let score = 0;

  // More intersections = harder
  score += puzzle.intersections.length * 10;

  // More empty cells = harder
  score += (puzzle.emptyCells.length / puzzle.totalCells) * 50;

  // Division and multiplication = harder
  if (puzzle.hasOperator('÷')) score += 20;
  if (puzzle.hasOperator('×')) score += 10;

  // Larger numbers = harder
  score += (puzzle.maxNumber / 20) * 15;

  // Empty intersection cells = much harder
  score += puzzle.emptyIntersections.length * 25;

  return score;
}

function scoreToDifficulty(score: number): Difficulty {
  if (score < 30) return 'easy';
  if (score < 60) return 'medium';
  if (score < 90) return 'hard';
  return 'expert';
}
```

---

## Number Pool Generation

The pool is extracted from the removed numbers:

```typescript
function generatePool(puzzle: Puzzle): number[] {
  const pool: number[] = [];

  for (const cell of puzzle.emptyCells) {
    pool.push(puzzle.solution[cellKey(cell.row, cell.col)]);
  }

  // Shuffle to avoid giving away positions
  return shuffle(pool);
}
```

### Pool Properties

- **Exact count**: Pool has exactly the numbers needed (no extras, no shortage)
- **May have duplicates**: Same number can appear multiple times
- **Shuffled**: Order doesn't hint at solution

---

## Puzzle File Format

```json
{
  "id": "medium-042",
  "version": 1,
  "difficulty": "medium",

  "dimensions": {
    "width": 12,
    "height": 10
  },

  "equations": [
    {
      "id": "h1",
      "direction": "horizontal",
      "cells": [
        { "row": 0, "col": 0, "type": "number", "value": 3 },
        { "row": 0, "col": 1, "type": "operator", "value": "+" },
        { "row": 0, "col": 2, "type": "number", "value": null },
        { "row": 0, "col": 3, "type": "equals" },
        { "row": 0, "col": 4, "type": "result", "value": 14 }
      ],
      "result": 14
    },
    {
      "id": "v1",
      "direction": "vertical",
      "cells": [
        { "row": 0, "col": 2, "type": "number", "value": null },
        { "row": 1, "col": 2, "type": "operator", "value": "+" },
        { "row": 2, "col": 2, "type": "number", "value": 1 },
        { "row": 3, "col": 2, "type": "equals" },
        { "row": 4, "col": 2, "type": "result", "value": 12 }
      ],
      "result": 12
    }
  ],

  "givenCells": [
    { "row": 0, "col": 0, "value": 3 },
    { "row": 2, "col": 2, "value": 1 }
  ],

  "numberPool": [11, 4, 7, 9, 3, 15, 2, 8, 6],

  "solution": {
    "0,2": 11,
    "2,0": 4
  },

  "metadata": {
    "author": "generator-v2",
    "createdAt": "2024-01-15T10:30:00Z",
    "stage": 42
  }
}
```

---

## Validation Pipeline

```typescript
async function validateGeneratedPuzzle(puzzle: Puzzle): Promise<ValidationResult> {
  const checks = await Promise.all([
    checkUniqueSolution(puzzle),
    checkLogicallySolvable(puzzle),
    checkDifficultyMatch(puzzle),
    checkNoFrustratingPatterns(puzzle),
    checkPoolMatchesSolution(puzzle),
    checkAllEquationsValid(puzzle)
  ]);

  return {
    isValid: checks.every(c => c.passed),
    errors: checks.filter(c => !c.passed).map(c => c.error)
  };
}
```

### Frustrating Patterns to Avoid

1. **Dead ends** - Paths that seem right but fail late
2. **Excessive backtracking** - More than 2 wrong turns needed
3. **Isolated cells** - Empty cells with no constraining filled neighbors
4. **Pool confusion** - Too many similar numbers making random guessing tempting

---

## Pre-Generated vs Runtime Generation

### Pre-Generated (Recommended for Launch)

**Pros:**
- Guaranteed quality
- Human-curated difficulty curve
- No generation bugs in production
- Faster load times

**Cons:**
- Limited content
- Requires content updates

### Runtime Generation

**Pros:**
- Infinite puzzles
- Always fresh

**Cons:**
- Quality variance
- Potential generation failures
- Slower startup

### Hybrid Approach (Recommended)

1. **Levels 1-100**: Pre-generated, curated
2. **Daily puzzle**: Pre-generated, rotated from pool
3. **Practice mode**: Runtime generated
4. **Expert mode**: Runtime generated with stricter validation

---

## Testing Puzzle Quality

### Automated Tests

```typescript
describe('Puzzle Quality', () => {
  test('has unique solution', () => {
    const solutions = findAllSolutions(puzzle, { maxSolutions: 2 });
    expect(solutions.length).toBe(1);
  });

  test('solvable without guessing', () => {
    const result = solveWithLogicOnly(puzzle);
    expect(result.success).toBe(true);
    expect(result.guessesRequired).toBe(0);
  });

  test('pool matches solution', () => {
    const solutionNumbers = Object.values(puzzle.solution);
    expect(sortNumbers(puzzle.numberPool)).toEqual(sortNumbers(solutionNumbers));
  });

  test('all equations valid when solved', () => {
    const validation = validateCompletedPuzzle(puzzle, puzzle.solution);
    expect(validation.allEquationsCorrect).toBe(true);
  });
});
```

### Human Playtesting

Before launch, each difficulty tier needs:
- 5+ playtesters per difficulty level
- Solve time tracking
- Frustration points noted
- Difficulty perception survey

---

## Performance Targets

| Operation | Target Time |
|-----------|-------------|
| Generate easy puzzle | < 100ms |
| Generate medium puzzle | < 300ms |
| Generate hard puzzle | < 1000ms |
| Validate solution | < 10ms |
| Check unique solvability | < 200ms |

### Optimization Strategies

1. **Early pruning** - Reject invalid configurations quickly
2. **Constraint propagation** - Reduce search space
3. **Caching** - Store valid equation combinations
4. **Web Workers** - Generate in background thread

---

## Example: Medium Puzzle Layout

```
        0   1   2   3   4   5   6   7   8   9
      ┌───────────────────────────────────────┐
   0  │ 3 │ + │ ? │ = │14 │   │ 5 │ + │10 │ = │ ?
      ├───┤   ├───┤   │   │   │   │   │   │   │
   1  │ + │   │ + │   │   │   │   │   │ + │   │
      ├───┤   ├───┤   │   │   │   │   ├───┤   │
   2  │ 1 │   │ ? │   │   │   │   │   │ ? │   │
      ├───┤   ├───┤   │   │   │   │   ├───┤   │
   3  │ = │   │ = │   │   │   │   │   │ = │   │
      ├───┤   ├───┤   │   │   │   │   ├───┤   │
   4  │ ? │ × │ 4 │ = │ ? │   │   │   │ ? │ × │ ? │ = │45
      └───────────────────────────────────────┘

Equations:
- H1: 3 + ? = 14 (row 0)
- V1: 3 + 1 = ? (col 0)
- V2: ? + ? = ? (col 2, intersects H1 and H2)
- H2: ? × 4 = ? (row 4)
- H3: 5 + 10 = ? (row 0, right side)
- V3: 10 + ? = ? (col 8)
- H4: ? × ? = 45 (row 4, right side)

Intersections:
- (0,2): H1 ∩ V2
- (4,0): V1 ∩ H2
- (4,2): V2 ∩ H2
- (0,8): H3 ∩ V3
- (4,8): V3 ∩ H4
```

This layout creates the characteristic "crossword" pattern where equation strips intersect.
