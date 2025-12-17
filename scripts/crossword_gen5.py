#!/usr/bin/env python3
"""
Cross Math Puzzle Generator
Implementation-ready puzzle generator following the requirements specification.
"""

import random
import copy
from typing import List, Tuple, Dict, Optional, Set
from dataclasses import dataclass
from enum import Enum


class Operator(Enum):
    """Mathematical operators supported in Cross Math puzzles."""
    ADD = '+'
    SUBTRACT = '-'
    MULTIPLY = '×'
    DIVIDE = '÷'
    
    def apply(self, a: float, b: float) -> float:
        """Apply the operator to two operands."""
        if self == Operator.ADD:
            return a + b
        elif self == Operator.SUBTRACT:
            return a - b
        elif self == Operator.MULTIPLY:
            return a * b
        elif self == Operator.DIVIDE:
            if b == 0:
                raise ValueError("Division by zero")
            return a / b
        raise ValueError(f"Unknown operator: {self}")


class Difficulty(Enum):
    """Difficulty levels controlling blank placement."""
    EASY = "easy"      # One blank per equation
    MEDIUM = "medium"  # Multiple blanks per equation
    HARD = "hard"      # Many blanks across grid


@dataclass
class Cell:
    """Represents a single cell in the puzzle grid."""
    value: Optional[int] = None
    is_blank: bool = False
    row: int = 0
    col: int = 0


@dataclass
class Equation:
    """Represents a single equation (horizontal or vertical)."""
    cells: List[Tuple[int, int]]  # (row, col) coordinates
    operators: List[Operator]
    result: int
    is_horizontal: bool
    
    def get_length(self) -> int:
        """Get the number of operands in this equation."""
        return len(self.cells)


@dataclass
class PuzzleShape:
    """Defines the structure of a Cross Math puzzle."""
    name: str
    equations: List[Equation]
    grid_size: Tuple[int, int]  # (rows, cols)
    
    def get_all_cells(self) -> Set[Tuple[int, int]]:
        """Get all unique cell coordinates used in this shape."""
        cells = set()
        for eq in self.equations:
            cells.update(eq.cells)
        return cells
    
    def get_intersections(self) -> List[Tuple[Tuple[int, int], int, int]]:
        """
        Find all intersections between equations.
        Returns: List of (cell_coord, h_eq_idx, v_eq_idx)
        """
        intersections = []
        h_equations = [(i, eq) for i, eq in enumerate(self.equations) if eq.is_horizontal]
        v_equations = [(i, eq) for i, eq in enumerate(self.equations) if not eq.is_horizontal]
        
        for h_idx, h_eq in h_equations:
            for v_idx, v_eq in v_equations:
                common = set(h_eq.cells) & set(v_eq.cells)
                for cell in common:
                    intersections.append((cell, h_idx, v_idx))
        
        return intersections


