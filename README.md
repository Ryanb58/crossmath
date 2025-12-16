# Cross Math

A logic-based math puzzle game that blends numerical strategy with crossword puzzle structure. Drag numbers into a grid where every row and column must form a valid equation.

## Status

**In Development** - Planning phase complete, implementation pending

## What is Cross Math?

Cross Math presents you with a grid of math equations. Operators are already placed—your job is to drag the right numbers into the empty cells so that:

- Every **row** evaluates to its target result
- Every **column** evaluates to its target result
- Numbers at **intersections** must satisfy both equations

### Example (3×3 Grid)

```
┌─────┬───┬─────┬───┬─────┬───┬─────┐
│  ?  │ + │  ?  │ − │  ?  │ = │  8  │
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  +  │   │  ×  │   │  −  │   │     │
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  ?  │ − │  ?  │ + │  ?  │ = │  6  │
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  ×  │   │  +  │   │  ×  │   │     │
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  ?  │ + │  ?  │ − │  ?  │ = │  4  │
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  =  │   │  =  │   │  =  │   │     │
├─────┼───┼─────┼───┼─────┼───┼─────┤
│ 12  │   │ 10  │   │  6  │   │     │
└─────┴───┴─────┴───┴─────┴───┴─────┘

Available numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9]
Drag them into the ? cells!
```

## How to Play

1. **Review the grid** — See the operators and target results
2. **Drag numbers** — From the pool into empty cells
3. **Check intersections** — Each number must work for both its row AND column
4. **Complete the puzzle** — All equations must equal their targets

## Features

- **Drag-and-Drop Interface** — Intuitive touch and mouse controls
- **Mobile-First Design** — Optimized for phone screens
- **Offline Mode (PWA)** — Enable once, play anywhere
- **Save System** — Auto-save with export/import support
- **Difficulty Scaling** — Easy (3×3, +/−) to Expert (5×5, all operators)
- **Progressive Hints** — Guidance without spoiling the solution
- **Polished UX** — Smooth animations, gentle feedback

## Game Tips

- **Start with what you know** — Find cells where only one number can work
- **Use process of elimination** — If a number doesn't fit, try another
- **Check intersections** — A number must satisfy both row AND column
- **Undo freely** — No penalty for experimenting

## Technology Stack

- **Framework**: Vanilla TypeScript + Vite
- **Styling**: CSS with Custom Properties
- **State**: Custom lightweight store
- **Offline**: Service Worker + Web App Manifest (PWA)

## Project Structure

```
crossmath/
├── src/
│   ├── main.ts              # Entry point
│   ├── game/                # Core game logic
│   ├── engine/              # Puzzle generation & validation
│   ├── ui/                  # Rendering, drag-drop, animations
│   ├── state/               # State management & saves
│   └── types/               # TypeScript interfaces
├── styles/                  # CSS files
├── assets/                  # Icons, sounds
├── puzzles/                 # Pre-designed puzzle sets
└── docs/                    # Design documentation
```

## Difficulty Levels

| Level | Grid | Operators | Pool |
|-------|------|-----------|------|
| Easy | 3×3 | + − | Exact numbers needed |
| Medium | 3×3, 4×4 | + − × | 1-2 extra numbers |
| Hard | 4×4 | + − × ÷ | May have duplicates |
| Expert | 5×5 | All | Constrained pool |

## Documentation

- [Architecture](docs/ARCHITECTURE.md) - Technical design and data structures
- [Game Design](docs/GAME_DESIGN.md) - Gameplay mechanics and UX specifications
- [Puzzle Generation](docs/PUZZLE_GENERATION.md) - How puzzles are created and validated

## Development

### Prerequisites

- Node.js 18+
- npm or pnpm

### Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test
```

## Design Principles

1. **Drag-and-drop first** — The core interaction feels physical and satisfying
2. **Clarity over decoration** — Every element serves the puzzle
3. **Gentle feedback** — Never punish the player harshly
4. **Mobile-first** — Design for touch, adapt to desktop
5. **Educational** — Reinforce arithmetic through play

## License

MIT
