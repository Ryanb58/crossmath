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
- CSS Grid perfect for the puzzle grid layout
- Custom properties enable easy theming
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
│   │   ├── Grid.ts          # Grid logic and rendering
│   │   ├── Cell.ts          # Cell types and behavior
│   │   ├── Equation.ts      # Equation evaluation
│   │   └── Puzzle.ts        # Puzzle definition and loading
│   ├── engine/
│   │   ├── PuzzleGenerator.ts   # Generate valid puzzles
│   │   ├── Validator.ts         # Check solutions
│   │   └── Solver.ts            # For hint system
│   ├── ui/
│   │   ├── Renderer.ts      # DOM manipulation
│   │   ├── DragDrop.ts      # Drag and drop handling
│   │   ├── Animations.ts    # Animation utilities
│   │   └── NumberPool.ts    # Available numbers display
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
│   ├── animations.css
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

```typescript
interface Puzzle {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  size: number;                           // Number grid dimension (3, 4, 5)
  evaluationMode: 'left-to-right' | 'standard-precedence';

  // The grid structure with operators pre-filled
  grid: GridDefinition;

  // Numbers the player must place
  numberPool: number[];

  // The correct solution for validation
  solution: number[][];

  // Optional pre-filled numbers (hints)
  givenNumbers?: { row: number; col: number; value: number }[];

  metadata?: {
    author?: string;
    par?: number;                         // Target move count
  };
}

interface GridDefinition {
  // Operators between number cells in rows
  rowOperators: Operator[][];             // [row][operatorIndex]

  // Operators between number cells in columns
  colOperators: Operator[][];             // [col][operatorIndex]

  // Target results for each row and column
  rowResults: number[];
  colResults: number[];
}
```

### Cell Types

```typescript
type Operator = '+' | '-' | '×' | '÷';

// Visual cell in the rendered grid
type CellType = 'number' | 'operator' | 'equals' | 'result' | 'empty';

interface VisualCell {
  type: CellType;
  row: number;
  col: number;
  value?: number | Operator;
  isGiven?: boolean;                      // Pre-filled, not draggable
  isDropTarget?: boolean;                 // Can receive dragged numbers
}
```

### Game State

```typescript
interface GameState {
  currentPuzzle: Puzzle | null;

  // Player's current number placements (null = empty)
  // Indexed by number grid position, not visual grid
  placements: (number | null)[][];

  // Which number from pool is being dragged
  dragging: {
    value: number;
    sourceType: 'pool' | 'cell';
    sourceIndex?: number;                 // Pool index or cell position
  } | null;

  // Track which numbers from pool have been used
  poolUsage: boolean[];                   // true = placed on grid

  // For undo functionality
  moveHistory: Move[];

  // Game progress
  hintsUsed: number;
  startTime: number;
  isComplete: boolean;
}

interface Move {
  type: 'place' | 'remove' | 'swap';
  from: { type: 'pool' | 'cell'; index: number } | null;
  to: { type: 'pool' | 'cell'; index: number } | null;
  value: number;
  timestamp: number;
}
```

### Save Data

```typescript
interface SaveData {
  version: string;                        // For migration

  progress: {
    completedLevels: string[];            // Puzzle IDs
    currentLevelId: string | null;
    currentLevelState: {
      placements: (number | null)[][];
      moveHistory: Move[];
      hintsUsed: number;
      elapsedTime: number;
    } | null;
  };

  stats: {
    totalPuzzlesSolved: number;
    totalPlayTime: number;
    streakDays: number;
    lastPlayedDate: string;               // ISO date string
    bestTimes: Record<string, number>;    // puzzleId -> seconds
  };

  settings: {
    soundEnabled: boolean;
    hapticEnabled: boolean;
    showTimer: boolean;
    theme: 'light' | 'dark' | 'system';
  };

  exportedAt: string;                     // ISO date for import validation
}
```

---

## Grid Layout

### Conceptual Model

A 3×3 Cross Math puzzle has:
- 3×3 = 9 **number cells** where players place numbers
- Pre-filled **operators** between number cells
- **Result cells** showing targets for each row/column

### Visual Grid Mapping

