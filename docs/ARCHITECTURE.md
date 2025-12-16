# Cross Math - Architecture Plan

## Technology Stack

### Frontend Framework: **Vanilla TypeScript + Vite**

**Rationale:**
- No framework overhead = faster load times (critical for PWA)
- Full control over drag-and-drop interactions
- Smaller bundle size
- TypeScript for type safety on puzzle logic
- Vite for fast development and optimized builds

### Styling: **CSS with CSS Custom Properties**

**Rationale:**
- Native CSS animations perform better than JS-based
- CSS Grid for puzzle layout
- Custom properties enable easy theming (light/dark)
- No CSS-in-JS overhead

### State Management: **Simple custom store pattern**

**Rationale:**
- Game state is relatively simple
- No need for Redux/MobX complexity
- Easy to serialize for save/load

### Offline/PWA: **Service Worker + Web App Manifest**

**Rationale:**
- Native browser APIs, no library needed
- Workbox for service worker generation (optional)
- Full offline capability

---

## Project Structure

```
crossmath/
├── index.html
├── manifest.json
├── sw.js                    # Service worker
├── src/
│   ├── main.ts              # Entry point
│   ├── game/
│   │   ├── Game.ts          # Main game controller
│   │   ├── Puzzle.ts        # Puzzle definition and loading
│   │   ├── Equation.ts      # Equation strip logic
│   │   └── Cell.ts          # Cell types and behavior
│   ├── engine/
│   │   ├── PuzzleGenerator.ts   # Generate valid puzzles
│   │   ├── Validator.ts         # Check solutions
│   │   └── Solver.ts            # For hint system
│   ├── ui/
│   │   ├── Renderer.ts      # DOM manipulation
│   │   ├── GridRenderer.ts  # Crossword grid rendering
│   │   ├── DragDrop.ts      # Drag and drop handling
│   │   ├── Animations.ts    # Animation utilities
│   │   ├── NumberPool.ts    # Available numbers display
│   │   └── Settings.ts      # Settings panel
│   ├── state/
│   │   ├── Store.ts         # Game state management
│   │   ├── SaveManager.ts   # LocalStorage + export/import
│   │   └── Progress.ts      # Level progression tracking
│   ├── hints/
│   │   └── HintEngine.ts    # Progressive hint logic
│   ├── audio/
│   │   └── SoundManager.ts  # Optional sound effects
│   └── types/
│       └── index.ts         # TypeScript interfaces
├── styles/
│   ├── main.css
│   ├── grid.css
│   ├── pool.css
│   ├── animations.css
│   ├── themes.css           # Light/dark theme variables
│   └── responsive.css
├── assets/
│   ├── sounds/              # Optional sound files
│   └── icons/               # PWA icons
├── puzzles/
│   └── levels.json          # Pre-designed puzzle sets
└── docs/
    ├── ARCHITECTURE.md
    ├── GAME_DESIGN.md
    └── PUZZLE_GENERATION.md
```

---

## Core Data Structures

### Puzzle Definition

The puzzle is defined as a collection of **equation strips** that share certain cells:

```typescript
interface Puzzle {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';

  // Dimensions of the bounding grid (for rendering)
  width: number;
  height: number;

  // All equation strips in the puzzle
  equations: EquationStrip[];

  // Numbers the player must place
  numberPool: number[];

  // Cells that are pre-filled (given numbers)
  givenCells: GivenCell[];

  metadata?: {
    author?: string;
    stage?: number;
  };
}

interface EquationStrip {
  id: string;
  direction: 'horizontal' | 'vertical';
  cells: EquationCell[];
  result: number;
}

interface EquationCell {
  // Position in the visual grid
  row: number;
  col: number;

  // What type of cell is this?
  type: 'number' | 'operator' | 'equals' | 'result';

  // For operators: the operator symbol
  // For result: the target number
  // For number: null (to be filled) or pre-filled value
  value?: number | Operator | null;

  // Is this cell shared with another equation?
  isIntersection?: boolean;

  // Reference to the other equation (if intersection)
  intersectsWith?: string;
}

interface GivenCell {
  row: number;
  col: number;
  value: number;
}

type Operator = '+' | '-' | '×' | '÷' | '/';
```

