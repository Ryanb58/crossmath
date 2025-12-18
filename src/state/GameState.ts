import {
  GameState,
  Puzzle,
  Move,
  DragState,
  cellKey,
  Settings,
  Progress,
  SaveData,
  CompletedPuzzle,
  Difficulty,
} from '../types';
import { isEquationValid, isEquationComplete } from '../game/Equation';

const STORAGE_KEY = 'crossmath_save';
const SAVE_VERSION = '1.0.0';

/**
 * Create initial game state
 */
export function createInitialState(): GameState {
  return {
    currentPuzzle: null,
    placements: new Map(),
    poolUsage: new Map(),
    dragging: null,
    moveHistory: [],
    hintsUsed: 0,
    hintsRemaining: 3,
    startTime: 0,
    score: 0,
    isComplete: false,
  };
}

/**
 * Create default settings
 */
export function createDefaultSettings(): Settings {
  return {
    theme: 'system',
    largeFont: false,
    divisionSign: '÷',
    soundEnabled: false,
  };
}

/**
 * Create default progress
 */
export function createDefaultProgress(): Progress {
  return {
    completedPuzzles: [],
    currentLevelId: null,
    totalScore: 0,
    streakDays: 0,
    lastPlayedDate: null,
  };
}

/**
 * State manager class
 */
