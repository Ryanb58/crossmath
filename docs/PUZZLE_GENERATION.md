# Cross Math - Puzzle Generation

## Overview

Puzzle generation is critical for Cross Math. The generator must create puzzles that are:
- **Solvable** - Exactly one solution exists
- **Fair** - Solvable through logic, not guessing
- **Varied** - Each puzzle feels fresh
- **Appropriate** - Matches the stated difficulty

---

## Generation Strategy

### Approach: Backward Generation

Instead of generating a puzzle and hoping it's solvable, we work backward:

1. **Start with a valid solution**
2. **Remove values strategically**
3. **Verify solvability with logic**
4. **Adjust until difficulty target is met**

This guarantees every puzzle has at least one solution.

---

## Generation Algorithm

### Step 1: Generate Valid Grid

```typescript
function generateSolvedGrid(config: PuzzleConfig): Grid {
  const { size, operators, numberRange, evaluationMode } = config;

  // 1. Place numbers randomly in all number cells
  // 2. Calculate what operators would make each equation valid
  // 3. If no valid operator exists, backtrack and try new numbers
  // 4. Repeat until grid is fully valid

  return solvedGrid;
}
```

### Step 2: Remove Values

```typescript
function createPuzzle(solvedGrid: Grid, difficulty: Difficulty): Puzzle {
  const puzzle = clone(solvedGrid);
  const cellsToRemove = calculateRemovalCount(difficulty);

  // Strategic removal based on difficulty
  while (removedCount < cellsToRemove) {
    const candidate = selectRemovalCandidate(puzzle, difficulty);

    // Temporarily remove
    puzzle.clear(candidate);

    // Check if still uniquely solvable
    if (hasUniqueSolution(puzzle)) {
      removedCount++;
    } else {
      // Restore and try different cell
      puzzle.restore(candidate);
    }
  }

  return puzzle;
}
```

### Step 3: Verify Logic Solvability

```typescript
function isLogicallySolvable(puzzle: Puzzle): boolean {
  // Attempt to solve using only logical deduction
  // No guessing or backtracking allowed

  const solver = new LogicSolver(puzzle);

  while (!solver.isComplete()) {
    const progress = solver.applyLogicStep();

    if (!progress) {
      // Stuck - requires guessing
      return false;
    }
  }

  return true;
}
```

---

## Logic Solving Techniques

### Technique 1: Forced Values

If a cell has only one possible value that satisfies all constraints, it's forced.

```
[ ? ] [+] [ 3 ] [=] [ 7 ]

? can only be 4
```

### Technique 2: Elimination by Row

If a value is impossible in all but one cell of a row, place it there.

```
Available: [2, 4, 6]
Row needs sum of 10

[ ? ] [+] [ ? ] [=] [10]

If first cell can't be 6 (column constraint), and 4+6=10 or 2+8=10...
Process of elimination applies.
```

### Technique 3: Cross-Constraint

A cell's value must satisfy both its row and column equation.

```
Row: [ ? ] + 3 = 8   →  ? = 5
Col: [ ? ] × 2 = 10  →  ? = 5 ✓

Both agree, so ? = 5
```

### Technique 4: Operator Deduction

When numbers are placed but operator is unknown:

```
[ 6 ] [?] [ 2 ] [=] [ 3 ]

6 + 2 = 8 ✗
6 - 2 = 4 ✗
6 × 2 = 12 ✗
6 ÷ 2 = 3 ✓

Operator must be ÷
```

---

## Difficulty Calibration

### Metrics That Affect Difficulty

| Factor | Easy | Medium | Hard | Expert |
|--------|------|--------|------|--------|
| Grid size | 3×3 | 3×3, 4×4 | 4×4, 5×5 | 5×5+ |
| Empty cells | 30-40% | 40-55% | 55-70% | 70-85% |
| Operators | +, − | +, −, × | +, −, ×, ÷ | All |
| Number range | 1-9 | 1-12 | 1-15 | Varied |
| Forced moves | Many | Some | Few | Minimal |
| Look-ahead depth | 1 | 1-2 | 2-3 | 3+ |

### Look-Ahead Depth

- **Depth 1**: Solution visible from current state
- **Depth 2**: Need to consider one future move
- **Depth 3+**: Requires planning chain of moves

```typescript
function calculateLookAhead(puzzle: Puzzle): number {
  let depth = 0;
  const solver = new LogicSolver(puzzle);

  while (!solver.isComplete()) {
    const technique = solver.getRequiredTechnique();
    depth = Math.max(depth, technique.depth);
    solver.applyStep();
  }

  return depth;
}
```

---

## Number Pools

### Pool Types

**Reusable Pool** (Easier)
```typescript
{
  type: 'reusable',
  numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9]
  // Each number can be used unlimited times
}
```

**Limited Pool** (Harder)
```typescript
{
  type: 'limited',
  numbers: [
    { value: 1, count: 2 },
    { value: 2, count: 1 },
    { value: 3, count: 2 },
    // ...
  ]
}
```