### Visual Grid

The visual grid is a sparse 2D array—not all positions have cells:

```typescript
interface VisualGrid {
  width: number;
  height: number;
  cells: Map<string, VisualCell>;  // key = "row,col"
}

interface VisualCell {
  row: number;
  col: number;
  type: 'number' | 'operator' | 'equals' | 'result';
  value: number | Operator | null;
  isGiven: boolean;
  isDropTarget: boolean;
  equations: string[];  // IDs of equations this cell belongs to
}

// Helper to get cell key
function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}
```

### Game State

```typescript
interface GameState {
  currentPuzzle: Puzzle | null;

  // Player's placements: cellKey -> number value
  placements: Map<string, number>;

  // Current drag state
  dragging: {
    value: number;
    sourceType: 'pool' | 'cell';
    sourceKey?: string;      // Cell key if from cell
    sourceIndex?: number;    // Pool index if from pool
  } | null;

  // Track which pool numbers have been used
  // poolIndex -> cellKey where it was placed
  poolPlacements: Map<number, string>;

  // For undo functionality
  moveHistory: Move[];

  // Game progress
  hintsUsed: number;
  startTime: number;
  score: number;
  isComplete: boolean;
}

interface Move {
  type: 'place' | 'remove' | 'swap';
  from: { type: 'pool' | 'cell'; key: string | number } | null;
  to: { type: 'pool' | 'cell'; key: string | number } | null;
  value: number;
  timestamp: number;
}
```

### Save Data

```typescript
interface SaveData {
  version: string;

  progress: {
    completedLevels: string[];            // Puzzle IDs
    currentLevelId: string | null;
    currentLevelState: {
      placements: [string, number][];     // Map as array for JSON
      moveHistory: Move[];
      hintsUsed: number;
      elapsedTime: number;
      score: number;
    } | null;
  };

  stats: {
    totalPuzzlesSolved: number;
    totalPlayTime: number;
    totalScore: number;
    streakDays: number;
    lastPlayedDate: string;
    hintsRemaining: number;
  };

  settings: {
    soundEnabled: boolean;
    hapticEnabled: boolean;
    theme: 'light' | 'dark' | 'system';
    largeFont: boolean;
    divisionSign: '÷' | '/' | ':';
  };

  exportedAt: string;
}
```

---

## Grid Rendering

### Crossword-Style Layout

Unlike a dense NxN grid, the puzzle is rendered as sparse cells:

```typescript
function renderGrid(puzzle: Puzzle, state: GameState): HTMLElement {
  const grid = document.createElement('div');
  grid.className = 'puzzle-grid';
  grid.style.setProperty('--grid-width', puzzle.width.toString());
  grid.style.setProperty('--grid-height', puzzle.height.toString());

  // Build visual grid from equations
  const visualGrid = buildVisualGrid(puzzle);

  // Render only cells that exist
  for (const [key, cell] of visualGrid.cells) {
    const element = renderCell(cell, state);
    element.style.gridRow = (cell.row + 1).toString();
    element.style.gridColumn = (cell.col + 1).toString();
    grid.appendChild(element);
  }

  return grid;
}

function buildVisualGrid(puzzle: Puzzle): VisualGrid {
  const cells = new Map<string, VisualCell>();

  for (const equation of puzzle.equations) {
    for (const cell of equation.cells) {
      const key = cellKey(cell.row, cell.col);

      if (cells.has(key)) {
        // Cell already exists (intersection)
        const existing = cells.get(key)!;
        existing.equations.push(equation.id);
      } else {
        cells.set(key, {
          row: cell.row,
          col: cell.col,
          type: cell.type,
          value: cell.value ?? null,
          isGiven: isGivenCell(puzzle, cell.row, cell.col),
          isDropTarget: cell.type === 'number' && !isGivenCell(puzzle, cell.row, cell.col),
          equations: [equation.id]
        });
      }
    }
  }

  return {
    width: puzzle.width,
    height: puzzle.height,
    cells
  };
}
```

### CSS Grid Approach

