import { Puzzle, EquationStrip, EquationCell, Difficulty, Operator } from '../types';

/**
 * ⚠️ DEPRECATED - For Utility Use Only
 *
 * This dynamic puzzle generator is NO LONGER used for gameplay.
 * The game now uses pre-defined puzzles loaded from JSON files.
 *
 * This code is preserved for:
 * - Generating puzzle templates for manual refinement
 * - Testing and validation
 * - Future puzzle authoring tools
 * - Research and algorithm demonstration
 *
 * To generate gameplay puzzles, see: /public/puzzles/*.json
 */

/**
 * Math Crossword Puzzle Generator
 *
 * Based on the algorithm by Qusai Hroub (mathCrossWordPuzzle).
 * Uses a graph-based approach with DFS traversal to generate
 * intersecting arithmetic equations.
 */

// Debug mode - set to true to see console logs
const DEBUG = false;

interface Node {
  x: number;       // Column position
  y: number;       // Row position
  isVertical: boolean;
}

interface DifficultyConfig {
  gridHeight: number;
  gridWidth: number;
  numEquations: number;
  numberRange: { min: number; max: number };
  allowDivision: boolean;
  allowMultiplication: boolean;
  blanksPerEquation: { min: number; max: number };
}

const difficultyConfigs: Record<Difficulty, DifficultyConfig> = {
  easy: {
    gridHeight: 9,
    gridWidth: 9,
    numEquations: 3,
    numberRange: { min: 1, max: 15 },
    allowDivision: false,
    allowMultiplication: false,
    blanksPerEquation: { min: 1, max: 1 },
  },
  medium: {
    gridHeight: 11,
    gridWidth: 11,
    numEquations: 4,
    numberRange: { min: 2, max: 30 },
    allowDivision: true,
    allowMultiplication: true,
    blanksPerEquation: { min: 1, max: 2 },
  },
  hard: {
    gridHeight: 13,
    gridWidth: 13,
    numEquations: 5,
    numberRange: { min: 2, max: 50 },
    allowDivision: true,
    allowMultiplication: true,
    blanksPerEquation: { min: 2, max: 2 },
  },
  expert: {
    gridHeight: 15,
    gridWidth: 15,
    numEquations: 6,
    numberRange: { min: 2, max: 99 },
    allowDivision: true,
    allowMultiplication: true,
    blanksPerEquation: { min: 2, max: 3 },
  },
};

// Cell types in the grid
type CellValue = number | Operator | '=' | null;

interface GridCell {
  value: CellValue;
  isBlank: boolean;  // Player needs to fill this
}

let puzzleCounter = 0;

/**
 * Greatest common divisor (for ensuring clean division)
 */
function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  if (b === 0) return a || 1;
  while (b !== 0) {
    const t = a;
    a = b;
    b = t % b;
  }
  return a || 1;
}

/**
 * Random integer between min and max (inclusive)
 * Handles edge case where min > max
 */
