import { FACE_LABELS_TH, FACE_ORDER } from './palettes';
import type { ColorScheme, CubeSize, FaceKey, MoveStep } from './types';

export interface FaceProgress {
  face: FaceKey;
  faceLabel: string;
  colorName: string;
  hex: string;
  matchedCount: number;
  totalPerFace: number;
  isSolved: boolean;
}

export interface QuizOption {
  move: string;
  label: string;
  isCorrect: boolean;
}

export interface CubeAnalysis {
  size: CubeSize;
  totalMoves: number;
  difficultyLabel: string;
  difficultyStars: number;
  solvedFacesCount: number;
  totalMatchedStickers: number;
  totalStickers: number;
  faceProgress: FaceProgress[];
  bestFace: FaceProgress;
  crossCount3x3?: number;
  tips: string[];
  firstMoveQuiz?: {
    correctMove: string;
    correctLabel: string;
    hint: string;
    options: QuizOption[];
  };
}

function getMoveShortThai(move: string): string {
  const face = move[0] as FaceKey;
  const suffix = move.slice(1);
  const faceName = FACE_LABELS_TH[face].short;
  if (suffix === '2') return `ด้าน${faceName} 2 ครั้ง (${move})`;
  if (suffix === "'") return `ด้าน${faceName} ทวนเข็ม/ลง (${move})`;
  return `ด้าน${faceName} ตามเข็ม/ขึ้น (${move})`;
}

export function analyzeCube(
  state: FaceKey[],
  size: CubeSize,
  scheme: ColorScheme,
  steps: MoveStep[]
): CubeAnalysis {
  const perFace = size * size;
  const totalStickers = perFace * 6;

  const faceProgress: FaceProgress[] = FACE_ORDER.map((face, fIdx) => {
    const offset = fIdx * perFace;
    // Target color for this face: on 3x3 it's the center sticker; on 2x2 it's the majority color on that face
    let targetColor: FaceKey = face;
    if (size === 3) {
      targetColor = state[offset + 4];
    } else {
      const counts = new Map<FaceKey, number>();
      for (let i = 0; i < perFace; i++) {
        const c = state[offset + i];
        counts.set(c, (counts.get(c) ?? 0) + 1);
      }
      let bestC = state[offset];
      let bestN = 0;
      for (const [c, n] of counts.entries()) {
        if (n > bestN) {
          bestN = n;
          bestC = c;
        }
      }
      targetColor = bestC;
    }

    let matchedCount = 0;
    for (let i = 0; i < perFace; i++) {
      if (state[offset + i] === targetColor) matchedCount++;
    }

    return {
      face,
      faceLabel: FACE_LABELS_TH[face].short,
      colorName: scheme[targetColor].name,
      hex: scheme[targetColor].hex,
      matchedCount,
      totalPerFace: perFace,
      isSolved: matchedCount === perFace,
    };
  });

  const solvedFacesCount = faceProgress.filter((f) => f.isSolved).length;
  const totalMatchedStickers = faceProgress.reduce((sum, f) => sum + f.matchedCount, 0);
  const bestFace = faceProgress.reduce((best, curr) =>
    curr.matchedCount > best.matchedCount ? curr : best
  );

  // Check U-face cross for 3x3 (edges at indices 1, 3, 5, 7 matching center 4)
  let crossCount3x3: number | undefined;
  if (size === 3) {
    const uCenter = state[4];
    crossCount3x3 = [1, 3, 5, 7].filter((idx) => state[idx] === uCenter).length;
  }

  const totalMoves = steps.length;
  let difficultyLabel = 'เรียงเสร็จแล้ว!';
  let difficultyStars = 0;
  if (totalMoves >= 1 && totalMoves <= 5) {
    difficultyLabel = 'ง่ายมาก (มือใหม่)';
    difficultyStars = 1;
  } else if (totalMoves <= 11) {
    difficultyLabel = 'ปานกลาง (กำลังสนุก)';
    difficultyStars = 2;
  } else if (totalMoves > 11) {
    difficultyLabel = 'ท้าทาย (ระดับโปร)';
    difficultyStars = 3;
  }

  const tips: string[] = [];
  if (totalMoves === 0) {
    tips.push('รูบิคเรียงครบทุกด้านแล้ว! ลองกด "สุ่มโจทย์" เพื่อฝึกวิเคราะห์โจทย์ใหม่ได้เลย');
  } else {
    tips.push(
      `ด้านที่มีสีตรงกันมากที่สุดตอนนี้คือ "ด้าน${bestFace.faceLabel}" (${bestFace.matchedCount}/${perFace} ช่อง)`
    );
    if (size === 3 && crossCount3x3 !== undefined) {
      tips.push(
        `กากบาทด้านบน (Cross): มีชิ้นขอบตรงสีแล้ว ${crossCount3x3}/4 ชิ้น`
      );
    }
    if (totalMoves <= 5) {
      tips.push('โจทย์นี้สั้นมาก! ใช้แค่ไม่กี่ก้าวก็แก้ได้แล้ว ลองสังเกตแถวที่สีเกือบเต็มดูนะ');
    } else {
      const firstFace = FACE_LABELS_TH[steps[0].face].short;
      tips.push(
        `เคล็ดลับ: เวลาเริ่มแก้ ให้ลองมองหาชิ้นที่จะจับคู่กันได้บน "ด้าน${firstFace}" ก่อน`
      );
    }
  }

  let firstMoveQuiz: CubeAnalysis['firstMoveQuiz'];
  if (steps.length > 0) {
    const correctMove = steps[0].move;
    const pool = size === 2 ? ['U', "U'", 'R', "R'", 'F', "F'"] : ['U', "U'", 'R', "R'", 'F', "F'", 'L', 'D'];
    const distractors = pool.filter((m) => m[0] !== correctMove[0]).slice(0, 2);
    // Deterministic-friendly order based on move char code so it doesn't jump on re-render
    const rawOptions = [correctMove, ...distractors].sort((a, b) => a.localeCompare(b));
    firstMoveQuiz = {
      correctMove,
      correctLabel: steps[0].thaiTitle,
      hint: `ลองสังเกตแถวของ "ด้าน${FACE_LABELS_TH[steps[0].face].short}" ดูนะ!`,
      options: rawOptions.map((m) => ({
        move: m,
        label: getMoveShortThai(m),
        isCorrect: m === correctMove,
      })),
    };
  }

  return {
    size,
    totalMoves,
    difficultyLabel,
    difficultyStars,
    solvedFacesCount,
    totalMatchedStickers,
    totalStickers,
    faceProgress,
    bestFace,
    crossCount3x3,
    tips,
    firstMoveQuiz,
  };
}