```css
.puzzle-grid {
  display: grid;
  grid-template-columns: repeat(var(--grid-width), var(--cell-size));
  grid-template-rows: repeat(var(--grid-height), var(--cell-size));
  gap: 1px;
  background: transparent;
}

.cell {
  /* Each cell positions itself via grid-row and grid-column */
  width: var(--cell-size);
  height: var(--cell-size);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--cell-font-size);
  font-weight: bold;
  border: 1px solid var(--cell-border);
  background: var(--cell-bg);
}

.cell.number.empty {
  background: var(--cell-empty-bg);
}

.cell.number.filled {
  background: var(--cell-bg);
}

.cell.drop-target {
  cursor: pointer;
}

.cell.drop-hover {
  background: var(--cell-hover-bg);
  box-shadow: 0 0 8px var(--accent-color);
}
```

---

## Drag and Drop System

### Architecture

```typescript
class DragDropManager {
  private state: GameState;
  private dragElement: HTMLElement | null = null;
  private dragOffset = { x: 0, y: 0 };

  constructor(state: GameState) {
    this.state = state;
  }

  // Start drag from number pool
  startDragFromPool(poolIndex: number, value: number, event: PointerEvent): void {
    this.state.dragging = {
      value,
      sourceType: 'pool',
      sourceIndex: poolIndex
    };
    this.createDragElement(value, event);
  }

  // Start drag from grid cell
  startDragFromCell(cellKey: string, value: number, event: PointerEvent): void {
    this.state.dragging = {
      value,
      sourceType: 'cell',
      sourceKey: cellKey
    };
    this.createDragElement(value, event);
  }

  // Update drag position
  updateDrag(event: PointerEvent): void {
    if (!this.dragElement) return;

    this.dragElement.style.left = `${event.clientX - this.dragOffset.x}px`;
    this.dragElement.style.top = `${event.clientY - this.dragOffset.y}px`;

    this.updateDropTargetHighlight(event);
  }

  // Complete the drag
  endDrag(event: PointerEvent): void {
    const target = this.findDropTarget(event);
    this.executeDrop(target);
    this.cleanup();
  }

  // Cancel drag
  cancelDrag(): void {
    this.cleanup();
  }

  private findDropTarget(event: PointerEvent): DropTarget | null {
    const element = document.elementFromPoint(event.clientX, event.clientY);

    // Check for grid cell
    const cell = element?.closest('[data-cell-key]');
    if (cell && cell.classList.contains('drop-target')) {
      return {
        type: 'cell',
        key: cell.getAttribute('data-cell-key')!
      };
    }

    // Check for pool area
    const pool = element?.closest('.number-pool');
    if (pool) {
      return { type: 'pool' };
    }

    return null;
  }

  private executeDrop(target: DropTarget | null): void {
    if (!this.state.dragging) return;

    const { value, sourceType, sourceKey, sourceIndex } = this.state.dragging;

    if (target?.type === 'cell') {
      // Check if target cell already has a number
      const existingValue = this.state.placements.get(target.key);

      if (existingValue !== undefined) {
        // Swap numbers
        this.recordMove('swap', ...);
        // ... swap logic
      } else {
        // Place number
        this.recordMove('place', ...);
        this.state.placements.set(target.key, value);

        if (sourceType === 'pool') {
          this.state.poolPlacements.set(sourceIndex!, target.key);
        }
      }
    } else if (target?.type === 'pool' && sourceType === 'cell') {
      // Return to pool
      this.recordMove('remove', ...);
      this.state.placements.delete(sourceKey!);
      // ... return pool number
    }

    this.state.dragging = null;
  }
}

type DropTarget =
  | { type: 'cell'; key: string }
  | { type: 'pool' };
```

### Pointer Events (Unified Touch/Mouse)

```typescript
function setupDragHandlers(element: HTMLElement, manager: DragDropManager): void {
  element.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    element.setPointerCapture(e.pointerId);

    const value = parseInt(element.dataset.value!);
    const isPool = element.classList.contains('pool-number');

    if (isPool) {
      const index = parseInt(element.dataset.poolIndex!);
      manager.startDragFromPool(index, value, e);
    } else {
      const key = element.dataset.cellKey!;
      manager.startDragFromCell(key, value, e);
    }
  });

  element.addEventListener('pointermove', (e) => {
    manager.updateDrag(e);
  });

  element.addEventListener('pointerup', (e) => {
    manager.endDrag(e);
  });

  element.addEventListener('pointercancel', () => {
    manager.cancelDrag();
  });
}
```

