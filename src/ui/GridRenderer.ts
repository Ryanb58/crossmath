import { VisualGrid, VisualCell, cellKey, GameState, EquationCell } from '../types';
import { isEquationValid } from '../game/Equation';

export class GridRenderer {
  private container: HTMLElement;
  private gridElement: HTMLElement | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  render(visualGrid: VisualGrid, state: GameState): void {
    // Create or clear grid element
    if (!this.gridElement) {
      this.gridElement = document.createElement('div');
      this.gridElement.className = 'puzzle-grid';
      this.container.appendChild(this.gridElement);
    } else {
      this.gridElement.innerHTML = '';
    }

    // Set CSS Grid dimensions
    this.gridElement.style.gridTemplateColumns = `repeat(${visualGrid.width}, 1fr)`;
    this.gridElement.style.gridTemplateRows = `repeat(${visualGrid.height}, 1fr)`;
    this.gridElement.style.setProperty('--grid-cols', visualGrid.width.toString());

    // Render each cell
    visualGrid.cells.forEach((cell, key) => {
      const cellElement = this.createCellElement(cell, key, state);
      this.gridElement!.appendChild(cellElement);
    });
  }

  private createCellElement(cell: VisualCell, key: string, state: GameState): HTMLElement {
    const element = document.createElement('div');
    element.className = 'cell';
    element.dataset.cellKey = key;

    // Position in grid (1-indexed for CSS Grid)
    element.style.gridColumn = `${cell.col + 1}`;
    element.style.gridRow = `${cell.row + 1}`;

    // Add type class
    element.classList.add(cell.type);

    // Add intersection class if cell belongs to multiple equations
    if (cell.equations.length > 1) {
      element.classList.add('intersection');
    }

    // Render content based on cell type
    switch (cell.type) {
      case 'number':
        this.renderNumberCell(element, cell, key, state);
        break;
      case 'operator':
        this.renderOperatorCell(element, cell);
        break;
      case 'equals':
        element.textContent = '=';
        break;
      case 'result':
        element.textContent = cell.value?.toString() || '';
        break;
    }

    return element;
  }

  private renderNumberCell(
    element: HTMLElement,
    cell: VisualCell,
    key: string,
    state: GameState
  ): void {
    if (cell.value !== null && cell.value !== undefined) {
      // Given number (pre-filled)
      element.textContent = cell.value.toString();
      element.classList.add('given');
    } else if (state.placements.has(key)) {
      // Player-placed number
      const value = state.placements.get(key)!;
      element.textContent = value.toString();
      element.classList.add('filled');

      // Check if this cell is in a completed equation
      const isValid = this.isCellInValidEquation(cell, key, state);
      if (isValid !== null) {
        element.classList.add(isValid ? 'correct' : 'incorrect');
      }
    } else {
      // Empty cell - can be a drop target
      element.classList.add('empty');
      element.dataset.dropTarget = 'true';
    }
  }

  private renderOperatorCell(element: HTMLElement, cell: VisualCell): void {
    // Use division sign preference if available (from settings)
    const divisionSign = document.body.dataset.divisionSign || '÷';
    const operator = cell.value === '÷' ? divisionSign : cell.value;
    element.textContent = operator?.toString() || '';
  }

  private isCellInValidEquation(
    cell: VisualCell,
    _key: string,
    state: GameState
  ): boolean | null {
    if (!state.currentPuzzle) return null;

    // Check each equation this cell belongs to
    for (const eqId of cell.equations) {
      const equation = state.currentPuzzle.equations.find(eq => eq.id === eqId);
      if (!equation) continue;

      // Check if all cells in equation are filled
      const allFilled = equation.cells.every((c: EquationCell) => {
        if (c.type !== 'number') return true;
        if (c.value !== null) return true; // Given cell
        const ck = `${c.row},${c.col}`;
        return state.placements.has(ck);
      });

      if (allFilled) {
        // Build given values map
        const givenValues = new Map<string, number>();
        state.currentPuzzle.givenCells?.forEach((gc) => {
          givenValues.set(cellKey(gc.row, gc.col), gc.value);
        });

        const isValid = isEquationValid(equation, state.placements, givenValues);
        if (!isValid) return false; // If any equation is invalid, mark as incorrect
      }
    }

    return true; // All equations are valid
  }

  updateDragOver(cellKey: string | null): void {
    if (!this.gridElement) return;

    // Remove previous drag-over states
    this.gridElement.querySelectorAll('.drag-over').forEach(el => {
      el.classList.remove('drag-over');
    });

    // Add drag-over to target cell
    if (cellKey) {
      const targetCell = this.gridElement.querySelector(`[data-cell-key="${cellKey}"]`);
      if (targetCell && targetCell.classList.contains('empty')) {
        targetCell.classList.add('drag-over');
      }
    }
  }

  animatePlacement(cellKey: string): void {
    if (!this.gridElement) return;

    const cellElement = this.gridElement.querySelector(`[data-cell-key="${cellKey}"]`);
    if (cellElement) {
      cellElement.classList.add('placing');
      setTimeout(() => {
        cellElement.classList.remove('placing');
      }, 300);
    }
  }

  highlightHint(cellKey: string): void {
    if (!this.gridElement) return;

    // Remove any existing hint highlights
    this.gridElement.querySelectorAll('.hint-highlight').forEach(el => {
      el.classList.remove('hint-highlight');
    });

    const cellElement = this.gridElement.querySelector(`[data-cell-key="${cellKey}"]`);
    if (cellElement) {
      cellElement.classList.add('hint-highlight');
      // Auto-remove after 3 seconds
      setTimeout(() => {
        cellElement.classList.remove('hint-highlight');
      }, 3000);
    }
  }

  celebrateCompletion(): void {
    if (!this.gridElement) return;

    // Add celebration animation to all cells
    const cells = this.gridElement.querySelectorAll('.cell');
    cells.forEach((cell, index) => {
      setTimeout(() => {
        cell.classList.add('celebrating');
        setTimeout(() => {
          cell.classList.remove('celebrating');
        }, 500);
      }, index * 30);
    });
  }

  animateInvalid(cellKey: string): void {
    if (!this.gridElement) return;

    const cellElement = this.gridElement.querySelector(`[data-cell-key="${cellKey}"]`);
    if (cellElement) {
      cellElement.classList.add('shake');
      setTimeout(() => {
        cellElement.classList.remove('shake');
      }, 500);
    }
  }

  destroy(): void {
    if (this.gridElement) {
      this.gridElement.remove();
      this.gridElement = null;
    }
  }
}
