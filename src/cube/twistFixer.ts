import { solve2x2 } from './solver2x2';
import { solve3x3 } from './solver3x3';
import type { ColorScheme, CubeSize, FaceKey, SolveResult } from './types';

// UFR corner sticker indices in clockwise order around the corner
const UFR_CORNER_3X3: [number, number, number] = [8, 20, 9];
// 2x2 UFR: U(3) -> R(4) -> F(9) -> U(3)
const UFR_2X2: [number, number, number] = [3, 4, 9];

function twistCorner(
  state: FaceKey[],
  [a, b, c]: [number, number, number],
  dir: 'cw' | 'ccw'
): FaceKey[] {
  const next = state.slice();
  if (dir === 'cw') {
    // a -> b -> c -> a
    next[b] = state[a];
    next[c] = state[b];
    next[a] = state[c];
  } else {
    // a -> c -> b -> a
    next[c] = state[a];
    next[b] = state[c];
    next[a] = state[b];
  }
  return next;
}

export interface TwistFixResult {
  result: SolveResult;
  fixedState: FaceKey[];
  twistDirection?: 'cw' | 'ccw';
}

export function solveWithTwistFix(
  state: FaceKey[],
  size: CubeSize,
  scheme: ColorScheme,
  preferred3x3Mode: 'guide' | 'fast' = 'guide'
): TwistFixResult {
  // 1. First try normal solve
  const normal =
    size === 2
      ? solve2x2(state, scheme)
      : solve3x3(state, scheme, preferred3x3Mode);

  if (normal.ok) {
    return { result: normal, fixedState: state };
  }

  // 2. Try twisting UFR corner CW or CCW to repair a single twisted corner
  const cornerIdx = size === 2 ? UFR_2X2 : UFR_CORNER_3X3;
  const colorA = scheme[state[cornerIdx[0]]]?.name ?? '';
  const colorB = scheme[state[cornerIdx[1]]]?.name ?? '';
  const colorC = scheme[state[cornerIdx[2]]]?.name ?? '';

  for (const dir of ['cw', 'ccw'] as const) {
    const candidate = twistCorner(state, cornerIdx, dir);
    const res =
      size === 2
        ? solve2x2(candidate, scheme)
        : solve3x3(candidate, scheme, preferred3x3Mode);

    if (res.ok) {
      const dirThai = dir === 'cw' ? 'ตามเข็มนาฬิกา ↻' : 'ทวนเข็มนาฬิกา ↺';
      return {
        fixedState: candidate,
        twistDirection: dir,
        result: {
          ...res,
          fixedTwistNote: `พบมุมถูกบิดค้าง! ให้จับมุม "บน-หน้า-ขวา" (ชิ้นที่มีสี ${colorA}-${colorB}-${colorC}) แล้วเอามือบิดมุมนั้น ${dirThai} 1 ครั้ง ก่อนเริ่มทำขั้นที่ 1 นะครับ 🔧`,
        },
      };
    }
  }

  return {
    fixedState: state,
    result: {
      ok: false,
      steps: [],
      error:
        normal.error ??
        'ยังไม่สามารถซ่อมมุมบิดได้ (อาจมีสีซ้ำกันหรือสลับชิ้นขอบมากกว่า 1 จุด) ลองเช็คสีแต่ละด้านอีกครั้งนะ',
    },
  };
}