interface FaceMatchInfo {
  matched: number;
  targetColor: FaceKey;
}

function getFaceMatchInfo(state: FaceKey[], size: CubeSize): Record<FaceKey, FaceMatchInfo> {
  const perFace = size * size;
  const result = {} as Record<FaceKey, FaceMatchInfo>;

  FACE_ORDER.forEach((face, fIdx) => {
    const offset = fIdx * perFace;
    let targetColor: FaceKey = face;
    if (size === 3) {
      targetColor = state[offset + 4];
    } else {
      const counts = new Map<FaceKey, number>();
      for (let i = 0; i < perFace; i++) {
        const c = state[offset + i];
        counts.set(c, (counts.get(c) ?? 0) + 1);
      }
      let bestC = state[offset];
      let bestN = 0;
      for (const [c, n] of counts.entries()) {
        if (n > bestN) {
          bestN = n;
          bestC = c;
        }
      }
      targetColor = bestC;
    }

    let matched = 0;
    for (let i = 0; i < perFace; i++) {
      if (state[offset + i] === targetColor) matched++;
    }
    result[face] = { matched, targetColor };
  });

  return result;
}

function getDistinctColorsOnFace(
  state: FaceKey[],
  size: CubeSize,
  face: FaceKey,
  scheme: ColorScheme,
  limit = 2
): string[] {
  const perFace = size * size;
  const fIdx = FACE_ORDER.indexOf(face);
  if (fIdx < 0) return [];
  const offset = fIdx * perFace;
  const seen = new Set<FaceKey>();
  for (let i = 0; i < perFace; i++) {
    seen.add(state[offset + i]);
  }
  return Array.from(seen)
    .slice(0, limit)
    .map((c) => `"${scheme[c].name}"`);
}

