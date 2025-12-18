import { stateManager } from './state/GameState';
import { buildVisualGrid } from './game/Puzzle';
import { puzzleLoader } from './data/PuzzleLoader';
import { GridRenderer } from './ui/GridRenderer';
import { NumberPoolRenderer } from './ui/NumberPoolRenderer';
import { HeaderRenderer } from './ui/HeaderRenderer';
import { ActionBarRenderer } from './ui/ActionBarRenderer';
import { DragDropManager } from './ui/DragDropManager';
import { StartScreen } from './ui/StartScreen';
import { HistoryScreen } from './ui/HistoryScreen';
import { GameState, Difficulty, CompletedPuzzle } from './types';

type Screen = 'start' | 'game' | 'history';

export class GameController {
  private currentScreen: Screen = 'start';
  private appContainer: HTMLElement;

  // Start screen
  private startScreen: StartScreen | null = null;

  // History screen
  private historyScreen: HistoryScreen | null = null;

  // Game screen components
  private gridRenderer: GridRenderer | null = null;
  private poolRenderer: NumberPoolRenderer | null = null;
  private headerRenderer: HeaderRenderer | null = null;
  private actionBarRenderer: ActionBarRenderer | null = null;
  private dragDropManager: DragDropManager | null = null;

  constructor() {
    this.appContainer = document.getElementById('app')!;

    // Subscribe to state changes
    stateManager.subscribe(() => {
      if (this.currentScreen === 'game') {
        this.renderGame();
      }
    });
  }

  async start(): Promise<void> {
    // Load saved progress
    stateManager.load();
    this.showStartScreen();
  }

  private showStartScreen(): void {
    this.currentScreen = 'start';
    this.destroyGameComponents();
    this.destroyHistoryScreen();

    this.appContainer.innerHTML = '<div id="start-container"></div>';
    const container = document.getElementById('start-container')!;

    this.startScreen = new StartScreen(container, {
      onPlay: (difficulty) => this.playNewPuzzle(difficulty),
      onContinue: () => this.continuePuzzle(),
      onSettings: () => this.showSettingsModal(),
      onHistory: () => this.showHistoryScreen(),
    });

    this.startScreen.render().catch(error => {
      console.error('Failed to render start screen:', error);
    });
  }

  private async playNewPuzzle(difficulty: Difficulty): Promise<void> {
    try {
      const progress = stateManager.getProgress();
      const completedIds = progress.completedPuzzles
        .filter(cp => cp.difficulty === difficulty)
        .map(cp => cp.puzzleId);

      // Get next uncompleted puzzle
      const puzzle = await puzzleLoader.getNextPuzzle(difficulty, completedIds);

      if (puzzle) {
        stateManager.loadPuzzle(puzzle);
        this.showGameScreen();
      } else {
        // All puzzles completed - replay from start
        const puzzles = await puzzleLoader.getPuzzlesByDifficulty(difficulty);
        if (puzzles.length > 0) {
          stateManager.loadPuzzle(puzzles[0]);
          this.showGameScreen();
          this.showAllCompletedMessage(difficulty);
        }
      }
    } catch (error) {
      console.error('Failed to load puzzle:', error);
      this.showErrorMessage('Failed to load puzzle. Please check your connection and try again.');
    }
  }

  private continuePuzzle(): void {
    // Just show the game screen - puzzle is already loaded
    this.showGameScreen();
  }

  private showGameScreen(): void {
    this.currentScreen = 'game';
    this.destroyStartScreen();
    this.destroyHistoryScreen();
    this.createGameStructure();
    this.initializeGameComponents();
    this.renderGame();

    // Show difficulty badge
    const state = stateManager.getState();
    if (state.currentPuzzle && this.headerRenderer) {
      this.headerRenderer.showDifficulty(state.currentPuzzle.difficulty);
    }
  }

  private showHistoryScreen(): void {
    this.currentScreen = 'history';
    this.destroyStartScreen();
    this.destroyGameComponents();

    this.appContainer.innerHTML = '<div id="history-container"></div>';
    const container = document.getElementById('history-container')!;

    this.historyScreen = new HistoryScreen(container, {
      onBack: () => this.showStartScreen(),
      onViewPuzzle: (puzzle) => this.viewCompletedPuzzle(puzzle),
    });

    this.historyScreen.render();
  }

