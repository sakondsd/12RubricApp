export type FaceKey = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

export type CubeSize = 2 | 3;

export type SolveMode = 'guide' | 'fast' | 'fix_twist';

export interface FaceColor {
  name: string;
  hex: string;
}

export type ColorScheme = Record<FaceKey, FaceColor>;

export interface PalettePreset {
  id: string;
  name: string;
  emoji: string;
  description: string;
  colors: ColorScheme;
}

export interface MoveStep {
  move: string;
  face: FaceKey;
  direction: 'cw' | 'ccw' | 'double';
  thaiTitle: string;
  thaiDetail: string;
  emoji: string;
  stage?: number;
  stageTitle?: string;
  layerLabel?: string;
  isManualTwistFix?: boolean;
}

export interface SolveResult {
  ok: boolean;
  steps: MoveStep[];
  error?: string;
  fixedTwistNote?: string;
}