export interface Step0Overview {
  totalMoves: number;
  difficultyLabel: string;
  difficultyStars: number;
  solvedFacesCount: number;
  bestFaceLabel: string;
  bestColorName: string;
  bestMatched: number;
  totalPerFace: number;
  crossCount3x3?: number;
  phases: { rangeLabel: string; summary: string }[];
  spokenSummary: string;
}

export function buildStep0Overview(
  state: FaceKey[],
  size: CubeSize,
  scheme: ColorScheme,
  steps: MoveStep[]
): Step0Overview {
  const analysis = analyzeCube(state, size, scheme, steps);
  const perFace = size * size;
  const total = steps.length;

  const phases: { rangeLabel: string; summary: string }[] = [];
  if (total > 0) {
    const hasStages = steps.some((s) => typeof s.stage === 'number' && s.stageTitle);
    if (hasStages) {
      let i = 0;
      while (i < total) {
        const st = steps[i].stage;
        const title = steps[i].stageTitle ?? '';
        const start = i + 1;
        while (i < total && steps[i].stage === st) {
          i++;
        }
        const end = i;
        phases.push({
          rangeLabel: start === end ? `ก้าวที่ ${start}` : `ก้าวที่ ${start}–${end}`,
          summary: title,
        });
      }
    } else if (total <= 3) {
      phases.push({
        rangeLabel: `ขั้นที่ 1–${total}`,
        summary: `หมุนอีกแค่ ${total} ก้าว ก็เรียงสีครบทุกด้านแล้ว!`,
      });
    } else {
      const p1End = Math.ceil(total / 3);
      const p2End = Math.ceil((total * 2) / 3);
      const f1 = FACE_LABELS_TH[steps[0].face].short;
      const fLast = FACE_LABELS_TH[steps[total - 1].face].short;
      phases.push({
        rangeLabel: `ขั้นที่ 1–${p1End}`,
        summary: `เริ่มเปิดทางแถวด้าน${f1} และขยับชิ้นสีที่กระจัดกระจายมาเตรียมรอ`,
      });
      phases.push({
        rangeLabel: `ขั้นที่ ${p1End + 1}–${p2End}`,
        summary: `จับคู่สีที่เหมือนกันให้เข้ากลุ่มมากขึ้นทีละด้าน`,
      });
      phases.push({
        rangeLabel: `ขั้นที่ ${p2End + 1}–${total}`,
        summary: `เก็บรายละเอียดและปิดท้ายที่ด้าน${fLast} จนครบทั้ง 6 ด้าน!`,
      });
    }
  }

  const spokenSummary =
    `มาดูภาพรวมก่อนเริ่มนะครับ! โจทย์นี้ใช้ทั้งหมด ${total} ก้าว ระดับ${analysis.difficultyLabel} ` +
    `ตอนนี้เสร็จแล้ว ${analysis.solvedFacesCount} ด้าน ` +
    `ด้านที่ใกล้เสร็จที่สุดคือด้าน${analysis.bestFace.faceLabel} สี${analysis.bestFace.colorName} ` +
    `มีแล้ว ${analysis.bestFace.matchedCount} ช่องครับ พร้อมแล้วกดปุ่มเริ่มขั้นที่ 1 กันเลย!`;

  return {
    totalMoves: total,
    difficultyLabel: analysis.difficultyLabel,
    difficultyStars: analysis.difficultyStars,
    solvedFacesCount: analysis.solvedFacesCount,
    bestFaceLabel: analysis.bestFace.faceLabel,
    bestColorName: analysis.bestFace.colorName,
    bestMatched: analysis.bestFace.matchedCount,
    totalPerFace: perFace,
    crossCount3x3: analysis.crossCount3x3,
    phases,
    spokenSummary,
  };
}

export interface MoveStory {
  now: string;
  action: string;
  why: string;
}

