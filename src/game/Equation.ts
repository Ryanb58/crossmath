import { EquationStrip, Operator, cellKey } from '../types';

/**
 * Apply an operator to two numbers
 */
export function applyOperator(a: number, op: Operator, b: number): number {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '×': return a * b;
    case '÷': return a / b;
  }
}

/**
 * Evaluate an equation strip with given placements
 * Returns null if equation is incomplete (has empty cells)
 */
export function evaluateEquation(
  equation: EquationStrip,
  placements: Map<string, number>,
  givenValues: Map<string, number>
): number | null {
  const numbers: number[] = [];
  const operators: Operator[] = [];

  for (const cell of equation.cells) {
    if (cell.type === 'number') {
      const key = cellKey(cell.row, cell.col);

      // Check for given value first
      if (givenValues.has(key)) {
        numbers.push(givenValues.get(key)!);
      }
      // Then check placements
      else if (placements.has(key)) {
        numbers.push(placements.get(key)!);
      }
      // Then check if cell has a pre-filled value
      else if (cell.value !== null && cell.value !== undefined && typeof cell.value === 'number') {
        numbers.push(cell.value);
      }
      // Cell is empty
      else {
        return null;
      }
    } else if (cell.type === 'operator') {
      operators.push(cell.value as Operator);
    }
  }

  // Evaluate left-to-right
  return evaluateLeftToRight(numbers, operators);
}

/**
 * Evaluate numbers and operators left-to-right (no precedence)
 */
function evaluateLeftToRight(numbers: number[], operators: Operator[]): number {
  if (numbers.length === 0) return 0;

  let result = numbers[0];
  for (let i = 0; i < operators.length; i++) {
    result = applyOperator(result, operators[i], numbers[i + 1]);
  }
  return result;
}

/**
 * Check if an equation is valid (evaluates to its expected result)
 */
export function isEquationValid(
  equation: EquationStrip,
  placements: Map<string, number>,
  givenValues: Map<string, number>
): boolean {
  const result = evaluateEquation(equation, placements, givenValues);
  if (result === null) return false;

  // Handle floating point comparison for division
  return Math.abs(result - equation.result) < 0.0001;
}

/**
 * Check if an equation is complete (all cells filled)
 */
export function isEquationComplete(
  equation: EquationStrip,
  placements: Map<string, number>,
  givenValues: Map<string, number>
): boolean {
  for (const cell of equation.cells) {
    if (cell.type === 'number') {
      const key = cellKey(cell.row, cell.col);
      const hasValue =
        givenValues.has(key) ||
        placements.has(key) ||
        (cell.value !== null && cell.value !== undefined);

      if (!hasValue) return false;
    }
  }
  return true;
}

/**
 * Get the expected result for an equation
 */
export function getExpectedResult(equation: EquationStrip): number {
  return equation.result;
}

/**
 * Calculate what value is needed for a single empty cell in an equation
 * Returns null if there are 0 or more than 1 empty cells
 */
export function calculateMissingValue(
  equation: EquationStrip,
  placements: Map<string, number>,
  givenValues: Map<string, number>
): { key: string; value: number } | null {
  const numbers: (number | null)[] = [];
  const operators: Operator[] = [];
  let emptyKey: string | null = null;
  let emptyIndex = -1;

  for (const cell of equation.cells) {
    if (cell.type === 'number') {
      const key = cellKey(cell.row, cell.col);

      if (givenValues.has(key)) {
        numbers.push(givenValues.get(key)!);
      } else if (placements.has(key)) {
        numbers.push(placements.get(key)!);
      } else if (cell.value !== null && cell.value !== undefined && typeof cell.value === 'number') {
        numbers.push(cell.value);
      } else {
        if (emptyKey !== null) {
          // More than one empty cell
          return null;
        }
        emptyKey = key;
        emptyIndex = numbers.length;
        numbers.push(null);
      }
    } else if (cell.type === 'operator') {
      operators.push(cell.value as Operator);
    }
  }

  if (emptyKey === null || emptyIndex === -1) {
    return null; // No empty cells
  }

  // Try to solve for the missing value
  // This is a simplified solver - works for simple cases
  const target = equation.result;

  // For 2-number equations: a op b = result
  if (numbers.length === 2 && operators.length === 1) {
    const op = operators[0];
    if (emptyIndex === 0) {
      // ? op b = result
      const b = numbers[1]!;
      const value = solveForFirst(op, b, target);
      if (value !== null) {
        return { key: emptyKey, value };
      }
    } else {
      // a op ? = result
      const a = numbers[0]!;
      const value = solveForSecond(a, op, target);
      if (value !== null) {
        return { key: emptyKey, value };
      }
    }
  }

  return null;
}

function solveForFirst(op: Operator, b: number, result: number): number | null {
  switch (op) {
    case '+': return result - b;
    case '-': return result + b;
    case '×': return b !== 0 ? result / b : null;
    case '÷': return result * b;
  }
}

function solveForSecond(a: number, op: Operator, result: number): number | null {
  switch (op) {
    case '+': return result - a;
    case '-': return a - result;
    case '×': return a !== 0 ? result / a : null;
    case '÷': return result !== 0 ? a / result : null;
  }
}