---

## Equation Evaluation

```typescript
function evaluateEquation(equation: EquationStrip, placements: Map<string, number>): number | null {
  const numbers: number[] = [];
  const operators: Operator[] = [];

  for (const cell of equation.cells) {
    if (cell.type === 'number') {
      const key = cellKey(cell.row, cell.col);
      const value = cell.value ?? placements.get(key);
      if (value === undefined) return null;  // Incomplete
      numbers.push(value);
    } else if (cell.type === 'operator') {
      operators.push(cell.value as Operator);
    }
  }

  // Evaluate left-to-right
  return evaluateLeftToRight(numbers, operators);
}

function evaluateLeftToRight(numbers: number[], operators: Operator[]): number {
  let result = numbers[0];

  for (let i = 0; i < operators.length; i++) {
    result = applyOperator(result, operators[i], numbers[i + 1]);
  }

  return result;
}

function applyOperator(a: number, op: Operator, b: number): number {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '×': return a * b;
    case '÷':
    case '/':
    case ':': return a / b;
  }
}
```

---

## Validation System

```typescript
interface ValidationResult {
  isComplete: boolean;
  isCorrect: boolean;
  equationResults: EquationValidation[];
}

interface EquationValidation {
  id: string;
  expected: number;
  actual: number | null;
  isValid: boolean;
  cells: string[];  // Cell keys in this equation
}

function validatePuzzle(puzzle: Puzzle, placements: Map<string, number>): ValidationResult {
  const equationResults: EquationValidation[] = [];
  let isComplete = true;
  let isCorrect = true;

  for (const equation of puzzle.equations) {
    const actual = evaluateEquation(equation, placements);
    const expected = equation.result;

    const validation: EquationValidation = {
      id: equation.id,
      expected,
      actual,
      isValid: actual === expected,
      cells: equation.cells
        .filter(c => c.type === 'number')
        .map(c => cellKey(c.row, c.col))
    };

    if (actual === null) {
      isComplete = false;
      validation.isValid = false;
    }

    if (!validation.isValid) {
      isCorrect = false;
    }

    equationResults.push(validation);
  }

  return { isComplete, isCorrect, equationResults };
}
```

---

## Theming System

### CSS Custom Properties

```css
:root {
  /* Light theme (default) */
  --bg-color: #f5f5f5;
  --cell-bg: #f5e6c8;
  --cell-empty-bg: #faf3e0;
  --cell-border: #333333;
  --cell-text: #333333;
  --pool-bg: #e8f5e9;
  --pool-text: #2e7d32;
  --pool-border: #c8e6c9;
  --accent-color: #4a90d9;

  --cell-size: 44px;
  --cell-font-size: 1.25rem;
}

[data-theme="dark"] {
  --bg-color: #1a1a2e;
  --cell-bg: #d4a84b;
  --cell-empty-bg: #c49a3c;
  --cell-border: #333333;
  --cell-text: #333333;
  --pool-bg: #2d2d2d;
  --pool-text: #4caf50;
  --pool-border: #3d3d3d;
  --unused-cell-bg: #4a4a4a;
}

[data-large-font="true"] {
  --cell-font-size: 1.5rem;
}
```

### Theme Toggle

```typescript
function setTheme(theme: 'light' | 'dark' | 'system'): void {
  if (theme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = prefersDark ? 'dark' : 'light';
  } else {
    document.documentElement.dataset.theme = theme;
  }

  saveSettings({ theme });
}
```

---

## Settings Panel

