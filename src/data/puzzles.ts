import { Puzzle } from '../types';

/**
 * Sample puzzles for Cross Math
 * Each puzzle defines equation strips that intersect
 */

export const puzzles: Puzzle[] = [
  // Easy Level 1 - Simple addition
  {
    id: 'easy-001',
    difficulty: 'easy',
    width: 9,
    height: 9,
    equations: [
      // Horizontal: 3 + ? = 7 (row 0)
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 0, type: 'number', value: 3 },
          { row: 0, col: 1, type: 'operator', value: '+' },
          { row: 0, col: 2, type: 'number', value: null },
          { row: 0, col: 3, type: 'equals' },
          { row: 0, col: 4, type: 'result', value: 7 },
        ],
        result: 7,
      },
      // Vertical: ? + 2 = 6 (col 2)
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 2, type: 'number', value: null },
          { row: 1, col: 2, type: 'operator', value: '+' },
          { row: 2, col: 2, type: 'number', value: 2 },
          { row: 3, col: 2, type: 'equals' },
          { row: 4, col: 2, type: 'result', value: 6 },
        ],
        result: 6,
      },
      // Horizontal: 5 + ? = 8 (row 6)
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 6, col: 0, type: 'number', value: 5 },
          { row: 6, col: 1, type: 'operator', value: '+' },
          { row: 6, col: 2, type: 'number', value: null },
          { row: 6, col: 3, type: 'equals' },
          { row: 6, col: 4, type: 'result', value: 8 },
        ],
        result: 8,
      },
      // Vertical: 2 + ? = 5 (col 2, lower)
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 4, col: 6, type: 'number', value: 2 },
          { row: 5, col: 6, type: 'operator', value: '+' },
          { row: 6, col: 6, type: 'number', value: null },
          { row: 7, col: 6, type: 'equals' },
          { row: 8, col: 6, type: 'result', value: 5 },
        ],
        result: 5,
      },
    ],
    numberPool: [4, 3, 3],
    givenCells: [],
    solution: {
      '0,2': 4,
      '6,2': 3,
      '6,6': 3,
    },
    metadata: { stage: 1 },
  },

  // Easy Level 2 - Addition and subtraction
  {
    id: 'easy-002',
    difficulty: 'easy',
    width: 9,
    height: 9,
    equations: [
      // Horizontal: 8 - ? = 3 (row 0)
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 0, type: 'number', value: 8 },
          { row: 0, col: 1, type: 'operator', value: '-' },
          { row: 0, col: 2, type: 'number', value: null },
          { row: 0, col: 3, type: 'equals' },
          { row: 0, col: 4, type: 'result', value: 3 },
        ],
        result: 3,
      },
      // Vertical: ? - 2 = 3 (col 2)
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 2, type: 'number', value: null },
          { row: 1, col: 2, type: 'operator', value: '-' },
          { row: 2, col: 2, type: 'number', value: 2 },
          { row: 3, col: 2, type: 'equals' },
          { row: 4, col: 2, type: 'result', value: 3 },
        ],
        result: 3,
      },
      // Horizontal: ? + 4 = 10 (row 6)
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 6, col: 0, type: 'number', value: null },
          { row: 6, col: 1, type: 'operator', value: '+' },
          { row: 6, col: 2, type: 'number', value: 4 },
          { row: 6, col: 3, type: 'equals' },
          { row: 6, col: 4, type: 'result', value: 10 },
        ],
        result: 10,
      },
      // Vertical: 4 + ? = 9 (col 6)
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 4, col: 6, type: 'number', value: 4 },
          { row: 5, col: 6, type: 'operator', value: '+' },
          { row: 6, col: 6, type: 'number', value: null },
          { row: 7, col: 6, type: 'equals' },
          { row: 8, col: 6, type: 'result', value: 9 },
        ],
        result: 9,
      },
    ],
    numberPool: [5, 6, 5],
    givenCells: [],
    solution: {
      '0,2': 5,
      '6,0': 6,
      '6,6': 5,
    },
    metadata: { stage: 2 },
  },

  // Medium Level 1 - With multiplication
  {
    id: 'medium-001',
    difficulty: 'medium',
    width: 11,
    height: 11,
    equations: [
      // Horizontal: 3 + ? = 14 (row 0, left)
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 0, type: 'number', value: 3 },
          { row: 0, col: 1, type: 'operator', value: '+' },
          { row: 0, col: 2, type: 'number', value: null },
          { row: 0, col: 3, type: 'equals' },
          { row: 0, col: 4, type: 'result', value: 14 },
        ],
        result: 14,
      },
      // Vertical: ? + 1 = 12 (col 2)
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 2, type: 'number', value: null },
          { row: 1, col: 2, type: 'operator', value: '+' },
          { row: 2, col: 2, type: 'number', value: 1 },
          { row: 3, col: 2, type: 'equals' },
          { row: 4, col: 2, type: 'result', value: 12 },
        ],
        result: 12,
      },
      // Horizontal: ? × 4 = 24 (row 4)
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 6, col: 0, type: 'number', value: null },
          { row: 6, col: 1, type: 'operator', value: '×' },
          { row: 6, col: 2, type: 'number', value: 4 },
          { row: 6, col: 3, type: 'equals' },
          { row: 6, col: 4, type: 'result', value: 24 },
        ],
        result: 24,
      },
      // Horizontal: 5 + 10 = ? (row 0, right)
      {
        id: 'h3',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 6, type: 'number', value: 5 },
          { row: 0, col: 7, type: 'operator', value: '+' },
          { row: 0, col: 8, type: 'number', value: 10 },
          { row: 0, col: 9, type: 'equals' },
          { row: 0, col: 10, type: 'result', value: 15 },
        ],
        result: 15,
      },
      // Vertical: 10 + ? = 19 (col 8)
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 0, col: 8, type: 'number', value: 10 },
          { row: 1, col: 8, type: 'operator', value: '+' },
          { row: 2, col: 8, type: 'number', value: null },
          { row: 3, col: 8, type: 'equals' },
          { row: 4, col: 8, type: 'result', value: 19 },
        ],
        result: 19,
      },
      // Horizontal: ? × 3 = 27 (row 6, right)
      {
        id: 'h4',
        direction: 'horizontal',
        cells: [
          { row: 6, col: 6, type: 'number', value: null },
          { row: 6, col: 7, type: 'operator', value: '×' },
          { row: 6, col: 8, type: 'number', value: 3 },
          { row: 6, col: 9, type: 'equals' },
          { row: 6, col: 10, type: 'result', value: 27 },
        ],
        result: 27,
      },
    ],
    numberPool: [11, 6, 9, 9],
    givenCells: [],
    solution: {
      '0,2': 11,
      '6,0': 6,
      '2,8': 9,
      '6,6': 9,
    },
    metadata: { stage: 1 },
  },

  // Medium Level 2 - More complex
  {
    id: 'medium-002',
    difficulty: 'medium',
    width: 13,
    height: 13,
    equations: [
      // Row 0: ? - 3 = 9
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 1, type: 'number', value: null },
          { row: 0, col: 2, type: 'operator', value: '-' },
          { row: 0, col: 3, type: 'number', value: 3 },
          { row: 0, col: 4, type: 'equals' },
          { row: 0, col: 5, type: 'result', value: 9 },
        ],
        result: 9,
      },
      // Col 1: ? + 3 = 15
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 1, type: 'number', value: null },
          { row: 1, col: 1, type: 'operator', value: '+' },
          { row: 2, col: 1, type: 'number', value: 3 },
          { row: 3, col: 1, type: 'equals' },
          { row: 4, col: 1, type: 'result', value: 15 },
        ],
        result: 15,
      },
      // Row 0 right: ? + 4 = 12
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 7, type: 'number', value: null },
          { row: 0, col: 8, type: 'operator', value: '+' },
          { row: 0, col: 9, type: 'number', value: 4 },
          { row: 0, col: 10, type: 'equals' },
          { row: 0, col: 11, type: 'result', value: 12 },
        ],
        result: 12,
      },
      // Col 7: ? - 5 = 3
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 0, col: 7, type: 'number', value: null },
          { row: 1, col: 7, type: 'operator', value: '-' },
          { row: 2, col: 7, type: 'number', value: 5 },
          { row: 3, col: 7, type: 'equals' },
          { row: 4, col: 7, type: 'result', value: 3 },
        ],
        result: 3,
      },
      // Row 6: 9 + ? = 18
      {
        id: 'h3',
        direction: 'horizontal',
        cells: [
          { row: 6, col: 0, type: 'number', value: 9 },
          { row: 6, col: 1, type: 'operator', value: '+' },
          { row: 6, col: 2, type: 'number', value: null },
          { row: 6, col: 3, type: 'equals' },
          { row: 6, col: 4, type: 'result', value: 18 },
        ],
        result: 18,
      },
      // Row 6 right: ? × 2 = 16
      {
        id: 'h4',
        direction: 'horizontal',
        cells: [
          { row: 6, col: 6, type: 'number', value: null },
          { row: 6, col: 7, type: 'operator', value: '×' },
          { row: 6, col: 8, type: 'number', value: 2 },
          { row: 6, col: 9, type: 'equals' },
          { row: 6, col: 10, type: 'result', value: 16 },
        ],
        result: 16,
      },
      // Col 2: 6 + ? = 15
      {
        id: 'v3',
        direction: 'vertical',
        cells: [
          { row: 4, col: 2, type: 'number', value: 6 },
          { row: 5, col: 2, type: 'operator', value: '+' },
          { row: 6, col: 2, type: 'number', value: null },
          { row: 7, col: 2, type: 'equals' },
          { row: 8, col: 2, type: 'result', value: 15 },
        ],
        result: 15,
      },
    ],
    numberPool: [12, 8, 9, 8],
    givenCells: [],
    solution: {
      '0,1': 12,
      '0,7': 8,
      '6,2': 9,
      '6,6': 8,
    },
    metadata: { stage: 2 },
  },

  // Hard Level 1 - With division
  {
    id: 'hard-001',
    difficulty: 'hard',
    width: 13,
    height: 13,
    equations: [
      // 12 + 3 = ?
      {
        id: 'h1',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 0, type: 'number', value: 12 },
          { row: 0, col: 1, type: 'operator', value: '+' },
          { row: 0, col: 2, type: 'number', value: 3 },
          { row: 0, col: 3, type: 'equals' },
          { row: 0, col: 4, type: 'result', value: 15 },
        ],
        result: 15,
      },
      // 12 ÷ ? = 4
      {
        id: 'v1',
        direction: 'vertical',
        cells: [
          { row: 0, col: 0, type: 'number', value: 12 },
          { row: 1, col: 0, type: 'operator', value: '÷' },
          { row: 2, col: 0, type: 'number', value: null },
          { row: 3, col: 0, type: 'equals' },
          { row: 4, col: 0, type: 'result', value: 4 },
        ],
        result: 4,
      },
      // ? - ? = 18
      {
        id: 'h2',
        direction: 'horizontal',
        cells: [
          { row: 0, col: 8, type: 'number', value: null },
          { row: 0, col: 9, type: 'operator', value: '-' },
          { row: 0, col: 10, type: 'number', value: null },
          { row: 0, col: 11, type: 'equals' },
          { row: 0, col: 12, type: 'result', value: 18 },
        ],
        result: 18,
      },
      // ? - 6 = 18
      {
        id: 'v2',
        direction: 'vertical',
        cells: [
          { row: 0, col: 8, type: 'number', value: null },
          { row: 1, col: 8, type: 'operator', value: '-' },
          { row: 2, col: 8, type: 'number', value: 6 },
          { row: 3, col: 8, type: 'equals' },
          { row: 4, col: 8, type: 'result', value: 18 },
        ],
        result: 18,
      },
      // ? ÷ 3 = 2
      {
        id: 'v3',
        direction: 'vertical',
        cells: [
          { row: 0, col: 10, type: 'number', value: null },
          { row: 1, col: 10, type: 'operator', value: '÷' },
          { row: 2, col: 10, type: 'number', value: 3 },
          { row: 3, col: 10, type: 'equals' },
          { row: 4, col: 10, type: 'result', value: 2 },
        ],
        result: 2,
      },
      // ? × 8 = 24
      {
        id: 'h3',
        direction: 'horizontal',
        cells: [
          { row: 6, col: 0, type: 'number', value: null },
          { row: 6, col: 1, type: 'operator', value: '×' },
          { row: 6, col: 2, type: 'number', value: 8 },
          { row: 6, col: 3, type: 'equals' },
          { row: 6, col: 4, type: 'result', value: 24 },
        ],
        result: 24,
      },
      // ? + 3 = 6
      {
        id: 'v4',
        direction: 'vertical',
        cells: [
          { row: 4, col: 0, type: 'number', value: null },
          { row: 5, col: 0, type: 'operator', value: '+' },
          { row: 6, col: 0, type: 'number', value: null },
          { row: 7, col: 0, type: 'equals' },
          { row: 8, col: 0, type: 'result', value: 6 },
        ],
        result: 6,
      },
    ],
    numberPool: [3, 24, 6, 3],
    givenCells: [],
    solution: {
      '2,0': 3,
      '0,8': 24,
      '0,10': 6,
      '6,0': 3,
    },
    metadata: { stage: 1 },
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
