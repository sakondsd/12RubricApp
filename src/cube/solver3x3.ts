import Cube from 'cubejs';
import { solve3x3Beginner } from './beginnerSolver3x3';
import { applyMoves, isSolvedState } from './cubeModel';
import { translateMove } from './moveTranslator';
import { FACE_LABELS_TH, FACE_ORDER } from './palettes';
import type { ColorScheme, FaceKey, SolveResult } from './types';

let solverInitialized = false;

export function ensure3x3SolverReady() {
  if (!solverInitialized) {
    Cube.initSolver();
    solverInitialized = true;
  }
}

export function solve3x3(
  state: FaceKey[],
  scheme: ColorScheme,
  mode: 'guide' | 'fast' = 'guide'
): SolveResult {
  if (state.length !== 54) {
    return { ok: false, steps: [], error: 'ข้อมูลรูบิค 3×3 ไม่ครบ 54 ช่อง' };
  }

  // Validate counts (9 of each)
  const counts: Record<FaceKey, number> = { U: 0, R: 0, F: 0, D: 0, L: 0, B: 0 };
  for (const s of state) {
    counts[s]++;
  }
  for (const f of FACE_ORDER) {
    if (counts[f] !== 9) {
      return {
        ok: false,
        steps: [],
        error: `สี "${scheme[f].name}" (${FACE_LABELS_TH[f].short}) มี ${counts[f]} ช่อง (ต้องมีทั้งหมด 9 ช่องเท่ากันทุกสีนะ)`,
      };
    }
  }

  // Check centers (indices 4, 13, 22, 31, 40, 49) are all distinct
  const centerIndices: Record<FaceKey, number> = {
    U: 4,
    R: 13,
    F: 22,
    D: 31,
    L: 40,
    B: 49,
  };

  const colorToCanonicalFace = new Map<FaceKey, FaceKey>();
  for (const face of FACE_ORDER) {
    const centerColor = state[centerIndices[face]];
    if (colorToCanonicalFace.has(centerColor)) {
      return {
        ok: false,
        steps: [],
        error: `ช่องตรงกลางของแต่ละด้านต้องมีสีไม่ซ้ำกันนะ (สี "${scheme[centerColor].name}" ซ้ำกันอยู่)`,
      };
    }
    colorToCanonicalFace.set(centerColor, face);
  }

  if (isSolvedState(state, 3)) {
    return { ok: true, steps: [] };
  }

  // Map user's sticker colors to canonical U,R,F,D,L,B based on the 6 center stickers
  const faceletString = state.map((s) => colorToCanonicalFace.get(s)!).join('');

  try {
    ensure3x3SolverReady();
    const cube = Cube.fromString(faceletString);
    const solutionStr = cube.solve().trim();
    if (!solutionStr) {
      return { ok: true, steps: [] };
    }

    const canonicalArray = faceletString.split('') as FaceKey[];

    // Use the official Rubik's 3x3 Solve Guide 7-stage beginner method when mode === 'guide'
    if (mode === 'guide') {
      const beginnerRes = solve3x3Beginner(canonicalArray);
      if (beginnerRes.ok && beginnerRes.steps.length > 0) {
        return beginnerRes;
      }
    }

    // Fast optimal solver (cubejs) — verify it actually solves the cube
    // (cubejs does not always throw on twisted corners / parity errors)
    const moves = solutionStr.split(/\s+/).filter(Boolean);
    const afterFast = applyMoves(canonicalArray, 3, moves);
    if (!isSolvedState(afterFast, 3)) {
      return {
        ok: false,
        steps: [],
        error:
          'รูบิคนี้อาจมีมุมถูกบิดค้างอยู่ 1 มุม หรือใส่สีขอบ/มุมสลับกัน ลองกด "🔧 ลองซ่อมมุมบิด" หรือเช็คสีอีกครั้งนะ',
      };
    }

    return {
      ok: true,
      steps: moves.map(translateMove),
    };
  } catch {
    return {
      ok: false,
      steps: [],
      error:
        'สีบางชิ้นอาจวางสลับตำแหน่งหรือบิดผิดด้าน (แก้ไม่ได้ตามปกติ) ลองเช็คสีที่ขอบและมุมดูอีกครั้งนะ',
    };
  }
}
