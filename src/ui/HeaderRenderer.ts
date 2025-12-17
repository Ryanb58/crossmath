import { GameState } from '../types';

export class HeaderRenderer {
  private container: HTMLElement;
  private headerElement: HTMLElement | null = null;
  private timerInterval: number | null = null;
  private onBack?: () => void;
  private onRefresh?: () => void;
  private onSettings?: () => void;

  constructor(container: HTMLElement, callbacks?: {
    onBack?: () => void;
    onRefresh?: () => void;
    onSettings?: () => void;
  }) {
    this.container = container;
    this.onBack = callbacks?.onBack;
    this.onRefresh = callbacks?.onRefresh;
    this.onSettings = callbacks?.onSettings;
  }

  render(state: GameState): void {
    if (!this.headerElement) {
      this.headerElement = this.createHeader();
      this.container.appendChild(this.headerElement);
      this.startTimer(state);
    }

    this.updateHeader(state);
  }

  private createHeader(): HTMLElement {
    const header = document.createElement('header');
    header.className = 'game-header';

    // Left section
    const left = document.createElement('div');
    left.className = 'header-left';

    const backBtn = this.createIconButton('←', 'Back', this.onBack);
    const refreshBtn = this.createIconButton('↻', 'Restart', this.onRefresh);
    left.appendChild(backBtn);
    left.appendChild(refreshBtn);

    // Center section
    const center = document.createElement('div');
    center.className = 'header-center';

    const timerDisplay = document.createElement('div');
    timerDisplay.className = 'timer-display';
    timerDisplay.innerHTML = `
      <div class="timer-icon">⏱</div>
      <div class="timer-value">0:00</div>
    `;

    center.appendChild(timerDisplay);

    // Right section
    const right = document.createElement('div');
    right.className = 'header-right';

    const settingsBtn = this.createIconButton('⚙', 'Settings', this.onSettings);
    right.appendChild(settingsBtn);

    header.appendChild(left);
    header.appendChild(center);
    header.appendChild(right);

    return header;
  }

  private createIconButton(icon: string, label: string, onClick?: () => void): HTMLElement {
    const button = document.createElement('button');
    button.className = 'icon-button';
    button.textContent = icon;
    button.title = label;
    button.setAttribute('aria-label', label);

    if (onClick) {
      button.addEventListener('click', onClick);
    }

    return button;
  }

  private startTimer(state: GameState): void {
    // Clear any existing timer
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }

    // Update timer every second
    this.timerInterval = window.setInterval(() => {
      this.updateTimerDisplay(state);
    }, 1000);

    // Initial update
    this.updateTimerDisplay(state);
  }

  private updateTimerDisplay(state: GameState): void {
    if (!this.headerElement || state.isComplete) return;

    const timerValue = this.headerElement.querySelector('.timer-value');
    if (timerValue && state.startTime) {
      const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      timerValue.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
  }

  private updateHeader(state: GameState): void {
    if (!this.headerElement) return;
    this.updateTimerDisplay(state);
  }

  showDifficulty(difficulty: string): void {
    if (!this.headerElement) return;

    const center = this.headerElement.querySelector('.header-center');
    if (!center) return;

    // Remove existing difficulty badge
    const existingBadge = center.querySelector('.difficulty-badge');
    if (existingBadge) {
      existingBadge.remove();
    }

    // Create difficulty badge
    const badge = document.createElement('div');
    badge.className = 'difficulty-badge';
    badge.textContent = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);

    center.insertBefore(badge, center.firstChild);
  }

  stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  destroy(): void {
    this.stopTimer();
    if (this.headerElement) {
      this.headerElement.remove();
      this.headerElement = null;
    }
  }
}
