# Cross Math

A logic-based math puzzle game that blends numerical strategy with crossword puzzle structure. Drag numbers into intersecting equation strips where every equation must evaluate correctly.

## Status

**In Development** - Planning phase complete, implementation pending

## What is Cross Math?

Cross Math presents you with a crossword-style grid of math equations. Operators and some numbers are already placed—your job is to drag the remaining numbers from a pool into the empty cells so that:

- Every **horizontal equation** evaluates to its result
- Every **vertical equation** evaluates to its result
- Numbers at **intersections** must satisfy both equations they belong to

### Example Layout

```
    ┌───┬───┬───┬───┐         ┌───┬───┬───┬───┐
    │ 3 │ + │ ? │ = │ 14      │ 5 │ + │10 │ = │ ?
    └───┴───┴───┴───┘         └───┴───┴───┴───┘
    ┌───┐                             ┌───┐
    │ + │                             │ + │
    ├───┤                             ├───┤
    │ 1 │                             │ ? │
    ├───┤                             ├───┤
┌───┼───┼───┬───┬───┐                 │ = │
│ ? │ × │ 4 │ = │ ? │             ┌───┼───┼───┬───┐
└───┴───┴───┴───┴───┘             │ ? │ × │ ? │ = │45
                                  └───┴───┴───┴───┘

Number Pool: [4, 16, 3, 9, 4, 4, 20, 1, 5, 15, 3, 9, 2, 5, ...]
```

The numbers at intersections (where strips cross) must work for BOTH their horizontal AND vertical equations.

## How to Play

1. **Review the grid** — See the equation strips, operators, and target results
2. **Drag numbers** — From the pool into empty cells
3. **Check intersections** — Each number at a crossing must work for both equations
4. **Complete the puzzle** — All equations must equal their targets

## Features

- **Crossword-Style Layout** — Intersecting equation strips, not a dense grid
- **Drag-and-Drop Interface** — Intuitive touch and mouse controls
- **Mobile-First Design** — Optimized for phone screens
- **Offline Mode (PWA)** — Enable once, play anywhere
- **Save System** — Auto-save with export/import support
- **Difficulty Scaling** — Easy to Expert with increasing complexity
- **Light/Dark Theme** — Comfortable play in any lighting
- **Accessibility** — Large font option, division sign preferences

## Game Tips

- **Start with what you know** — Find equations where only one number can work
- **Use process of elimination** — If a number doesn't fit, try another
- **Check intersections** — A number must satisfy both crossing equations
- **Undo freely** — No penalty for experimenting

## Difficulty Levels

| Level | Equations | Operators | Intersections |
|-------|-----------|-----------|---------------|
| Easy | 4-6 | + − | 2-4 |
| Medium | 6-10 | + − × | 4-8 |
| Hard | 8-12 | + − × ÷ | 6-12 |
| Expert | 10-16 | All | 10+ |

## Technology Stack

- **Framework**: Vanilla TypeScript + Vite
- **Styling**: CSS with Custom Properties (theming)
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
├── styles/                  # CSS files (including themes)
├── assets/                  # Icons, sounds
├── puzzles/                 # Pre-designed puzzle sets
└── docs/                    # Design documentation
```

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

1. **Crossword-style layout** — Intersecting equation strips create the challenge
2. **Drag-and-drop first** — Core interaction feels physical and satisfying
3. **Clarity over decoration** — Every element serves the puzzle
4. **Gentle feedback** — Never punish the player harshly
5. **Mobile-first** — Design for touch, adapt to desktop
6. **Accessible** — Theme, font size, and symbol options

## License

MIT
