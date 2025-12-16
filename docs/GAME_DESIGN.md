# Cross Math - Game Design Document

## Game Overview

Cross Math is an educational puzzle game that blends numerical strategy with crossword puzzle structure. Players drag numbers from a pool into empty grid spaces, ensuring all horizontal and vertical math equations evaluate correctly.

**Key Insight**: The puzzle challenge comes from numbers at intersections—each number must satisfy BOTH its row AND column equation simultaneously.

---

## Core Mechanics

### The Grid

The puzzle grid consists of:
- **Number cells** - Empty spaces where players drag numbers
- **Operator cells** - Pre-filled with +, −, ×, ÷ (fixed, not player-controlled)
- **Equals signs** - Fixed position, separates equation from result
- **Result cells** - Target values for each row/column (fixed)

### Grid Structure Example (3×3 numbers)

```
┌─────┬───┬─────┬───┬─────┬───┬─────┐
│  ?  │ + │  ?  │ − │  ?  │ = │  8  │  ← Row 1 equation
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  +  │   │  ×  │   │  −  │   │     │  ← Column operators
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  ?  │ − │  ?  │ + │  ?  │ = │  6  │  ← Row 2 equation
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  ×  │   │  +  │   │  ×  │   │     │  ← Column operators
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  ?  │ + │  ?  │ − │  ?  │ = │  4  │  ← Row 3 equation
├─────┼───┼─────┼───┼─────┼───┼─────┤
│  =  │   │  =  │   │  =  │   │     │
├─────┼───┼─────┼───┼─────┼───┼─────┤
│ 12  │   │ 10  │   │  6  │   │     │  ← Column results
└─────┴───┴─────┴───┴─────┴───┴─────┘

? = Empty cells for player to fill
```

**The Challenge**: Each `?` cell is part of TWO equations. Finding numbers that work for both is the puzzle.

---

## How to Play

### Step 1: Review the Grid
- See the operators already placed in the grid
- Note the target results for each row and column
- Review the available numbers in your number pool

### Step 2: Drag Numbers into Place
- **Primary interaction**: Drag and drop numbers from the pool to empty cells
- **Alternative**: Tap a number, then tap an empty cell
- Numbers can be moved between cells or back to the pool

### Step 3: Check Intersections
- Each number you place affects TWO equations (row + column)
- If numbers don't work at intersections, try different arrangements
- Process of elimination helps narrow down possibilities

### Step 4: Complete the Grid
- All rows must evaluate to their target
- All columns must evaluate to their target
- Puzzle is solved when every equation is correct

---

## Number Pool System

Players work with a **finite pool** of numbers:

### Pool Display (Mobile)
```
┌─────────────────────────────────┐
│  Available Numbers:             │
│  ┌───┬───┬───┬───┬───┬───┬───┐  │
│  │ 2 │ 3 │ 4 │ 5 │ 6 │ 7 │ 8 │  │
│  └───┴───┴───┴───┴───┴───┴───┘  │
│  ┌───┬───┐                      │
│  │ 9 │ 1 │                      │
│  └───┴───┘                      │
└─────────────────────────────────┘
```

### Pool Rules by Difficulty

| Difficulty | Pool Type | Description |
|------------|-----------|-------------|
| Easy | Exact fit | Pool has exactly the numbers needed |
| Medium | Slight surplus | 1-2 extra numbers as red herrings |
| Hard | Duplicates allowed | Same number can appear multiple times in pool |
| Expert | Constrained | Limited pool, must deduce correct usage |

---

## Difficulty Scaling

### Easy (Tutorial / Casual)

| Parameter | Value |
|-----------|-------|
| Grid size | 3×3 numbers (7×7 visual) |
| Operators | + and − only |
| Numbers | 1-9, single digit |
| Evaluation | Left-to-right |
| Pool | Exact numbers needed |
| Feedback | Real-time validation (green/red glow) |
| Pre-filled | 2-3 numbers given as starting hints |

**Design Goal**: Learn drag mechanics, understand intersection concept

---

### Medium (Standard Play)

| Parameter | Value |
|-----------|-------|
| Grid size | 3×3 or 4×4 numbers |
| Operators | +, −, × |
| Numbers | 1-12 |
| Evaluation | Left-to-right |
| Pool | 1-2 extra numbers |
| Feedback | Validation on row/column completion |
| Pre-filled | 0-1 numbers given |