function randInt(min: number, max: number): number {
  if (min > max) {
    [min, max] = [max, min];
  }
  if (min === max) return min;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Random choice from array
 */
function choice<T>(arr: T[]): T {
  if (arr.length === 0) {
    throw new Error('Cannot choose from empty array');
  }
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Shuffle array in place
 */
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function log(...args: unknown[]): void {
  if (DEBUG) {
    console.log('[PuzzleGen]', ...args);
  }
}

/**
 * Equation Generator class based on C++ implementation
 */
class EquationGenerator {
  private grid: GridCell[][];
  private height: number;
  private width: number;
  private config: DifficultyConfig;

  // Graph structures
  private nodes: Node[] = [];
  private adjList: number[][] = [];
  private visited: boolean[][] = [];
  private nodeVisited: boolean[] = [];

  // Current equation values during DFS
  private eNumber: (number | null)[] = [null, null, null];

  // Track result positions (these can never be blanked)
  private resultPositions: Set<string> = new Set();

  constructor(config: DifficultyConfig) {
    this.config = config;
    this.height = config.gridHeight;
    this.width = config.gridWidth;
    this.grid = this.createEmptyGrid();
  }

  private createEmptyGrid(): GridCell[][] {
    const grid: GridCell[][] = [];
    for (let y = 0; y < this.height; y++) {
      grid[y] = [];
      for (let x = 0; x < this.width; x++) {
        grid[y][x] = { value: null, isBlank: false };
      }
    }
    return grid;
  }

  /**
   * Check if a position is valid in the grid
   */
  private isValidPosition(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  /**
   * Build the graph of equation positions and their intersections
   */
  private buildGraph(): void {
    const startTime = performance.now();
    this.nodes = [];
    this.adjList = [];

    const usedPositions = new Set<string>();

    // Add first horizontal equation near center
    const centerY = Math.floor(this.height / 2);
    const centerX = 2;

    // Validate first node position
    if (!this.canPlaceEquation(centerX, centerY, false, usedPositions)) {
      log('Cannot place first equation, returning early');
      return;
    }

    this.addNode(centerX, centerY, false, usedPositions);
    log('Added first node at', centerX, centerY);

    // Build more nodes based on intersections
    let attempts = 0;
    const maxAttempts = 50; // Reduced from 100 for faster fallback

    while (this.nodes.length < this.config.numEquations && attempts < maxAttempts) {
      attempts++;

      // Performance check - abort if taking too long
      if (performance.now() - startTime > 500) {
        log('Graph building timeout, using', this.nodes.length, 'nodes');
        break;
      }

      // Pick a random existing node and try to add intersecting equations
      const existingNode = choice(this.nodes);
      const isVertical = !existingNode.isVertical;

      // Number positions in the existing equation
      const numPositions = [0, 2, 4];
      shuffle(numPositions);

      let added = false;
      for (const offset of numPositions) {
        if (added) break;

        // Try different intersection positions
        const newOffsets = [0, 2, 4];
        shuffle(newOffsets);

        for (const newOffset of newOffsets) {
          let newX: number, newY: number;

          if (existingNode.isVertical) {
            // Existing is vertical, new is horizontal
            newX = existingNode.x - newOffset;
            newY = existingNode.y + offset;
          } else {
            // Existing is horizontal, new is vertical
            newX = existingNode.x + offset;
            newY = existingNode.y - newOffset;
          }

          if (this.canPlaceEquation(newX, newY, isVertical, usedPositions)) {
            const newNodeIdx = this.addNode(newX, newY, isVertical, usedPositions);
            if (newNodeIdx !== -1) {
              const existingIdx = this.nodes.indexOf(existingNode);
              this.adjList[existingIdx].push(newNodeIdx);
              this.adjList[newNodeIdx].push(existingIdx);
              log('Added node', newNodeIdx, 'at', newX, newY, isVertical ? 'vertical' : 'horizontal');
              added = true;
              break;
            }
          }
        }
      }
    }

    log('Graph built with', this.nodes.length, 'nodes in', attempts, 'attempts');
  }

  /**
   * Collect all result positions from all equations.
   * Result cells can never be blanked, even if they serve as number cells in other equations.
   */
  private collectResultPositions(): void {
    this.resultPositions.clear();
    for (const node of this.nodes) {
      // Position 4 is the result position in each equation
      const cx = node.isVertical ? node.x : node.x + 4;
      const cy = node.isVertical ? node.y + 4 : node.y;
      this.resultPositions.add(`${cy},${cx}`);
    }
    log('Collected', this.resultPositions.size, 'result positions');
  }

  /**
   * Check if a cell is a result position in any equation
   */
  private isResultPosition(cx: number, cy: number): boolean {
    return this.resultPositions.has(`${cy},${cx}`);
  }

  private canPlaceEquation(x: number, y: number, isVertical: boolean, usedPositions: Set<string>): boolean {
    // Check bounds - equation needs 5 cells (indices 0-4)
    if (isVertical) {
      if (y < 0 || y + 4 >= this.height || x < 0 || x >= this.width) return false;
    } else {
      if (x < 0 || x + 4 >= this.width || y < 0 || y >= this.height) return false;
    }

    // Check if any cell conflicts (except at valid intersection points)
    for (let i = 0; i < 5; i++) {
      const cx = isVertical ? x : x + i;
      const cy = isVertical ? y + i : y;
      const key = `${cy},${cx}`;

      // Operator and equals positions (1 and 3) cannot intersect
      if (i === 1 || i === 3) {
        if (usedPositions.has(key)) return false;
      }
    }

    return true;
  }

  private addNode(x: number, y: number, isVertical: boolean, usedPositions: Set<string>): number {
    const node: Node = { x, y, isVertical };
    const idx = this.nodes.length;
    this.nodes.push(node);
    this.adjList.push([]);

    // Mark positions as used
    for (let i = 0; i < 5; i++) {
      const cx = isVertical ? x : x + i;
      const cy = isVertical ? y + i : y;
      usedPositions.add(`${cy},${cx}`);
    }

    return idx;
  }

  /**
   * Generate all equations using DFS
   */
  generate(): void {
    const startTime = performance.now();
    this.buildGraph();

    if (this.nodes.length === 0) {
      log('No nodes in graph, returning');
      return;
    }

    // Collect result positions before generation so we know which cells can't be blanked
    this.collectResultPositions();

    // Reset visited arrays
    this.visited = [];
    for (let y = 0; y < this.height; y++) {
      this.visited[y] = new Array(this.width).fill(false);
    }
    this.nodeVisited = new Array(this.nodes.length).fill(false);

    // Set initial value for first node
    const startNode = this.nodes[0];
    const startX = startNode.x;
    const startY = startNode.y;

    // Validate position before accessing grid
    if (!this.isValidPosition(startX, startY)) {
      log('Invalid start position:', startX, startY);
      return;
    }

    const initialValue = randInt(
      Math.max(10, this.config.numberRange.min),
      Math.min(99, this.config.numberRange.max)
    );

    this.grid[startY][startX] = { value: initialValue, isBlank: false };

    // Run DFS with iteration limit - fills all values, no blanks
    this.dfs(0, 0);

    // After grid is complete, select which number cells become blanks
    this.selectBlanks();

    log('Generation completed in', (performance.now() - startTime).toFixed(2), 'ms');
  }

  /**
   * DFS traversal to generate equations
   */
  private dfs(nodeIdx: number, depth: number): void {
    // Prevent runaway recursion
    if (depth > 100) {
      log('DFS depth limit reached');
      return;
    }

    if (nodeIdx < 0 || nodeIdx >= this.nodes.length) {
      log('Invalid node index:', nodeIdx);
      return;
    }

    if (this.nodeVisited[nodeIdx]) return;
    this.nodeVisited[nodeIdx] = true;

    const node = this.nodes[nodeIdx];
    log('DFS visiting node', nodeIdx, 'at', node.x, node.y);

    // Read existing values at number positions
    const nextCell = [0, 2, 4];
    for (let i = 0; i < 3; i++) {
      const cx = node.isVertical ? node.x : node.x + nextCell[i];
      const cy = node.isVertical ? node.y + nextCell[i] : node.y;

      // Bounds check
      if (!this.isValidPosition(cx, cy)) {
        log('Invalid position in DFS:', cx, cy);
        this.eNumber[i] = null;
        continue;
      }

      const cell = this.grid[cy][cx];
      if (cell.value !== null && typeof cell.value === 'number') {
        this.eNumber[i] = cell.value;
      } else {
        this.eNumber[i] = null;
      }
    }

    // Count how many numbers are already set
    let nonNullCount = 0;
    for (let i = 0; i < 3; i++) {
      if (this.eNumber[i] !== null) nonNullCount++;
    }

    // Determine operator
    const operator = this.determineOperator(nonNullCount);

    // Set operator in grid
    const opX = node.isVertical ? node.x : node.x + 1;
    const opY = node.isVertical ? node.y + 1 : node.y;
    if (this.isValidPosition(opX, opY)) {
      this.grid[opY][opX] = { value: operator, isBlank: false };
    }

    // Set equals in grid
    const eqX = node.isVertical ? node.x : node.x + 3;
    const eqY = node.isVertical ? node.y + 3 : node.y;
    if (this.isValidPosition(eqX, eqY)) {
      this.grid[eqY][eqX] = { value: '=', isBlank: false };
    }

    // Determine missing numbers
    this.determineNumbers(nonNullCount, operator);

    // Set numbers in grid and mark blanks
    this.setEquationCells(node);

    // Recurse to adjacent nodes
    for (const adjIdx of this.adjList[nodeIdx]) {
      this.dfs(adjIdx, depth + 1);
    }
  }

  /**
   * Determine the operator based on existing values
   */
  private determineOperator(nonNullCount: number): Operator {
    const allowedOps: Operator[] = ['+', '-'];
    if (this.config.allowMultiplication) allowedOps.push('×');
    if (this.config.allowDivision) allowedOps.push('÷');

    switch (nonNullCount) {
      case 0:
      case 1: {
        let valueIdx = -1;
        for (let i = 0; i < 3; i++) {
          if (this.eNumber[i] !== null) {
            valueIdx = i;
            break;
          }
        }

        if (valueIdx <= 0) {
          return choice(allowedOps);
        }
        return '+';
      }

      case 2: {
        let nullIdx = -1;
        for (let i = 0; i < 3; i++) {
          if (this.eNumber[i] === null) {
            nullIdx = i;
            break;
          }
        }

        const n0 = this.eNumber[0] ?? 1;
        const n1 = this.eNumber[1] ?? 1;
        const n2 = this.eNumber[2] ?? 1;

        switch (nullIdx) {
          case 0: {
            if (n1 < n2) {
              if (n1 !== 0 && n2 % n1 === 0 && allowedOps.includes('÷')) {
                return choice(['+', '÷']);
              }
              return '+';
            } else {
              if (n1 !== 0 && n2 % n1 === 0 && allowedOps.includes('×')) {
                return choice(['-', '×']);
              }
              return '-';
            }
          }
          case 1: {
            if (n0 < n2) {
              if (n0 !== 0 && n2 % n0 === 0 && allowedOps.includes('×')) {
                return choice(['+', '×']);
              }
              return '+';
            } else {
              if (n2 !== 0 && n0 % n2 === 0 && allowedOps.includes('÷')) {
                return choice(['-', '÷']);
              }
              return '-';
            }
          }
          default: {
            if (n0 > n1) {
              const ops: Operator[] = ['+', '-'];
              if (allowedOps.includes('×')) ops.push('×');
              if (n1 !== 0 && n0 % n1 === 0 && allowedOps.includes('÷')) ops.push('÷');
              return choice(ops);
            } else {
              const ops: Operator[] = ['+'];
              if (allowedOps.includes('×')) ops.push('×');
              return choice(ops);
            }
          }
        }
      }

      case 3: {
        const n0 = this.eNumber[0]!;
        const n1 = this.eNumber[1]!;
        const n2 = this.eNumber[2]!;

        if (n0 + n1 === n2) return '+';
        if (n0 - n1 === n2) return '-';
        if (n0 * n1 === n2) return '×';
        if (n1 !== 0 && n0 / n1 === n2) return '÷';

        return '+';
      }
    }

    return choice(allowedOps);
  }

  /**
   * Determine missing numbers based on operator
   */
  private determineNumbers(nonNullCount: number, op: Operator): void {
    if (nonNullCount === 3) return;

    const { min, max } = this.config.numberRange;

    switch (nonNullCount) {
      case 0: {
        const n0 = randInt(min, max);
        const n1 = randInt(min, max);
        this.eNumber[0] = n0;
        this.eNumber[1] = n1;

        switch (op) {
          case '+':
            this.eNumber[2] = n0 + n1;
            break;
          case '-':
            if (n0 >= n1) {
              this.eNumber[2] = n0 - n1;
            } else {
              this.eNumber[0] = n1;
              this.eNumber[1] = n0;
              this.eNumber[2] = n1 - n0;
            }
            break;
          case '×':
            this.eNumber[2] = n0 * n1;
            break;
          case '÷': {
            const divisor = randInt(2, 12);
            const quotient = randInt(Math.max(1, min), Math.max(1, Math.floor(max / divisor)));
            this.eNumber[1] = divisor;
            this.eNumber[0] = divisor * quotient;
            this.eNumber[2] = quotient;
            break;
          }
        }
        break;
      }

      case 1: {
        let valueIdx = -1;
        for (let i = 0; i < 3; i++) {
          if (this.eNumber[i] !== null) {
            valueIdx = i;
            break;
          }
        }

        const existingValue = this.eNumber[valueIdx] ?? randInt(min, max);

        switch (valueIdx) {
          case 0: {
            switch (op) {
              case '+': {
                const n1 = randInt(min, max);
                this.eNumber[1] = n1;
                this.eNumber[2] = existingValue + n1;
                break;
              }
              case '-': {
                const maxN1 = Math.max(1, existingValue - 1);
                const n1 = randInt(1, maxN1);
                this.eNumber[1] = n1;
                this.eNumber[2] = existingValue - n1;
                break;
              }
              case '×': {
                const n1 = randInt(2, 12);
                this.eNumber[1] = n1;
                this.eNumber[2] = existingValue * n1;
                break;
              }
              case '÷': {
                let divisor = randInt(2, Math.min(12, existingValue));
                if (existingValue % divisor !== 0) {
                  divisor = gcd(existingValue, divisor);
                }
                if (divisor < 1) divisor = 1;
                this.eNumber[1] = divisor;
                this.eNumber[2] = Math.max(1, Math.floor(existingValue / divisor));
                break;
              }
            }
            break;
          }

          case 1: {
            switch (op) {
              case '+': {
                const n0 = randInt(min, max);
                this.eNumber[0] = n0;
                this.eNumber[2] = n0 + existingValue;
                break;
              }
              case '-': {
                const r = randInt(min, max);
                this.eNumber[0] = existingValue + r;
                this.eNumber[2] = r;
                break;
              }
              case '×': {
                const n0 = randInt(2, 12);
                this.eNumber[0] = n0;
                this.eNumber[2] = n0 * existingValue;
                break;
              }
              case '÷': {
                const multiplier = randInt(2, 12);
                this.eNumber[0] = existingValue * multiplier;
                this.eNumber[2] = multiplier;
                break;
              }
            }
            break;
          }

          case 2: {
            switch (op) {
              case '+': {
                const maxN0 = Math.max(1, existingValue - 1);
                const n0 = randInt(1, maxN0);
                this.eNumber[0] = n0;
                this.eNumber[1] = Math.max(1, existingValue - n0);
                break;
              }
              case '-': {
                const n1 = randInt(min, max);
                this.eNumber[0] = existingValue + n1;
                this.eNumber[1] = n1;
                break;
              }
              case '×': {
                let divisor = randInt(2, Math.min(12, existingValue));
                if (existingValue % divisor !== 0) {
                  divisor = gcd(existingValue, divisor);
                }
                if (divisor < 1) divisor = 1;
                this.eNumber[0] = divisor;
                this.eNumber[1] = Math.max(1, Math.floor(existingValue / divisor));
                break;
              }
              case '÷': {
                const n1 = randInt(2, 12);
                this.eNumber[0] = existingValue * n1;
                this.eNumber[1] = n1;
                break;
              }
            }
            break;
          }
        }
        break;
      }

      case 2: {
        let nullIdx = -1;
        for (let i = 0; i < 3; i++) {
          if (this.eNumber[i] === null) {
            nullIdx = i;
            break;
          }
        }

        const n0 = this.eNumber[0] ?? 1;
        const n1 = this.eNumber[1] ?? 1;
        const n2 = this.eNumber[2] ?? 1;

        switch (nullIdx) {
          case 0: {
            switch (op) {
              case '+': this.eNumber[0] = Math.max(1, n2 - n1); break;
              case '-': this.eNumber[0] = n2 + n1; break;
              case '×': this.eNumber[0] = n1 !== 0 ? Math.max(1, Math.floor(n2 / n1)) : 1; break;
              case '÷': this.eNumber[0] = n2 * n1; break;
            }
            break;
          }
          case 1: {
            switch (op) {
              case '+': this.eNumber[1] = Math.max(1, n2 - n0); break;
              case '-': this.eNumber[1] = Math.max(1, n0 - n2); break;
              case '×': this.eNumber[1] = n0 !== 0 ? Math.max(1, Math.floor(n2 / n0)) : 1; break;
              case '÷': this.eNumber[1] = n2 !== 0 ? Math.max(1, Math.floor(n0 / n2)) : 1; break;
            }
            break;
          }
          case 2: {
            switch (op) {
              case '+': this.eNumber[2] = n0 + n1; break;
              case '-': this.eNumber[2] = Math.max(0, n0 - n1); break;
              case '×': this.eNumber[2] = n0 * n1; break;
              case '÷': this.eNumber[2] = n1 !== 0 ? Math.max(1, Math.floor(n0 / n1)) : 1; break;
            }
            break;
          }
        }
        break;
      }
    }

    // Ensure all values are positive and within reasonable bounds
    for (let i = 0; i < 3; i++) {
      if (this.eNumber[i] === null || this.eNumber[i]! <= 0) {
        this.eNumber[i] = randInt(min, max);
      }
      // Cap very large numbers
      if (this.eNumber[i]! > 9999) {
        this.eNumber[i] = randInt(min, max);
      }
    }
  }

  /**
   * Set the equation cells in the grid (values only, no blanks during generation)
   */
  private setEquationCells(node: Node): void {
    const positions = [0, 2, 4];

    for (let i = 0; i < 3; i++) {
      const posIdx = positions[i];
      const cx = node.isVertical ? node.x : node.x + posIdx;
      const cy = node.isVertical ? node.y + posIdx : node.y;

      // Bounds check
      if (!this.isValidPosition(cx, cy)) {
        continue;
      }

      // Only set if not already set (intersection with another equation)
      if (this.grid[cy][cx].value === null) {
        this.grid[cy][cx] = {
          value: this.eNumber[i],
          isBlank: false  // Never blank during generation
        };
        this.visited[cy][cx] = true;
      }
    }
  }

  /**
   * Select which number cells become blanks after the grid is fully generated.
   * This ensures result cells are never blanked and pool/solution stay consistent.
   */
  private selectBlanks(): void {
    const { min: minBlanks, max: maxBlanks } = this.config.blanksPerEquation;

    for (const node of this.nodes) {
      // Get candidate positions for this equation (positions 0 and 2 only, not result at 4)
      const candidates: Array<{ cx: number; cy: number }> = [];

      for (const posIdx of [0, 2]) {
        const cx = node.isVertical ? node.x : node.x + posIdx;
        const cy = node.isVertical ? node.y + posIdx : node.y;

        // Skip if out of bounds
        if (!this.isValidPosition(cx, cy)) continue;

        // Skip if this cell is a result position in ANY equation
        if (this.isResultPosition(cx, cy)) continue;

        candidates.push({ cx, cy });
      }

      // Skip if no candidates (shouldn't happen normally)
      if (candidates.length === 0) continue;

      // Count how many blanks this equation already has (from other equations sharing cells)
      let existingBlanks = 0;
      for (const { cx, cy } of candidates) {
        if (this.grid[cy][cx].isBlank) {
          existingBlanks++;
        }
      }

      // Determine how many MORE blanks to add
      const targetBlanks = randInt(minBlanks, Math.min(maxBlanks, candidates.length));
      const blanksToAdd = Math.max(0, targetBlanks - existingBlanks);

      if (blanksToAdd > 0) {
        // Get non-blank candidates
        const nonBlankCandidates = candidates.filter(
          ({ cx, cy }) => !this.grid[cy][cx].isBlank
        );

        shuffle(nonBlankCandidates);

        for (let i = 0; i < Math.min(blanksToAdd, nonBlankCandidates.length); i++) {
          const { cx, cy } = nonBlankCandidates[i];
          this.grid[cy][cx].isBlank = true;
        }
      }
    }
  }

  getGrid(): GridCell[][] {
    return this.grid;
  }

  getNodes(): Node[] {
    return this.nodes;
  }
}

/**
 * Convert the generated grid to the Puzzle format
 */
function gridToPuzzle(
  generator: EquationGenerator,
  difficulty: Difficulty,
  puzzleId: string,
  stage: number
): Puzzle {
  const grid = generator.getGrid();
  const nodes = generator.getNodes();

  if (nodes.length === 0) {
    log('No nodes, returning fallback puzzle');
    return createFallbackPuzzle(puzzleId, difficulty, stage);
  }

  const equations: EquationStrip[] = [];
  const solution: Record<string, number> = {};
  const numberPool: number[] = [];

  // Find grid bounds
  let minRow = grid.length, maxRow = 0, minCol = grid[0].length, maxCol = 0;

  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x].value !== null) {
        minRow = Math.min(minRow, y);
        maxRow = Math.max(maxRow, y);
        minCol = Math.min(minCol, x);
        maxCol = Math.max(maxCol, x);
      }
    }
  }

  // Handle edge case where no cells were filled
  if (minRow > maxRow || minCol > maxCol) {
    log('No cells filled, returning fallback puzzle');
    return createFallbackPuzzle(puzzleId, difficulty, stage);
  }

  const offsetRow = minRow;
  const offsetCol = minCol;

  // Build equations from nodes
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const cells: EquationCell[] = [];
    let result = 0;
    let validEquation = true;

    for (let j = 0; j < 5; j++) {
      const cx = node.isVertical ? node.x : node.x + j;
      const cy = node.isVertical ? node.y + j : node.y;

      // Bounds check
      if (cy < 0 || cy >= grid.length || cx < 0 || cx >= grid[0].length) {
        validEquation = false;
        break;
      }

      const cell = grid[cy][cx];

      const normalizedRow = cy - offsetRow;
      const normalizedCol = cx - offsetCol;
      const key = `${normalizedRow},${normalizedCol}`;

      let type: 'number' | 'operator' | 'equals' | 'result';
      let value: number | Operator | null;

      if (j === 1) {
        type = 'operator';
        value = cell.value as Operator;
      } else if (j === 3) {
        type = 'equals';
        value = null;
      } else if (j === 4) {
        type = 'result';
        value = cell.value as number;
        result = value ?? 0;
      } else {
        type = 'number';
        if (cell.isBlank) {
          const numValue = cell.value as number;
          solution[key] = numValue;
          numberPool.push(numValue);
          value = null;
        } else {
          value = cell.value as number;
        }
      }

      cells.push({
        row: normalizedRow,
        col: normalizedCol,
        type,
        value
      });
    }

    if (validEquation && cells.length === 5) {
      equations.push({
        id: `eq-${i}`,
        direction: node.isVertical ? 'vertical' : 'horizontal',
        cells,
        result
      });
    }
  }

  // If no valid equations, return fallback
  if (equations.length === 0) {
    log('No valid equations, returning fallback puzzle');
    return createFallbackPuzzle(puzzleId, difficulty, stage);
  }

  // Shuffle the number pool
  shuffle(numberPool);

  const width = maxCol - minCol + 1;
  const height = maxRow - minRow + 1;

  log('Generated puzzle with', equations.length, 'equations,', numberPool.length, 'blanks');

  return {
    id: puzzleId,
    difficulty,
    width,
    height,
    equations,
    numberPool,
    givenCells: [],
    solution,
    metadata: { stage }
  };
}

