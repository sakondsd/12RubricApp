import { applyMove, createSolvedState, isSolvedState } from './cubeModel';
import { translateMove } from './moveTranslator';
import { FACE_ORDER } from './palettes';
import type { ColorScheme, FaceKey, SolveResult } from './types';

const MOVES_2X2 = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2'];

// Remaining 7 corner sticker-index triples on 2x2 (excluding fixed DBL: [14, 23, 18])
const OTHER_7_CORNERS: [number, number, number][] = [
  [0, 16, 21], // UBL
  [1, 20, 5],  // UBR
  [2, 8, 17],  // UFL
  [3, 4, 9],   // UFR
  [12, 19, 10], // DFL
  [13, 11, 6],  // DFR
  [15, 7, 22],  // DBR
];

function cornerSignature(state: FaceKey[]): string {
  return OTHER_7_CORNERS.map(([a, b, c]) => [state[a], state[b], state[c]].sort().join(''))
    .sort()
    .join('|');
}

function invertMove(move: string): string {
  if (move.endsWith('2')) return move;
  if (move.endsWith("'")) return move[0];
  return `${move}'`;
}

function rotateWholeX(state: FaceKey[]): FaceKey[] {
  return applyMove(applyMove(state, 2, 'R'), 2, "L'");
}

function rotateWholeY(state: FaceKey[]): FaceKey[] {
  return applyMove(applyMove(state, 2, 'U'), 2, "D'");
}

function getAll24SolvedOrientations(): FaceKey[][] {
  const base = createSolvedState(2);
  const seen = new Set<string>();
  const orientations: FaceKey[][] = [];
  const queue: FaceKey[][] = [base];
  seen.add(base.join(''));

  while (queue.length > 0) {
    const curr = queue.shift()!;
    orientations.push(curr);
    for (const next of [rotateWholeX(curr), rotateWholeY(curr)]) {
      const key = next.join('');
      if (!seen.has(key)) {
        seen.add(key);
        queue.push(next);
      }
    }
  }
  return orientations;
}

const ALL_24_SOLVED = getAll24SolvedOrientations();

function buildSolved2x2FromFaceColors(faceColors: Record<FaceKey, FaceKey>): FaceKey[] {
  const out: FaceKey[] = [];
  for (const face of FACE_ORDER) {
    for (let i = 0; i < 4; i++) {
      out.push(faceColors[face]);
    }
  }
  return out;
}

function findTargetSolved2x2(state: FaceKey[]): { target?: FaceKey[]; reason?: string } {
  const cD = state[14];
  const cB = state[23];
  const cL = state[18];

  if (cD === cB || cD === cL || cB === cL) {
    return { reason: 'duplicate_dbl' };
  }

  const inputSig = cornerSignature(state);

  // 1. Prefer the exact user ColorScheme orientation if it matches DBL & corners
  const exactMatch = ALL_24_SOLVED.find(
    (s) =>
      s[14] === cD &&
      s[23] === cB &&
      s[18] === cL &&
      cornerSignature(s) === inputSig
  );
  if (exactMatch) {
    return { target: exactMatch };
  }

  // 2. Otherwise infer from the 6 permutations of the remaining 3 colors on (U, R, F)
  // This handles any custom/mirrored/Japanese 2x2 color arrangement automatically!
  const remaining = FACE_ORDER.filter((c) => c !== cD && c !== cB && c !== cL);
  const perms: [FaceKey, FaceKey, FaceKey][] = [
    [remaining[0], remaining[1], remaining[2]],
    [remaining[0], remaining[2], remaining[1]],
    [remaining[1], remaining[0], remaining[2]],
    [remaining[1], remaining[2], remaining[0]],
    [remaining[2], remaining[0], remaining[1]],
    [remaining[2], remaining[1], remaining[0]],
  ];

  for (const [cU, cR, cF] of perms) {
    const candidate = buildSolved2x2FromFaceColors({
      U: cU,
      R: cR,
      F: cF,
      D: cD,
      L: cL,
      B: cB,
    });
    if (cornerSignature(candidate) === inputSig) {
      return { target: candidate };
    }
  }

  return { reason: 'mismatch_corners' };
}

