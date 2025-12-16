import { GameState } from '../types';

export class NumberPoolRenderer {
  private container: HTMLElement;
  private poolElement: HTMLElement | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  render(state: GameState): void {
    if (!state.currentPuzzle) return;

    // Create or clear pool container
    if (!this.poolElement) {
      const poolContainer = document.createElement('div');
      poolContainer.className = 'number-pool-container';

      const label = document.createElement('div');
      label.className = 'number-pool-label';
      label.textContent = 'Numbers';

      this.poolElement = document.createElement('div');
      this.poolElement.className = 'number-pool';

      poolContainer.appendChild(label);
      poolContainer.appendChild(this.poolElement);
      this.container.appendChild(poolContainer);
    } else {
      this.poolElement.innerHTML = '';
    }

    // Render each number in the pool
    state.currentPuzzle.numberPool.forEach((value: number, index: number) => {
      const poolNumber = this.createPoolNumber(value, index, state);
      this.poolElement!.appendChild(poolNumber);
    });
  }

  private createPoolNumber(value: number, index: number, state: GameState): HTMLElement {
    const element = document.createElement('div');
    element.className = 'pool-number';
    element.textContent = value.toString();
    element.dataset.poolIndex = index.toString();
    element.dataset.value = value.toString();

    // Check if this pool index is used
    if (state.poolUsage.has(index)) {
      element.classList.add('used');
    }

    // Check if currently dragging
    if (state.dragging?.source === 'pool' && state.dragging.poolIndex === index) {
      element.classList.add('dragging');
    }

    return element;
  }

  updateDragging(poolIndex: number | null): void {
    if (!this.poolElement) return;

    // Remove previous dragging states
    this.poolElement.querySelectorAll('.dragging').forEach(el => {
      el.classList.remove('dragging');
    });

    // Add dragging to source
    if (poolIndex !== null) {
      const poolNumber = this.poolElement.querySelector(`[data-pool-index="${poolIndex}"]`);
      if (poolNumber) {
        poolNumber.classList.add('dragging');
      }
    }
  }

  animateReturn(poolIndex: number): void {
    if (!this.poolElement) return;

    const poolNumber = this.poolElement.querySelector(`[data-pool-index="${poolIndex}"]`);
    if (poolNumber) {
      poolNumber.classList.add('pop-in');
      setTimeout(() => {
        poolNumber.classList.remove('pop-in');
      }, 300);
    }
  }

  destroy(): void {
    if (this.poolElement && this.poolElement.parentElement) {
      this.poolElement.parentElement.remove();
      this.poolElement = null;
    }
  }
}
