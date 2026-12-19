import { describe, it, expect } from 'vitest';
import {
  analyzeCube,
  buildStep0Overview,
  explainMovePurpose,
  explainMoveStory,
} from './analyzer';
import { translateMove } from './moveTranslator';
import { applyMoves, createSolvedState, generateScramble, isSolvedState } from './cubeModel';
import { PALETTE_PRESETS } from './palettes';
import { solve2x2 } from './solver2x2';
import { solve3x3 } from './solver3x3';
import { solveWithTwistFix } from './twistFixer';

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

  it('solves a 2x2 cube even with a mirrored/swapped color scheme', () => {
    // Swap L and R colors in the cube itself (like a custom/mirrored 2x2)
    const mirroredSolved = createSolvedState(2).map((c) =>
      c === 'L' ? 'R' : c === 'R' ? 'L' : c
    );
    const scrambled = applyMoves(mirroredSolved, 2, ['R', 'U', "F'", 'R2', 'U']);
    const res = solve2x2(scrambled, standardScheme);
    expect(res.ok).toBe(true);
    const finalState = applyMoves(
      scrambled,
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

  it('solves 25 random 3x3 scrambles using Rubik 7-stage beginner method', () => {
    for (let i = 0; i < 25; i++) {
      const { state } = generateScramble(3, 22);
      const res = solve3x3(state, standardScheme);
      expect(res.ok).toBe(true);
      if (res.steps.length > 0) {
        expect(res.steps.every((s) => typeof s.stage === 'number' && s.stageTitle)).toBe(true);
      }
      const finalState = applyMoves(
        state,
        3,
        res.steps.map((s) => s.move)
      );
      expect(isSolvedState(finalState, 3)).toBe(true);
    }
  });

  it('uses Yellow Top, Blue Front, Red Right in default standard palette and solves 3x3', () => {
    expect(standardScheme.U.name).toBe('เหลือง');
    expect(standardScheme.F.name).toBe('น้ำเงิน');
    expect(standardScheme.R.name).toBe('แดง');
    const scrambled = applyMoves(createSolvedState(3), 3, ['R', 'U', "F'", 'L2', 'D']);
    const res = solve3x3(scrambled, standardScheme);
    expect(res.ok).toBe(true);
    const finalState = applyMoves(
      scrambled,
      3,
      res.steps.map((s) => s.move)
    );
    expect(isSolvedState(finalState, 3)).toBe(true);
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

describe('Cube Analyzer', () => {
  it('analyzes a 1-move 2x2 scramble with 1 star difficulty and quiz', () => {
    const state = applyMoves(createSolvedState(2), 2, ['R']);
    const res = solve2x2(state, standardScheme);
    expect(res.ok).toBe(true);
    const analysis = analyzeCube(state, 2, standardScheme, res.steps);
    expect(analysis.totalMoves).toBe(1);
    expect(analysis.difficultyStars).toBe(1);
    expect(analysis.solvedFacesCount).toBe(2);
    expect(analysis.firstMoveQuiz?.correctMove).toBe("R'");
    expect(analysis.firstMoveQuiz?.options.some((o) => o.isCorrect)).toBe(true);
  });

  it('analyzes a solved 3x3 cube with crossCount3x3 = 4', () => {
    const state = createSolvedState(3);
    const analysis = analyzeCube(state, 3, standardScheme, []);
    expect(analysis.solvedFacesCount).toBe(6);
    expect(analysis.crossCount3x3).toBe(4);
    expect(analysis.firstMoveQuiz).toBeUndefined();
  });

  it('explains final move purpose in Thai with color names', () => {
    const before = applyMoves(createSolvedState(2), 2, ['R']);
    const after = createSolvedState(2);
    const msg = explainMovePurpose(before, after, 2, 0, 1, "R'", standardScheme);
    expect(msg).toContain('ก้าวสุดท้าย');
    expect(msg).toContain(standardScheme.U.name);

    const story = explainMoveStory(
      before,
      after,
      2,
      0,
      1,
      translateMove("R'"),
      standardScheme
    );
    expect(story.now).toContain('2/6');
    expect(story.action).toContain('หมุนด้านขวา');
    expect(story.why).toContain('6 ด้าน');

    const overview = buildStep0Overview(
      before,
      2,
      standardScheme,
      [translateMove("R'")]
    );
    expect(overview.totalMoves).toBe(1);
    expect(overview.phases.length).toBeGreaterThan(0);
    expect(overview.spokenSummary).toContain('1 ก้าว');
  });
});

describe('3 Solve Modes & Twisted Corner Fixer', () => {
  it('solves 3x3 in fast mode without stage labels', () => {
    const scrambled = applyMoves(createSolvedState(3), 3, ['R', 'U', "F'", 'L']);
    const res = solve3x3(scrambled, standardScheme, 'fast');
    expect(res.ok).toBe(true);
    expect(res.steps.length).toBeLessThanOrEqual(20);
  });

  it('repairs a single twisted corner on 2x2 and 3x3', () => {
    // Manually twist UFR corner on 3x3: [8, 20, 9]
    const base3 = createSolvedState(3);
    const twisted3 = base3.slice();
    twisted3[20] = base3[8];
    twisted3[9] = base3[20];
    twisted3[8] = base3[9];

    expect(solve3x3(twisted3, standardScheme, 'guide').ok).toBe(false);
    const fixed3 = solveWithTwistFix(twisted3, 3, standardScheme, 'guide');
    expect(fixed3.result.ok).toBe(true);
    expect(fixed3.result.fixedTwistNote).toContain('บน-หน้า-ขวา');

    // Manually twist UFR corner on 2x2: [3, 4, 9]
    const base2 = createSolvedState(2);
    const twisted2 = base2.slice();
    twisted2[4] = base2[3];
    twisted2[9] = base2[4];
    twisted2[3] = base2[9];

    expect(solve2x2(twisted2, standardScheme).ok).toBe(false);
    const fixed2 = solveWithTwistFix(twisted2, 2, standardScheme);
    expect(fixed2.result.ok).toBe(true);
    expect(fixed2.result.fixedTwistNote).toContain('บน-หน้า-ขวา');
  });
});
