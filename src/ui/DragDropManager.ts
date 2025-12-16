import { stateManager } from '../state/GameState';

interface DragGhost {
  element: HTMLElement;
  offsetX: number;
  offsetY: number;
}

export class DragDropManager {
  private dragGhost: DragGhost | null = null;
  private dragSourceType: 'pool' | 'cell' | null = null;
  private dragSourceIndex: number | null = null;
  private dragSourceCellKey: string | null = null;
  private currentDropTarget: string | null = null;

  private onDragUpdate?: () => void;

  constructor(callbacks?: { onDragUpdate?: () => void }) {
    this.onDragUpdate = callbacks?.onDragUpdate;
  }

  initialize(): void {
    // Set up event listeners for pool numbers
    document.addEventListener('pointerdown', this.handlePointerDown.bind(this));
    document.addEventListener('pointermove', this.handlePointerMove.bind(this));
    document.addEventListener('pointerup', this.handlePointerUp.bind(this));
    document.addEventListener('pointercancel', this.handlePointerUp.bind(this));
  }

  private handlePointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement;

    // Check if clicking on a pool number
    const poolNumber = target.closest('.pool-number') as HTMLElement;
    if (poolNumber && !poolNumber.classList.contains('used')) {
      const poolIndex = parseInt(poolNumber.dataset.poolIndex || '', 10);
      const value = poolNumber.dataset.value || '';

      if (!isNaN(poolIndex)) {
        this.startDrag(event, 'pool', poolIndex, null, value);
        event.preventDefault();
        return;
      }
    }

    // Check if clicking on a filled cell (to move it back or swap)
    const cell = target.closest('.cell.filled') as HTMLElement;
    if (cell) {
      const cellKey = cell.dataset.cellKey;
      const state = stateManager.getState();
      const value = state.placements.get(cellKey || '');

      if (cellKey && value !== undefined) {
        // Find which pool index this came from
        let poolIndex = -1;
        state.poolUsage.forEach((usedCellKey, idx) => {
          if (usedCellKey === cellKey) {
            poolIndex = idx;
          }
        });

        if (poolIndex !== -1) {
          this.startDrag(event, 'cell', poolIndex, cellKey, value.toString());
          event.preventDefault();
          return;
        }
      }
    }
  }

  private startDrag(
    event: PointerEvent,
    sourceType: 'pool' | 'cell',
    poolIndex: number,
    cellKey: string | null,
    value: string
  ): void {
    this.dragSourceType = sourceType;
    this.dragSourceIndex = poolIndex;
    this.dragSourceCellKey = cellKey;

    // Create drag ghost
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.textContent = value;
    document.body.appendChild(ghost);

    // Calculate offset from pointer to center of ghost
    const ghostSize = 48; // Default pool cell size
    this.dragGhost = {
      element: ghost,
      offsetX: ghostSize / 2,
      offsetY: ghostSize / 2,
    };

    // Position ghost at pointer
    this.updateGhostPosition(event.clientX, event.clientY);

    // Update state
    stateManager.startDrag(sourceType, poolIndex, cellKey);
    this.onDragUpdate?.();

    // Capture pointer
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
  }

  private handlePointerMove(event: PointerEvent): void {
    if (!this.dragGhost) return;

    // Update ghost position
    this.updateGhostPosition(event.clientX, event.clientY);

    // Check for drop target
    const target = this.findDropTarget(event.clientX, event.clientY);
    if (target !== this.currentDropTarget) {
      this.currentDropTarget = target;
      this.onDragUpdate?.();
    }
  }

  private handlePointerUp(event: PointerEvent): void {
    if (!this.dragGhost) return;

    const dropTarget = this.findDropTarget(event.clientX, event.clientY);

    if (dropTarget) {
      // Place number in cell
      if (this.dragSourceType === 'pool' && this.dragSourceIndex !== null) {
        stateManager.placeNumber(this.dragSourceIndex, dropTarget);
      } else if (this.dragSourceType === 'cell' && this.dragSourceCellKey && this.dragSourceIndex !== null) {
        stateManager.moveNumber(this.dragSourceCellKey, dropTarget);
      }
    } else if (this.dragSourceType === 'cell' && this.dragSourceCellKey && this.dragSourceIndex !== null) {
      // Return to pool
      stateManager.returnToPool(this.dragSourceCellKey);
    }

    // Clean up
    this.endDrag();
    this.onDragUpdate?.();

    // Release pointer
    (event.target as HTMLElement).releasePointerCapture(event.pointerId);
  }

  private updateGhostPosition(clientX: number, clientY: number): void {
    if (!this.dragGhost) return;

    this.dragGhost.element.style.left = `${clientX - this.dragGhost.offsetX}px`;
    this.dragGhost.element.style.top = `${clientY - this.dragGhost.offsetY}px`;
  }

  private findDropTarget(clientX: number, clientY: number): string | null {
    // Temporarily hide ghost to allow elementFromPoint to find the cell underneath
    if (this.dragGhost) {
      this.dragGhost.element.style.pointerEvents = 'none';
    }

    const element = document.elementFromPoint(clientX, clientY);
    const cell = element?.closest('.cell[data-drop-target="true"]') as HTMLElement;

    if (this.dragGhost) {
      this.dragGhost.element.style.pointerEvents = 'none'; // Keep it none
    }

    return cell?.dataset.cellKey || null;
  }

  private endDrag(): void {
    if (this.dragGhost) {
      this.dragGhost.element.remove();
      this.dragGhost = null;
    }

    this.dragSourceType = null;
    this.dragSourceIndex = null;
    this.dragSourceCellKey = null;
    this.currentDropTarget = null;

    stateManager.endDrag();
  }

  getCurrentDropTarget(): string | null {
    return this.currentDropTarget;
  }

  destroy(): void {
    this.endDrag();
    document.removeEventListener('pointerdown', this.handlePointerDown.bind(this));
    document.removeEventListener('pointermove', this.handlePointerMove.bind(this));
    document.removeEventListener('pointerup', this.handlePointerUp.bind(this));
    document.removeEventListener('pointercancel', this.handlePointerUp.bind(this));
  }
}