export function explainMoveStory(
  beforeState: FaceKey[],
  afterState: FaceKey[],
  size: CubeSize,
  stepIndex: number,
  totalSteps: number,
  step: MoveStep,
  scheme: ColorScheme,
  nextAfterState?: FaceKey[]
): MoveStory {
  const perFace = size * size;
  const beforeInfo = getFaceMatchInfo(beforeState, size);
  const afterInfo = getFaceMatchInfo(afterState, size);
  const solvedBefore = FACE_ORDER.filter((f) => beforeInfo[f].matched === perFace).length;

  const turnedFace = step.face;
  const turnedFaceName = FACE_LABELS_TH[turnedFace]?.short ?? '';
  const movingColors = getDistinctColorsOnFace(beforeState, size, turnedFace, scheme, 2);
  const colorList = movingColors.length > 0 ? movingColors.join(' และ ') : 'สีต่างๆ';

  const action = `${step.thaiTitle} — ขยับกลุ่มสี ${colorList} ตามลูกศรสีเหลือง`;

  // 1. Final step
  if (stepIndex === totalSteps - 1) {
    const completedColors = FACE_ORDER.filter(
      (f) => beforeInfo[f].matched < perFace && afterInfo[f].matched === perFace
    ).map((f) => `"${scheme[afterInfo[f].targetColor].name}"`);
    const uniqueColors = Array.from(new Set(completedColors)).slice(0, 3);
    const colorText = uniqueColors.length > 0 ? uniqueColors.join(', ') : 'ทุกสี';
    return {
      now: `เหลืออีกแค่ก้าวเดียว! ตอนนี้เรียงเสร็จแล้ว ${solvedBefore}/6 ด้าน`,
      action,
      why: `เพื่อพาสี ${colorText} กลับเข้าล็อก ทำให้รูบิคเรียงครบทั้ง 6 ด้านสำเร็จ! 🎉`,
    };
  }

  // 2. Newly solved face
  for (const face of FACE_ORDER) {
    if (beforeInfo[face].matched < perFace && afterInfo[face].matched === perFace) {
      const cName = scheme[afterInfo[face].targetColor].name;
      const fName = FACE_LABELS_TH[face].short;
      return {
        now: `ตอนนี้ด้าน${fName} มีสี "${cName}" อยู่ ${beforeInfo[face].matched}/${perFace} ช่อง (ขาดอีกแค่ ${perFace - beforeInfo[face].matched} ช่อง!)`,
        action,
        why: `เพื่อให้สี "${cName}" รวมกันเต็มด้าน${fName} ครบทั้ง ${perFace}/${perFace} ช่อง! ✨`,
      };
    }
  }

  // 3. Face gained matching stickers
  let bestGainFace: FaceKey | null = null;
  let bestGain = 0;
  for (const face of FACE_ORDER) {
    const gain = afterInfo[face].matched - beforeInfo[face].matched;
    if (gain > bestGain) {
      bestGain = gain;
      bestGainFace = face;
    }
  }

  if (bestGainFace && bestGain > 0) {
    const cName = scheme[afterInfo[bestGainFace].targetColor].name;
    const fName = FACE_LABELS_TH[bestGainFace].short;
    return {
      now: `ตอนนี้ด้าน${fName} มีสี "${cName}" อยู่ ${beforeInfo[bestGainFace].matched}/${perFace} ช่อง`,
      action,
      why: `เพื่อดึงสี "${cName}" มาต่อกันบนด้าน${fName} เพิ่มจาก ${beforeInfo[bestGainFace].matched} เป็น ${afterInfo[bestGainFace].matched}/${perFace} ช่อง 🧩`,
    };
  }

  // 4. Setup move for next step
  if (nextAfterState) {
    const nextInfo = getFaceMatchInfo(nextAfterState, size);
    for (const face of FACE_ORDER) {
      if (nextInfo[face].matched > afterInfo[face].matched) {
        const cName = scheme[nextInfo[face].targetColor].name;
        const fName = FACE_LABELS_TH[face].short;
        return {
          now: `ตอนนี้ด้าน${fName} มีสี "${cName}" อยู่ ${beforeInfo[face].matched}/${perFace} ช่อง แต่ชิ้นที่จะเอามาต่อยังอยู่คนละแถว`,
          action,
          why: `เพื่อเปิดทางให้สี "${cName}" ขยับมาจ่อรอ ให้ก้าวหน้าหมุนเข้าด้าน${fName} ได้ทันที 🔄`,
        };
      }
    }
  }

  // 5. General positional setup
  return {
    now: `ตอนนี้เรียงเสร็จแล้ว ${solvedBefore}/6 ด้าน และด้าน${turnedFaceName} ยังมีสี ${colorList} ปนกันอยู่`,
    action,
    why:
      totalSteps - stepIndex <= 3
        ? `เพื่อจัดชิ้นสี ${colorList} ให้เข้าล็อก เตรียมปิดเกมในอีกไม่กี่ก้าว! 🎯`
        : `เพื่อย้ายชิ้นสี ${colorList} ไปรอในตำแหน่งที่ถูกต้อง สำหรับจับคู่สีในก้าวถัดไป 🌟`,
  };
}