**Exact Pool** (Hardest)
```typescript
{
  type: 'exact',
  numbers: [1, 2, 2, 3, 4, 5, 6]
  // Must use exactly these numbers, no more, no less
}
```

---

## Operator Constraints

### Unlimited Operators
Any operator can be used anywhere. Easier.

### Limited Operators
```typescript
{
  '+': 3,  // Can use + three times
  '-': 2,  // Can use - twice
  '×': 1,  // Can use × once
  '÷': 0   // Cannot use ÷
}
```

### Pre-placed Operators
Some operators fixed in the puzzle. Creates different solving experience.

---

## Puzzle Validation

Before a puzzle is accepted:

```typescript
function validatePuzzle(puzzle: Puzzle): ValidationResult {
  const checks = [
    checkUniqueSolution(puzzle),
    checkLogicallySolvable(puzzle),
    checkDifficultyMatch(puzzle),
    checkNoFrustratingPatterns(puzzle),
    checkBalancedConstraints(puzzle)
  ];

  return combineResults(checks);
}
```

### Frustrating Patterns to Avoid

1. **Dead ends** - Paths that seem right but fail late
2. **Excessive backtracking** - More than 2 wrong turns needed
3. **Unclued cells** - Cells with no constraining equations filled
4. **Number clustering** - All hard deductions in one area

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
2. **Daily puzzle**: Pre-generated, rotated
3. **Practice mode**: Runtime generated
4. **Expert mode**: Runtime generated with stricter validation

---

## Puzzle File Format

```json
{
  "id": "easy-001",
  "version": 1,
  "difficulty": "easy",
  "size": 3,
  "evaluationMode": "left-to-right",

  "grid": {
    "cells": [
      { "row": 0, "col": 0, "type": "number", "value": null },
      { "row": 0, "col": 1, "type": "operator", "value": "+" },
      { "row": 0, "col": 2, "type": "number", "value": 3 },
      ...
    ],
    "rowResults": [7, 5, 9],
    "colResults": [6, 8, 4]
  },

  "solution": {
    "cells": [
      { "row": 0, "col": 0, "value": 4 },
      ...
    ]
  },

  "constraints": {
    "numbers": {
      "type": "reusable",
      "available": [1, 2, 3, 4, 5, 6, 7, 8, 9]
    },
    "operators": {
      "type": "unlimited",
      "available": ["+", "-"]
    }
  },

  "metadata": {
    "author": "generator-v1",
    "createdAt": "2024-01-15T10:30:00Z",
    "par": 8,
    "tags": ["tutorial", "addition-focus"]
  }
}
```

---

## Testing Puzzle Quality

### Automated Tests

```typescript
describe('Puzzle Quality', () => {
  test('has unique solution', () => {
    const solutions = findAllSolutions(puzzle);
    expect(solutions.length).toBe(1);
  });

  test('solvable without guessing', () => {
    const result = solveWithLogicOnly(puzzle);
    expect(result.success).toBe(true);
    expect(result.guessesRequired).toBe(0);
  });

  test('matches difficulty rating', () => {
    const metrics = analyzeDifficulty(puzzle);
    expect(metrics.rating).toBe(puzzle.difficulty);
  });

  test('no frustrating patterns', () => {
    const analysis = analyzePlayability(puzzle);
    expect(analysis.deadEnds).toBe(0);
    expect(analysis.maxBacktrack).toBeLessThan(3);
  });
});
```

### Human Playtesting

Before launch, each difficulty tier needs:
- 5+ playtesters
- Solve time tracking
- Frustration points noted
- Difficulty perception survey

---

## Generation Performance

### Targets

| Operation | Target Time |
|-----------|-------------|
| Generate 3×3 easy | < 50ms |
| Generate 4×4 medium | < 200ms |
| Generate 5×5 hard | < 1000ms |
| Validate solution | < 10ms |
| Check solvability | < 100ms |

### Optimization Strategies

1. **Early pruning** - Reject invalid paths quickly
2. **Constraint propagation** - Reduce search space
3. **Caching** - Store partial results
4. **Web Workers** - Generate in background thread

---

## Edge Cases

### Handling Generation Failures

```typescript
async function generateWithRetry(config: PuzzleConfig): Promise<Puzzle> {
  const maxAttempts = 10;

  for (let i = 0; i < maxAttempts; i++) {
    try {
      const puzzle = await generate(config);
      if (await validate(puzzle)) {
        return puzzle;
      }
    } catch (e) {
      // Log and continue
    }
  }

  // Fall back to pre-generated puzzle
  return getRandomPreGenerated(config.difficulty);
}
```

### Impossible Configurations

Some configurations have no valid puzzles:
- Very small grids with division
- Exact number pools that don't work
- Conflicting constraints

Generator should detect and reject these early.
