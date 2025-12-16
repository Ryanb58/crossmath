# Cross Math - Game Design Document

## Game Overview

Cross Math is an educational puzzle game that blends numerical strategy with crossword puzzle structure. Players drag numbers from a pool into empty cells within intersecting equation strips, ensuring all equations evaluate correctly.

**Key Insight**: The puzzle uses a **crossword-style layout** where horizontal and vertical equation strips intersect at shared number cells. Each shared cell must satisfy both its horizontal AND vertical equation.

---

## Core Mechanics

### The Grid - Crossword Style

Unlike a dense NxN grid, Cross Math uses **equation strips** that intersect:

- **Horizontal strips**: Read left-to-right as equations
- **Vertical strips**: Read top-to-bottom as equations
- **Intersection cells**: Where strips cross, the number must work for both equations
- **Empty space**: Areas between strips have no cells (not part of the puzzle)

### Equation Format

Each strip follows the pattern:
```
[NUM] [OP] [NUM] = [RESULT]        (2 numbers)
[NUM] [OP] [NUM] [OP] [NUM] = [RESULT]  (3 numbers)
```

### Example Layout (Medium Difficulty)

```
        ┌───┬───┬───┬───┐           ┌───┬───┬───┬───┬───┐
        │ ? │ - │ 1 │ = │           │ ? │ + │ 4 │ = │   │
        └───┴───┴───┴───┘           └───┴───┴───┴───┴───┘
        ┌───┐                               ┌───┐
        │ + │                               │ - │
        ├───┤                               ├───┤
        │ 3 │                               │ ? │
        ├───┤       ┌───┬───┬───┐           ├───┤
        │ = │       │ ? │ - │ ? │           │ = │
┌───┬───┼───┼───┬───┼───┤   ├───┼───┬───┬───┼───┼───┬───┐
│ 9 │ + │ ? │ = │18 │   │ = │   │ ? │ - │ ? │ = │   │   │
└───┴───┴───┴───┴───┘   └───┘   └───┴───┴───┴───┘   └───┘
            ┌───┐                       ┌───┐
            │ + │                       │ = │
            ├───┤                       ├───┤
            │ ? │                       │ + │
            ├───┤                       ├───┤
        ┌───┼───┼───┬───┐               │ ? │
        │ 6 │   │ × │ 2 │               ├───┤
        └───┴───┴───┴───┘               │ = │
                │ = │               ┌───┼───┼───┬───┐
                ├───┤               │10 │ + │ ? │ = │
                │ + │               └───┴───┴───┴───┘
            ┌───┼───┼───┬───┐
            │ ? │   │ = │13 │
            └───┴───┴───┴───┘

Number Pool: [10, 8, 7, 4, 3, 1, 3, 4, 8, 6, 9, 2, 2, 8, 2, 2, 7, 4, 13, 1, 5, 4]
```

**The Challenge**: Numbers at intersections must satisfy BOTH their horizontal and vertical equations.

---

## Cell Types

| Type | Visual | Behavior |
|------|--------|----------|
| **Empty number** | Yellow/tan, empty | Drop target for numbers |
| **Given number** | Yellow/tan with number | Pre-filled, not draggable |
| **Operator** | Yellow/tan with +, -, ×, ÷ | Fixed, displays operator |
| **Equals** | Yellow/tan with = | Fixed, marks equation end |
| **Result** | Yellow/tan with number | Fixed, shows target value |
| **Unused** | Dark/empty or not rendered | Not part of puzzle |

---

## Number Pool System

Players work with a **finite pool** of numbers displayed below the grid:

### Pool Display
```
┌────────────────────────────────────────┐
│  ┌────┬────┬────┬────┬────┬────┬────┐  │
│  │  4 │ 16 │  3 │  9 │  4 │  4 │ 20 │  │
│  └────┴────┴────┴────┴────┴────┴────┘  │
│  ┌────┬────┬────┬────┬────┬────┬────┐  │
│  │  1 │  5 │ 15 │  3 │  9 │  2 │  5 │  │
│  └────┴────┴────┴────┴────┴────┴────┘  │
│  ┌────┬────┬────┬────┬────┐            │
│  │  4 │  1 │ 11 │  1 │ 15 │            │
│  └────┴────┴────┴────┴────┘            │
└────────────────────────────────────────┘
```

