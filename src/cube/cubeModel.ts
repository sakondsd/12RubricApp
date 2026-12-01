import type { CubeSize, FaceKey } from './types';
import { FACE_ORDER } from './palettes';

export function createSolvedState(size: CubeSize): FaceKey[] {
  const perFace = size * size;
  const state: FaceKey[] = [];
  for (const face of FACE_ORDER) {
    for (let i = 0; i < perFace; i++) {
      state.push(face);
    }
  }
  return state;
}

function cycle4(arr: FaceKey[], a: number, b: number, c: number, d: number) {
  const tmp = arr[d];
  arr[d] = arr[c];
  arr[c] = arr[b];
  arr[b] = arr[a];
  arr[a] = tmp;
}

function rotateFaceCW3(arr: FaceKey[], o: number) {
  cycle4(arr, o + 0, o + 2, o + 8, o + 6);
  cycle4(arr, o + 1, o + 5, o + 7, o + 3);
}

function rotateFaceCW2(arr: FaceKey[], o: number) {
  cycle4(arr, o + 0, o + 1, o + 3, o + 2);
}

function applySingleCW3(state: FaceKey[], face: FaceKey) {
  switch (face) {
    case 'U':
      rotateFaceCW3(state, 0);
      cycle4(state, 18, 36, 45, 9);
      cycle4(state, 19, 37, 46, 10);
      cycle4(state, 20, 38, 47, 11);
      break;
    case 'R':
      rotateFaceCW3(state, 9);
      cycle4(state, 20, 2, 51, 29);
      cycle4(state, 23, 5, 48, 32);
      cycle4(state, 26, 8, 45, 35);
      break;
    case 'F':
      rotateFaceCW3(state, 18);
      cycle4(state, 6, 9, 29, 44);
      cycle4(state, 7, 12, 28, 41);
      cycle4(state, 8, 15, 27, 38);
      break;
    case 'D':
      rotateFaceCW3(state, 27);
      cycle4(state, 24, 15, 51, 42);
      cycle4(state, 25, 16, 52, 43);
      cycle4(state, 26, 17, 53, 44);
      break;
    case 'L':
      rotateFaceCW3(state, 36);
      cycle4(state, 0, 18, 27, 53);
      cycle4(state, 3, 21, 30, 50);
      cycle4(state, 6, 24, 33, 47);
      break;
    case 'B':
      rotateFaceCW3(state, 45);
      cycle4(state, 2, 36, 33, 17);
      cycle4(state, 1, 39, 34, 14);
      cycle4(state, 0, 42, 35, 11);
      break;
  }
}

function applySingleCW2(state: FaceKey[], face: FaceKey) {
  switch (face) {
    case 'U':
      rotateFaceCW2(state, 0);
      cycle4(state, 8, 16, 20, 4);
      cycle4(state, 9, 17, 21, 5);
      break;
    case 'R':
      rotateFaceCW2(state, 4);
      cycle4(state, 9, 1, 22, 13);
      cycle4(state, 11, 3, 20, 15);
      break;
    case 'F':
      rotateFaceCW2(state, 8);
      cycle4(state, 2, 4, 13, 19);
      cycle4(state, 3, 6, 12, 17);
      break;
    case 'D':
      rotateFaceCW2(state, 12);
      cycle4(state, 10, 6, 22, 18);
      cycle4(state, 11, 7, 23, 19);
      break;
    case 'L':
      rotateFaceCW2(state, 16);
      cycle4(state, 0, 8, 12, 23);
      cycle4(state, 2, 10, 14, 21);
      break;
    case 'B':
      rotateFaceCW2(state, 20);
      cycle4(state, 1, 16, 14, 7);
      cycle4(state, 0, 18, 15, 5);
      break;
  }
}

export function applyMove(state: FaceKey[], size: CubeSize, move: string): FaceKey[] {
  const next = state.slice();
  const face = move[0] as FaceKey;
  const suffix = move.slice(1);
  const turns = suffix === '2' ? 2 : suffix === "'" ? 3 : 1;

  for (let t = 0; t < turns; t++) {
    if (size === 3) {
      applySingleCW3(next, face);
    } else {
      applySingleCW2(next, face);
    }
  }
  return next;
}

export function applyMoves(state: FaceKey[], size: CubeSize, moves: string[]): FaceKey[] {
  let curr = state;
  for (const m of moves) {
    curr = applyMove(curr, size, m);
  }
  return curr;
}

export function isSolvedState(state: FaceKey[], size: CubeSize): boolean {
  const perFace = size * size;
  for (let f = 0; f < 6; f++) {
    const start = f * perFace;
    const first = state[start];
    for (let i = 1; i < perFace; i++) {
      if (state[start + i] !== first) return false;
    }
  }
  return true;
}

export function generateScramble(size: CubeSize, length?: number): { state: FaceKey[]; moves: string[] } {
  const count = length ?? (size === 2 ? 9 : 16);
  const faces: FaceKey[] = size === 2 ? ['U', 'R', 'F'] : ['U', 'R', 'F', 'D', 'L', 'B'];
  const suffixes = ['', "'", '2'];
  const moves: string[] = [];
  let lastFace: FaceKey | null = null;

  for (let i = 0; i < count; i++) {
    const candidates = faces.filter((f) => f !== lastFace);
    const face = candidates[Math.floor(Math.random() * candidates.length)];
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    moves.push(`${face}${suffix}`);
    lastFace = face;
  }

  return {
    state: applyMoves(createSolvedState(size), size, moves),
    moves,
  };
}
