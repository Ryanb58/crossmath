import { Puzzle, VisualCell, VisualGrid, cellKey, Operator } from '../types';

/**
 * Build a visual grid from a puzzle's equation strips
 */
export function buildVisualGrid(puzzle: Puzzle): VisualGrid {
  const cells = new Map<string, VisualCell>();
  const givenSet = new Set(puzzle.givenCells.map(g => cellKey(g.row, g.col)));

  for (const equation of puzzle.equations) {
    for (const cell of equation.cells) {
      const key = cellKey(cell.row, cell.col);

      if (cells.has(key)) {
        // Cell already exists (intersection) - add this equation to it
        const existing = cells.get(key)!;
        existing.equations.push(equation.id);
      } else {
        const isGiven = givenSet.has(key) ||
          (cell.type === 'number' && cell.value !== null && cell.value !== undefined);

        cells.set(key, {
          row: cell.row,
          col: cell.col,
          type: cell.type,
          value: cell.value ?? null,
          isGiven,
          isDropTarget: cell.type === 'number' && !isGiven,
          equations: [equation.id],
        });
      }
    }
  }

  // Update given values from givenCells array
  for (const given of puzzle.givenCells) {
    const key = cellKey(given.row, given.col);
    const cell = cells.get(key);
    if (cell) {
      cell.value = given.value;
      cell.isGiven = true;
      cell.isDropTarget = false;
    }
  }

  return {
    width: puzzle.width,
    height: puzzle.height,
    cells,
  };
}

/**
 * Check if a cell is at an intersection (belongs to multiple equations)
 */
export function isIntersection(cell: VisualCell): boolean {
  return cell.equations.length > 1;
}

/**
 * Get the display value for an operator based on settings
 */
export function getOperatorDisplay(op: Operator, divisionSign: '÷' | '/' | ':'): string {
  if (op === '÷') {
    return divisionSign;
  }
  return op;
}

/**
 * Get all empty number cells from the visual grid
 */
export function getEmptyCells(grid: VisualGrid): VisualCell[] {
  const empty: VisualCell[] = [];
  for (const cell of grid.cells.values()) {
    if (cell.type === 'number' && !cell.isGiven && cell.isDropTarget) {
      empty.push(cell);
    }
  }
  return empty;
}

/**
 * Count total number cells in the puzzle
 */
export function countNumberCells(grid: VisualGrid): number {
  let count = 0;
  for (const cell of grid.cells.values()) {
    if (cell.type === 'number') {
      count++;
    }
  }
  return count;
}
