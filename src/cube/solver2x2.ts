import { applyMove, createSolvedState, isSolvedState } from './cubeModel';
import { translateMove } from './moveTranslator';
import { FACE_LABELS_TH, FACE_ORDER } from './palettes';
import type { ColorScheme, FaceKey, SolveResult } from './types';

const MOVES_2X2 = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2'];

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
        error: `สี "${scheme[f].name}" (${FACE_LABELS_TH[f].short}) มี ${counts[f]} ช่อง (ต้องมีทั้งหมด 4 ช่องเท่ากันทุกสีนะ)`,
      };
    }
  }

  if (isSolvedState(state, 2)) {
    return { ok: true, steps: [] };
  }

  // Find target solved orientation matching the fixed DBL corner: D[14], B[23], L[18]
  const target = ALL_24_SOLVED.find(
    (s) => s[14] === state[14] && s[23] === state[23] && s[18] === state[18]
  );

  if (!target) {
    return {
      ok: false,
      steps: [],
      error:
        'มุมของรูบิคไม่ตรงกับชุดสีที่เลือกไว้ ลองเช็คสีที่มุมซ้าย-หลัง-ล่าง หรือตรวจสอบว่าเลือกชุดสีตรงกับรูบิคของน้องหรือยังนะ',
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
    // Expand smaller frontier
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
        'รูบิคนี้อาจมีชิ้นส่วนที่บิดหรือสลับกันผิดตำแหน่ง (ไม่สามารถแก้ได้ตามปกติ) ลองเช็คสีทุกด้านอีกครั้งนะ',
    };
  }

  // Reconstruct forward path
  const fwdMoves: string[] = [];
  let curr: string | null = meetKey;
  while (curr) {
    const info = fwdParent.get(curr);
    if (!info || !info.move) break;
    fwdMoves.push(info.move);
    curr = info.prev;
  }
  fwdMoves.reverse();

  // Reconstruct backward path (invert each move)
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
