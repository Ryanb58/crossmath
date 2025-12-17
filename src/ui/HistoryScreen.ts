import { stateManager } from '../state/GameState';
import { CompletedPuzzle } from '../types';

export class HistoryScreen {
  private container: HTMLElement;
  private onBack: () => void;
  private onViewPuzzle: (puzzle: CompletedPuzzle) => void;

  constructor(
    container: HTMLElement,
    callbacks: {
      onBack: () => void;
      onViewPuzzle: (puzzle: CompletedPuzzle) => void;
    }
  ) {
    this.container = container;
    this.onBack = callbacks.onBack;
    this.onViewPuzzle = callbacks.onViewPuzzle;
  }

  render(): void {
    const progress = stateManager.getProgress();
    const completedPuzzles = [...progress.completedPuzzles].sort(
      (a, b) => b.completedAt - a.completedAt
    );

    this.container.innerHTML = `
      <div class="history-screen">
        <div class="history-header">
          <button class="history-back-button" aria-label="Back">
            <span>←</span>
          </button>
          <h1 class="history-title">History</h1>
          <div class="history-header-spacer"></div>
        </div>

        <div class="history-content">
          ${completedPuzzles.length === 0
            ? this.renderEmptyState()
            : this.renderPuzzleList(completedPuzzles)
          }
        </div>

        <div class="history-summary">
          <div class="summary-stat">
            <span class="summary-value">${completedPuzzles.length}</span>
            <span class="summary-label">Completed</span>
          </div>
          <div class="summary-stat">
            <span class="summary-value">${progress.totalScore.toLocaleString()}</span>
            <span class="summary-label">Total Score</span>
          </div>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  private renderEmptyState(): string {
    return `
      <div class="history-empty">
        <div class="empty-icon">📊</div>
        <h2 class="empty-title">No puzzles completed yet</h2>
        <p class="empty-message">Complete your first puzzle to see your history here!</p>
      </div>
    `;
  }

  private renderPuzzleList(puzzles: CompletedPuzzle[]): string {
    return `
      <div class="history-list">
        ${puzzles.map((puzzle, index) => this.renderPuzzleEntry(puzzle, index)).join('')}
      </div>
    `;
  }

  private renderPuzzleEntry(puzzle: CompletedPuzzle, index: number): string {
    const dateStr = this.formatDate(puzzle.completedAt);
    const timeStr = this.formatTime(puzzle.timeTaken);
    const hasViewablePuzzle = !!puzzle.puzzle;

    return `
      <div class="history-entry ${hasViewablePuzzle ? 'clickable' : ''}" data-puzzle-index="${index}">
        <div class="entry-header">
          <span class="entry-difficulty difficulty-${puzzle.difficulty}">${puzzle.difficulty}</span>
          <span class="entry-date">${dateStr}</span>
        </div>
        <div class="entry-stats">
          <div class="entry-stat">
            <span class="stat-icon">⏱</span>
            <span class="stat-value">${timeStr}</span>
          </div>
          <div class="entry-stat">
            <span class="stat-icon">⭐</span>
            <span class="stat-value">${puzzle.finalScore.toLocaleString()}</span>
          </div>
          <div class="entry-stat">
            <span class="stat-icon">💡</span>
            <span class="stat-value">${puzzle.hintsUsed}</span>
          </div>
        </div>
        ${hasViewablePuzzle ? '<div class="entry-view-hint">Tap to view</div>' : ''}
      </div>
    `;
  }

  private formatDate(timestamp: number): string {
    if (timestamp === 0) {
      return 'Unknown date';
    }
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
      });
    }
  }

  private formatTime(seconds: number): string {
    if (seconds === 0) {
      return '--:--';
    }
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  private attachEventListeners(): void {
    const backBtn = this.container.querySelector('.history-back-button');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        this.onBack();
      });
    }

    // Add click handlers for viewable puzzle entries
    const progress = stateManager.getProgress();
    const completedPuzzles = [...progress.completedPuzzles].sort(
      (a, b) => b.completedAt - a.completedAt
    );

    this.container.querySelectorAll('.history-entry.clickable').forEach(entry => {
      entry.addEventListener('click', () => {
        const index = parseInt(entry.getAttribute('data-puzzle-index') || '-1', 10);
        if (index >= 0 && index < completedPuzzles.length) {
          const puzzle = completedPuzzles[index];
          if (puzzle.puzzle) {
            this.onViewPuzzle(puzzle);
          }
        }
      });
    });
  }

  destroy(): void {
    this.container.innerHTML = '';
  }
}