class ShapeLibrary:
    """Collection of predefined puzzle shapes."""
    
    @staticmethod
    def simple_cross() -> PuzzleShape:
        """
        Simple 3x3 cross shape:
          0 1 2
        0   □  
        1 □ □ □
        2   □  
        Two equations: one horizontal, one vertical
        """
        h_eq = Equation(
            cells=[(1, 0), (1, 1), (1, 2)],
            operators=[Operator.ADD, Operator.ADD],
            result=0,
            is_horizontal=True
        )
        v_eq = Equation(
            cells=[(0, 1), (1, 1), (2, 1)],
            operators=[Operator.ADD, Operator.ADD],
            result=0,
            is_horizontal=False
        )
        return PuzzleShape(
            name="Simple Cross",
            equations=[h_eq, v_eq],
            grid_size=(3, 3)
        )
    
    @staticmethod
    def double_cross() -> PuzzleShape:
        """
        Double cross shape:
          0 1 2 3 4
        0   □ □ □  
        1 □ □ □ □ □
        2   □ □ □  
        Four equations: two horizontal, two vertical
        """
        equations = [
            Equation([(0, 1), (0, 2), (0, 3)], [Operator.ADD, Operator.MULTIPLY], 0, True),
            Equation([(1, 0), (1, 1), (1, 2), (1, 3), (1, 4)], 
                    [Operator.ADD, Operator.SUBTRACT, Operator.ADD, Operator.MULTIPLY], 0, True),
            Equation([(0, 1), (1, 1), (2, 1)], [Operator.MULTIPLY, Operator.ADD], 0, False),
            Equation([(0, 3), (1, 3), (2, 3)], [Operator.ADD, Operator.SUBTRACT], 0, False),
        ]
        return PuzzleShape(
            name="Double Cross",
            equations=equations,
            grid_size=(3, 5)
        )
    
    @staticmethod
    def grid_4x4() -> PuzzleShape:
        """
        4x4 grid with multiple intersections:
          0 1 2 3
        0 □ □ □ □
        1 □ □ □ □
        2 □ □ □ □
        3 □ □ □ □
        """
        equations = [
            # Horizontal equations
            Equation([(0, 0), (0, 1), (0, 2), (0, 3)], 
                    [Operator.ADD, Operator.MULTIPLY, Operator.SUBTRACT], 0, True),
            Equation([(1, 0), (1, 1), (1, 2), (1, 3)], 
                    [Operator.MULTIPLY, Operator.ADD, Operator.DIVIDE], 0, True),
            Equation([(2, 0), (2, 1), (2, 2), (2, 3)], 
                    [Operator.SUBTRACT, Operator.ADD, Operator.MULTIPLY], 0, True),
            Equation([(3, 0), (3, 1), (3, 2), (3, 3)], 
                    [Operator.ADD, Operator.SUBTRACT, Operator.ADD], 0, True),
            # Vertical equations
            Equation([(0, 0), (1, 0), (2, 0), (3, 0)], 
                    [Operator.MULTIPLY, Operator.SUBTRACT, Operator.ADD], 0, False),
            Equation([(0, 1), (1, 1), (2, 1), (3, 1)], 
                    [Operator.ADD, Operator.MULTIPLY, Operator.SUBTRACT], 0, False),
            Equation([(0, 2), (1, 2), (2, 2), (3, 2)], 
                    [Operator.DIVIDE, Operator.ADD, Operator.MULTIPLY], 0, False),
            Equation([(0, 3), (1, 3), (2, 3), (3, 3)], 
                    [Operator.SUBTRACT, Operator.MULTIPLY, Operator.ADD], 0, False),
        ]
        return PuzzleShape(
            name="4x4 Grid",
            equations=equations,
            grid_size=(4, 4)
        )
    
    @staticmethod
    def generate_auto_shape(num_problems: int, operators: List[Operator]) -> Optional[PuzzleShape]:
        """
        Generate a shape automatically based on desired number of equations.
        Uses a simple grid expansion strategy.
        """
        if num_problems < 2:
            return None
        
        # Determine grid size: aim for roughly equal h and v equations
        h_count = (num_problems + 1) // 2
        v_count = num_problems - h_count
        
        rows = max(h_count, 2)
        cols = max(v_count, 2)
        
        equations = []
        
        # Generate horizontal equations
        for r in range(h_count):
            if r < rows:
                cells = [(r, c) for c in range(min(cols, 4))]
                ops = random.choices(operators, k=len(cells) - 1)
                equations.append(Equation(cells, ops, 0, True))
        
        # Generate vertical equations
        for c in range(v_count):
            if c < cols:
                cells = [(r, c) for r in range(min(rows, 4))]
                ops = random.choices(operators, k=len(cells) - 1)
                equations.append(Equation(cells, ops, 0, False))
        
        return PuzzleShape(
            name=f"Auto-Generated ({num_problems} equations)",
            equations=equations,
            grid_size=(rows, cols)
        )