```typescript
interface Settings {
  theme: 'light' | 'dark' | 'system';
  largeFont: boolean;
  divisionSign: '÷' | '/' | ':';
  soundEnabled: boolean;
}

function renderSettingsPanel(settings: Settings): HTMLElement {
  return createModal({
    title: 'Settings',
    content: `
      <div class="setting-group">
        <label>Theme</label>
        <div class="option-buttons">
          <button data-theme="light" class="${settings.theme === 'light' ? 'active' : ''}">☀️</button>
          <button data-theme="dark" class="${settings.theme === 'dark' ? 'active' : ''}">🌙</button>
        </div>
      </div>
      <div class="setting-group">
        <label>Large Font</label>
        <div class="option-buttons">
          <button data-font="normal" class="${!settings.largeFont ? 'active' : ''}">A</button>
          <button data-font="large" class="${settings.largeFont ? 'active' : ''}">A</button>
        </div>
      </div>
      <div class="setting-group">
        <label>Division sign</label>
        <div class="option-buttons">
          <button data-division="÷" class="${settings.divisionSign === '÷' ? 'active' : ''}">÷</button>
          <button data-division="/" class="${settings.divisionSign === '/' ? 'active' : ''}">/</button>
          <button data-division=":" class="${settings.divisionSign === ':' ? 'active' : ''}">:</button>
        </div>
      </div>
    `
  });
}
```

---

## Number Pool

```typescript
function renderNumberPool(pool: number[], usedIndices: Set<number>): HTMLElement {
  const container = document.createElement('div');
  container.className = 'number-pool';

  pool.forEach((value, index) => {
    const numEl = document.createElement('div');
    numEl.className = 'pool-number';
    numEl.dataset.poolIndex = index.toString();
    numEl.dataset.value = value.toString();
    numEl.textContent = value.toString();

    if (usedIndices.has(index)) {
      numEl.classList.add('used');
    }

    container.appendChild(numEl);
  });

  return container;
}
```

```css
.number-pool {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 16px;
  justify-content: center;
}

.pool-number {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--pool-bg);
  border: 2px solid var(--pool-border);
  border-radius: 8px;
  color: var(--pool-text);
  font-size: 1.25rem;
  font-weight: bold;
  cursor: grab;
  user-select: none;
  transition: transform 0.15s, opacity 0.15s;
}

.pool-number.used {
  opacity: 0;
  pointer-events: none;
}

.pool-number:active {
  cursor: grabbing;
  transform: scale(1.1);
}
```

---

## PWA Implementation

### Service Worker

```javascript
// sw.js
const CACHE_NAME = 'crossmath-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/main.js',
  '/styles.css',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});
```

### Manifest

```json
{
  "name": "Cross Math",
  "short_name": "CrossMath",
  "description": "Logic-based math puzzle game",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#f5f5f5",
  "theme_color": "#d4a84b",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

---

## Responsive Design

```css
/* Mobile-first */
:root {
  --cell-size: min(44px, calc((100vw - 32px) / var(--grid-width)));
}

/* Tablet */
@media (min-width: 768px) {
  :root {
    --cell-size: min(52px, calc((100vw - 400px) / var(--grid-width)));
  }

  .game-layout {
    display: grid;
    grid-template-columns: 1fr 280px;
    gap: 24px;
  }
}

/* Desktop */
@media (min-width: 1024px) {
  :root {
    --cell-size: 56px;
  }
}
```

---

## Performance Targets

| Metric | Target |
|--------|--------|
| Initial load (3G) | < 3s |
| Initial load (4G) | < 1s |
| Time to interactive | < 2s |
| Drag response | < 16ms (60fps) |
| Animation frame rate | 60fps |
| Bundle size | < 80KB gzipped |

---

## Testing Strategy

### Unit Tests

```typescript
describe('evaluateEquation', () => {
  test('3 + 2 = 5', () => {
    const equation = createEquation([3, '+', 2], 5);
    expect(evaluateEquation(equation, new Map())).toBe(5);
  });

  test('left-to-right: 3 + 2 × 4 = 20', () => {
    const equation = createEquation([3, '+', 2, '×', 4], 20);
    expect(evaluateEquation(equation, new Map())).toBe(20);
  });
});

describe('validatePuzzle', () => {
  test('incomplete puzzle returns isComplete: false', () => {
    const result = validatePuzzle(puzzle, new Map());
    expect(result.isComplete).toBe(false);
  });
});
```

### E2E Tests

```typescript
test('can drag number from pool to cell', async ({ page }) => {
  await page.goto('/');

  const number = page.locator('.pool-number[data-value="5"]');
  const cell = page.locator('[data-cell-key="2,0"]');

  await number.dragTo(cell);

  await expect(cell).toContainText('5');
  await expect(number).toHaveClass(/used/);
});
```
