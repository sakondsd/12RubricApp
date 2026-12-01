import React from 'react';
import { Lock } from 'lucide-react';
import { FACE_LABELS_TH } from '../cube/palettes';
import type { ColorScheme, CubeSize, FaceKey } from '../cube/types';

interface CubeNet2DProps {
  size: CubeSize;
  state: FaceKey[];
  scheme: ColorScheme;
  selectedColor: FaceKey;
  onPaintSticker: (index: number) => void;
}

const NET_LAYOUT: { face: FaceKey; row: number; col: number; offsetFactor: number }[] = [
  { face: 'U', row: 1, col: 2, offsetFactor: 0 },
  { face: 'L', row: 2, col: 1, offsetFactor: 4 },
  { face: 'F', row: 2, col: 2, offsetFactor: 2 },
  { face: 'R', row: 2, col: 3, offsetFactor: 1 },
  { face: 'B', row: 2, col: 4, offsetFactor: 5 },
  { face: 'D', row: 3, col: 2, offsetFactor: 3 },
];

export const CubeNet2D: React.FC<CubeNet2DProps> = ({
  size,
  state,
  scheme,
  selectedColor,
  onPaintSticker,
}) => {
  const perFace = size * size;
  const centerLocalIdx = size === 3 ? 4 : -1;

  return (
    <div className="net2d-container">
      <div className="net2d-grid">
        {NET_LAYOUT.map(({ face, row, col, offsetFactor }) => {
          const offset = offsetFactor * perFace;
          return (
            <div
              key={face}
              className="net2d-face-block"
              style={{ gridRow: row, gridColumn: col }}
            >
              <div className="net2d-face-label">{FACE_LABELS_TH[face].short}</div>
              <div
                className="net2d-face"
                style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
              >
                {Array.from({ length: perFace }).map((_, i) => {
                  const stickerColor = state[offset + i];
                  const isCenter = i === centerLocalIdx;
                  const canPaint = !isCenter;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={!canPaint}
                      className={`net2d-sticker ${isCenter ? 'is-center' : ''}`}
                      style={{ backgroundColor: scheme[stickerColor].hex }}
                      onClick={() => canPaint && onPaintSticker(offset + i)}
                      title={
                        isCenter
                          ? `ช่องกลาง (${FACE_LABELS_TH[face].short}) ล็อกสีตามชุดสีที่เลือก`
                          : `แตะเพื่อทาสี "${scheme[selectedColor].name}"`
                      }
                    >
                      {isCenter && <Lock size={12} className="center-lock-icon" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