  private viewCompletedPuzzle(completedPuzzle: CompletedPuzzle): void {
    if (!completedPuzzle.puzzle) return;

    this.currentScreen = 'game';
    this.destroyStartScreen();
    this.destroyHistoryScreen();

    // Create a read-only view structure
    this.appContainer.innerHTML = `
      <div class="history-view-header">
        <button class="history-back-button" aria-label="Back">←</button>
        <div class="history-view-info">
          <span class="difficulty-badge difficulty-${completedPuzzle.difficulty}">${completedPuzzle.difficulty}</span>
          <span class="history-view-date">${this.formatHistoryDate(completedPuzzle.completedAt)}</span>
        </div>
        <div class="history-view-stats">
          <span>⏱ ${this.formatHistoryTime(completedPuzzle.timeTaken)}</span>
          <span>⭐ ${completedPuzzle.finalScore}</span>
        </div>
      </div>
      <div id="game-container">
        <div id="grid-container"></div>
      </div>
    `;

    const gameContainer = document.getElementById('game-container');
    if (gameContainer) {
      gameContainer.style.cssText = `
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--spacing-lg);
        padding: var(--spacing-lg);
        max-width: 800px;
        margin: 0 auto;
      `;
    }

    // Render the solved puzzle grid (read-only)
    const gridContainer = document.getElementById('grid-container')!;
    this.gridRenderer = new GridRenderer(gridContainer);
    const visualGrid = buildVisualGrid(completedPuzzle.puzzle);

    // Create a mock game state for rendering
    const mockState: GameState = {
      currentPuzzle: completedPuzzle.puzzle,
      placements: new Map(),
      poolUsage: new Map(),
      dragging: null,
      moveHistory: [],
      hintsUsed: completedPuzzle.hintsUsed,
      hintsRemaining: 0,
      startTime: 0,
      score: completedPuzzle.finalScore,
      isComplete: true,
    };

    this.gridRenderer.render(visualGrid, mockState);

    // Add back button handler
    const backBtn = this.appContainer.querySelector('.history-back-button');
    backBtn?.addEventListener('click', () => {
      this.destroyGameComponents();
      this.showHistoryScreen();
    });
  }