export class StateManager {
  private state: GameState;
  private settings: Settings;
  private progress: Progress;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.state = createInitialState();
    this.settings = createDefaultSettings();
    this.progress = createDefaultProgress();
    this.load();
  }

  getState(): GameState {
    return this.state;
  }

  getSettings(): Settings {
    return this.settings;
  }

  getProgress(): Progress {
    return this.progress;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    this.listeners.forEach(listener => listener());
  }

  /**
   * Load a puzzle and reset game state
   */
  loadPuzzle(puzzle: Puzzle): void {
    this.state = {
      ...createInitialState(),
      currentPuzzle: puzzle,
      startTime: Date.now(),
    };
    this.progress.currentLevelId = puzzle.id;
    this.save();
    this.notify();
  }

  /**
   * Place a number from pool to cell
   */
  placeNumber(poolIndex: number, cellKey: string): void {
    const puzzle = this.state.currentPuzzle;
    if (!puzzle) return;

    const value = puzzle.numberPool[poolIndex];

    // Record move for undo
    const existingValue = this.state.placements.get(cellKey);
    const move: Move = {
      type: existingValue !== undefined ? 'swap' : 'place',
      from: { type: 'pool', key: poolIndex },
      to: { type: 'cell', key: cellKey },
      value,
      swappedValue: existingValue,
      timestamp: Date.now(),
    };

    // If cell already has a value, return it to pool
    if (existingValue !== undefined) {
      // Find which pool index had this value
      for (const [idx, ck] of this.state.poolUsage.entries()) {
        if (ck === cellKey) {
          this.state.poolUsage.delete(idx);
          break;
        }
      }
    }

    // Place the new value
    this.state.placements.set(cellKey, value);
    this.state.poolUsage.set(poolIndex, cellKey);
    this.state.moveHistory.push(move);

    this.checkCompletion();
    this.save();
    this.notify();
  }

  /**
   * Move a number from one cell to another
   */
  moveNumber(fromCellKey: string, toCellKey: string): void {
    const value = this.state.placements.get(fromCellKey);
    if (value === undefined) return;

    const existingValue = this.state.placements.get(toCellKey);

    // Find pool index for the moving number
    let fromPoolIndex: number | undefined;
    for (const [idx, ck] of this.state.poolUsage.entries()) {
      if (ck === fromCellKey) {
        fromPoolIndex = idx;
        break;
      }
    }

    // Record move
    const move: Move = {
      type: existingValue !== undefined ? 'swap' : 'place',
      from: { type: 'cell', key: fromCellKey },
      to: { type: 'cell', key: toCellKey },
      value,
      swappedValue: existingValue,
      timestamp: Date.now(),
    };

    // Handle swap
    if (existingValue !== undefined) {
      let toPoolIndex: number | undefined;
      for (const [idx, ck] of this.state.poolUsage.entries()) {
        if (ck === toCellKey) {
          toPoolIndex = idx;
          break;
        }
      }

      this.state.placements.set(fromCellKey, existingValue);
      this.state.placements.set(toCellKey, value);

      if (fromPoolIndex !== undefined) {
        this.state.poolUsage.set(fromPoolIndex, toCellKey);
      }
      if (toPoolIndex !== undefined) {
        this.state.poolUsage.set(toPoolIndex, fromCellKey);
      }
    } else {
      // Simple move
      this.state.placements.delete(fromCellKey);
      this.state.placements.set(toCellKey, value);

      if (fromPoolIndex !== undefined) {
        this.state.poolUsage.set(fromPoolIndex, toCellKey);
      }
    }

    this.state.moveHistory.push(move);
    this.checkCompletion();
    this.save();
    this.notify();
  }

  /**
   * Return a number from cell back to pool
   */
  returnToPool(cellKey: string): void {
    const value = this.state.placements.get(cellKey);
    if (value === undefined) return;

    // Find pool index
    let poolIndex: number | undefined;
    for (const [idx, ck] of this.state.poolUsage.entries()) {
      if (ck === cellKey) {
        poolIndex = idx;
        break;
      }
    }

    // Record move
    const move: Move = {
      type: 'remove',
      from: { type: 'cell', key: cellKey },
      to: poolIndex !== undefined ? { type: 'pool', key: poolIndex } : null,
      value,
      timestamp: Date.now(),
    };

    this.state.placements.delete(cellKey);
    if (poolIndex !== undefined) {
      this.state.poolUsage.delete(poolIndex);
    }

    this.state.moveHistory.push(move);
    this.save();
    this.notify();
  }

  /**
   * Undo last move
   */
  undo(): void {
    const move = this.state.moveHistory.pop();
    if (!move) return;

    if (move.type === 'place' && move.from?.type === 'pool' && move.to?.type === 'cell') {
      // Undo place: remove from cell
      this.state.placements.delete(move.to.key as string);
      this.state.poolUsage.delete(move.from.key as number);
    } else if (move.type === 'remove' && move.from?.type === 'cell') {
      // Undo remove: put back in cell
      this.state.placements.set(move.from.key as string, move.value);
      if (move.to?.type === 'pool') {
        this.state.poolUsage.set(move.to.key as number, move.from.key as string);
      }
    } else if (move.type === 'swap') {
      // Undo swap
      if (move.from?.type === 'cell' && move.to?.type === 'cell') {
        if (move.swappedValue !== undefined) {
          this.state.placements.set(move.from.key as string, move.swappedValue);
          this.state.placements.set(move.to.key as string, move.value);
        } else {
          this.state.placements.set(move.from.key as string, move.value);
          this.state.placements.delete(move.to.key as string);
        }
      } else if (move.from?.type === 'pool' && move.to?.type === 'cell') {
        if (move.swappedValue !== undefined) {
          this.state.placements.set(move.to.key as string, move.swappedValue);
        } else {
          this.state.placements.delete(move.to.key as string);
        }
        this.state.poolUsage.delete(move.from.key as number);
      }
    }

    this.state.isComplete = false;
    this.save();
    this.notify();
  }

  /**
   * Sort the number pool (unused numbers only)
   */
  sortPool(): void {
    if (!this.state.currentPuzzle) return;

    const pool = this.state.currentPuzzle.numberPool;
    const usedIndices = new Set(this.state.poolUsage.keys());

    // Collect unused numbers with their indices
    const unusedNumbers: Array<{ value: number; originalIndex: number }> = [];
    pool.forEach((value, index) => {
      if (!usedIndices.has(index)) {
        unusedNumbers.push({ value, originalIndex: index });
      }
    });

    // Sort unused numbers by value
    unusedNumbers.sort((a, b) => a.value - b.value);

    // Create new pool with sorted unused numbers
    const newPool = [...pool];
    const indexMapping = new Map<number, number>(); // old index -> new index

    // Track which indices in newPool are for unused numbers
    const unusedIndices: number[] = [];
    pool.forEach((_, index) => {
      if (!usedIndices.has(index)) {
        unusedIndices.push(index);
      }
    });

    // Place sorted unused numbers back into their positions
    unusedNumbers.forEach((num, sortedPosition) => {
      const newIndex = unusedIndices[sortedPosition];
      newPool[newIndex] = num.value;
      indexMapping.set(num.originalIndex, newIndex);
    });

    // Update the pool
    this.state.currentPuzzle.numberPool = newPool;

    // Update poolUsage to reflect new indices for used numbers
    const newPoolUsage = new Map<number, string>();
    for (const [oldIndex, cellKey] of this.state.poolUsage.entries()) {
      // Used numbers stay at their original positions
      newPoolUsage.set(oldIndex, cellKey);
    }
    this.state.poolUsage = newPoolUsage;

    this.save();
    this.notify();
  }

  /**
   * Set drag state
   */
  setDragging(drag: DragState | null): void {
    this.state.dragging = drag;
    this.notify();
  }

  /**
   * Start dragging
   */
  startDrag(source: 'pool' | 'cell', poolIndex: number, cellKey: string | null): void {
    this.state.dragging = {
      source,
      poolIndex,
      cellKey,
      value: source === 'pool'
        ? this.state.currentPuzzle?.numberPool[poolIndex] || 0
        : this.state.placements.get(cellKey || '') || 0,
    };
    this.notify();
  }

  /**
   * End dragging
   */
  endDrag(): void {
    this.state.dragging = null;
    this.notify();
  }

  /**
   * Get hint
   */
  getHint(): { cellKey: string; value: number } | null {
    return this.useHint();
  }

  /**
   * Use a hint
   */
  useHint(): { cellKey: string; value: number } | null {
    if (this.state.hintsRemaining <= 0) return null;

    const puzzle = this.state.currentPuzzle;
    if (!puzzle) return null;

    // Find an empty cell and reveal its solution
    for (const [key, value] of Object.entries(puzzle.solution)) {
      if (!this.state.placements.has(key)) {
        this.state.hintsUsed++;
        this.state.hintsRemaining--;
        this.save();
        this.notify();
        return { cellKey: key, value };
      }
    }

    return null;
  }

  /**
   * Get completion count for a specific difficulty
   */
  getCompletedCountForDifficulty(difficulty: Difficulty): number {
    return this.progress.completedPuzzles
      .filter(cp => cp.difficulty === difficulty).length;
  }

  /**
   * Check if a specific puzzle has been completed
   */
  isPuzzleCompleted(puzzleId: string): boolean {
    return this.progress.completedPuzzles
      .some(cp => cp.puzzleId === puzzleId);
  }

  /**
   * Get list of completed puzzle IDs for a difficulty
   */
  getCompletedPuzzleIds(difficulty?: Difficulty): string[] {
    const completed = difficulty
      ? this.progress.completedPuzzles.filter(cp => cp.difficulty === difficulty)
      : this.progress.completedPuzzles;

    return completed.map(cp => cp.puzzleId);
  }

  /**
   * Check if puzzle is complete
   */
  private checkCompletion(): void {
    const puzzle = this.state.currentPuzzle;
    if (!puzzle) return;

    // Build given values map
    const givenValues = new Map<string, number>();
    for (const given of puzzle.givenCells) {
      givenValues.set(cellKey(given.row, given.col), given.value);
    }

    // Also add pre-filled values from equation cells
    for (const eq of puzzle.equations) {
      for (const cell of eq.cells) {
        if (cell.type === 'number' && cell.value !== null && cell.value !== undefined) {
          givenValues.set(cellKey(cell.row, cell.col), cell.value as number);
        }
      }
    }

    // Check all equations
    let allComplete = true;
    let allValid = true;

    for (const equation of puzzle.equations) {
      if (!isEquationComplete(equation, this.state.placements, givenValues)) {
        allComplete = false;
        break;
      }
      if (!isEquationValid(equation, this.state.placements, givenValues)) {
        allValid = false;
      }
    }

    if (allComplete && allValid) {
      this.state.isComplete = true;
      this.state.score = this.calculateScore();

      // Update progress with detailed completion record
      const alreadyCompleted = this.progress.completedPuzzles.some(
        p => p.puzzleId === puzzle.id
      );
      if (!alreadyCompleted) {
        // Create a copy of the puzzle with the solution filled in for history viewing
        const solvedPuzzle = this.createSolvedPuzzleCopy(puzzle);

        const completedPuzzle: CompletedPuzzle = {
          puzzleId: puzzle.id,
          difficulty: puzzle.difficulty,
          completedAt: Date.now(),
          timeTaken: Math.floor((Date.now() - this.state.startTime) / 1000),
          hintsUsed: this.state.hintsUsed,
          finalScore: this.state.score,
          puzzle: solvedPuzzle,
        };
        this.progress.completedPuzzles.push(completedPuzzle);
        this.progress.totalScore += this.state.score;
      }

      this.save();
    }
  }

  /**
   * Create a copy of the puzzle with the solution filled in for history viewing
   */
  private createSolvedPuzzleCopy(puzzle: Puzzle): Puzzle {
    // Deep copy the puzzle
    const solvedPuzzle: Puzzle = {
      ...puzzle,
      equations: puzzle.equations.map(eq => ({
        ...eq,
        cells: eq.cells.map(cell => {
          // Fill in blank cells with their solution values
          if (cell.type === 'number' && cell.value === null) {
            const key = cellKey(cell.row, cell.col);
            const solutionValue = puzzle.solution[key];
            return { ...cell, value: solutionValue };
          }
          return { ...cell };
        }),
      })),
      // Clear the number pool since puzzle is solved
      numberPool: [],
    };
    return solvedPuzzle;
  }

  /**
   * Calculate score based on time and hints
   */
  private calculateScore(): number {
    const elapsed = (Date.now() - this.state.startTime) / 1000; // seconds
    const baseScore = 1000;
    const timeBonus = Math.max(0, 500 - Math.floor(elapsed / 2));
    const hintPenalty = this.state.hintsUsed * 100;
    return Math.max(0, baseScore + timeBonus - hintPenalty);
  }

  /**
   * Update settings
   */
  updateSettings(updates: Partial<Settings>): void {
    this.settings = { ...this.settings, ...updates };
    this.save();
    this.notify();
  }

  /**
   * Save to localStorage
   */
  save(): void {
    const data: SaveData = {
      version: SAVE_VERSION,
      settings: this.settings,
      progress: this.progress,
      currentGame: this.state.currentPuzzle
        ? {
            puzzleId: this.state.currentPuzzle.id,
            placements: Array.from(this.state.placements.entries()),
            poolUsage: Array.from(this.state.poolUsage.entries()),
            moveHistory: this.state.moveHistory,
            hintsUsed: this.state.hintsUsed,
            elapsedTime: Date.now() - this.state.startTime,
            score: this.state.score,
          }
        : null,
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save game state:', e);
    }
  }

  /**
   * Load from localStorage
   */
  load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;

      const data = JSON.parse(raw);

      if (data.settings) {
        this.settings = { ...createDefaultSettings(), ...data.settings };
      }

      if (data.progress) {
        // Migrate from old completedLevels format to new completedPuzzles format
        if (data.progress.completedLevels && !data.progress.completedPuzzles) {
          const oldLevels: string[] = data.progress.completedLevels;
          const avgScore = oldLevels.length > 0
            ? Math.floor((data.progress.totalScore || 0) / oldLevels.length)
            : 0;

          data.progress.completedPuzzles = oldLevels.map((puzzleId: string) => ({
            puzzleId,
            difficulty: 'medium' as const, // Unknown, default to medium
            completedAt: 0,                 // Unknown timestamp
            timeTaken: 0,                   // Unknown time
            hintsUsed: 0,                   // Unknown hints
            finalScore: avgScore,           // Distribute total score evenly
          }));
          delete data.progress.completedLevels;
        }

        this.progress = { ...createDefaultProgress(), ...data.progress };
      }
    } catch (e) {
      console.error('Failed to load game state:', e);
    }
  }

  /**
   * Restore a saved game
   */
  restoreGame(puzzle: Puzzle, savedGame: SaveData['currentGame']): void {
    if (!savedGame) return;

    this.state = {
      ...createInitialState(),
      currentPuzzle: puzzle,
      placements: new Map(savedGame.placements),
      poolUsage: new Map(savedGame.poolUsage),
      moveHistory: savedGame.moveHistory,
      hintsUsed: savedGame.hintsUsed,
      startTime: Date.now() - savedGame.elapsedTime,
      score: savedGame.score,
    };

    this.notify();
  }

  /**
   * Export save data
   */
  exportSave(): string {
    this.save();
    return localStorage.getItem(STORAGE_KEY) || '{}';
  }

  /**
   * Import save data
   */
  importSave(jsonData: string): boolean {
    try {
      const data: SaveData = JSON.parse(jsonData);
      if (!data.version) return false;

      localStorage.setItem(STORAGE_KEY, jsonData);
      this.load();
      this.notify();
      return true;
    } catch (e) {
      console.error('Failed to import save:', e);
      return false;
    }
  }

  /**
   * Reset all progress
   */
  resetProgress(): void {
    this.state = createInitialState();
    this.progress = createDefaultProgress();
    this.save();
    this.notify();
  }
}

// Singleton instance
export const stateManager = new StateManager();