### Pool Rules

- Pool contains exactly the numbers needed to complete the puzzle
- Numbers can appear multiple times (duplicates allowed)
- Each number in the pool can only be used once
- When placed on grid, number is removed from pool
- Dragging back to pool returns the number

---

## Difficulty Scaling

### Easy

| Parameter | Value |
|-----------|-------|
| Equation count | 4-6 equations |
| Numbers per equation | 2-3 |
| Operators | + and − only |
| Number range | 1-20 |
| Intersections | 2-4 shared cells |
| Given numbers | 30-50% pre-filled |

**Design Goal**: Learn mechanics, feel successful quickly

---

### Medium

| Parameter | Value |
|-----------|-------|
| Equation count | 6-10 equations |
| Numbers per equation | 2-3 |
| Operators | +, −, × |
| Number range | 1-50 |
| Intersections | 4-8 shared cells |
| Given numbers | 20-30% pre-filled |

**Design Goal**: Require thought, satisfying "aha" moments

---

### Hard

| Parameter | Value |
|-----------|-------|
| Equation count | 8-12 equations |
| Numbers per equation | 2-3 |
| Operators | +, −, ×, ÷ |
| Number range | 1-100 |
| Intersections | 6-12 shared cells |
| Given numbers | 10-20% pre-filled |

**Design Goal**: Require planning and deduction

---

### Expert

| Parameter | Value |
|-----------|-------|
| Equation count | 10-16 equations |
| Numbers per equation | 2-4 |
| Operators | All |
| Number range | 1-100+ |
| Intersections | 10+ shared cells |
| Given numbers | 5-15% pre-filled |

**Design Goal**: Feel like a logic master when solved

---

## Evaluation Mode

All equations evaluate **left-to-right** (no operator precedence):

```
3 + 2 × 4 = ?
Step 1: 3 + 2 = 5
Step 2: 5 × 4 = 20
Answer: 20
```

This makes the math more intuitive and accessible.

---

## User Interface Design

### Mobile Layout (Primary)

```
┌─────────────────────────────────────────┐
│  ←  ↻      Stage 9    Score 1070   ⚙️   │
├─────────────────────────────────────────┤
│  Medium                          ♥️ ♥️   │
├─────────────────────────────────────────┤
│                                         │
│                                         │
│         CROSSWORD-STYLE GRID            │
│         (equation strips that           │
│          intersect)                     │
│                                         │
│                                         │
├─────────────────────────────────────────┤
│   ┌────┬────┬────┬────┬────┬────┬────┐  │
│   │  4 │ 16 │  3 │  9 │  4 │  4 │ 20 │  │
│   └────┴────┴────┴────┴────┴────┴────┘  │
│   ┌────┬────┬────┬────┬────┬────┬────┐  │
│   │  1 │  5 │ 15 │  3 │  9 │  2 │  5 │  │
│   └────┴────┴────┴────┴────┴────┴────┘  │
│   ┌────┬────┬────┬────┬────┐            │
│   │  4 │  1 │ 11 │  1 │ 15 │            │
│   └────┴────┴────┴────┴────┘            │
├─────────────────────────────────────────┤
│   [📊]  [↩️]                       [💡×3] │
└─────────────────────────────────────────┘
```

### Header Elements

| Element | Position | Function |
|---------|----------|----------|
| Back arrow (←) | Top left | Return to level select |
| Refresh (↻) | Top left | Restart puzzle |
| Stage/Level | Top center | Current level number |
| Score | Top center | Points accumulated |
| Theme button | Top right | Color/accessibility settings |
| Settings (⚙️) | Top right | Game settings |

### Grid Area

- Difficulty label (e.g., "Medium") top-left of grid
- Lives/hearts (optional) top-right of grid
- Crossword-style equation strips
- Yellow/tan cells for active elements
- Dark/empty space between strips

### Number Pool Area

- Numbers displayed in rows
- Green text on light background (or themed)
- Numbers disappear when placed, reappear when removed

### Action Bar

| Element | Position | Function |
|---------|----------|----------|
| Sort (📊) | Bottom left | Sort number pool |
| Undo (↩️) | Bottom left | Undo last move |
| Hint (💡) | Bottom right | Get a hint, shows count |

