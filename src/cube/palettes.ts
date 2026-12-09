import type { ColorScheme, FaceKey, PalettePreset } from './types';

export const FACE_ORDER: FaceKey[] = ['U', 'R', 'F', 'D', 'L', 'B'];

export const FACE_LABELS_TH: Record<FaceKey, { short: string; full: string; hint: string }> = {
  U: { short: 'บน', full: 'ด้านบน (Top)', hint: 'หงายขึ้นข้างบน' },
  D: { short: 'ล่าง', full: 'ด้านล่าง (Bottom)', hint: 'อยู่ข้างล่าง' },
  F: { short: 'หน้า', full: 'ด้านหน้า (Front)', hint: 'หันเข้าหาตัวเรา' },
  B: { short: 'หลัง', full: 'ด้านหลัง (Back)', hint: 'อยู่ด้านหลัง' },
  L: { short: 'ซ้าย', full: 'ด้านซ้าย (Left)', hint: 'อยู่ฝั่งซ้ายมือ' },
  R: { short: 'ขวา', full: 'ด้านขวา (Right)', hint: 'อยู่ฝั่งขวามือ' },
};

export const SWATCH_COLORS: { name: string; hex: string }[] = [
  { name: 'ขาว', hex: '#FFFFFF' },
  { name: 'ครีม', hex: '#FFF8E7' },
  { name: 'เหลือง', hex: '#FFD500' },
  { name: 'เหลืองพาสเทล', hex: '#FFF099' },
  { name: 'แดง', hex: '#E52521' },
  { name: 'ชมพูเข้ม', hex: '#FF2E93' },
  { name: 'ชมพูพาสเทล', hex: '#FF9EC4' },
  { name: 'ส้ม', hex: '#FF6B00' },
  { name: 'พีช', hex: '#FFB38A' },
  { name: 'น้ำเงิน', hex: '#0051BA' },
  { name: 'ฟ้าสด', hex: '#00B4D8' },
  { name: 'ฟ้าพาสเทล', hex: '#8ECAE6' },
  { name: 'เขียว', hex: '#009E60' },
  { name: 'เขียวมิ้นท์', hex: '#80ED99' },
  { name: 'เขียวนีออน', hex: '#39FF14' },
  { name: 'ม่วง', hex: '#8338EC' },
  { name: 'ม่วงพาสเทล', hex: '#CDB4DB' },
  { name: 'ดำ/เทาเข้ม', hex: '#2B2D42' },
];

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'standard',
    name: 'สีมาตรฐาน',
    emoji: '🎲',
    description: 'บน: เหลือง, หน้า: น้ำเงิน, ขวา: แดง (ขาว-เหลือง, แดง-ส้ม, น้ำเงิน-เขียว)',
    colors: {
      U: { name: 'เหลือง', hex: '#FFD500' },
      D: { name: 'ขาว', hex: '#FFFFFF' },
      F: { name: 'น้ำเงิน', hex: '#0051BA' },
      B: { name: 'เขียว', hex: '#009E60' },
      L: { name: 'ส้ม', hex: '#FF6B00' },
      R: { name: 'แดง', hex: '#E52521' },
    },
  },
  {
    id: 'pastel',
    name: 'สีพาสเทล (มาการอง)',
    emoji: '🧁',
    description: 'สีน่ารักสดใส สำหรับรูบิคสีพาสเทล',
    colors: {
      U: { name: 'ครีม', hex: '#FFF8E7' },
      D: { name: 'เหลืองพาสเทล', hex: '#FFF099' },
      F: { name: 'เขียวมิ้นท์', hex: '#80ED99' },
      B: { name: 'ฟ้าพาสเทล', hex: '#8ECAE6' },
      L: { name: 'พีช', hex: '#FFB38A' },
      R: { name: 'ชมพูพาสเทล', hex: '#FF9EC4' },
    },
  },
  {
    id: 'japanese',
    name: 'แบบญี่ปุ่น',
    emoji: '🗾',
    description: 'ขาวตรงข้ามน้ำเงิน (สลับน้ำเงินกับเหลือง)',
    colors: {
      U: { name: 'ขาว', hex: '#FFFFFF' },
      D: { name: 'น้ำเงิน', hex: '#0051BA' },
      F: { name: 'เขียว', hex: '#009E60' },
      B: { name: 'เหลือง', hex: '#FFD500' },
      L: { name: 'ส้ม', hex: '#FF6B00' },
      R: { name: 'แดง', hex: '#E52521' },
    },
  },
  {
    id: 'neon',
    name: 'สีนีออนสดใส',
    emoji: '⚡',
    description: 'สีจี๊ดจ๊าดสะท้อนแสง',
    colors: {
      U: { name: 'ขาว', hex: '#FFFFFF' },
      D: { name: 'เหลือง', hex: '#FFE600' },
      F: { name: 'เขียวนีออน', hex: '#39FF14' },
      B: { name: 'ฟ้าสด', hex: '#00B4D8' },
      L: { name: 'ส้ม', hex: '#FF6B00' },
      R: { name: 'ชมพูเข้ม', hex: '#FF2E93' },
    },
  },
];

export function cloneScheme(scheme: ColorScheme): ColorScheme {
  return {
    U: { ...scheme.U },
    R: { ...scheme.R },
    F: { ...scheme.F },
    D: { ...scheme.D },
    L: { ...scheme.L },
    B: { ...scheme.B },
  };
}

export function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#1E293B' : '#FFFFFF';
}

export interface SavedPalette {
  id: string;
  name: string;
  colors: ColorScheme;
}

const ACTIVE_SCHEME_KEY = 'rubik_active_scheme_v2';
const SAVED_PALETTES_KEY = 'rubik_saved_palettes_v1';
const CUBE_SIZE_KEY = 'rubik_cube_size_v1';

function isValidScheme(obj: unknown): obj is ColorScheme {
  if (!obj || typeof obj !== 'object') return false;
  const rec = obj as Record<string, unknown>;
  return FACE_ORDER.every((f) => {
    const c = rec[f] as { name?: unknown; hex?: unknown } | undefined;
    return c && typeof c.name === 'string' && typeof c.hex === 'string';
  });
}

export function loadActiveScheme(): ColorScheme {
  try {
    const raw = window.localStorage.getItem(ACTIVE_SCHEME_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidScheme(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return cloneScheme(PALETTE_PRESETS[0].colors);
}

export function saveActiveScheme(scheme: ColorScheme): void {
  try {
    window.localStorage.setItem(ACTIVE_SCHEME_KEY, JSON.stringify(scheme));
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedPalettes(): SavedPalette[] {
  try {
    const raw = window.localStorage.getItem(SAVED_PALETTES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (p) => p && typeof p.id === 'string' && typeof p.name === 'string' && isValidScheme(p.colors)
        );
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function saveSavedPalettes(list: SavedPalette[]): void {
  try {
    window.localStorage.setItem(SAVED_PALETTES_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedCubeSize(): 2 | 3 {
  try {
    const raw = window.localStorage.getItem(CUBE_SIZE_KEY);
    if (raw === '2') return 2;
  } catch {
    // Ignore storage errors
  }
  return 3;
}

export function saveCubeSize(size: 2 | 3): void {
  try {
    window.localStorage.setItem(CUBE_SIZE_KEY, String(size));
  } catch {
    // Ignore storage errors
  }
}
