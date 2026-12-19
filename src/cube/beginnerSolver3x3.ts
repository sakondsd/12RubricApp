import { applyMove, applyMoves, isSolvedState } from './cubeModel';
import { translateMove } from './moveTranslator';
import type { FaceKey, MoveStep } from './types';

export const RUBIKS_STAGE_TITLES: Record<number, string> = {
  1: 'ขั้นที่ 1/7: ทำดอกเดซี่และกากบาทขาว (ด้านล่าง)',
  2: 'ขั้นที่ 2/7: ใส่มุมขาวให้เต็มชั้น 1 (ด้านล่าง)',
  3: 'ขั้นที่ 3/7: ใส่ขอบชั้น 2 (แถวกลาง)',
  4: 'ขั้นที่ 4/7: ทำกากบาทเหลือง (ด้านบน)',
  5: 'ขั้นที่ 5/7: จัดขอบกากบาทเหลืองให้ตรงสี',
  6: 'ขั้นที่ 6/7: ย้ายมุมเหลืองให้ถูกตำแหน่ง',
  7: 'ขั้นที่ 7/7: หมุนมุมเหลืองปิดเกม (ด้านบน)!',
};

export function getLayerLabelForStage(stage: number): string {
  if (stage <= 2) return 'ชั้นที่ 1 (ชั้นล่าง)';
  if (stage === 3) return 'ชั้นที่ 2 (ชั้นกลาง)';
  return 'ชั้นที่ 3 (ชั้นบน)';
}

