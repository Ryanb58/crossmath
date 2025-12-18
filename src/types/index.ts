// Core types for Cross Math

export type Operator = '+' | '-' | '×' | '÷';
export type CellType = 'number' | 'operator' | 'equals' | 'result';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type Direction = 'horizontal' | 'vertical';

export interface Position {
  row: number;
  col: number;
}

export interface EquationCell {
  row: number;
  col: number;
  type: CellType;
  value?: number | Operator | null;
}

export interface EquationStrip {
  id: string;
  direction: Direction;
  cells: EquationCell[];
  result: number;
}

export interface GivenCell {
  row: number;
  col: number;
  value: number;
}

export interface Puzzle {
  id: string;
  difficulty: Difficulty;
  width: number;
  height: number;
  equations: EquationStrip[];
  numberPool: number[];
  givenCells: GivenCell[];
  solution: Record<string, number>; // "row,col" -> value
  metadata?: {
    stage?: number;
    author?: string;
  };
}

export interface VisualCell {
  row: number;
  col: number;
  type: CellType;
  value: number | Operator | null;
  isGiven: boolean;
  isDropTarget: boolean;
  equations: string[]; // IDs of equations this cell belongs to
}

export interface VisualGrid {
  width: number;
  height: number;
  cells: Map<string, VisualCell>;
}

export interface DragState {
  source: 'pool' | 'cell';
  poolIndex: number;
  cellKey: string | null;
  value: number;
}

export interface Move {
  type: 'place' | 'remove' | 'swap';
  from: { type: 'pool' | 'cell'; key: string | number } | null;
  to: { type: 'pool' | 'cell'; key: string | number } | null;
  value: number;
  swappedValue?: number;
  timestamp: number;
}

export interface GameState {
  currentPuzzle: Puzzle | null;
  placements: Map<string, number>; // cellKey -> number
  poolUsage: Map<number, string>; // poolIndex -> cellKey
  dragging: DragState | null;
  moveHistory: Move[];
  hintsUsed: number;
  hintsRemaining: number;
  startTime: number;
  score: number;
  isComplete: boolean;
}

export interface Settings {
  theme: 'light' | 'dark' | 'system';
  largeFont: boolean;
  divisionSign: '÷' | '/' | ':';
  soundEnabled: boolean;
}

export interface CompletedPuzzle {
  puzzleId: string;
  difficulty: Difficulty;
  completedAt: number;      // timestamp
  timeTaken: number;        // seconds
  hintsUsed: number;
  finalScore: number;
  puzzle?: Puzzle;          // The solved puzzle for viewing in history
}

export interface Progress {
  completedPuzzles: CompletedPuzzle[];
  currentLevelId: string | null;
  totalScore: number;
  streakDays: number;
  lastPlayedDate: string | null;
}

export interface SaveData {
  version: string;
  settings: Settings;
  progress: Progress;
  currentGame: {
    puzzleId: string;
    placements: [string, number][];
    poolUsage: [number, string][];
    moveHistory: Move[];
    hintsUsed: number;
    elapsedTime: number;
    score: number;
  } | null;
}

// Helper function to create cell key
export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

// Helper to parse cell key
export function parseKey(key: string): Position {
  const [row, col] = key.split(',').map(Number);
  return { row, col };
}