```
Visual Grid (7×7 for 3×3 puzzle):

Col:  0   1   2   3   4   5   6
    ┌───┬───┬───┬───┬───┬───┬───┐
 0  │ N │ O │ N │ O │ N │ = │ R │  Row 0
    ├───┼───┼───┼───┼───┼───┼───┤
 1  │ O │   │ O │   │ O │   │   │  (column operators)
    ├───┼───┼───┼───┼───┼───┼───┤
 2  │ N │ O │ N │ O │ N │ = │ R │  Row 1
    ├───┼───┼───┼───┼───┼───┼───┤
 3  │ O │   │ O │   │ O │   │   │  (column operators)
    ├───┼───┼───┼───┼───┼───┼───┤
 4  │ N │ O │ N │ O │ N │ = │ R │  Row 2
    ├───┼───┼───┼───┼───┼───┼───┤
 5  │ = │   │ = │   │ = │   │   │
    ├───┼───┼───┼───┼───┼───┼───┤
 6  │ R │   │ R │   │ R │   │   │  Column results
    └───┴───┴───┴───┴───┴───┴───┘

N = Number cell (draggable target)
O = Operator cell (pre-filled)
R = Result cell (target value)
= = Equals sign
  = Empty/spacer
```

### Coordinate Conversion

```typescript
// Number grid position (0-2, 0-2) to visual grid position
function numberToVisual(row: number, col: number): { vRow: number; vCol: number } {
  return {
    vRow: row * 2,
    vCol: col * 2
  };
}

// Visual grid dimensions
function getVisualSize(puzzleSize: number): number {
  return (puzzleSize * 2) + 1;
}
```

---

## Drag and Drop System

### Architecture

```typescript
interface DragDropManager {
  // Initialize drag from number pool
  startDragFromPool(poolIndex: number, value: number): void;

  // Initialize drag from grid cell
  startDragFromCell(row: number, col: number, value: number): void;

  // Update drag position (for visual feedback)
  updateDragPosition(x: number, y: number): void;

  // Complete the drag action
  drop(target: DropTarget | null): void;

  // Cancel the drag
  cancel(): void;
}

type DropTarget =
  | { type: 'cell'; row: number; col: number }
  | { type: 'pool' }
  | { type: 'swap'; row: number; col: number };
```

### Touch/Mouse Events

```typescript
// Unified pointer handling
interface PointerHandler {
  onPointerDown(e: PointerEvent, element: HTMLElement): void;
  onPointerMove(e: PointerEvent): void;
  onPointerUp(e: PointerEvent): void;
  onPointerCancel(e: PointerEvent): void;
}
```

### Drop Zone Detection

```typescript
function findDropTarget(x: number, y: number): DropTarget | null {
  // Check if over a number cell
  const cell = document.elementFromPoint(x, y)?.closest('[data-cell]');
  if (cell) {
    const row = parseInt(cell.dataset.row!);
    const col = parseInt(cell.dataset.col!);
    return { type: 'cell', row, col };
  }

  // Check if over number pool area
  const pool = document.elementFromPoint(x, y)?.closest('[data-pool]');
  if (pool) {
    return { type: 'pool' };
  }

  return null;
}
```

---

## Equation Evaluation

### Left-to-Right Mode

```typescript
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
    case '÷': return a / b;
  }
}
```

### Standard Precedence Mode

```typescript
function evaluateStandardPrecedence(numbers: number[], operators: Operator[]): number {
  // Build expression and evaluate with proper precedence
  // Multiplication and division first, then addition and subtraction

  // First pass: handle × and ÷
  const simplified = [...numbers];
  const simplifiedOps = [...operators];

  for (let i = 0; i < simplifiedOps.length; ) {
    if (simplifiedOps[i] === '×' || simplifiedOps[i] === '÷') {
      const result = applyOperator(simplified[i], simplifiedOps[i], simplified[i + 1]);
      simplified.splice(i, 2, result);
      simplifiedOps.splice(i, 1);
    } else {
      i++;
    }
  }

  // Second pass: handle + and -
  return evaluateLeftToRight(simplified, simplifiedOps);
}
```

---

## Validation System

```typescript
interface ValidationResult {
  isComplete: boolean;                    // All cells filled
  isCorrect: boolean;                     // All equations valid
  rowResults: RowValidation[];
  colResults: ColValidation[];
}

interface RowValidation {
  row: number;
  expected: number;
  actual: number | null;                  // null if incomplete
  isValid: boolean;
}

function validatePuzzle(puzzle: Puzzle, placements: (number | null)[][]): ValidationResult {
  const rowResults = validateRows(puzzle, placements);
  const colResults = validateCols(puzzle, placements);

  return {
    isComplete: !placements.flat().includes(null),
    isCorrect: rowResults.every(r => r.isValid) && colResults.every(c => c.isValid),
    rowResults,
    colResults
  };
}
```

---

## Responsive Design

### CSS Grid Layout

