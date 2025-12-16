import { GameState } from '../types';

export class ActionBarRenderer {
  private container: HTMLElement;
  private actionBarElement: HTMLElement | null = null;
  private onSort?: () => void;
  private onUndo?: () => void;
  private onHint?: () => void;

  constructor(container: HTMLElement, callbacks?: {
    onSort?: () => void;
    onUndo?: () => void;
    onHint?: () => void;
  }) {
    this.container = container;
    this.onSort = callbacks?.onSort;
    this.onUndo = callbacks?.onUndo;
    this.onHint = callbacks?.onHint;
  }

  render(state: GameState): void {
    if (!this.actionBarElement) {
      this.actionBarElement = this.createActionBar();
      this.container.appendChild(this.actionBarElement);
    }

    this.updateActionBar(state);
  }

  private createActionBar(): HTMLElement {
    const actionBar = document.createElement('div');
    actionBar.className = 'action-bar';

    // Sort button
    const sortBtn = document.createElement('button');
    sortBtn.className = 'action-button sort-button';
    sortBtn.innerHTML = '<span>⇅</span><span>Sort</span>';
    sortBtn.title = 'Sort numbers in pool';
    sortBtn.addEventListener('click', () => this.onSort?.());

    // Undo button
    const undoBtn = document.createElement('button');
    undoBtn.className = 'action-button undo-button';
    undoBtn.innerHTML = '<span>↶</span><span>Undo</span>';
    undoBtn.title = 'Undo last move';
    undoBtn.dataset.action = 'undo';
    undoBtn.addEventListener('click', () => this.onUndo?.());

    // Hint button
    const hintBtn = document.createElement('button');
    hintBtn.className = 'action-button hint-button';
    hintBtn.innerHTML = `
      <span>💡</span>
      <span>Hint</span>
      <span class="hint-count">(0)</span>
    `;
    hintBtn.title = 'Get a hint';
    hintBtn.dataset.action = 'hint';
    hintBtn.addEventListener('click', () => this.onHint?.());

    actionBar.appendChild(sortBtn);
    actionBar.appendChild(undoBtn);
    actionBar.appendChild(hintBtn);

    return actionBar;
  }

  private updateActionBar(state: GameState): void {
    if (!this.actionBarElement) return;

    // Update undo button state
    const undoBtn = this.actionBarElement.querySelector('[data-action="undo"]') as HTMLButtonElement;
    if (undoBtn) {
      undoBtn.disabled = state.moveHistory.length === 0;
    }

    // Update hint button
    const hintBtn = this.actionBarElement.querySelector('[data-action="hint"]') as HTMLButtonElement;
    const hintCount = this.actionBarElement.querySelector('.hint-count');
    if (hintBtn && hintCount) {
      hintCount.textContent = `(${state.hintsRemaining})`;
      hintBtn.disabled = state.hintsRemaining === 0 || state.isComplete;
    }
  }

  destroy(): void {
    if (this.actionBarElement) {
      this.actionBarElement.remove();
      this.actionBarElement = null;
    }
  }
}
