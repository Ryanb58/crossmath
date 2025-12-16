import { stateManager } from './state/GameState';
import { buildVisualGrid } from './game/Puzzle';
import { GridRenderer } from './ui/GridRenderer';
import { NumberPoolRenderer } from './ui/NumberPoolRenderer';
import { HeaderRenderer } from './ui/HeaderRenderer';
import { ActionBarRenderer } from './ui/ActionBarRenderer';
import { DragDropManager } from './ui/DragDropManager';
import { puzzles } from './data/puzzles';

export class GameController {
  private gridRenderer: GridRenderer;
  private poolRenderer: NumberPoolRenderer;
  private headerRenderer: HeaderRenderer;
  private actionBarRenderer: ActionBarRenderer;
  private dragDropManager: DragDropManager;

  private gridContainer: HTMLElement;
  private poolContainer: HTMLElement;
  private headerContainer: HTMLElement;
  private actionBarContainer: HTMLElement;

  constructor() {
    // Create main app structure
    this.createAppStructure();

    // Get container elements
    this.headerContainer = document.getElementById('header-container')!;
    this.gridContainer = document.getElementById('grid-container')!;
    this.poolContainer = document.getElementById('pool-container')!;
    this.actionBarContainer = document.getElementById('action-bar-container')!;

    // Initialize renderers
    this.headerRenderer = new HeaderRenderer(this.headerContainer, {
      onBack: () => this.handleBack(),
      onRefresh: () => this.handleRefresh(),
      onSettings: () => this.handleSettings(),
    });

    this.gridRenderer = new GridRenderer(this.gridContainer);
    this.poolRenderer = new NumberPoolRenderer(this.poolContainer);

    this.actionBarRenderer = new ActionBarRenderer(this.actionBarContainer, {
      onSort: () => this.handleSort(),
      onUndo: () => this.handleUndo(),
      onHint: () => this.handleHint(),
    });

    // Initialize drag-drop manager
    this.dragDropManager = new DragDropManager({
      onDragUpdate: () => this.handleDragUpdate(),
    });
    this.dragDropManager.initialize();

    // Subscribe to state changes
    stateManager.subscribe(() => this.render());
  }

