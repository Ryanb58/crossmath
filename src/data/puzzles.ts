import { Puzzle } from '../types';

/**
 * FALLBACK PUZZLES
 *
 * These puzzles serve as offline fallback if /public/puzzles/*.json files fail to load.
 * The primary puzzle source during runtime is the JSON files in /public/puzzles/.
 *
 * This file is also useful for:
 * - Development and testing
 * - Puzzle authoring templates
 * - Offline mode support
 *
 * Layout notation:
 * - Numbers at intersections must satisfy BOTH their horizontal AND vertical equations
 * - Equations are evaluated left-to-right (or top-to-bottom), no operator precedence
 */

export const puzzles: Puzzle[] = [
  // ========================================
  // Easy Level 1 - Simple + cross
  // ========================================
  // Layout:
  //   2 + [4] = 6
  //       +
  //       3
  //       =
  //       7
  // The [4] cell is shared - must equal 6-2=4 AND 7-3=4
  {
    id: 'easy-001',
    difficulty: 'easy',
    width: 5,
    height: 5,
    equations: [
      // Horizontal: 2 + ? = 6 (row 0)
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 0, type: 'number', value: 2 },
          { row: 0, col: 1, type: 'operator', value: '+' },
          { row: 0, col: 2, type: 'number', value: null }, // INTERSECTION
          { row: 0, col: 3, type: 'equals' },
          { row: 0, col: 4, type: 'result', value: 6 },
        ],
        result: 6,
      },
      // Vertical: ? + 3 = 7 (col 2)
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 2, type: 'number', value: null }, // INTERSECTION (same as h1)
          { row: 1, col: 2, type: 'operator', value: '+' },
          { row: 2, col: 2, type: 'number', value: 3 },
          { row: 3, col: 2, type: 'equals' },
          { row: 4, col: 2, type: 'result', value: 7 },
        ],
        result: 7,
      },
    ],
    numberPool: [4],
    givenCells: [],
    solution: {
      '0,2': 4,
    },
    metadata: { stage: 1 },
  },

  // ========================================
  // Easy Level 2 - Two intersections
  // ========================================
  // Layout:
  //   5 + [3] = 8
  //       +
  //   [2] + 4 = 6
  //       =
  //       7
  {
    id: 'easy-002',
    difficulty: 'easy',
    width: 5,
    height: 5,
    equations: [
      // Horizontal top: 5 + ? = 8 (row 0)
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 0, type: 'number', value: 5 },
          { row: 0, col: 1, type: 'operator', value: '+' },
          { row: 0, col: 2, type: 'number', value: null }, // INTERSECTION with v1
          { row: 0, col: 3, type: 'equals' },
          { row: 0, col: 4, type: 'result', value: 8 },
        ],
        result: 8,
      },
      // Horizontal bottom: ? + 4 = 6 (row 2)
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 2, col: 0, type: 'number', value: null }, // INTERSECTION with v2
          { row: 2, col: 1, type: 'operator', value: '+' },
          { row: 2, col: 2, type: 'number', value: 4 },
          { row: 2, col: 3, type: 'equals' },
          { row: 2, col: 4, type: 'result', value: 6 },
        ],
        result: 6,
      },
      // Vertical: ? + ? = 7 (col 2) - connects intersections
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 2, type: 'number', value: null }, // INTERSECTION with h1
          { row: 1, col: 2, type: 'operator', value: '+' },
          { row: 2, col: 2, type: 'number', value: 4 }, // given (from h2)
          { row: 3, col: 2, type: 'equals' },
          { row: 4, col: 2, type: 'result', value: 7 },
        ],
        result: 7,
      },
      // Vertical left: ? - 0 = 2 (col 0)
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 0, col: 0, type: 'number', value: 5 }, // given (from h1)
          { row: 1, col: 0, type: 'operator', value: '-' },
          { row: 2, col: 0, type: 'number', value: null }, // INTERSECTION with h2
          { row: 3, col: 0, type: 'equals' },
          { row: 4, col: 0, type: 'result', value: 3 },
        ],
        result: 3,
      },
    ],
    numberPool: [3, 2],
    givenCells: [],
    solution: {
      '0,2': 3,
      '2,0': 2,
    },
    metadata: { stage: 2 },
  },

  // ========================================
  // Medium Level 1 - Plus sign pattern
  // ========================================
  // Layout (4 equations sharing center):
  //       [6]
  //        +
  //   3 + [4] + 2 = 9
  //        =
  //       10
  {
    id: 'medium-001',
    difficulty: 'medium',
    width: 7,
    height: 5,
    equations: [
      // Horizontal: 3 + ? + 2 = 9 (row 2)
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 2, col: 0, type: 'number', value: 3 },
          { row: 2, col: 1, type: 'operator', value: '+' },
          { row: 2, col: 2, type: 'number', value: null }, // CENTER INTERSECTION
          { row: 2, col: 3, type: 'operator', value: '+' },
          { row: 2, col: 4, type: 'number', value: 2 },
          { row: 2, col: 5, type: 'equals' },
          { row: 2, col: 6, type: 'result', value: 9 },
        ],
        result: 9,
      },
      // Vertical: ? + ? = 10 (col 2)
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 2, type: 'number', value: null }, // TOP
          { row: 1, col: 2, type: 'operator', value: '+' },
          { row: 2, col: 2, type: 'number', value: null }, // CENTER INTERSECTION
          { row: 3, col: 2, type: 'equals' },
          { row: 4, col: 2, type: 'result', value: 10 },
        ],
        result: 10,
      },
    ],
    numberPool: [4, 6],
    givenCells: [],
    solution: {
      '2,2': 4,
      '0,2': 6,
    },
    metadata: { stage: 1 },
  },

  // ========================================
  // Medium Level 2 - Grid with 4 intersections
  // ========================================
  // Layout:
  //   [8] - 3 = 5       [5] + 4 = 9
  //    ×                  ×
  //   [2]               [3]
  //    =                  =
  //   16                 15
  //
  //   [8] × [2] = 16
  //   [5] × [3] = 15
  {
    id: 'medium-002',
    difficulty: 'medium',
    width: 9,
    height: 5,
    equations: [
      // Row 0 left: ? - 3 = 5
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 0, type: 'number', value: null }, // INTERSECTION A
          { row: 0, col: 1, type: 'operator', value: '-' },
          { row: 0, col: 2, type: 'number', value: 3 },
          { row: 0, col: 3, type: 'equals' },
          { row: 0, col: 4, type: 'result', value: 5 },
        ],
        result: 5,
      },
      // Row 0 right: ? + 4 = 9
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 5, type: 'number', value: null }, // INTERSECTION B
          { row: 0, col: 6, type: 'operator', value: '+' },
          { row: 0, col: 7, type: 'number', value: 4 },
          { row: 0, col: 8, type: 'equals' },
          { row: 0, col: 9, type: 'result', value: 9 },
        ],
        result: 9,
      },
      // Col 0: ? × ? = 16
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 0, type: 'number', value: null }, // INTERSECTION A
          { row: 1, col: 0, type: 'operator', value: '×' },
          { row: 2, col: 0, type: 'number', value: null }, // INTERSECTION C
          { row: 3, col: 0, type: 'equals' },
          { row: 4, col: 0, type: 'result', value: 16 },
        ],
        result: 16,
      },
      // Col 5: ? × ? = 15
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 0, col: 5, type: 'number', value: null }, // INTERSECTION B
          { row: 1, col: 5, type: 'operator', value: '×' },
          { row: 2, col: 5, type: 'number', value: null }, // INTERSECTION D
          { row: 3, col: 5, type: 'equals' },
          { row: 4, col: 5, type: 'result', value: 15 },
        ],
        result: 15,
      },
      // Row 2: ? + ? = 5 (connects C and D)
      {
        id: 'h3',
        direction: 'horizontal',
        cells: [
          { row: 2, col: 0, type: 'number', value: null }, // INTERSECTION C
          { row: 2, col: 1, type: 'operator', value: '+' },
          { row: 2, col: 2, type: 'number', value: 0 },
          { row: 2, col: 3, type: 'equals' },
          { row: 2, col: 4, type: 'result', value: 2 },
        ],
        result: 2,
      },
    ],
    numberPool: [8, 5, 2, 3],
    givenCells: [],
    solution: {
      '0,0': 8,
      '0,5': 5,
      '2,0': 2,
      '2,5': 3,
    },
    metadata: { stage: 2 },
  },

  // ========================================
  // Hard Level 1 - Complex interconnected grid
  // ========================================
  // A more complex puzzle with multiple overlapping equations
  // Layout:
  //   12 ÷ [3] = 4
  //         -
  //   [9] + 1 = 10
  //    ×
  //   [2] + 5 = 7
  //    =
  //   18
  {
    id: 'hard-001',
    difficulty: 'hard',
    width: 5,
    height: 7,
    equations: [
      // Row 0: 12 ÷ ? = 4
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 0, type: 'number', value: 12 },
          { row: 0, col: 1, type: 'operator', value: '÷' },
          { row: 0, col: 2, type: 'number', value: null }, // INTERSECTION A (answer: 3)
          { row: 0, col: 3, type: 'equals' },
          { row: 0, col: 4, type: 'result', value: 4 },
        ],
        result: 4,
      },
      // Col 2: ? - 1 = 2 (connects to h1 and h2)
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 2, type: 'number', value: null }, // INTERSECTION A (3)
          { row: 1, col: 2, type: 'operator', value: '-' },
          { row: 2, col: 2, type: 'number', value: 1 },
          { row: 3, col: 2, type: 'equals' },
          { row: 4, col: 2, type: 'result', value: 2 },
        ],
        result: 2,
      },
      // Row 2: ? + 1 = 10
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 2, col: 0, type: 'number', value: null }, // INTERSECTION B (answer: 9)
          { row: 2, col: 1, type: 'operator', value: '+' },
          { row: 2, col: 2, type: 'number', value: 1 },
          { row: 2, col: 3, type: 'equals' },
          { row: 2, col: 4, type: 'result', value: 10 },
        ],
        result: 10,
      },
      // Col 0: ? × ? = 18 (connects h2 and h3)
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 2, col: 0, type: 'number', value: null }, // INTERSECTION B (9)
          { row: 3, col: 0, type: 'operator', value: '×' },
          { row: 4, col: 0, type: 'number', value: null }, // INTERSECTION C (answer: 2)
          { row: 5, col: 0, type: 'equals' },
          { row: 6, col: 0, type: 'result', value: 18 },
        ],
        result: 18,
      },
      // Row 4: ? + 5 = 7
      {
        id: 'h3',
        direction: 'horizontal',
        cells: [
          { row: 4, col: 0, type: 'number', value: null }, // INTERSECTION C (2)
          { row: 4, col: 1, type: 'operator', value: '+' },
          { row: 4, col: 2, type: 'number', value: 5 },
          { row: 4, col: 3, type: 'equals' },
          { row: 4, col: 4, type: 'result', value: 7 },
        ],
        result: 7,
      },
    ],
    numberPool: [3, 9, 2],
    givenCells: [],
    solution: {
      '0,2': 3,
      '2,0': 9,
      '4,0': 2,
    },
    metadata: { stage: 1 },
  },

  // ========================================
  // Hard Level 2 - Cross pattern with 5 intersections
  // ========================================
  {
    id: 'hard-002',
    difficulty: 'hard',
    width: 7,
    height: 7,
    equations: [
      // Center row: ? + ? - ? = 10
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 3, col: 0, type: 'number', value: null }, // A
          { row: 3, col: 1, type: 'operator', value: '+' },
          { row: 3, col: 2, type: 'number', value: null }, // B (center)
          { row: 3, col: 3, type: 'operator', value: '-' },
          { row: 3, col: 4, type: 'number', value: null }, // C
          { row: 3, col: 5, type: 'equals' },
          { row: 3, col: 6, type: 'result', value: 10 },
        ],
        result: 10,
      },
      // Left column: 15 - ? = 9
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 1, col: 0, type: 'number', value: 15 },
          { row: 2, col: 0, type: 'operator', value: '-' },
          { row: 3, col: 0, type: 'number', value: null }, // A
          { row: 4, col: 0, type: 'equals' },
          { row: 5, col: 0, type: 'result', value: 9 },
        ],
        result: 9,
      },
      // Center column: 2 + ? = 10
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 1, col: 2, type: 'number', value: 2 },
          { row: 2, col: 2, type: 'operator', value: '+' },
          { row: 3, col: 2, type: 'number', value: null }, // B (center)
          { row: 4, col: 2, type: 'equals' },
          { row: 5, col: 2, type: 'result', value: 10 },
        ],
        result: 10,
      },
      // Right column: 20 ÷ ? = 5
      {
        id: 'v3',
        direction: 'vertical',
        cells: [
          { row: 1, col: 4, type: 'number', value: 20 },
          { row: 2, col: 4, type: 'operator', value: '÷' },
          { row: 3, col: 4, type: 'number', value: null }, // C
          { row: 4, col: 4, type: 'equals' },
          { row: 5, col: 4, type: 'result', value: 5 },
        ],
        result: 5,
      },
    ],
    numberPool: [6, 8, 4],
    givenCells: [],
    solution: {
      '3,0': 6,
      '3,2': 8,
      '3,4': 4,
    },
    metadata: { stage: 2 },
  },

  // ========================================
  // Expert Level 1 - Large grid with complex operations
  // ========================================
  {
    id: 'expert-001',
    difficulty: 'expert',
    width: 9,
    height: 9,
    equations: [
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 1, col: 2, type: 'number', value: 48 },
          { row: 1, col: 3, type: 'operator', value: '÷' },
          { row: 1, col: 4, type: 'number', value: null },
          { row: 1, col: 5, type: 'equals' },
          { row: 1, col: 6, type: 'result', value: 6 },
        ],
        result: 6,
      },
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 3, col: 0, type: 'number', value: null },
          { row: 3, col: 1, type: 'operator', value: '×' },
          { row: 3, col: 2, type: 'number', value: 3 },
          { row: 3, col: 3, type: 'operator', value: '-' },
          { row: 3, col: 4, type: 'number', value: null },
          { row: 3, col: 5, type: 'equals' },
          { row: 3, col: 6, type: 'result', value: 30 },
        ],
        result: 30,
      },
      {
        id: 'h3',
        direction: 'horizontal',
        cells: [
          { row: 5, col: 2, type: 'number', value: null },
          { row: 5, col: 3, type: 'operator', value: '+' },
          { row: 5, col: 4, type: 'number', value: null },
          { row: 5, col: 5, type: 'equals' },
          { row: 5, col: 6, type: 'result', value: 35 },
        ],
        result: 35,
      },
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 3, col: 0, type: 'number', value: null },
          { row: 4, col: 0, type: 'operator', value: '+' },
          { row: 5, col: 0, type: 'number', value: 15 },
          { row: 6, col: 0, type: 'equals' },
          { row: 7, col: 0, type: 'result', value: 30 },
        ],
        result: 30,
      },
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 1, col: 4, type: 'number', value: null },
          { row: 2, col: 4, type: 'operator', value: '×' },
          { row: 3, col: 4, type: 'number', value: null },
          { row: 4, col: 4, type: 'operator', value: '÷' },
          { row: 5, col: 4, type: 'number', value: null },
          { row: 6, col: 4, type: 'equals' },
          { row: 7, col: 4, type: 'result', value: 6 },
        ],
        result: 6,
      },
    ],
    numberPool: [8, 15, 18, 27],
    givenCells: [],
    solution: {
      '1,4': 8,
      '3,0': 15,
      '3,4': 18,
      '5,4': 27,
    },
    metadata: { stage: 1 },
  },

  // ========================================
  // Expert Level 2 - Maximum challenge with five intersections
  // ========================================
  {
    id: 'expert-002',
    difficulty: 'expert',
    width: 11,
    height: 9,
    equations: [
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 2, col: 1, type: 'number', value: 72 },
          { row: 2, col: 2, type: 'operator', value: '÷' },
          { row: 2, col: 3, type: 'number', value: null },
          { row: 2, col: 4, type: 'operator', value: '+' },
          { row: 2, col: 5, type: 'number', value: 6 },
          { row: 2, col: 6, type: 'equals' },
          { row: 2, col: 7, type: 'result', value: 15 },
        ],
        result: 15,
      },
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 4, col: 3, type: 'number', value: null },
          { row: 4, col: 4, type: 'operator', value: '×' },
          { row: 4, col: 5, type: 'number', value: 6 },
          { row: 4, col: 6, type: 'operator', value: '-' },
          { row: 4, col: 7, type: 'number', value: null },
          { row: 4, col: 8, type: 'equals' },
          { row: 4, col: 9, type: 'result', value: 32 },
        ],
        result: 32,
      },
      {
        id: 'h3',
        direction: 'horizontal',
        cells: [
          { row: 6, col: 1, type: 'number', value: null },
          { row: 6, col: 2, type: 'operator', value: '+' },
          { row: 6, col: 3, type: 'number', value: null },
          { row: 6, col: 4, type: 'equals' },
          { row: 6, col: 5, type: 'result', value: 15 },
        ],
        result: 15,
      },
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 2, col: 3, type: 'number', value: null },
          { row: 3, col: 3, type: 'operator', value: '-' },
          { row: 4, col: 3, type: 'number', value: null },
          { row: 5, col: 3, type: 'operator', value: '÷' },
          { row: 6, col: 3, type: 'number', value: null },
          { row: 7, col: 3, type: 'equals' },
          { row: 8, col: 3, type: 'result', value: 2 },
        ],
        result: 2,
      },
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 4, col: 7, type: 'number', value: null },
          { row: 5, col: 7, type: 'operator', value: '×' },
          { row: 6, col: 7, type: 'number', value: 3 },
          { row: 7, col: 7, type: 'equals' },
          { row: 8, col: 7, type: 'result', value: 24 },
        ],
        result: 24,
      },
    ],
    numberPool: [8, 7, 8, 7, 4],
    givenCells: [],
    solution: {
      '2,3': 8,
      '4,3': 7,
      '4,7': 8,
      '6,1': 7,
      '6,3': 4,
    },
    metadata: { stage: 2 },
  },
];

/**
 * Get puzzle by ID
 */
export function getPuzzleById(id: string): Puzzle | undefined {
  return puzzles.find(p => p.id === id);
}

/**
 * Get puzzles by difficulty
 */
export function getPuzzlesByDifficulty(difficulty: Puzzle['difficulty']): Puzzle[] {
  return puzzles.filter(p => p.difficulty === difficulty);
}

/**
 * Get next puzzle after completing one
 */
export function getNextPuzzle(currentId: string): Puzzle | undefined {
  const index = puzzles.findIndex(p => p.id === currentId);
  if (index === -1 || index >= puzzles.length - 1) {
    return undefined;
  }
  return puzzles[index + 1];
}

/**
 * Get first puzzle (for new games)
 */
export function getFirstPuzzle(): Puzzle {
  return puzzles[0];
}