/**
 * Create a simple fallback puzzle if generation fails
 */
function createFallbackPuzzle(
  puzzleId: string,
  difficulty: Difficulty,
  stage: number
): Puzzle {
  // Simple 2-equation puzzle as fallback
  const equations: EquationStrip[] = [
    {
      id: 'eq-h-0',
      direction: 'horizontal',
      cells: [
        { row: 0, col: 0, type: 'number', value: null },
        { row: 0, col: 1, type: 'operator', value: '+' },
        { row: 0, col: 2, type: 'number', value: 5 },
        { row: 0, col: 3, type: 'equals', value: null },
        { row: 0, col: 4, type: 'result', value: 12 }
      ],
      result: 12
    },
    {
      id: 'eq-v-0',
      direction: 'vertical',
      cells: [
        { row: 0, col: 2, type: 'number', value: 5 },
        { row: 1, col: 2, type: 'operator', value: '+' },
        { row: 2, col: 2, type: 'number', value: null },
        { row: 3, col: 2, type: 'equals', value: null },
        { row: 4, col: 2, type: 'result', value: 8 }
      ],
      result: 8
    }
  ];

  return {
    id: puzzleId,
    difficulty,
    width: 5,
    height: 5,
    equations,
    numberPool: [7, 3],
    givenCells: [],
    solution: {
      '0,0': 7,
      '2,2': 3
    },
    metadata: { stage }
  };
}