---

## Settings Panel

```
┌─────────────────────────────────┐
│            Theme                │
│     ○ Light      ● Dark         │
├─────────────────────────────────┤
│          Large Font             │
│     ○ Normal    ● Large         │
├─────────────────────────────────┤
│        Division sign            │
│    ○ ÷     ● /     ○ :          │
└─────────────────────────────────┘
```

### Settings Options

- **Theme**: Light mode / Dark mode
- **Large Font**: Normal / Large (accessibility)
- **Division sign**: ÷ (traditional), / (slash), : (ratio style)

---

## Interaction Patterns

### Primary: Drag and Drop

1. **Touch/click** a number in the pool
2. **Drag** it over the grid
3. **Drop** on an empty number cell
4. Number animates into place with a satisfying snap

### Moving Numbers

- **Drag from cell to cell**: Move a placed number
- **Drag to pool area**: Return number to available pool
- **Drag over occupied cell**: Swap positions (both numbers exchange)

### Alternative: Tap-Tap

For accessibility and preference:
1. Tap a number in pool (highlights)
2. Tap an empty cell (number moves there)
3. Tap same number again to deselect

---

## Visual Feedback System

### Cell States

| State | Visual |
|-------|--------|
| Empty | Yellow/tan background, no content |
| Filled | Yellow/tan background with number |
| Dragging over | Highlight/glow effect |
| Correct equation | Subtle green tint (optional) |
| Incorrect | Red tint on Check (if implemented) |
| Given/Locked | Same as filled, not draggable |

### Color Scheme

**Light Theme:**
- Active cells: `#F5E6C8` (warm tan/yellow)
- Cell border: `#333333`
- Text: `#333333`
- Pool numbers: `#2E7D32` (green)
- Pool background: `#E8F5E9` (light green tint)
- Background: `#F5F5F5`

**Dark Theme:**
- Active cells: `#D4A84B` (golden yellow)
- Unused cells: `#4A4A4A` (dark gray)
- Cell border: `#333333`
- Text: `#333333` (on yellow cells)
- Pool numbers: `#4CAF50` (green)
- Pool background: `#2D2D2D`
- Background: `#1A1A2E`

---

## Scoring System (Optional)

Based on reference screenshots:

- **Base points** for completing puzzle
- **Time bonus** for faster completion
- **Hint penalty** for using hints
- **Stage progression** unlocks new levels

---

## Lives System (Optional)

Some modes may include lives:
- Start with 2-3 lives (hearts)
- Lose a life on incorrect submission
- Lose all lives = restart or use continues
- Lives regenerate over time or via ads/purchase

---

## Hint System

### Hint Display
- Lightbulb icon with count (e.g., "×3", "×66")
- Tap to use a hint

### Hint Behavior (Progressive)
1. **First hint**: Highlight a cell that needs attention
2. **Second hint**: Show possible numbers for a cell
3. **Third hint**: Reveal the correct number

### Hint Economy
- Start with limited hints (3 typical)
- Earn more by completing puzzles
- Purchase additional hints (optional monetization)

---

## Progression System

### Level Structure

```
Easy:      Levels 1-20    (Learn mechanics)
Medium:    Levels 21-60   (Build skills)
Hard:      Levels 61-100  (Challenge)
Expert:    Levels 101+    (Mastery)
```

### Unlocking

- Complete levels sequentially
- Score thresholds unlock bonus content
- Daily puzzle for streak tracking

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
- High contrast mode (dark theme)
- Colorblind-safe colors
- Large font option
- Division sign preferences (÷ / :)

### Motor
- Large touch targets (minimum 44×44px)
- Tap-tap alternative to drag
- No time pressure (in standard mode)
- Undo always available

### Cognitive
- Clear visual hierarchy
- Consistent interaction patterns
- No distracting background elements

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

1. **Crossword-style layout** — Intersecting equation strips, not dense grid
2. **Drag-and-drop first** — Core interaction feels physical and satisfying
3. **Clarity over decoration** — Every element serves the puzzle
4. **Gentle feedback** — Never punish the player harshly
5. **Mobile-first** — Design for touch, adapt to desktop
6. **Accessible** — Theme, font size, and symbol options
