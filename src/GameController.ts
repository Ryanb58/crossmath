import { stateManager } from './state/GameState';
import { buildVisualGrid } from './game/Puzzle';
import { GridRenderer } from './ui/GridRenderer';
import { NumberPoolRenderer } from './ui/NumberPoolRenderer';
import { HeaderRenderer } from './ui/HeaderRenderer';
import { ActionBarRenderer } from './ui/ActionBarRenderer';
import { DragDropManager } from './ui/DragDropManager';
import { StartScreen } from './ui/StartScreen';
import { puzzles, getPuzzleById } from './data/puzzles';
import { GameState } from './types';

type Screen = 'start' | 'game';

export class GameController {
  private currentScreen: Screen = 'start';
  private appContainer: HTMLElement;

  // Start screen
  private startScreen: StartScreen | null = null;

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

    this.appContainer.innerHTML = '<div id="start-container"></div>';
    const container = document.getElementById('start-container')!;

    this.startScreen = new StartScreen(container, {
      onPlayPuzzle: (puzzleId) => this.playPuzzle(puzzleId),
      onSettings: () => this.showSettingsModal(),
    });

    this.startScreen.render();
  }

  private playPuzzle(puzzleId: string): void {
    const puzzle = getPuzzleById(puzzleId);
    if (!puzzle) {
      console.error('Puzzle not found:', puzzleId);
      return;
    }

    // Check if we're resuming the same puzzle
    const state = stateManager.getState();
    if (state.currentPuzzle?.id !== puzzleId) {
      stateManager.loadPuzzle(puzzle);
    }

    this.showGameScreen();
  }

  private showGameScreen(): void {
    this.currentScreen = 'game';
    this.destroyStartScreen();
    this.createGameStructure();
    this.initializeGameComponents();
    this.renderGame();

    // Show difficulty badge
    const state = stateManager.getState();
    if (state.currentPuzzle && this.headerRenderer) {
      this.headerRenderer.showDifficulty(state.currentPuzzle.difficulty);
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
    const state = stateManager.getState();
    if (!state.currentPuzzle || !this.poolRenderer) return;

    const unusedIndices: number[] = [];
    state.currentPuzzle.numberPool.forEach((_: number, index: number) => {
      if (!state.poolUsage.has(index)) {
        unusedIndices.push(index);
      }
    });

    unusedIndices.sort((a, b) => {
      const valA = state.currentPuzzle!.numberPool[a];
      const valB = state.currentPuzzle!.numberPool[b];
      return valA - valB;
    });

    this.poolRenderer.render(state);
  }

  private handleUndo(): void {
    stateManager.undo();
  }

  private handleHint(): void {
    const hint = stateManager.getHint();
    if (hint && this.gridRenderer) {
      this.gridRenderer.animatePlacement(hint.cellKey);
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
            <button class="setting-option ${document.body.dataset.divisionSign !== ':' ? 'active' : ''}" data-division-sign="÷">÷</button>
            <button class="setting-option ${document.body.dataset.divisionSign === ':' ? 'active' : ''}" data-division-sign=":">:</button>
          </div>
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
  }

  private showCompletionScreen(state: GameState): void {
    // Prevent showing multiple completion screens
    if (document.querySelector('.completion-overlay')) return;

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
          <span class="stat-value">${state.score}</span>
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
      this.loadNextPuzzle();
    });
  }

  private loadNextPuzzle(): void {
    const state = stateManager.getState();
    if (!state.currentPuzzle) return;

    const currentIndex = puzzles.findIndex(p => p.id === state.currentPuzzle!.id);
    const nextPuzzle = puzzles[currentIndex + 1];

    if (nextPuzzle) {
      stateManager.loadPuzzle(nextPuzzle);
      if (this.headerRenderer) {
        this.headerRenderer.showDifficulty(nextPuzzle.difficulty);
      }
    } else {
      // No more puzzles, go back to menu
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

  destroy(): void {
    this.destroyStartScreen();
    this.destroyGameComponents();
  }
}