/**
 * Validate that a puzzle is solvable:
 * - numberPool.length === solution size
 * - Pool values match solution values (multiset equality)
 */
function validatePuzzle(puzzle: Puzzle): { valid: boolean; reason?: string } {
  const solutionKeys = Object.keys(puzzle.solution);
  const solutionValues = Object.values(puzzle.solution);

  // Check 1: Pool size matches solution size
  if (puzzle.numberPool.length !== solutionKeys.length) {
    return {
      valid: false,
      reason: `Pool/solution count mismatch: ${puzzle.numberPool.length} vs ${solutionKeys.length}`
    };
  }

  // Check 2: Pool values match solution values (multiset equality)
  const poolSorted = [...puzzle.numberPool].sort((a, b) => a - b);
  const solutionSorted = [...solutionValues].sort((a, b) => a - b);

  for (let i = 0; i < poolSorted.length; i++) {
    if (poolSorted[i] !== solutionSorted[i]) {
      return {
        valid: false,
        reason: `Pool/solution value mismatch at index ${i}: ${poolSorted[i]} vs ${solutionSorted[i]}`
      };
    }
  }

  // Check 3: Every blank cell in equations exists in solution
  for (const eq of puzzle.equations) {
    for (const cell of eq.cells) {
      if (cell.type === 'number' && cell.value === null) {
        const key = `${cell.row},${cell.col}`;
        if (!(key in puzzle.solution)) {
          return { valid: false, reason: `Blank cell ${key} not in solution` };
        }
      }
    }
  }

  return { valid: true };
}