export function solve2x2(state: FaceKey[], scheme: ColorScheme): SolveResult {
  if (state.length !== 24) {
    return { ok: false, steps: [], error: 'ข้อมูลรูบิค 2×2 ไม่ครบ 24 ช่อง' };
  }

  // Validate color counts (4 of each face color)
  const counts: Record<FaceKey, number> = { U: 0, R: 0, F: 0, D: 0, L: 0, B: 0 };
  for (const s of state) {
    counts[s]++;
  }
  for (const f of FACE_ORDER) {
    if (counts[f] !== 4) {
      return {
        ok: false,
        steps: [],
        error: `สี "${scheme[f].name}" มี ${counts[f]} ช่อง (ต้องมีทั้งหมด 4 ช่องเท่ากันทุกสีนะ)`,
      };
    }
  }

  if (isSolvedState(state, 2)) {
    return { ok: true, steps: [] };
  }

  const { target, reason } = findTargetSolved2x2(state);

  if (!target) {
    if (reason === 'duplicate_dbl') {
      return {
        ok: false,
        steps: [],
        error:
          'มุมด้านซ้าย-หลัง-ล่าง มีสีเดียวกันซ้ำอยู่ในชิ้นเดียว ลองเช็คสี 3 ด้านของมุมนั้นอีกครั้งนะ',
      };
    }
    return {
      ok: false,
      steps: [],
      error:
        'สีของชิ้นมุมบางชิ้นอาจใส่สลับด้านกัน (เป็นไปไม่ได้ตามรูปทรงรูบิคจริง) ลองเช็คสีแต่ละด้านอีกครั้งนะ',
    };
  }

  const startKey = state.join('');
  const goalKey = target.join('');
  if (startKey === goalKey) {
    return { ok: true, steps: [] };
  }

  // Bidirectional BFS in <U, R, F>
  const fwdParent = new Map<string, { prev: string | null; move: string | null }>();
  const bwdParent = new Map<string, { prev: string | null; move: string | null }>();
  fwdParent.set(startKey, { prev: null, move: null });
  bwdParent.set(goalKey, { prev: null, move: null });

  let fwdFrontier: { key: string; state: FaceKey[]; lastFace: string }[] = [
    { key: startKey, state, lastFace: '' },
  ];
  let bwdFrontier: { key: string; state: FaceKey[]; lastFace: string }[] = [
    { key: goalKey, state: target, lastFace: '' },
  ];

  let meetKey: string | null = null;

  for (let depth = 0; depth < 12 && !meetKey; depth++) {
    if (fwdFrontier.length <= bwdFrontier.length) {
      const nextFrontier: typeof fwdFrontier = [];
      for (const node of fwdFrontier) {
        for (const m of MOVES_2X2) {
          if (m[0] === node.lastFace) continue;
          const nextState = applyMove(node.state, 2, m);
          const nextKey = nextState.join('');
          if (!fwdParent.has(nextKey)) {
            fwdParent.set(nextKey, { prev: node.key, move: m });
            if (bwdParent.has(nextKey)) {
              meetKey = nextKey;
              break;
            }
            nextFrontier.push({ key: nextKey, state: nextState, lastFace: m[0] });
          }
        }
        if (meetKey) break;
      }
      fwdFrontier = nextFrontier;
    } else {
      const nextFrontier: typeof bwdFrontier = [];
      for (const node of bwdFrontier) {
        for (const m of MOVES_2X2) {
          if (m[0] === node.lastFace) continue;
          const nextState = applyMove(node.state, 2, m);
          const nextKey = nextState.join('');
          if (!bwdParent.has(nextKey)) {
            bwdParent.set(nextKey, { prev: node.key, move: m });
            if (fwdParent.has(nextKey)) {
              meetKey = nextKey;
              break;
            }
            nextFrontier.push({ key: nextKey, state: nextState, lastFace: m[0] });
          }
        }
        if (meetKey) break;
      }
      bwdFrontier = nextFrontier;
    }
  }

  if (!meetKey) {
    return {
      ok: false,
      steps: [],
      error:
        'รูบิคนี้อาจมีมุมที่ถูกบิดค้างไว้ 1 มุม (ไม่สามารถแก้ได้โดยไม่บิดมุมกลับ) ลองเช็คสีทุกด้านอีกครั้งนะ',
    };
  }

  const fwdMoves: string[] = [];
  let curr: string | null = meetKey;
  while (curr) {
    const info = fwdParent.get(curr);
    if (!info || !info.move) break;
    fwdMoves.push(info.move);
    curr = info.prev;
  }
  fwdMoves.reverse();

  const bwdMoves: string[] = [];
  curr = meetKey;
  while (curr) {
    const info = bwdParent.get(curr);
    if (!info || !info.move) break;
    bwdMoves.push(invertMove(info.move));
    curr = info.prev;
  }

  const allMoves = [...fwdMoves, ...bwdMoves];
  return {
    ok: true,
    steps: allMoves.map(translateMove),
  };
}
