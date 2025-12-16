import { GameState } from '../types';

export class HeaderRenderer {
  private container: HTMLElement;
  private headerElement: HTMLElement | null = null;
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
    const refreshBtn = this.createIconButton('↻', 'Refresh', this.onRefresh);
    left.appendChild(backBtn);
    left.appendChild(refreshBtn);

    // Center section
    const center = document.createElement('div');
    center.className = 'header-center';

    const stageDisplay = document.createElement('div');
    stageDisplay.className = 'stage-display';
    stageDisplay.innerHTML = `
      <div class="stage-label">Stage</div>
      <div class="stage-value">1</div>
    `;

    const livesDisplay = document.createElement('div');
    livesDisplay.className = 'lives-display';
    livesDisplay.style.display = 'none'; // Hidden by default, shown for timed/lives modes

    const scoreDisplay = document.createElement('div');
    scoreDisplay.className = 'score-display';
    scoreDisplay.innerHTML = `
      <div class="score-label">Score</div>
      <div class="score-value">0</div>
    `;

    center.appendChild(stageDisplay);
    center.appendChild(livesDisplay);
    center.appendChild(scoreDisplay);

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

  private updateHeader(state: GameState): void {
    if (!this.headerElement) return;

    // Update stage
    const stageValue = this.headerElement.querySelector('.stage-value');
    if (stageValue && state.currentPuzzle) {
      // Extract stage number from puzzle ID (e.g., "easy-001" -> "1")
      const match = state.currentPuzzle.id.match(/\d+/);
      const stageNum = match ? parseInt(match[0], 10) : 1;
      stageValue.textContent = stageNum.toString();
    }

    // Update score
    const scoreValue = this.headerElement.querySelector('.score-value');
    if (scoreValue) {
      scoreValue.textContent = state.score.toString();
    }

    // Update lives (if applicable)
    // For now, lives are hidden - can be enabled for specific game modes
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
    badge.style.cssText = `
      padding: 4px 12px;
      background: var(--accent-color);
      color: white;
      border-radius: var(--radius-sm);
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
    `;

    center.insertBefore(badge, center.firstChild);
  }

  destroy(): void {
    if (this.headerElement) {
      this.headerElement.remove();
      this.headerElement = null;
    }
  }
}
