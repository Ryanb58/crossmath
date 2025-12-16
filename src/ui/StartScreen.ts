import { getPuzzlesByDifficulty } from '../data/puzzles';
import { stateManager } from '../state/GameState';
import { Difficulty } from '../types';

export class StartScreen {
  private container: HTMLElement;
  private onPlayPuzzle: (puzzleId: string) => void;
  private onSettings: () => void;

  constructor(
    container: HTMLElement,
    callbacks: {
      onPlayPuzzle: (puzzleId: string) => void;
      onSettings: () => void;
    }
  ) {
    this.container = container;
    this.onPlayPuzzle = callbacks.onPlayPuzzle;
    this.onSettings = callbacks.onSettings;
  }

  render(): void {
    const progress = stateManager.getProgress();
    const state = stateManager.getState();

    this.container.innerHTML = `
      <div class="start-screen">
        <div class="start-header">
          <h1 class="game-title">Cross<span class="title-highlight">Math</span></h1>
          <p class="game-tagline">Logic meets arithmetic</p>
        </div>

        <div class="start-content">
          ${state.currentPuzzle ? this.renderContinueButton() : ''}

          <div class="difficulty-sections">
            ${this.renderDifficultySection('easy', 'Easy', progress.completedLevels)}
            ${this.renderDifficultySection('medium', 'Medium', progress.completedLevels)}
            ${this.renderDifficultySection('hard', 'Hard', progress.completedLevels)}
          </div>

          <div class="start-stats">
            <div class="stat-item">
              <span class="stat-value">${progress.completedLevels.length}</span>
              <span class="stat-label">Completed</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">${progress.totalScore}</span>
              <span class="stat-label">Total Score</span>
            </div>
          </div>
        </div>

        <div class="start-footer">
          <button class="settings-button" aria-label="Settings">
            <span>⚙</span>
            <span>Settings</span>
          </button>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  private renderContinueButton(): string {
    const state = stateManager.getState();
    if (!state.currentPuzzle) return '';

    return `
      <button class="continue-button" data-puzzle-id="${state.currentPuzzle.id}">
        <span class="continue-icon">▶</span>
        <div class="continue-text">
          <span class="continue-label">Continue</span>
          <span class="continue-puzzle">Stage ${state.currentPuzzle.metadata?.stage || 1} - ${state.currentPuzzle.difficulty}</span>
        </div>
      </button>
    `;
  }

  private renderDifficultySection(difficulty: Difficulty, label: string, completed: string[]): string {
    const difficultyPuzzles = getPuzzlesByDifficulty(difficulty);
    const completedCount = difficultyPuzzles.filter(p => completed.includes(p.id)).length;

    return `
      <div class="difficulty-section">
        <div class="difficulty-header">
          <h2 class="difficulty-title">${label}</h2>
          <span class="difficulty-progress">${completedCount}/${difficultyPuzzles.length}</span>
        </div>
        <div class="puzzle-list">
          ${difficultyPuzzles.map(puzzle => {
            const isCompleted = completed.includes(puzzle.id);
            const stage = puzzle.metadata?.stage || 1;
            return `
              <button
                class="puzzle-button ${isCompleted ? 'completed' : ''}"
                data-puzzle-id="${puzzle.id}"
              >
                <span class="puzzle-number">${stage}</span>
                ${isCompleted ? '<span class="check-mark">✓</span>' : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  private attachEventListeners(): void {
    // Continue button
    const continueBtn = this.container.querySelector('.continue-button');
    if (continueBtn) {
      continueBtn.addEventListener('click', () => {
        const puzzleId = continueBtn.getAttribute('data-puzzle-id');
        if (puzzleId) {
          this.onPlayPuzzle(puzzleId);
        }
      });
    }

    // Puzzle buttons
    this.container.querySelectorAll('.puzzle-button').forEach(btn => {
      btn.addEventListener('click', () => {
        const puzzleId = btn.getAttribute('data-puzzle-id');
        if (puzzleId) {
          this.onPlayPuzzle(puzzleId);
        }
      });
    });

    // Settings button
    const settingsBtn = this.container.querySelector('.settings-button');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => {
        this.onSettings();
      });
    }
  }

  destroy(): void {
    this.container.innerHTML = '';
  }
}
