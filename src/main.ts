import './styles/main.css';
import './styles/grid.css';
import './styles/pool.css';
import './styles/header.css';
import './styles/start-screen.css';
import './styles/history.css';
import { GameController } from './GameController';

// Apply saved preferences
function applyPreferences(): void {
  const theme = localStorage.getItem('theme') || 'light';
  const largeFont = localStorage.getItem('largeFont') || 'false';
  const divisionSign = localStorage.getItem('divisionSign') || '÷';

  document.body.dataset.theme = theme;
  document.body.dataset.largeFont = largeFont;
  document.body.dataset.divisionSign = divisionSign;
}

// Initialize game
async function init(): Promise<void> {
  console.log('CrossMath - Starting...');

  // Apply user preferences
  applyPreferences();

  // Create and start game controller
  const gameController = new GameController();
  await gameController.start();

  console.log('CrossMath - Ready!');
}

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
