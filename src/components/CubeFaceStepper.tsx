import React from 'react';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { FACE_LABELS_TH } from '../cube/palettes';
import type { ColorScheme, CubeSize, FaceKey } from '../cube/types';

interface CubeFaceStepperProps {
  size: CubeSize;
  state: FaceKey[];
  scheme: ColorScheme;
  activeFace: FaceKey;
  onChangeFace: (face: FaceKey) => void;
  onPaintSticker: (index: number) => void;
}

export const GUIDED_FACE_SEQUENCE: {
  face: FaceKey;
  offsetFactor: number;
  turnInstruction: string;
}[] = [
  {
    face: 'F',
    offsetFactor: 2,
    turnInstruction: 'มองตรงมาที่ด้านหน้าของลูก (ถือด้านบนให้อยู่ข้างบนไว้)',
  },
  {
    face: 'R',
    offsetFactor: 1,
    turnInstruction: 'จากด้านหน้า หมุนทั้งลูกไปทางซ้าย 1 ที (เอาด้านขวามาตรงหน้า)',
  },
  {
    face: 'B',
    offsetFactor: 5,
    turnInstruction: 'หมุนทั้งลูกไปทางซ้ายอีก 1 ที (เอาด้านหลังมาตรงหน้า)',
  },
  {
    face: 'L',
    offsetFactor: 4,
    turnInstruction: 'หมุนทั้งลูกไปทางซ้ายอีก 1 ที (เอาด้านซ้ายมาตรงหน้า)',
  },
  {
    face: 'U',
    offsetFactor: 0,
    turnInstruction: 'กลับมาที่ด้านหน้า แล้วก้มลูกลงหาตัว (เอาด้านบนมาตรงหน้า)',
  },
  {
    face: 'D',
    offsetFactor: 3,
    turnInstruction: 'กลับมาที่ด้านหน้า แล้วหงายลูกขึ้นหาตัว (เอาด้านล่างมาตรงหน้า)',
  },
];

export const CubeFaceStepper: React.FC<CubeFaceStepperProps> = ({
  size,
  state,
  scheme,
  activeFace,
  onChangeFace,
  onPaintSticker,
}) => {
  const perFace = size * size;
  const centerLocalIdx = size === 3 ? 4 : -1;
  const currentStepIdx = GUIDED_FACE_SEQUENCE.findIndex((f) => f.face === activeFace);
  const currentInfo = GUIDED_FACE_SEQUENCE[currentStepIdx] ?? GUIDED_FACE_SEQUENCE[0];
  const offset = currentInfo.offsetFactor * perFace;

  const prevFace =
    GUIDED_FACE_SEQUENCE[
      (currentStepIdx - 1 + GUIDED_FACE_SEQUENCE.length) % GUIDED_FACE_SEQUENCE.length
    ].face;
  const nextFace =
    GUIDED_FACE_SEQUENCE[(currentStepIdx + 1) % GUIDED_FACE_SEQUENCE.length].face;

  return (
    <div className="face-stepper-wrap">
      <div className="face-tabs-row" role="tablist" aria-label="เลือกด้านที่จะระบายสี">
        {GUIDED_FACE_SEQUENCE.map((item, idx) => {
          const isSelected = item.face === activeFace;
          return (
            <button
              key={item.face}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`face-tab-pill ${isSelected ? 'active' : ''}`}
              onClick={() => onChangeFace(item.face)}
            >
              {idx + 1}. {FACE_LABELS_TH[item.face].short}
            </button>
          );
        })}
      </div>

      <div className="face-hold-guide">
        <strong>ด้าน{FACE_LABELS_TH[activeFace].short}:</strong>{' '}
        {currentInfo.turnInstruction}
      </div>

      <div className="single-face-stage">
        <div
          className="single-face-grid"
          style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
        >
          {Array.from({ length: perFace }).map((_, i) => {
            const stickerColor = state[offset + i];
            const isCenter = i === centerLocalIdx;
            return (
              <button
                key={i}
                type="button"
                disabled={isCenter}
                className={`single-face-sticker ${isCenter ? 'is-center' : ''}`}
                style={{ backgroundColor: scheme[stickerColor].hex }}
                onClick={() => !isCenter && onPaintSticker(offset + i)}
                aria-label={`ช่องที่ ${i + 1}`}
              >
                {isCenter && <Lock size={18} className="center-lock-icon" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="face-stepper-nav">
        <button
          type="button"
          className="secondary-btn"
          onClick={() => onChangeFace(prevFace)}
        >
          <ChevronLeft size={18} /> ด้านก่อน ({FACE_LABELS_TH[prevFace].short})
        </button>
        <button
          type="button"
          className="primary-btn next-face-btn"
          onClick={() => onChangeFace(nextFace)}
        >
          ด้านถัดไป ({FACE_LABELS_TH[nextFace].short}) <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
};