```css
.game-container {
  display: grid;
  grid-template-rows: auto 1fr auto auto;
  grid-template-areas:
    "header"
    "grid"
    "pool"
    "actions";
  min-height: 100dvh;
  padding: var(--spacing-md);
}

/* Tablet+ side panel layout */
@media (min-width: 768px) {
  .game-container {
    grid-template-columns: 1fr 280px;
    grid-template-rows: auto 1fr;
    grid-template-areas:
      "header header"
      "grid sidebar";
  }

  .sidebar {
    grid-area: sidebar;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }
}
```

### Responsive Grid Sizing

```css
.puzzle-grid {
  --cell-size: min(
    calc((100vw - var(--spacing-md) * 2) / var(--grid-columns)),
    calc((50vh) / var(--grid-rows)),
    60px
  );

  display: grid;
  grid-template-columns: repeat(var(--grid-columns), var(--cell-size));
  grid-template-rows: repeat(var(--grid-rows), var(--cell-size));
  gap: 2px;
}
```

---

## PWA Implementation

### Service Worker Strategy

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

// Cache static assets on install
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
  );
});

// Cache-first for static, network-first for puzzles
self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/puzzles/')) {
    // Network-first for puzzle data
    event.respondWith(networkFirst(event.request));
  } else {
    // Cache-first for static assets
    event.respondWith(cacheFirst(event.request));
  }
});
```

### Offline Enable Flow

```typescript
async function enableOfflineMode(): Promise<void> {
  // 1. Register service worker
  const registration = await navigator.serviceWorker.register('/sw.js');

  // 2. Wait for activation
  await navigator.serviceWorker.ready;

  // 3. Cache all puzzles
  const puzzles = await fetch('/puzzles/levels.json').then(r => r.json());
  const cache = await caches.open('crossmath-puzzles');
  await cache.put('/puzzles/levels.json', new Response(JSON.stringify(puzzles)));

  // 4. Update UI
  showOfflineReady();
}
```

---

## Save/Load System

### LocalStorage Schema

```typescript
const STORAGE_KEY = 'crossmath_save';

function save(data: SaveData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function load(): SaveData | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const data = JSON.parse(raw);
    return migrateSaveData(data);
  } catch {
    return null;
  }
}
```

### Export/Import

```typescript
function exportSave(): void {
  const data = load();
  if (!data) return;

  data.exportedAt = new Date().toISOString();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `crossmath-save-${data.exportedAt.split('T')[0]}.json`;
  a.click();

  URL.revokeObjectURL(url);
}

async function importSave(file: File): Promise<boolean> {
  try {
    const text = await file.text();
    const data = JSON.parse(text);

    // Validate schema
    if (!isValidSaveData(data)) {
      throw new Error('Invalid save file format');
    }

    save(migrateSaveData(data));
    return true;
  } catch (e) {
    console.error('Import failed:', e);
    return false;
  }
}
```

---

## Animation System

### CSS-Based Animations

```css
/* Number drop into cell */
.cell-number.placing {
  animation: snap-in 200ms ease-out forwards;
}

@keyframes snap-in {
  0% {
    transform: scale(1.3);
    opacity: 0.7;
  }
  60% {
    transform: scale(0.95);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

/* Equation valid feedback */
.equation-row.valid,
.equation-col.valid {
  animation: glow-success 500ms ease-out;
}

@keyframes glow-success {
  0%, 100% {
    background-color: transparent;
  }
  50% {
    background-color: var(--color-success-bg);
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## Testing Strategy

### Unit Tests

```typescript
// Equation evaluation
describe('evaluateLeftToRight', () => {
  test('3 + 2 - 1 = 4', () => {
    expect(evaluateLeftToRight([3, 2, 1], ['+', '-'])).toBe(4);
  });

  test('3 + 2 × 4 = 20 (not 11)', () => {
    expect(evaluateLeftToRight([3, 2, 4], ['+', '×'])).toBe(20);
  });
});

describe('evaluateStandardPrecedence', () => {
  test('3 + 2 × 4 = 11', () => {
    expect(evaluateStandardPrecedence([3, 2, 4], ['+', '×'])).toBe(11);
  });
});
```

### Integration Tests

```typescript
describe('Game flow', () => {
  test('completing a puzzle marks it complete', () => {
    const game = new Game(easyPuzzle);

    // Place correct numbers
    game.placeNumber(0, 0, 3);
    game.placeNumber(0, 1, 2);
    // ... etc

    expect(game.state.isComplete).toBe(true);
  });
});
```

### E2E Tests (Playwright)

```typescript
test('can drag number from pool to cell', async ({ page }) => {
  await page.goto('/');

  const number = page.locator('[data-pool-number="5"]');
  const cell = page.locator('[data-cell="0-0"]');

  await number.dragTo(cell);

  await expect(cell).toContainText('5');
});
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
| Bundle size | < 100KB gzipped |