/**
 * Generate a puzzle for the given difficulty
 */
export function generatePuzzle(difficulty: Difficulty): Puzzle {
  const startTime = performance.now();
  const config = difficultyConfigs[difficulty];
  puzzleCounter++;

  const puzzleId = `generated-${difficulty}-${puzzleCounter}-${Date.now()}`;

  // Try generation with timeout protection
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const generator = new EquationGenerator(config);
      generator.generate();

      const puzzle = gridToPuzzle(generator, difficulty, puzzleId, puzzleCounter);

      // Validate puzzle has enough content and is solvable
      if (puzzle.equations.length >= 2 && puzzle.numberPool.length >= 1) {
        const validation = validatePuzzle(puzzle);
        if (validation.valid) {
          const elapsed = performance.now() - startTime;
          log(`Puzzle generated in ${elapsed.toFixed(2)}ms (attempt ${attempt + 1})`);
          return puzzle;
        } else {
          log(`Validation failed (attempt ${attempt + 1}): ${validation.reason}`);
        }
      }
    } catch (error) {
      log('Generation error:', error);
    }

    // Check for timeout
    if (performance.now() - startTime > 1000) {
      log('Generation timeout, using fallback');
      break;
    }
  }

  // Return fallback if all attempts fail
  log('All attempts failed, using fallback puzzle');
  return createFallbackPuzzle(puzzleId, difficulty, puzzleCounter);
}

export function resetPuzzleCounter(): void {
  puzzleCounter = 0;
}