**Design Goal**: Require trial and error, satisfying "aha" moments

---

### Hard (Challenge)

| Parameter | Value |
|-----------|-------|
| Grid size | 4×4 numbers |
| Operators | +, −, ×, ÷ |
| Numbers | 1-15 |
| Evaluation | Left-to-right OR standard precedence (labeled) |
| Pool | May include duplicates |
| Feedback | Check button only (no auto-validation) |
| Pre-filled | None |

**Design Goal**: Require planning and deduction

---

### Expert (Puzzle Enthusiasts)

| Parameter | Value |
|-----------|-------|
| Grid size | 5×5 numbers |
| Operators | All |
| Numbers | Varied, including larger numbers |
| Evaluation | Standard math precedence |
| Pool | Constrained with duplicates |
| Feedback | Check button only |
| Pre-filled | None |

**Design Goal**: Feel like a logic master when solved

---

## Evaluation Modes

### Left-to-Right (Default for Easy/Medium)

```
3 + 2 × 4 = ?
Step 1: 3 + 2 = 5
Step 2: 5 × 4 = 20
Answer: 20
```

More intuitive—operations happen in reading order.

### Standard Precedence (Hard/Expert option)

```
3 + 2 × 4 = ?
Step 1: 2 × 4 = 8 (multiplication first)
Step 2: 3 + 8 = 11
Answer: 11
```

Uses PEMDAS/BODMAS rules.

**UI Indicator**: Badge clearly shows "Left→Right" or "PEMDAS" for each puzzle.

---

## User Interface Design

### Mobile Layout (Primary)

```
┌─────────────────────────────────┐
│  Cross Math          Level 12   │
│  ☰                    ★★★☆☆     │
├─────────────────────────────────┤
│                                 │
│   ┌───────────────────────┐     │
│   │                       │     │
│   │                       │     │
│   │     PUZZLE GRID       │     │
│   │                       │     │
│   │                       │     │
│   └───────────────────────┘     │
│                                 │
├─────────────────────────────────┤
│   Available Numbers:            │
│   ┌───┬───┬───┬───┬───┐         │
│   │ 2 │ 4 │ 5 │ 7 │ 9 │         │
│   └───┴───┴───┴───┴───┘         │
│   ┌───┬───┬───┬───┐             │
│   │ 1 │ 3 │ 6 │ 8 │             │
│   └───┴───┴───┴───┘             │
├─────────────────────────────────┤
│  [↩ Undo]  [💡 Hint]  [✓ Check] │
└─────────────────────────────────┘
```

### Tablet/Desktop Layout

```
┌────────────────────────────────────────────────┐
│     Cross Math                    Level 12     │
│     ☰                              ★★★☆☆       │
├─────────────────────────┬──────────────────────┤
│                         │                      │
│                         │   Available:         │
│                         │   ┌───┬───┬───┐      │
│     PUZZLE GRID         │   │ 2 │ 4 │ 5 │      │
│     (larger)            │   ├───┼───┼───┤      │
│                         │   │ 7 │ 9 │ 1 │      │
│                         │   ├───┼───┼───┤      │
│                         │   │ 3 │ 6 │ 8 │      │
│                         │   └───┴───┴───┘      │
│                         │                      │
│                         │   [↩ Undo]           │
│                         │   [💡 Hint]          │
│                         │   [✓ Check]          │
└─────────────────────────┴──────────────────────┘
```

---

## Interaction Patterns

### Primary: Drag and Drop

1. **Touch/click** a number in the pool
2. **Drag** it over the grid
3. **Drop** on an empty cell
4. Number animates into place with a satisfying snap

### Moving Numbers

- **Drag from cell to cell**: Move a placed number
- **Drag to pool area**: Return number to available pool
- **Drag over occupied cell**: Numbers swap positions

### Alternative: Tap-Tap

For accessibility and preference:
1. Tap a number in pool (highlights)
2. Tap an empty cell (number moves there)
3. Tap same number again to deselect

### Keyboard Support (Desktop)

