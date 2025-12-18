import { stateManager } from '../state/GameState';
import { Difficulty, Progress, Puzzle } from '../types';
import { puzzleLoader } from '../data/PuzzleLoader';

export class StartScreen {
  private container: HTMLElement;
  private selectedDifficulty: Difficulty = 'easy';
  private onPlay: (difficulty: Difficulty) => void;
  private onContinue: () => void;
  private onSettings: () => void;
  private onHistory: () => void;

  constructor(
    container: HTMLElement,
    callbacks: {
      onPlay: (difficulty: Difficulty) => void;
      onContinue: () => void;
      onSettings: () => void;
      onHistory: () => void;
    }
  ) {
    this.container = container;
    this.onPlay = callbacks.onPlay;
    this.onContinue = callbacks.onContinue;
    this.onSettings = callbacks.onSettings;
    this.onHistory = callbacks.onHistory;

    // Load saved difficulty preference
    const savedDifficulty = localStorage.getItem('preferredDifficulty');
    if (savedDifficulty && ['easy', 'medium', 'hard', 'expert'].includes(savedDifficulty)) {
      this.selectedDifficulty = savedDifficulty as Difficulty;
    }
  }

  async render(): Promise<void> {
    const progress = stateManager.getProgress();
    const state = stateManager.getState();
    const hasInProgress = state.currentPuzzle && !state.isComplete;

    // Load all puzzles to show progress
    try {
      const allPuzzles = await puzzleLoader.loadAll();

      this.container.innerHTML = `
        <div class="start-screen">
          <div class="start-header">
            <h1 class="game-title">Cross<span class="title-highlight">Math</span></h1>
            <p class="game-tagline">Logic meets arithmetic</p>
          </div>

          <div class="start-content">
            ${hasInProgress ? this.renderContinueSection(state) : ''}

            <div class="new-game-section">
              <h2 class="section-title">${hasInProgress ? 'New Game' : 'Start Playing'}</h2>

              <div class="difficulty-selector">
                ${this.renderDifficultyButton('easy', allPuzzles.easy, progress)}
                ${this.renderDifficultyButton('medium', allPuzzles.medium, progress)}
                ${this.renderDifficultyButton('hard', allPuzzles.hard, progress)}
                ${this.renderDifficultyButton('expert', allPuzzles.expert, progress)}
              </div>

              <button class="play-button">
                <span class="play-icon">▶</span>
                <span>Play</span>
              </button>
            </div>

            <div class="start-stats">
              <div class="stat-item">
                <span class="stat-value">${progress.completedPuzzles.length}</span>
                <span class="stat-label">Puzzles Solved</span>
              </div>
              <div class="stat-item">
                <span class="stat-value">${progress.totalScore.toLocaleString()}</span>
                <span class="stat-label">Total Score</span>
              </div>
            </div>
          </div>

          <div class="start-footer">
            <button class="history-button" aria-label="History">
              <span>📊</span>
              <span>History</span>
            </button>
            <button class="settings-button" aria-label="Settings">
              <span>⚙</span>
              <span>Settings</span>
            </button>
          </div>
        </div>
      `;

      this.attachEventListeners();
    } catch (error) {
      console.error('Failed to load puzzles:', error);
      // Fallback rendering without progress indicators
      this.renderFallback(progress);
    }
  }

  private renderDifficultyButton(
    difficulty: Difficulty,
    puzzles: Puzzle[],
    progress: Progress
  ): string {
    const completed = progress.completedPuzzles
      .filter(cp => cp.difficulty === difficulty).length;
    const total = puzzles.length;
    const isComplete = completed === total;
    const hasProgress = completed > 0;

    return `
      <button class="difficulty-option
                     ${this.selectedDifficulty === difficulty ? 'selected' : ''}
                     ${isComplete ? 'complete' : ''}"
              data-difficulty="${difficulty}">
        <span class="difficulty-name">${this.capitalizeFirst(difficulty)}</span>
        <span class="difficulty-desc">${this.getDifficultyDesc(difficulty)}</span>
        <span class="difficulty-progress ${isComplete ? 'complete' : hasProgress ? 'in-progress' : ''}">
          ${completed}/${total}${isComplete ? ' ✓' : ''}
        </span>
      </button>
    `;
  }

  private getDifficultyDesc(difficulty: Difficulty): string {
    switch (difficulty) {
      case 'easy': return '+ and -';
      case 'medium': return '+ - ×';
      case 'hard': return '+ - × ÷';
      case 'expert': return 'All ops';
    }
  }

  private capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  private renderFallback(progress: Progress): void {
    // Simplified rendering without puzzle loading (emergency fallback)
    this.container.innerHTML = `
      <div class="start-screen">
        <div class="start-header">
          <h1 class="game-title">Cross<span class="title-highlight">Math</span></h1>
          <p class="game-tagline">Logic meets arithmetic</p>
        </div>
        <div class="start-content">
          <div class="error-message">
            <p>⚠️ Unable to load puzzles. Please check your connection.</p>
          </div>
          <div class="start-stats">
            <div class="stat-item">
              <span class="stat-value">${progress.completedPuzzles.length}</span>
              <span class="stat-label">Puzzles Solved</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderContinueSection(state: any): string {
    const elapsed = state.startTime ? Math.floor((Date.now() - state.startTime) / 1000) : 0;
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    return `
      <div class="continue-section">
        <h2 class="section-title">Continue</h2>
        <button class="continue-button">
          <div class="continue-info">
            <span class="continue-difficulty">${state.currentPuzzle?.difficulty || 'Puzzle'}</span>
            <span class="continue-time">⏱ ${timeStr}</span>
          </div>
          <span class="continue-icon">→</span>
        </button>
      </div>
    `;
  }

  private attachEventListeners(): void {
    // Difficulty buttons
    this.container.querySelectorAll('.difficulty-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const difficulty = btn.getAttribute('data-difficulty') as Difficulty;
        this.selectedDifficulty = difficulty;
        localStorage.setItem('preferredDifficulty', difficulty);

        // Update UI
        this.container.querySelectorAll('.difficulty-option').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    // Play button
    const playBtn = this.container.querySelector('.play-button');
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        this.onPlay(this.selectedDifficulty);
      });
    }

    // Continue button
    const continueBtn = this.container.querySelector('.continue-button');
    if (continueBtn) {
      continueBtn.addEventListener('click', () => {
        this.onContinue();
      });
    }

    // History button
    const historyBtn = this.container.querySelector('.history-button');
    if (historyBtn) {
      historyBtn.addEventListener('click', () => {
        this.onHistory();
      });
    }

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
