import { Puzzle, Difficulty } from '../types';
import { getPuzzlesByDifficulty as getFallbackPuzzles } from './puzzles';

interface PuzzleCache {
  easy: Puzzle[];
  medium: Puzzle[];
  hard: Puzzle[];
  expert: Puzzle[];
}

/**
 * Centralized puzzle loading system
 *
 * Loads puzzles from JSON files in /public/puzzles/ with automatic fallback
 * to bundled puzzles if network fails. Implements caching for performance.
 */
class PuzzleLoader {
  private cache: PuzzleCache | null = null;
  private loading: Promise<PuzzleCache> | null = null;
  private useFallback: boolean = false;

  /**
   * Load all puzzles from JSON files, with fallback to bundled puzzles
   */
  async loadAll(): Promise<PuzzleCache> {
    // Return cached if available
    if (this.cache) {
      return this.cache;
    }

    // Return existing promise if already loading
    if (this.loading) {
      return this.loading;
    }

    // If we already know to use fallback, use it immediately
    if (this.useFallback) {
      return this.loadFallback();
    }

    // Load all puzzle files in parallel
    this.loading = Promise.all([
      fetch('/puzzles/easy.json').then(r => r.json()),
      fetch('/puzzles/medium.json').then(r => r.json()),
      fetch('/puzzles/hard.json').then(r => r.json()),
      fetch('/puzzles/expert.json').then(r => r.json()),
    ])
      .then(([easy, medium, hard, expert]) => {
        this.cache = { easy, medium, hard, expert };
        this.loading = null;
        return this.cache;
      })
      .catch((error) => {
        console.warn('Failed to load puzzle JSON files, using fallback:', error);
        this.useFallback = true;
        this.loading = null;
        return this.loadFallback();
      });

    return this.loading;
  }

  /**
   * Load puzzles from bundled fallback (puzzles.ts)
   */
  private loadFallback(): PuzzleCache {
    if (this.cache) {
      return this.cache;
    }

    this.cache = {
      easy: getFallbackPuzzles('easy'),
      medium: getFallbackPuzzles('medium'),
      hard: getFallbackPuzzles('hard'),
      expert: getFallbackPuzzles('expert'),
    };

    return this.cache;
  }

  /**
   * Get all puzzles for a specific difficulty
   */
  async getPuzzlesByDifficulty(difficulty: Difficulty): Promise<Puzzle[]> {
    const cache = await this.loadAll();
    return cache[difficulty] || [];
  }

  /**
   * Get a specific puzzle by ID
   */
  async getPuzzleById(id: string): Promise<Puzzle | null> {
    const cache = await this.loadAll();
    for (const puzzles of Object.values(cache)) {
      const found = puzzles.find((p: Puzzle) => p.id === id);
      if (found) return found;
    }
    return null;
  }

  /**
   * Get next uncompleted puzzle for difficulty
   */
  async getNextPuzzle(difficulty: Difficulty, completedIds: string[]): Promise<Puzzle | null> {
    const puzzles = await this.getPuzzlesByDifficulty(difficulty);

    // Find first puzzle that hasn't been completed
    for (const puzzle of puzzles) {
      if (!completedIds.includes(puzzle.id)) {
        return puzzle;
      }
    }

    // All completed, return null
    return null;
  }

  /**
   * Clear cache (useful for testing or force refresh)
   */
  clearCache(): void {
    this.cache = null;
    this.useFallback = false;
  }
}

// Export singleton instance
export const puzzleLoader = new PuzzleLoader();