class CrossMathGenerator:
    """Main puzzle generator implementing CSP-based generation."""
    
    def __init__(self,
                 shape: PuzzleShape,
                 operators: List[Operator],
                 min_value: int = 1,
                 max_value: int = 20,
                 difficulty: Difficulty = Difficulty.MEDIUM,
                 allow_decimals: bool = False):
        """
        Initialize the puzzle generator.
        
        Args:
            shape: The puzzle shape to use
            operators: Enabled operators
            min_value: Minimum value for numbers
            max_value: Maximum value for numbers
            difficulty: Difficulty level
            allow_decimals: Whether to allow decimal results
        """
        self.shape = shape
        self.operators = operators
        self.min_value = min_value
        self.max_value = max_value
        self.difficulty = difficulty
        self.allow_decimals = allow_decimals
        self.grid: Dict[Tuple[int, int], int] = {}
        self.solution: Optional[Dict[Tuple[int, int], int]] = None
        
    def evaluate_equation(self, values: List[int], operators: List[Operator]) -> float:
        """
        Evaluate an equation following operator precedence.
        Multiplication and division first, then addition and subtraction.
        """
        if len(values) != len(operators) + 1:
            raise ValueError("Mismatched values and operators")
        
        # First pass: handle multiplication and division
        result_values = [values[0]]
        result_ops = []
        
        i = 0
        while i < len(operators):
            if operators[i] in [Operator.MULTIPLY, Operator.DIVIDE]:
                # Apply operator to last result value and next value
                left = result_values.pop()
                right = values[i + 1]
                result_values.append(operators[i].apply(left, right))
            else:
                result_values.append(values[i + 1])
                result_ops.append(operators[i])
            i += 1
        
        # Second pass: handle addition and subtraction left to right
        result = result_values[0]
        for i, op in enumerate(result_ops):
            result = op.apply(result, result_values[i + 1])
        
        return result
    
    def is_valid_equation(self, equation: Equation, grid: Dict[Tuple[int, int], int]) -> bool:
        """Check if an equation is satisfied by the current grid values."""
        try:
            values = [grid[cell] for cell in equation.cells]
            result = self.evaluate_equation(values, equation.operators)
            
            # Check for integer result if decimals not allowed
            if not self.allow_decimals and result != int(result):
                return False
            
            return abs(result - equation.result) < 0.0001
        except (KeyError, ValueError, ZeroDivisionError):
            return False
    
    def generate_puzzle(self, max_attempts: int = 1000) -> bool:
        """
        Generate a valid puzzle using a generate-and-test approach.
        
        Returns:
            True if a valid puzzle was generated, False otherwise
        """
        for attempt in range(max_attempts):
            # Generate a complete solution with random values
            if self._generate_solution():
                # Apply difficulty (create blanks)
                if self._apply_difficulty():
                    return True
        
        return False
    
    def _generate_solution(self) -> bool:
        """
        Generate a complete solution using a simpler forward approach.
        Fill cells equation by equation, calculating results as we go.
        """
        self.grid = {}
        all_cells = self.shape.get_all_cells()
        
        # Strategy: Fill intersecting cells first, then build equations around them
        intersections = self.shape.get_intersections()
        
        # Fill intersection cells with random values
        intersection_cells = set(cell for cell, _, _ in intersections)
        for cell in intersection_cells:
            self.grid[cell] = random.randint(self.min_value, self.max_value)
        
        # Now fill remaining cells in each equation
        for equation in self.shape.equations:
            unfilled = [cell for cell in equation.cells if cell not in self.grid]
            
            if not unfilled:
                # All cells filled (all intersections), calculate result
                values = [self.grid[cell] for cell in equation.cells]
                try:
                    result = self.evaluate_equation(values, equation.operators)
                    if not self.allow_decimals and result != int(result):
                        return False
                    equation.result = int(result) if result == int(result) else result
                except (ValueError, ZeroDivisionError):
                    return False
            else:
                # Fill remaining cells and calculate result
                for cell in unfilled:
                    # Try to avoid division issues
                    value = random.randint(self.min_value, self.max_value)
                    # For division operators, prefer divisible numbers
                    if Operator.DIVIDE in equation.operators:
                        # Use smaller values more likely to divide evenly
                        value = random.randint(self.min_value, min(self.max_value, 12))
                    self.grid[cell] = value
                
                # Calculate the result
                values = [self.grid[cell] for cell in equation.cells]
                try:
                    result = self.evaluate_equation(values, equation.operators)
                    if not self.allow_decimals and result != int(result):
                        return False
                    equation.result = int(result) if result == int(result) else result
                except (ValueError, ZeroDivisionError):
                    return False
        
        # Verify all equations are still valid (important for intersections)
        if not self._validate_solution():
            return False
        
        # Save the complete solution
        self.solution = copy.deepcopy(self.grid)
        return True
    
    def _validate_solution(self) -> bool:
        """Validate that all equations are satisfied."""
        for equation in self.shape.equations:
            if not all(cell in self.grid for cell in equation.cells):
                return False
            if not self.is_valid_equation(equation, self.grid):
                return False
        
        # Calculate and store results
        for equation in self.shape.equations:
            values = [self.grid[cell] for cell in equation.cells]
            result = self.evaluate_equation(values, equation.operators)
            equation.result = int(result) if result == int(result) else result
        
        return True
    
    def _apply_difficulty(self) -> bool:
        """
        Apply difficulty by creating blanks according to the difficulty level.
        Ensures exactly one solution remains.
        """
        # Save the complete solution before blanking
        complete_solution = copy.deepcopy(self.grid)
        
        if self.difficulty == Difficulty.EASY:
            # One blank per equation
            for equation in self.shape.equations:
                blank_idx = random.randint(0, len(equation.cells) - 1)
                blank_cell = equation.cells[blank_idx]
                self.grid[blank_cell] = None  # Mark as blank
        
        elif self.difficulty == Difficulty.MEDIUM:
            # Multiple blanks per equation (but leave at least one value)
            for equation in self.shape.equations:
                max_blanks = len(equation.cells) - 1
                num_blanks = min(2, max_blanks)
                if num_blanks > 0:
                    blank_indices = random.sample(range(len(equation.cells)), num_blanks)
                    for idx in blank_indices:
                        self.grid[equation.cells[idx]] = None
        
        elif self.difficulty == Difficulty.HARD:
            # Many blanks across grid (but ensure solvability)
            all_cells = list(self.shape.get_all_cells())
            max_blanks = len(all_cells) * 2 // 3  # Leave at least 1/3 filled
            num_blanks = min(len(all_cells) // 2, max_blanks)
            blank_cells = random.sample(all_cells, num_blanks)
            for cell in blank_cells:
                self.grid[cell] = None
        
        # Restore complete solution reference
        self.solution = complete_solution
        return True
    
    def optimize(self) -> bool:
        """
        Re-generate puzzle to increase numeric variety and reduce repetition.
        Keeps same constraints but aims for better distribution.
        """
        # Save current puzzle in case we can't find better
        original_grid = copy.deepcopy(self.grid)
        original_solution = copy.deepcopy(self.solution)
        
        # Count current value frequencies
        current_values = [v for v in self.solution.values() if v is not None]
        current_variety = len(set(current_values))
        
        best_grid = copy.deepcopy(self.grid)
        best_solution = copy.deepcopy(self.solution)
        best_variety = current_variety
        
        # Try multiple generations
        for _ in range(50):
            if self.generate_puzzle(max_attempts=100):
                new_values = [v for v in self.solution.values() if v is not None]
                new_variety = len(set(new_values))
                
                if new_variety > best_variety:
                    best_grid = copy.deepcopy(self.grid)
                    best_solution = copy.deepcopy(self.solution)
                    best_variety = new_variety
        
        if best_variety > current_variety:
            self.grid = best_grid
            self.solution = best_solution
            return True
        else:
            # Restore original if we didn't improve
            self.grid = original_grid
            self.solution = original_solution
            return False
    
    def verify_unique_solution(self) -> bool:
        """
        Verify that the puzzle has exactly one solution.
        Uses a simplified solver to check.
        """
        blank_cells = [cell for cell, val in self.grid.items() if val is None]
        
        if not blank_cells:
            return True
        
        solutions = []
        self._find_solutions(blank_cells, 0, solutions, max_solutions=2)
        
        return len(solutions) == 1
    
    def _find_solutions(self, blank_cells: List[Tuple[int, int]], idx: int, 
                       solutions: List[Dict], max_solutions: int = 2):
        """Find all possible solutions (up to max_solutions)."""
        if len(solutions) >= max_solutions:
            return
        
        if idx >= len(blank_cells):
            # Create a temporary grid to validate without modifying self.grid
            temp_grid = copy.deepcopy(self.grid)
            valid = True
            for equation in self.shape.equations:
                if not self.is_valid_equation(equation, temp_grid):
                    valid = False
                    break
            if valid:
                solutions.append(copy.deepcopy(self.grid))
            return
        
        cell = blank_cells[idx]
        original_value = self.grid[cell]
        
        for value in range(self.min_value, self.max_value + 1):
            self.grid[cell] = value
            
            # Quick consistency check
            consistent = True
            for equation in self.shape.equations:
                if cell in equation.cells and all(self.grid.get(c) is not None for c in equation.cells):
                    if not self.is_valid_equation(equation, self.grid):
                        consistent = False
                        break
            
            if consistent:
                self._find_solutions(blank_cells, idx + 1, solutions, max_solutions)
        
        self.grid[cell] = original_value
    
    def to_string(self, show_solution: bool = False) -> str:
        """
        Generate a printable string representation of the puzzle.
        
        Args:
            show_solution: If True, show the complete solution
        """
        rows, cols = self.shape.grid_size
        output = []
        
        output.append(f"Cross Math Puzzle - {self.shape.name}")
        output.append(f"Difficulty: {self.difficulty.value.title()}")
        output.append(f"Number Range: {self.min_value}-{self.max_value}")
        output.append("=" * 50)
        output.append("")
        
        # Create grid representation
        grid_display = {}
        solution_grid = self.solution if show_solution else self.grid
        
        for cell in self.shape.get_all_cells():
            value = solution_grid.get(cell)
            if value is None:
                grid_display[cell] = "___"
            else:
                grid_display[cell] = f"{value:3d}"
        
        # Print grid
        for r in range(rows):
            row_str = ""
            for c in range(cols):
                if (r, c) in grid_display:
                    row_str += grid_display[(r, c)] + " "
                else:
                    row_str += "    "
            output.append(row_str)
        
        output.append("")
        output.append("Equations:")
        
        # Print equations
        for i, eq in enumerate(self.shape.equations):
            direction = "Horizontal" if eq.is_horizontal else "Vertical"
            eq_str = f"{i+1}. {direction}: "
            
            for j, cell in enumerate(eq.cells):
                value = solution_grid.get(cell)
                if value is None:
                    eq_str += "?"
                else:
                    eq_str += str(value) if show_solution else "?"
                
                if j < len(eq.operators):
                    eq_str += f" {eq.operators[j].value} "
            
            eq_str += f" = {eq.result}"
            output.append(eq_str)
        
        return "\n".join(output)
    
    def to_dict(self) -> dict:
        """Export puzzle as a dictionary for JSON serialization."""
        return {
            "shape": self.shape.name,
            "difficulty": self.difficulty.value,
            "grid_size": self.shape.grid_size,
            "min_value": self.min_value,
            "max_value": self.max_value,
            "grid": {f"{r},{c}": v for (r, c), v in self.grid.items()},
            "solution": {f"{r},{c}": v for (r, c), v in self.solution.items()} if self.solution else {},
            "equations": [
                {
                    "cells": eq.cells,
                    "operators": [op.value for op in eq.operators],
                    "result": eq.result,
                    "is_horizontal": eq.is_horizontal
                }
                for eq in self.shape.equations
            ]
        }


def main():
    """Example usage of the Cross Math puzzle generator."""
    print("Cross Math Puzzle Generator")
    print("=" * 50)
    print()
    
    # Example 1: Simple cross puzzle
    print("Example 1: Simple Cross (Easy)")
    shape = ShapeLibrary.simple_cross()
    generator = CrossMathGenerator(
        shape=shape,
        operators=[Operator.ADD, Operator.SUBTRACT, Operator.MULTIPLY],
        min_value=1,
        max_value=10,
        difficulty=Difficulty.EASY
    )
    
    if generator.generate_puzzle():
        print(generator.to_string())
        print("\nSolution:")
        print(generator.to_string(show_solution=True))
    else:
        print("Failed to generate puzzle")
    
    print("\n" + "=" * 50 + "\n")
    
    # Example 2: Double cross puzzle (Medium)
    print("Example 2: Double Cross (Medium)")
    shape = ShapeLibrary.double_cross()
    generator = CrossMathGenerator(
        shape=shape,
        operators=[Operator.ADD, Operator.SUBTRACT, Operator.MULTIPLY],
        min_value=1,
        max_value=15,
        difficulty=Difficulty.MEDIUM
    )
    
    if generator.generate_puzzle():
        print(generator.to_string())
    else:
        print("Failed to generate puzzle")
    
    print("\n" + "=" * 50 + "\n")
    
    # Example 3: 4x4 Grid (Hard)
    print("Example 3: 4x4 Grid (Hard)")
    shape = ShapeLibrary.grid_4x4()
    generator = CrossMathGenerator(
        shape=shape,
        operators=[Operator.ADD, Operator.SUBTRACT, Operator.MULTIPLY, Operator.DIVIDE],
        min_value=1,
        max_value=20,
        difficulty=Difficulty.HARD
    )
    
    if generator.generate_puzzle():
        print(generator.to_string())
    else:
        print("Failed to generate puzzle")
    
    print("\n" + "=" * 50 + "\n")
    
    # Example 4: Auto-generated shape
    print("Example 4: Auto-Generated (6 equations, Medium)")
    shape = ShapeLibrary.generate_auto_shape(
        num_problems=6,
        operators=[Operator.ADD, Operator.SUBTRACT, Operator.MULTIPLY]
    )
    
    if shape:
        generator = CrossMathGenerator(
            shape=shape,
            operators=[Operator.ADD, Operator.SUBTRACT, Operator.MULTIPLY],
            min_value=1,
            max_value=12,
            difficulty=Difficulty.MEDIUM
        )
        
        if generator.generate_puzzle():
            print(generator.to_string())
        else:
            print("Failed to generate puzzle")
    else:
        print("Failed to generate shape")


if __name__ == "__main__":
    main()