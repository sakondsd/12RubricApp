import { describe, it, expect } from 'vitest';
import { applyMoves, createSolvedState, generateScramble, isSolvedState } from './cubeModel';
import { PALETTE_PRESETS } from './palettes';
import { solve2x2 } from './solver2x2';
import { solve3x3 } from './solver3x3';

const standardScheme = PALETTE_PRESETS[0].colors;

describe('2x2 Solver & Cube Model', () => {
  it('solves an already solved 2x2 cube in 0 moves', () => {
    const solved = createSolvedState(2);
    const res = solve2x2(solved, standardScheme);
    expect(res.ok).toBe(true);
    expect(res.steps).toHaveLength(0);
  });

  it('solves 10 random 2x2 scrambles and verifies solved state', () => {
    for (let i = 0; i < 10; i++) {
      const { state } = generateScramble(2, 11);
      const res = solve2x2(state, standardScheme);
      expect(res.ok).toBe(true);
      const finalState = applyMoves(
        state,
        2,
        res.steps.map((s) => s.move)
      );
      expect(isSolvedState(finalState, 2)).toBe(true);
    }
  });

  it('solves a 2x2 cube even when held in a rotated orientation', () => {
    // Rotate whole cube by U + D' (y rotation) then scramble
    const base = createSolvedState(2);
    const rotated = applyMoves(base, 2, ['U', "D'", 'R', 'U', "R'", 'F2']);
    const res = solve2x2(rotated, standardScheme);
    expect(res.ok).toBe(true);
    const finalState = applyMoves(
      rotated,
      2,
      res.steps.map((s) => s.move)
    );
    expect(isSolvedState(finalState, 2)).toBe(true);
  });

  it('returns friendly error for invalid 2x2 color counts', () => {
    const bad = createSolvedState(2);
    bad[0] = 'R';
    const res = solve2x2(bad, standardScheme);
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
  });
});

describe('3x3 Solver & Cube Model', () => {
  it('solves an already solved 3x3 cube in 0 moves', () => {
    const solved = createSolvedState(3);
    const res = solve3x3(solved, standardScheme);
    expect(res.ok).toBe(true);
    expect(res.steps).toHaveLength(0);
  });

  it('solves 5 random 3x3 scrambles and verifies solved state', () => {
    for (let i = 0; i < 5; i++) {
      const { state } = generateScramble(3, 18);
      const res = solve3x3(state, standardScheme);
      expect(res.ok).toBe(true);
      const finalState = applyMoves(
        state,
        3,
        res.steps.map((s) => s.move)
      );
      expect(isSolvedState(finalState, 3)).toBe(true);
    }
  });

  it('returns friendly error for duplicate centers on 3x3', () => {
    const bad = createSolvedState(3);
    bad[4] = 'R'; // duplicate R center
    bad[9] = 'U'; // keep count 9
    const res = solve3x3(bad, standardScheme);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('ช่องตรงกลาง');
  });
});
