import type { FaceKey, MoveStep } from './types';

export function translateMove(move: string): MoveStep {
  const face = move[0] as FaceKey;
  const suffix = move.slice(1);
  const direction: 'cw' | 'ccw' | 'double' =
    suffix === '2' ? 'double' : suffix === "'" ? 'ccw' : 'cw';

  const map: Record<string, { title: string; detail: string; emoji: string }> = {
    'U': { title: 'หมุนด้านบน ไปทางซ้าย', detail: 'บิดแถวบนสุดไปทางซ้าย 1 ครั้ง', emoji: '⬅️' },
    "U'": { title: 'หมุนด้านบน ไปทางขวา', detail: 'บิดแถวบนสุดไปทางขวา 1 ครั้ง', emoji: '➡️' },
    'U2': { title: 'หมุนด้านบน 2 ครั้ง', detail: 'บิดแถวบนสุดกลับด้าน 2 ครั้ง', emoji: '🔄' },

    'D': { title: 'หมุนด้านล่าง ไปทางขวา', detail: 'บิดแถวล่างสุดไปทางขวา 1 ครั้ง', emoji: '➡️' },
    "D'": { title: 'หมุนด้านล่าง ไปทางซ้าย', detail: 'บิดแถวล่างสุดไปทางซ้าย 1 ครั้ง', emoji: '⬅️' },
    'D2': { title: 'หมุนด้านล่าง 2 ครั้ง', detail: 'บิดแถวล่างสุดกลับด้าน 2 ครั้ง', emoji: '🔄' },

    'R': { title: 'หมุนด้านขวา ขึ้นข้างบน', detail: 'บิดแถวขวามือขึ้น 1 ครั้ง', emoji: '⬆️' },
    "R'": { title: 'หมุนด้านขวา ลงข้างล่าง', detail: 'บิดแถวขวามือลง 1 ครั้ง', emoji: '⬇️' },
    'R2': { title: 'หมุนด้านขวา 2 ครั้ง', detail: 'บิดแถวขวามือกลับด้าน 2 ครั้ง', emoji: '🔄' },

    'L': { title: 'หมุนด้านซ้าย ลงข้างล่าง', detail: 'บิดแถวซ้ายมือลง 1 ครั้ง', emoji: '⬇️' },
    "L'": { title: 'หมุนด้านซ้าย ขึ้นข้างบน', detail: 'บิดแถวซ้ายมือขึ้น 1 ครั้ง', emoji: '⬆️' },
    'L2': { title: 'หมุนด้านซ้าย 2 ครั้ง', detail: 'บิดแถวซ้ายมือกลับด้าน 2 ครั้ง', emoji: '🔄' },

    'F': { title: 'หมุนด้านหน้า ตามเข็มนาฬิกา', detail: 'บิดหน้าตรงหน้าเราไปทางขวา 1 ครั้ง', emoji: '↻' },
    "F'": { title: 'หมุนด้านหน้า ทวนเข็มนาฬิกา', detail: 'บิดหน้าตรงหน้าเราไปทางซ้าย 1 ครั้ง', emoji: '↺' },
    'F2': { title: 'หมุนด้านหน้า 2 ครั้ง', detail: 'บิดหน้าตรงหน้าเรากลับด้าน 2 ครั้ง', emoji: '🔄' },

    'B': { title: 'หมุนด้านหลัง ไปทางซ้าย', detail: 'บิดแถวหลังสุดตามเข็มเมื่อมองจากด้านหลัง', emoji: '↪️' },
    "B'": { title: 'หมุนด้านหลัง ไปทางขวา', detail: 'บิดแถวหลังสุดทวนเข็มเมื่อมองจากด้านหลัง', emoji: '↩️' },
    'B2': { title: 'หมุนด้านหลัง 2 ครั้ง', detail: 'บิดแถวหลังสุดกลับด้าน 2 ครั้ง', emoji: '🔄' },
  };

  const info = map[move] ?? {
    title: `หมุน ${move}`,
    detail: `ทำตามลูกศร ${move}`,
    emoji: '🔄',
  };

  return {
    move,
    face,
    direction,
    thaiTitle: info.title,
    thaiDetail: info.detail,
    emoji: info.emoji,
  };
}