| Key | Action |
|-----|--------|
| 1-9 | Select number from pool |
| Arrow keys | Navigate grid cells |
| Enter/Space | Place selected number |
| Backspace | Return cell's number to pool |
| U / Ctrl+Z | Undo last move |
| H | Request hint |
| C | Check solution |

---

## Visual Feedback System

### Cell States

| State | Visual |
|-------|--------|
| Empty | Dashed border, subtle background |
| Filled | Solid border, number displayed |
| Dragging over | Glow/highlight, magnetic pull effect |
| Correct (equation complete) | Soft green glow on row/column |
| Incorrect | Gentle red tint (only on Check) |
| Locked/Given | Slightly different background, non-draggable |

### Animations

**Number Placement**
```css
.cell-place {
  animation: snap-in 200ms ease-out;
}
@keyframes snap-in {
  0% { transform: scale(1.2); }
  60% { transform: scale(0.95); }
  100% { transform: scale(1); }
}
```

**Equation Correct**
```css
.equation-valid {
  animation: success-pulse 500ms ease-in-out;
}
@keyframes success-pulse {
  0%, 100% { background: transparent; }
  50% { background: rgba(76, 175, 80, 0.15); }
}
```

**Puzzle Complete**
```css
.puzzle-complete .cell {
  animation: celebrate 600ms ease-out;
  animation-delay: calc(var(--cell-index) * 50ms);
}
```

---

## Hint System

### Philosophy
Hints guide without giving answers. They teach the player to think about the puzzle differently.

### Hint Levels

**Hint 1 - Direction** (Free first hint per puzzle)
> "Focus on column 2 — something doesn't add up there."

**Hint 2 - Elimination**
> "The number 7 can't go in the top-left cell."

**Hint 3 - Narrowing**
> "The middle cell needs a number between 4 and 6."

**Hint 4 - Reveal** (Last resort)
> "The correct number is 5."

### Hint Cost

- First hint: Free
- Subsequent hints: Reduce puzzle score/stars
- No penalty for Easy difficulty

---

## Progression System

### Level Structure

```
Easy:      Levels 1-15    (Learn mechanics)
Medium:    Levels 16-40   (Build skills)
Hard:      Levels 41-70   (Challenge)
Expert:    Levels 71+     (Mastery)
```

### Unlocking

- Complete any level to unlock the next
- Can skip ahead after completing 3 in a tier
- All Easy levels unlocked from start

### Daily Puzzle

- One new puzzle daily
- Rotates through difficulties
- Streak tracking (days played in a row)
- Shareable results (like Wordle)

---

## Sound Design (Optional)

| Event | Sound |
|-------|-------|
| Pick up number | Soft pop |
| Drop number | Satisfying click |
| Equation complete | Gentle chime |
| Puzzle complete | Ascending tones |
| Wrong (on check) | Soft buzz |

All sounds disabled by default. Respects device mute.

---

## Accessibility

### Visual
- High contrast mode
- Colorblind-safe colors (not just red/green)
- Scalable text and grid
- Reduced motion option

### Motor
- Large touch targets (minimum 44×44px)
- Tap-tap alternative to drag
- No time pressure
- Generous drop zones

### Cognitive
- Clear visual hierarchy
- Consistent interaction patterns
- Optional simplified number display
- No distracting background elements

---

## Game Tips (Show to Players)

1. **Start with what you know** — Find cells where only one number works
2. **Use process of elimination** — If a number doesn't fit, try another
3. **Check intersections** — A number must work for both its row AND column
4. **Work from constraints** — Rows/columns with more filled cells are easier
5. **Undo freely** — There's no penalty for experimenting

---

## Technical Requirements

### Performance
- 60fps animations on mobile
- < 2 second initial load
- Instant response to drag interactions

### Browser Support
- Modern browsers (Chrome, Safari, Firefox, Edge)
- iOS Safari (primary mobile target)
- Android Chrome

### Offline
- Full gameplay works offline (PWA)
- Puzzles cached locally
- Progress syncs when online

---

## Design Principles Summary

1. **Drag-and-drop first** — The core interaction should feel physical and satisfying
2. **Clarity over decoration** — Every element serves the puzzle
3. **Gentle feedback** — Never punish the player harshly
4. **Mobile-first** — Design for touch, adapt to desktop
5. **Educational** — Reinforce arithmetic through play