const Y_ROTATED_FACE: Record<FaceKey, FaceKey>[] = [
  { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' }, // y = 0
  { U: 'U', D: 'D', F: 'R', R: 'B', B: 'L', L: 'F' }, // y = 1 (turn cube CW from top: F<-R)
  { U: 'U', D: 'D', F: 'B', R: 'L', B: 'F', L: 'R' }, // y = 2
  { U: 'U', D: 'D', F: 'L', R: 'F', B: 'R', L: 'B' }, // y = 3
];

function rotateMoveY(move: string, y: number): string {
  const face = move[0] as FaceKey;
  const suffix = move.slice(1);
  const mapped = Y_ROTATED_FACE[((y % 4) + 4) % 4][face];
  return `${mapped}${suffix}`;
}

function simplifyMoves(moves: string[]): string[] {
  const stack: { face: FaceKey; turns: number }[] = [];
  for (const m of moves) {
    const face = m[0] as FaceKey;
    const suffix = m.slice(1);
    const turns = suffix === '2' ? 2 : suffix === "'" ? 3 : 1;
    const top = stack[stack.length - 1];
    if (top && top.face === face) {
      top.turns = (top.turns + turns) % 4;
      if (top.turns === 0) stack.pop();
    } else {
      stack.push({ face, turns });
    }
  }
  return stack.map(({ face, turns }) =>
    turns === 1 ? face : turns === 2 ? `${face}2` : `${face}'`
  );
}

interface TaggedMove {
  move: string;
  stage: number;
}

class BeginnerRunner {
  state: FaceKey[];
  tagged: TaggedMove[] = [];

  constructor(initial: FaceKey[]) {
    this.state = initial.slice();
  }

  doMoves(moves: string[], stage: number, y = 0) {
    for (const m of moves) {
      const actual = y === 0 ? m : rotateMoveY(m, y);
      this.state = applyMove(this.state, 3, actual);
      this.tagged.push({ move: actual, stage });
    }
  }
}

// --- Stage 1: Daisy -> White Cross (Rubik's Solve Guide Step 1) ---
const U_EDGE_INDICES = [7, 5, 1, 3]; // UF, UR, UB, UL
const U_DROP_INFO: { uIdx: number; sideIdx: number; sideFace: FaceKey; dropMove: string }[] = [
  { uIdx: 7, sideIdx: 19, sideFace: 'F', dropMove: 'F2' },
  { uIdx: 5, sideIdx: 10, sideFace: 'R', dropMove: 'R2' },
  { uIdx: 1, sideIdx: 46, sideFace: 'B', dropMove: 'B2' },
  { uIdx: 3, sideIdx: 37, sideFace: 'L', dropMove: 'L2' },
];

const ALL_3X3_MOVES = [
  'U', "U'", 'U2',
  'R', "R'", 'R2',
  'F', "F'", 'F2',
  'L', "L'", 'L2',
  'B', "B'", 'B2',
  'D', "D'", 'D2',
];

function countDaisyPetals(s: FaceKey[]): number {
  return U_EDGE_INDICES.filter((idx) => s[idx] === 'D').length;
}

function solveStage1Cross(runner: BeginnerRunner): boolean {
  // 1A: Make the Daisy (all 4 'D' edges on U face)
  while (countDaisyPetals(runner.state) < 4) {
    const startCount = countDaisyPetals(runner.state);
    const startKey = runner.state.join('');
    const visited = new Set<string>([startKey]);
    let frontier: { state: FaceKey[]; path: string[] }[] = [
      { state: runner.state, path: [] },
    ];
    let foundPath: string[] | null = null;

    for (let depth = 0; depth < 4 && !foundPath; depth++) {
      const nextFrontier: typeof frontier = [];
      for (const node of frontier) {
        for (const m of ALL_3X3_MOVES) {
          if (node.path.length > 0 && node.path[node.path.length - 1][0] === m[0]) {
            continue;
          }
          const ns = applyMove(node.state, 3, m);
          const key = ns.join('');
          if (visited.has(key)) continue;
          visited.add(key);

          const newPath = [...node.path, m];
          if (countDaisyPetals(ns) > startCount) {
            foundPath = newPath;
            break;
          }
          nextFrontier.push({ state: ns, path: newPath });
        }
        if (foundPath) break;
      }
      frontier = nextFrontier;
    }

    if (!foundPath) return false;
    runner.doMoves(foundPath, 1);
  }

  // 1B: Match each Daisy petal with its side center and drop down (F2/R2/B2/L2)
  for (const target of U_DROP_INFO) {
    let dropped = false;
    for (let u = 0; u < 4; u++) {
      if (
        runner.state[target.uIdx] === 'D' &&
        runner.state[target.sideIdx] === target.sideFace
      ) {
        runner.doMoves([target.dropMove], 1);
        dropped = true;
        break;
      }
      runner.doMoves(['U'], 1);
    }
    if (!dropped) return false;
  }

  return true;
}

// --- Stage 2: White Corners (DFR, DBR, DBL, DFL) ---
// For y = 0..3, the slot at DFR has indices: D[29], F[26], R[15], and above it UFR: U[8], F[20], R[9]
const D_CORNERS_BY_Y: {
  y: number;
  dIdx: number;
  fIdx: number;
  rIdx: number;
  fColor: FaceKey;
  rColor: FaceKey;
}[] = [
  { y: 0, dIdx: 29, fIdx: 26, rIdx: 15, fColor: 'F', rColor: 'R' },
  { y: 1, dIdx: 35, fIdx: 17, rIdx: 51, fColor: 'R', rColor: 'B' },
  { y: 2, dIdx: 33, fIdx: 53, rIdx: 42, fColor: 'B', rColor: 'L' },
  { y: 3, dIdx: 27, fIdx: 44, rIdx: 24, fColor: 'L', rColor: 'F' },
];

const U_CORNERS_LIST: [number, number, number][] = [
  [8, 20, 9],   // UFR
  [2, 11, 45],  // UBR
  [0, 47, 36],  // UBL
  [6, 38, 18],  // UFL
];

function solveStage2Corners(runner: BeginnerRunner): boolean {
  for (const slot of D_CORNERS_BY_Y) {
    const isSlotSolved = () =>
      runner.state[slot.dIdx] === 'D' &&
      runner.state[slot.fIdx] === slot.fColor &&
      runner.state[slot.rIdx] === slot.rColor;

    if (isSlotSolved()) continue;

    // Check if target corner is currently in U layer; if not, pop it out of its D slot
    const targetSet = new Set<FaceKey>(['D', slot.fColor, slot.rColor]);
    const inULayer = () =>
      U_CORNERS_LIST.some(
        ([a, b, c]) =>
          targetSet.has(runner.state[a]) &&
          targetSet.has(runner.state[b]) &&
          targetSet.has(runner.state[c])
      );

    if (!inULayer()) {
      for (const other of D_CORNERS_BY_Y) {
        const s = runner.state;
        if (
          targetSet.has(s[other.dIdx]) &&
          targetSet.has(s[other.fIdx]) &&
          targetSet.has(s[other.rIdx])
        ) {
          runner.doMoves(['R', 'U', "R'", "U'"], 2, other.y);
          break;
        }
      }
    }

    // Rotate U until target corner is at UFR relative to slot.y
    const ufrIdxForY = U_CORNERS_LIST[slot.y];
    let aligned = false;
    for (let u = 0; u < 4; u++) {
      const s = runner.state;
      if (
        targetSet.has(s[ufrIdxForY[0]]) &&
        targetSet.has(s[ufrIdxForY[1]]) &&
        targetSet.has(s[ufrIdxForY[2]])
      ) {
        aligned = true;
        break;
      }
      runner.doMoves(['U'], 2);
    }
    if (!aligned) return false;

    // Repeat R U R' U' until solved (at most 5 times)
    let guard = 0;
    while (!isSlotSolved() && guard < 6) {
      runner.doMoves(['R', 'U', "R'", "U'"], 2, slot.y);
      guard++;
    }
    if (!isSlotSolved()) return false;
  }
  return true;
}

// --- Stage 3: Middle Layer Edges (FR, RB, BL, LF) ---
const MID_EDGES_BY_Y: {
  y: number;
  fIdx: number;
  rIdx: number;
  fColor: FaceKey;
  rColor: FaceKey;
}[] = [
  { y: 0, fIdx: 23, rIdx: 12, fColor: 'F', rColor: 'R' },
  { y: 1, fIdx: 14, rIdx: 48, fColor: 'R', rColor: 'B' },
  { y: 2, fIdx: 50, rIdx: 39, fColor: 'B', rColor: 'L' },
  { y: 3, fIdx: 41, rIdx: 21, fColor: 'L', rColor: 'F' },
];

const U_EDGES_LIST: { uIdx: number; sideIdx: number; sideFace: FaceKey; y: number }[] = [
  { uIdx: 7, sideIdx: 19, sideFace: 'F', y: 0 },
  { uIdx: 5, sideIdx: 10, sideFace: 'R', y: 1 },
  { uIdx: 1, sideIdx: 46, sideFace: 'B', y: 2 },
  { uIdx: 3, sideIdx: 37, sideFace: 'L', y: 3 },
];

function solveStage3Middle(runner: BeginnerRunner): boolean {
  for (const edge of MID_EDGES_BY_Y) {
    const isSolved = () =>
      runner.state[edge.fIdx] === edge.fColor &&
      runner.state[edge.rIdx] === edge.rColor;

    if (isSolved()) continue;

    const targetSet = new Set<FaceKey>([edge.fColor, edge.rColor]);
    const inULayer = () =>
      U_EDGES_LIST.some(
        (ue) =>
          targetSet.has(runner.state[ue.uIdx]) &&
          targetSet.has(runner.state[ue.sideIdx])
      );

    if (!inULayer()) {
      for (const other of MID_EDGES_BY_Y) {
        if (
          targetSet.has(runner.state[other.fIdx]) &&
          targetSet.has(runner.state[other.rIdx])
        ) {
          runner.doMoves(['U', 'R', "U'", "R'", "U'", "F'", 'U', 'F'], 3, other.y);
          break;
        }
      }
    }

    // Find edge in U layer and align its side color with matching center
    for (let u = 0; u < 4; u++) {
      const ue0 = U_EDGES_LIST[edge.y]; // sideFace === edge.fColor
      const ue1 = U_EDGES_LIST[(edge.y + 1) % 4]; // sideFace === edge.rColor
      if (
        runner.state[ue0.sideIdx] === edge.fColor &&
        runner.state[ue0.uIdx] === edge.rColor
      ) {
        // Insert to Right from edge.y
        runner.doMoves(['U', 'R', "U'", "R'", "U'", "F'", 'U', 'F'], 3, edge.y);
        break;
      }
      if (
        runner.state[ue1.sideIdx] === edge.rColor &&
        runner.state[ue1.uIdx] === edge.fColor
      ) {
        // Insert to Left from (edge.y + 1) % 4
        runner.doMoves(['U\'', "L'", 'U', 'L', 'U', 'F', "U'", "F'"], 3, (edge.y + 1) % 4);
        break;
      }
      runner.doMoves(['U'], 3);
    }

    if (!isSolved()) return false;
  }
  return true;
}

// --- Stage 4: Yellow Cross on U ---
function solveStage4YellowCross(runner: BeginnerRunner): boolean {
  for (let guard = 0; guard < 4; guard++) {
    const s = runner.state;
    const u1 = s[1] === 'U'; // back
    const u3 = s[3] === 'U'; // left
    const u5 = s[5] === 'U'; // right
    const u7 = s[7] === 'U'; // front

    if (u1 && u3 && u5 && u7) return true;

    if (u3 && u5) {
      // Horizontal line
      runner.doMoves(['F', 'R', 'U', "R'", "U'", "F'"], 4);
    } else if (u1 && u7) {
      // Vertical line -> U then F R U R' U' F'
      runner.doMoves(['U', 'F', 'R', 'U', "R'", "U'", "F'"], 4);
    } else if (u1 && u3) {
      // 9-o'clock L-shape
      runner.doMoves(['F', 'R', 'U', "R'", "U'", "F'"], 4);
    } else if (u1 && u5) {
      runner.doMoves(["U'", 'F', 'R', 'U', "R'", "U'", "F'"], 4);
    } else if (u5 && u7) {
      runner.doMoves(['U2', 'F', 'R', 'U', "R'", "U'", "F'"], 4);
    } else if (u3 && u7) {
      runner.doMoves(['U', 'F', 'R', 'U', "R'", "U'", "F'"], 4);
    } else {
      // Dot
      runner.doMoves(['F', 'R', 'U', "R'", "U'", "F'"], 4);
    }
  }
  return (
    runner.state[1] === 'U' &&
    runner.state[3] === 'U' &&
    runner.state[5] === 'U' &&
    runner.state[7] === 'U'
  );
}

// --- Stage 5: Align Yellow Cross Edges with Side Centers ---
function countAlignedUEdges(s: FaceKey[]): number {
  let c = 0;
  if (s[19] === 'F') c++;
  if (s[10] === 'R') c++;
  if (s[46] === 'B') c++;
  if (s[37] === 'L') c++;
  return c;
}

function solveStage5AlignEdges(runner: BeginnerRunner): boolean {
  for (let guard = 0; guard < 6; guard++) {
    // Rotate U to maximize aligned edges
    let bestU = 0;
    let bestCount = -1;
    for (let u = 0; u < 4; u++) {
      const testState = applyMoves(runner.state, 3, Array(u).fill('U'));
      const c = countAlignedUEdges(testState);
      if (c > bestCount) {
        bestCount = c;
        bestU = u;
      }
    }
    if (bestU > 0) {
      runner.doMoves(Array(bestU).fill('U'), 5);
    }
    if (countAlignedUEdges(runner.state) === 4) return true;

    const s = runner.state;
    const fOk = s[19] === 'F';
    const rOk = s[10] === 'R';
    const bOk = s[46] === 'B';
    const lOk = s[37] === 'L';

    // Sune (R U R' U R U2 R' U) keeps F? Wait: let's check which 2 adjacent edges Sune preserves:
    // Actually R U R' U R U2 R' swaps UB and UL when F and R are solved? Let's just pick y dynamically!
    let foundY = false;
    for (let y = 0; y < 4; y++) {
      const afterSune = applyMoves(
        runner.state,
        3,
        ['R', 'U', "R'", 'U', 'R', 'U2', "R'", 'U'].map((m) => rotateMoveY(m, y))
      );
      for (let u = 0; u < 4; u++) {
        const testU = applyMoves(afterSune, 3, Array(u).fill('U'));
        if (countAlignedUEdges(testU) === 4) {
          runner.doMoves(['R', 'U', "R'", 'U', 'R', 'U2', "R'", 'U'], 5, y);
          if (u > 0) runner.doMoves(Array(u).fill('U'), 5);
          return true;
        }
      }
    }

    // Opposite edges matched (e.g. F & B or R & L): apply Sune once to turn into adjacent
    if (!foundY && ((fOk && bOk) || (rOk && lOk) || countAlignedUEdges(s) < 4)) {
      runner.doMoves(['R', 'U', "R'", 'U', 'R', 'U2', "R'"], 5, 0);
    }
  }
  return countAlignedUEdges(runner.state) === 4;
}

// --- Stage 6: Position Yellow Corners (Niklas: U R U' L' U R' U' L) ---
const U_CORNER_TARGETS: { indices: [number, number, number]; colors: FaceKey[] }[] = [
  { indices: [8, 20, 9], colors: ['U', 'F', 'R'] },  // UFR (y=0)
  { indices: [2, 11, 45], colors: ['U', 'R', 'B'] }, // UBR (y=1)
  { indices: [0, 47, 36], colors: ['U', 'B', 'L'] }, // UBL (y=2)
  { indices: [6, 38, 18], colors: ['U', 'L', 'F'] }, // UFL (y=3)
];

function isCornerInRightSpot(s: FaceKey[], idx: number): boolean {
  const t = U_CORNER_TARGETS[idx];
  const actual = new Set(t.indices.map((i) => s[i]));
  return t.colors.every((c) => actual.has(c));
}

function solveStage6PositionCorners(runner: BeginnerRunner): boolean {
  for (let guard = 0; guard < 5; guard++) {
    const correctMask = [0, 1, 2, 3].map((i) => isCornerInRightSpot(runner.state, i));
    const count = correctMask.filter(Boolean).length;
    if (count === 4) return true;

    const firstCorrect = correctMask.findIndex(Boolean);
    const y = firstCorrect >= 0 ? firstCorrect : 0;
    runner.doMoves(['U', 'R', "U'", "L'", 'U', "R'", "U'", 'L'], 6, y);
  }
  return [0, 1, 2, 3].every((i) => isCornerInRightSpot(runner.state, i));
}

// --- Stage 7: Orient Yellow Corners (R' D' R D) ---
function solveStage7OrientCorners(runner: BeginnerRunner): boolean {
  for (let i = 0; i < 4; i++) {
    let guard = 0;
    while (runner.state[8] !== 'U' && guard < 6) {
      runner.doMoves(["R'", "D'", 'R', 'D'], 7);
      guard++;
    }
    if (runner.state[8] !== 'U') return false;
    runner.doMoves(['U'], 7);
  }

  // Final U alignment
  for (let u = 0; u < 4; u++) {
    if (isSolvedState(runner.state, 3)) return true;
    runner.doMoves(['U'], 7);
  }
  return isSolvedState(runner.state, 3);
}

export function solve3x3Beginner(
  canonicalState: FaceKey[]
): { ok: boolean; steps: MoveStep[] } {
  if (isSolvedState(canonicalState, 3)) {
    return { ok: true, steps: [] };
  }

  const runner = new BeginnerRunner(canonicalState);

  if (!solveStage1Cross(runner)) return { ok: false, steps: [] };
  if (!solveStage2Corners(runner)) return { ok: false, steps: [] };
  if (!solveStage3Middle(runner)) return { ok: false, steps: [] };
  if (!solveStage4YellowCross(runner)) return { ok: false, steps: [] };
  if (!solveStage5AlignEdges(runner)) return { ok: false, steps: [] };
  if (!solveStage6PositionCorners(runner)) return { ok: false, steps: [] };
  if (!solveStage7OrientCorners(runner)) return { ok: false, steps: [] };

  // Simplify consecutive moves on the same face within each stage
  const finalSteps: MoveStep[] = [];
  let idx = 0;
  while (idx < runner.tagged.length) {
    const stage = runner.tagged[idx].stage;
    const chunk: string[] = [];
    while (idx < runner.tagged.length && runner.tagged[idx].stage === stage) {
      chunk.push(runner.tagged[idx].move);
      idx++;
    }
    const simplified = simplifyMoves(chunk);
    for (const m of simplified) {
      finalSteps.push({
        ...translateMove(m),
        stage,
        stageTitle: RUBIKS_STAGE_TITLES[stage],
        layerLabel: getLayerLabelForStage(stage),
      });
    }
  }

  return { ok: true, steps: finalSteps };
}