  private createAppStructure(): void {
    const app = document.getElementById('app');
    if (!app) return;

    app.innerHTML = `
      <div id="header-container"></div>
      <div id="game-container">
        <div id="grid-container"></div>
        <div id="pool-container"></div>
        <div id="action-bar-container"></div>
      </div>
    `;

    // Add styles to game container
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

  async start(puzzleId?: string): Promise<void> {
    // Load saved progress
    stateManager.load();
    const state = stateManager.getState();

    if (state.currentPuzzle && !puzzleId) {
      // Continue from saved state
      console.log('Resuming saved game...');
      this.render();
    } else {
      // Start new puzzle
      const puzzle = puzzleId
        ? puzzles.find(p => p.id === puzzleId) || puzzles[0]
        : puzzles[0];

      stateManager.loadPuzzle(puzzle);
      this.render();
    }

    // Show difficulty badge
    const currentState = stateManager.getState();
    if (currentState.currentPuzzle) {
      this.headerRenderer.showDifficulty(currentState.currentPuzzle.difficulty);
    }
  }

  private render(): void {
    const state = stateManager.getState();

    if (!state.currentPuzzle) {
      console.error('No puzzle loaded');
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
    const dropTarget = this.dragDropManager.getCurrentDropTarget();
    this.gridRenderer.updateDragOver(dropTarget);
  }

  private handleBack(): void {
    if (confirm('Return to level select? Current progress will be saved.')) {
      // TODO: Navigate to level select screen
      console.log('Back to level select');
    }
  }

  private handleRefresh(): void {
    if (confirm('Restart this puzzle? All progress will be lost.')) {
      const state = stateManager.getState();
      if (state.currentPuzzle) {
        stateManager.loadPuzzle(state.currentPuzzle);
      }
    }
  }

  private handleSettings(): void {
    this.showSettingsModal();
  }

  private handleSort(): void {
    // Sort the number pool (only visual, doesn't affect functionality)
    const state = stateManager.getState();
    if (!state.currentPuzzle) return;

    // Get unused numbers and sort them
    const unusedIndices: number[] = [];
    state.currentPuzzle.numberPool.forEach((_, index) => {
      if (!state.poolUsage.has(index)) {
        unusedIndices.push(index);
      }
    });

    // Sort by value
    unusedIndices.sort((a, b) => {
      const valA = state.currentPuzzle!.numberPool[a];
      const valB = state.currentPuzzle!.numberPool[b];
      return valA - valB;
    });

    // For now, just re-render (in a full implementation, we'd rearrange the DOM)
    this.poolRenderer.render(state);
  }

  private handleUndo(): void {
    stateManager.undo();
  }

  private handleHint(): void {
    const hint = stateManager.getHint();
    if (hint) {
      // Highlight the hinted cell
      this.gridRenderer.animatePlacement(hint.cellKey);

      // Optionally show a message
      this.showHintMessage(hint.cellKey, hint.value);
    }
  }

  private showHintMessage(_cellKey: string, value: number): void {
    // Create a temporary tooltip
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
            <button class="setting-option ${document.body.dataset.theme === 'light' ? 'active' : ''}" data-theme="light">Light</button>
            <button class="setting-option ${document.body.dataset.theme === 'dark' ? 'active' : ''}" data-theme="dark">Dark</button>
          </div>
        </div>
        <div class="setting-group">
          <label class="setting-label">Font Size</label>
          <div class="setting-options">
            <button class="setting-option ${document.body.dataset.largeFont === 'false' ? 'active' : ''}" data-large-font="false">Normal</button>
            <button class="setting-option ${document.body.dataset.largeFont === 'true' ? 'active' : ''}" data-large-font="true">Large</button>
          </div>
        </div>
        <div class="setting-group">
          <label class="setting-label">Division Sign</label>
          <div class="setting-options">
            <button class="setting-option ${document.body.dataset.divisionSign === '÷' ? 'active' : ''}" data-division-sign="÷">÷</button>
            <button class="setting-option ${document.body.dataset.divisionSign === ':' ? 'active' : ''}" data-division-sign=":">:</button>
          </div>
        </div>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Handle close
    const closeBtn = modal.querySelector('.modal-close');
    closeBtn?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });

    // Handle setting changes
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

        // Update active state
        group?.querySelectorAll('.setting-option').forEach(opt => opt.classList.remove('active'));
        target.classList.add('active');

        // Re-render to apply changes
        this.render();
      });
    });
  }

  private showCompletionScreen(state: any): void {
    const overlay = document.createElement('div');
    overlay.className = 'completion-overlay';

    const content = document.createElement('div');
    content.className = 'completion-content';

    const elapsedTime = Math.floor((Date.now() - state.startTime) / 1000);
    const minutes = Math.floor(elapsedTime / 60);
    const seconds = elapsedTime % 60;

    content.innerHTML = `
      <div class="completion-title">🎉 Puzzle Complete!</div>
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
        <button class="button-secondary" data-action="restart">Restart</button>
        <button class="button-primary" data-action="next">Next Puzzle</button>
      </div>
    `;

    overlay.appendChild(content);
    document.body.appendChild(overlay);

    // Handle buttons
    content.querySelector('[data-action="restart"]')?.addEventListener('click', () => {
      overlay.remove();
      this.handleRefresh();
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
    const nextPuzzle = puzzles[currentIndex + 1] || puzzles[0];

    stateManager.loadPuzzle(nextPuzzle);
    this.headerRenderer.showDifficulty(nextPuzzle.difficulty);
  }

  destroy(): void {
    this.gridRenderer.destroy();
    this.poolRenderer.destroy();
    this.headerRenderer.destroy();
    this.actionBarRenderer.destroy();
    this.dragDropManager.destroy();
  }
}