  private formatHistoryDate(timestamp: number): string {
    if (timestamp === 0) return '';
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  private formatHistoryTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  private destroyHistoryScreen(): void {
    if (this.historyScreen) {
      this.historyScreen.destroy();
      this.historyScreen = null;
    }
  }

  private createGameStructure(): void {
    this.appContainer.innerHTML = `
      <div id="header-container"></div>
      <div id="game-container">
        <div id="grid-container"></div>
        <div id="pool-container"></div>
        <div id="action-bar-container"></div>
      </div>
    `;

    const gameContainer = document.getElementById('game-container');
    if (gameContainer) {
      gameContainer.style.cssText = `
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--spacing-lg);
        padding: var(--spacing-lg);
        max-width: 800px;
        margin: 0 auto;
      `;
    }
  }

  private initializeGameComponents(): void {
    const headerContainer = document.getElementById('header-container')!;
    const gridContainer = document.getElementById('grid-container')!;
    const poolContainer = document.getElementById('pool-container')!;
    const actionBarContainer = document.getElementById('action-bar-container')!;

    this.headerRenderer = new HeaderRenderer(headerContainer, {
      onBack: () => this.handleBack(),
      onRefresh: () => this.handleRefresh(),
      onSettings: () => this.showSettingsModal(),
    });

    this.gridRenderer = new GridRenderer(gridContainer);
    this.poolRenderer = new NumberPoolRenderer(poolContainer);

    this.actionBarRenderer = new ActionBarRenderer(actionBarContainer, {
      onSort: () => this.handleSort(),
      onUndo: () => this.handleUndo(),
      onHint: () => this.handleHint(),
    });

    this.dragDropManager = new DragDropManager({
      onDragUpdate: () => this.handleDragUpdate(),
    });
    this.dragDropManager.initialize();
  }

  private renderGame(): void {
    const state = stateManager.getState();

    if (!state.currentPuzzle) {
      console.error('No puzzle loaded');
      return;
    }

    if (!this.gridRenderer || !this.headerRenderer || !this.poolRenderer || !this.actionBarRenderer) {
      return;
    }

    // Build visual grid
    const visualGrid = buildVisualGrid(state.currentPuzzle);

    // Render all components
    this.headerRenderer.render(state);
    this.gridRenderer.render(visualGrid, state);
    this.poolRenderer.render(state);
    this.actionBarRenderer.render(state);

    // Check for completion
    if (state.isComplete) {
      this.showCompletionScreen(state);
    }
  }

  private handleDragUpdate(): void {
    if (this.dragDropManager && this.gridRenderer) {
      const dropTarget = this.dragDropManager.getCurrentDropTarget();
      this.gridRenderer.updateDragOver(dropTarget);
    }
  }

  private handleBack(): void {
    // Go back to start screen (progress is auto-saved)
    this.showStartScreen();
  }

  private handleRefresh(): void {
    if (confirm('Restart this puzzle? All progress will be lost.')) {
      const state = stateManager.getState();
      if (state.currentPuzzle) {
        stateManager.loadPuzzle(state.currentPuzzle);
      }
    }
  }

  private handleSort(): void {
    stateManager.sortPool();
  }

  private handleUndo(): void {
    stateManager.undo();
  }

  private handleHint(): void {
    const hint = stateManager.getHint();
    if (hint && this.gridRenderer) {
      this.gridRenderer.highlightHint(hint.cellKey);
      this.showHintMessage(hint.cellKey, hint.value);
    }
  }

  private showHintMessage(_cellKey: string, value: number): void {
    const tooltip = document.createElement('div');
    tooltip.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: var(--accent-color);
      color: white;
      padding: var(--spacing-md) var(--spacing-lg);
      border-radius: var(--radius-md);
      font-weight: 600;
      z-index: 1000;
      animation: fade-in 0.3s ease-out;
    `;
    tooltip.textContent = `Try placing ${value} in the highlighted cell`;
    document.body.appendChild(tooltip);

    setTimeout(() => {
      tooltip.style.animation = 'fade-out 0.3s ease-out';
      setTimeout(() => tooltip.remove(), 300);
    }, 2000);
  }

  private showSettingsModal(): void {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const modal = document.createElement('div');
    modal.className = 'modal';

    modal.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">Settings</h2>
        <button class="modal-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <div class="setting-group">
          <label class="setting-label">Theme</label>
          <div class="setting-options">
            <button class="setting-option ${document.body.dataset.theme === 'light' || !document.body.dataset.theme ? 'active' : ''}" data-theme="light">Light</button>
            <button class="setting-option ${document.body.dataset.theme === 'dark' ? 'active' : ''}" data-theme="dark">Dark</button>
          </div>
        </div>
        <div class="setting-group">
          <label class="setting-label">Font Size</label>
          <div class="setting-options">
            <button class="setting-option ${document.body.dataset.largeFont !== 'true' ? 'active' : ''}" data-large-font="false">Normal</button>
            <button class="setting-option ${document.body.dataset.largeFont === 'true' ? 'active' : ''}" data-large-font="true">Large</button>
          </div>
        </div>
        <div class="setting-group">
          <label class="setting-label">Division Sign</label>
          <div class="setting-options">
            <button class="setting-option ${!document.body.dataset.divisionSign || document.body.dataset.divisionSign === '÷' ? 'active' : ''}" data-division-sign="÷">÷</button>
            <button class="setting-option ${document.body.dataset.divisionSign === ':' ? 'active' : ''}" data-division-sign=":">:</button>
            <button class="setting-option ${document.body.dataset.divisionSign === '/' ? 'active' : ''}" data-division-sign="/">/</button>
          </div>
        </div>
        <div class="setting-group">
          <label class="setting-label">Advanced</label>
          <button class="hard-refresh-button">Hard Refresh App</button>
          <div class="setting-help">Clears cache and reloads the app (requires internet connection)</div>
        </div>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const closeBtn = modal.querySelector('.modal-close');
    closeBtn?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });

    modal.querySelectorAll('.setting-option').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const group = target.closest('.setting-group');

        if (target.dataset.theme) {
          document.body.dataset.theme = target.dataset.theme;
          localStorage.setItem('theme', target.dataset.theme);
        } else if (target.dataset.largeFont) {
          document.body.dataset.largeFont = target.dataset.largeFont;
          localStorage.setItem('largeFont', target.dataset.largeFont);
        } else if (target.dataset.divisionSign) {
          document.body.dataset.divisionSign = target.dataset.divisionSign;
          localStorage.setItem('divisionSign', target.dataset.divisionSign);
        }

        group?.querySelectorAll('.setting-option').forEach(opt => opt.classList.remove('active'));
        target.classList.add('active');

        if (this.currentScreen === 'game') {
          this.renderGame();
        } else if (this.startScreen) {
          this.startScreen.render();
        }
      });
    });

    // Hard refresh button
    const hardRefreshBtn = modal.querySelector('.hard-refresh-button');
    hardRefreshBtn?.addEventListener('click', () => {
      this.handleHardRefresh(overlay);
    });
  }

  private async handleHardRefresh(overlay: HTMLElement): Promise<void> {
    // Check if online
    if (!navigator.onLine) {
      alert('You must be online to perform a hard refresh. Please connect to the internet and try again.');
      return;
    }

    // Show confirmation dialog
    const confirmed = confirm(
      'Hard Refresh will clear all cached data and reload the app. This requires an active internet connection.\n\n' +
      'Your game progress will be preserved, but you may lose any unsaved settings.\n\n' +
      'Continue with hard refresh?'
    );

    if (!confirmed) {
      return;
    }

    try {
      // Clear all caches if service worker is available
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
      }

      // Close the modal
      overlay.remove();

      // Force reload from server
      window.location.reload();
    } catch (error) {
      console.error('Error during hard refresh:', error);
      alert('Failed to clear cache. Please try refreshing your browser manually.');
    }
  }

  private showCompletionScreen(state: GameState): void {
    // Prevent showing multiple completion screens
    if (document.querySelector('.completion-overlay')) return;

    // Stop the timer
    this.headerRenderer?.stopTimer();

    // Trigger celebration animation on grid
    this.gridRenderer?.celebrateCompletion();

    // Create confetti
    this.createConfetti();

    const overlay = document.createElement('div');
    overlay.className = 'completion-overlay';

    const content = document.createElement('div');
    content.className = 'completion-content';

    const elapsedTime = Math.floor((Date.now() - state.startTime) / 1000);
    const minutes = Math.floor(elapsedTime / 60);
    const seconds = elapsedTime % 60;

    content.innerHTML = `
      <div class="completion-title">Puzzle Complete!</div>
      <div class="completion-stats">
        <div class="completion-stat">
          <span class="stat-label">Time</span>
          <span class="stat-value">${minutes}:${seconds.toString().padStart(2, '0')}</span>
        </div>
        <div class="completion-stat">
          <span class="stat-label">Score</span>
          <span class="stat-value">${state.score.toLocaleString()}</span>
        </div>
        <div class="completion-stat">
          <span class="stat-label">Hints Used</span>
          <span class="stat-value">${state.hintsUsed}</span>
        </div>
      </div>
      <div class="completion-buttons">
        <button class="button-secondary" data-action="menu">Menu</button>
        <button class="button-primary" data-action="next">Next Puzzle</button>
      </div>
    `;

    overlay.appendChild(content);
    document.body.appendChild(overlay);

    content.querySelector('[data-action="menu"]')?.addEventListener('click', () => {
      overlay.remove();
      this.showStartScreen();
    });

    content.querySelector('[data-action="next"]')?.addEventListener('click', () => {
      overlay.remove();
      this.playNextPuzzle();
    });
  }

  private createConfetti(): void {
    const container = document.createElement('div');
    container.className = 'confetti-container';
    document.body.appendChild(container);

    const colors = ['#4a90d9', '#4caf50', '#ff9800', '#e91e63', '#9c27b0'];

    for (let i = 0; i < 50; i++) {
      const confetti = document.createElement('div');
      confetti.className = 'confetti';
      confetti.style.left = `${Math.random() * 100}%`;
      confetti.style.animationDelay = `${Math.random() * 0.5}s`;
      confetti.style.animationDuration = `${2 + Math.random() * 2}s`;
      confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
      container.appendChild(confetti);
    }

    // Clean up after animation
    setTimeout(() => {
      container.remove();
    }, 4000);
  }

  private async playNextPuzzle(): Promise<void> {
    const state = stateManager.getState();
    if (!state.currentPuzzle) return;

    const difficulty = state.currentPuzzle.difficulty;

    try {
      const progress = stateManager.getProgress();
      const completedIds = progress.completedPuzzles
        .filter(cp => cp.difficulty === difficulty)
        .map(cp => cp.puzzleId);

      // Get next puzzle in sequence
      const nextPuzzle = await puzzleLoader.getNextPuzzle(difficulty, completedIds);

      if (nextPuzzle) {
        stateManager.loadPuzzle(nextPuzzle);
      } else {
        // All puzzles completed for this difficulty
        this.showAllPuzzlesCompletedModal(difficulty);
        return;
      }

      // Re-initialize components
      this.destroyGameComponents();
      this.createGameStructure();
      this.initializeGameComponents();
      this.renderGame();

      if (this.headerRenderer) {
        this.headerRenderer.showDifficulty(difficulty);
      }
    } catch (error) {
      console.error('Failed to load next puzzle:', error);
      this.showStartScreen();
    }
  }

  private destroyStartScreen(): void {
    if (this.startScreen) {
      this.startScreen.destroy();
      this.startScreen = null;
    }
  }

  private destroyGameComponents(): void {
    this.gridRenderer?.destroy();
    this.poolRenderer?.destroy();
    this.headerRenderer?.destroy();
    this.actionBarRenderer?.destroy();
    this.dragDropManager?.destroy();

    this.gridRenderer = null;
    this.poolRenderer = null;
    this.headerRenderer = null;
    this.actionBarRenderer = null;
    this.dragDropManager = null;
  }

  /**
   * Show modal when all puzzles in difficulty are complete
   */
  private async showAllPuzzlesCompletedModal(difficulty: Difficulty): Promise<void> {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const modal = document.createElement('div');
    modal.className = 'modal celebration-modal';

    modal.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">🎉 All ${difficulty} Puzzles Complete!</h2>
      </div>
      <div class="modal-body">
        <p>Congratulations! You've completed all ${difficulty} level puzzles.</p>
        <p>Try a different difficulty or replay your favorites from the History screen.</p>
      </div>
      <div class="modal-footer">
        <button class="button-secondary" data-action="replay">Replay ${difficulty}</button>
        <button class="button-primary" data-action="menu">Back to Menu</button>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    modal.querySelector('[data-action="menu"]')?.addEventListener('click', () => {
      overlay.remove();
      this.showStartScreen();
    });

    modal.querySelector('[data-action="replay"]')?.addEventListener('click', async () => {
      overlay.remove();
      // Replay first puzzle of this difficulty
      const puzzles = await puzzleLoader.getPuzzlesByDifficulty(difficulty);
      if (puzzles.length > 0) {
        stateManager.loadPuzzle(puzzles[0]);
        this.destroyGameComponents();
        this.createGameStructure();
        this.initializeGameComponents();
        this.renderGame();
        if (this.headerRenderer) {
          this.headerRenderer.showDifficulty(difficulty);
        }
      }
    });
  }

  /**
   * Show brief message that all puzzles are completed (less intrusive than modal)
   */
  private showAllCompletedMessage(difficulty: Difficulty): void {
    const message = document.createElement('div');
    message.className = 'toast-message';
    message.textContent = `All ${difficulty} puzzles completed! Replaying from start.`;
    document.body.appendChild(message);

    setTimeout(() => {
      message.classList.add('fade-out');
      setTimeout(() => message.remove(), 300);
    }, 3000);
  }

  /**
   * Show error message to user
   */
  private showErrorMessage(text: string): void {
    const message = document.createElement('div');
    message.className = 'toast-message error';
    message.textContent = text;
    document.body.appendChild(message);

    setTimeout(() => {
      message.classList.add('fade-out');
      setTimeout(() => message.remove(), 300);
    }, 5000);
  }

  destroy(): void {
    this.destroyStartScreen();
    this.destroyHistoryScreen();
    this.destroyGameComponents();
  }
}