export function explainMovePurpose(
  beforeState: FaceKey[],
  afterState: FaceKey[],
  size: CubeSize,
  stepIndex: number,
  totalSteps: number,
  move: string,
  scheme: ColorScheme,
  nextAfterState?: FaceKey[]
): string {
  const perFace = size * size;
  const beforeInfo = getFaceMatchInfo(beforeState, size);
  const afterInfo = getFaceMatchInfo(afterState, size);

  if (stepIndex === totalSteps - 1) {
    const completedColors = FACE_ORDER.filter(
      (f) => beforeInfo[f].matched < perFace && afterInfo[f].matched === perFace
    ).map((f) => `"${scheme[afterInfo[f].targetColor].name}"`);
    const uniqueColors = Array.from(new Set(completedColors)).slice(0, 3);
    const colorText = uniqueColors.length > 0 ? uniqueColors.join(', ') : 'ทุกสี';
    return `ก้าวสุดท้ายแล้ว! พาสี ${colorText} กลับเข้าที่ ทำให้เรียงครบทั้ง 6 ด้านสำเร็จ! 🎉`;
  }

  // Check if any face became newly solved
  for (const face of FACE_ORDER) {
    if (beforeInfo[face].matched < perFace && afterInfo[face].matched === perFace) {
      const cName = scheme[afterInfo[face].targetColor].name;
      return `เพื่อพาสี "${cName}" มารวมกันบนด้าน${FACE_LABELS_TH[face].short} จนเต็มครบทั้ง ${perFace}/${perFace} ช่อง! ✨`;
    }
  }

  // Check which face gained the most matching stickers
  let bestGainFace: FaceKey | null = null;
  let bestGain = 0;
  for (const face of FACE_ORDER) {
    const gain = afterInfo[face].matched - beforeInfo[face].matched;
    if (gain > bestGain) {
      bestGain = gain;
      bestGainFace = face;
    }
  }

  if (bestGainFace && bestGain > 0) {
    const cName = scheme[afterInfo[bestGainFace].targetColor].name;
    return `เพื่อย้ายสี "${cName}" มาจับคู่ต่อกันบนด้าน${FACE_LABELS_TH[bestGainFace].short} (เพิ่มเป็น ${afterInfo[bestGainFace].matched}/${perFace} ช่อง) 🧩`;
  }

  // Look ahead 1 step to explain what color is being set up
  if (nextAfterState) {
    const nextInfo = getFaceMatchInfo(nextAfterState, size);
    for (const face of FACE_ORDER) {
      if (nextInfo[face].matched > afterInfo[face].matched) {
        const cName = scheme[nextInfo[face].targetColor].name;
        return `เพื่อเปิดทางให้สี "${cName}" เตรียมหมุนไปเข้าคู่บนด้าน${FACE_LABELS_TH[face].short} ในก้าวถัดไป 🔄`;
      }
    }
  }

  const turnedFace = move[0] as FaceKey;
  const turnedFaceName = FACE_LABELS_TH[turnedFace]?.short ?? '';
  const movingColors = getDistinctColorsOnFace(beforeState, size, turnedFace, scheme, 2);
  const colorList = movingColors.length > 0 ? movingColors.join(' และ ') : '';

  if (totalSteps - stepIndex <= 3) {
    return `เพื่อขยับสี ${colorList} บนด้าน${turnedFaceName} ให้เข้าล็อก เตรียมปิดเกมในอีกไม่กี่ก้าว! 🎯`;
  }

  return `เพื่อขยับสี ${colorList} บนด้าน${turnedFaceName} ไปรอในตำแหน่งที่ถูกต้อง สำหรับจัดเรียงในก้าวต่อไป 🔄`;
}
