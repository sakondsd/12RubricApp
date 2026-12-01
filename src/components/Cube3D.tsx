import React, { useEffect, useRef, useState } from 'react';
import { Lock, RotateCcw } from 'lucide-react';
import { FACE_LABELS_TH, FACE_ORDER } from '../cube/palettes';
import type { ColorScheme, CubeSize, FaceKey, MoveStep } from '../cube/types';
import {
  CurvedFaceArrowSvg,
  StripArrowSvg,
  getStripArrowForFace,
} from './MoveArrowSvg';

interface Cube3DProps {
  size: CubeSize;
  state: FaceKey[];
  scheme: ColorScheme;
  activeStep?: MoveStep | null;
  focusFace?: FaceKey | null;
  compact?: boolean;
  large?: boolean;
  interactivePaint?: boolean;
  onPaintSticker?: (index: number) => void;
  show6FaceButtons?: boolean;
}

const FACE_TRANSFORMS: Record<FaceKey, string> = {
  F: 'rotateY(0deg) translateZ(var(--cube-half))',
  B: 'rotateY(180deg) translateZ(var(--cube-half))',
  R: 'rotateY(90deg) translateZ(var(--cube-half))',
  L: 'rotateY(-90deg) translateZ(var(--cube-half))',
  U: 'rotateX(90deg) translateZ(var(--cube-half))',
  D: 'rotateX(-90deg) translateZ(var(--cube-half))',
};

const SIX_FACE_BUTTONS: FaceKey[] = ['F', 'R', 'B', 'L', 'U', 'D'];

function getBestViewForFace(face: FaceKey): { rx: number; ry: number } {
  switch (face) {
    case 'L':
      return { rx: -26, ry: 36 };
    case 'D':
      return { rx: 28, ry: -32 };
    case 'B':
      return { rx: -24, ry: 146 };
    case 'U':
    case 'R':
    case 'F':
    default:
      return { rx: -26, ry: -34 };
  }
}

function getDirectViewForFace(face: FaceKey): { rx: number; ry: number } {
  switch (face) {
    case 'F':
      return { rx: -10, ry: -12 };
    case 'R':
      return { rx: -10, ry: -98 };
    case 'B':
      return { rx: -10, ry: 172 };
    case 'L':
      return { rx: -10, ry: 82 };
    case 'U':
      return { rx: -82, ry: -8 };
    case 'D':
      return { rx: 82, ry: -8 };
  }
}

function isStickerInMovingLayer(
  size: CubeSize,
  face: FaceKey,
  localIdx: number,
  activeFace: FaceKey
): boolean {
  if (face === activeFace) return true;
  const row = Math.floor(localIdx / size);
  const col = localIdx % size;
  const last = size - 1;

  switch (activeFace) {
    case 'U':
      return (face === 'F' || face === 'R' || face === 'B' || face === 'L') && row === 0;
    case 'D':
      return (face === 'F' || face === 'R' || face === 'B' || face === 'L') && row === last;
    case 'R':
      return (
        ((face === 'F' || face === 'U' || face === 'D') && col === last) ||
        (face === 'B' && col === 0)
      );
    case 'L':
      return (
        ((face === 'F' || face === 'U' || face === 'D') && col === 0) ||
        (face === 'B' && col === last)
      );
    case 'F':
      return (
        (face === 'U' && row === last) ||
        (face === 'D' && row === 0) ||
        (face === 'R' && col === 0) ||
        (face === 'L' && col === last)
      );
    case 'B':
      return (
        (face === 'U' && row === 0) ||
        (face === 'D' && row === last) ||
        (face === 'R' && col === last) ||
        (face === 'L' && col === 0)
      );
  }
}

export const Cube3D: React.FC<Cube3DProps> = ({
  size,
  state,
  scheme,
  activeStep = null,
  focusFace = null,
  compact = false,
  large = false,
  interactivePaint = false,
  onPaintSticker,
  show6FaceButtons = false,
}) => {
  const [rotX, setRotX] = useState(interactivePaint ? -18 : -26);
  const [rotY, setRotY] = useState(interactivePaint ? -24 : -34);
  const [activeQuickFace, setActiveQuickFace] = useState<FaceKey | null>(
    interactivePaint ? 'F' : null
  );
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    x: number;
    y: number;
    rx: number;
    ry: number;
    moved: boolean;
  } | null>(null);
  const lastDragMovedRef = useRef(false);

  useEffect(() => {
    if (activeStep) {
      const view = getBestViewForFace(activeStep.face);
      setRotX(view.rx);
      setRotY(view.ry);
    } else if (focusFace) {
      const view = getDirectViewForFace(focusFace);
      setRotX(view.rx);
      setRotY(view.ry);
      setActiveQuickFace(focusFace);
    }
  }, [activeStep?.face, activeStep?.move, focusFace]);

  const perFace = size * size;
  const centerLocalIdx = size === 3 ? 4 : -1;

  const handlePointerDown = (e: React.PointerEvent) => {
    // Allow clicking stickers cleanly without capturing pointer until drag threshold
    setIsDragging(true);
    lastDragMovedRef.current = false;
    dragRef.current = { x: e.clientX, y: e.clientY, rx: rotX, ry: rotY, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    if (Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
      lastDragMovedRef.current = true;
      setActiveQuickFace(null);
    }
    if (dragRef.current.moved) {
      setRotY(dragRef.current.ry + dx * 0.65);
      setRotX(Math.max(-88, Math.min(88, dragRef.current.rx - dy * 0.65)));
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragRef.current = null;
  };

  const handleSelectFaceView = (face: FaceKey) => {
    const view = getDirectViewForFace(face);
    setRotX(view.rx);
    setRotY(view.ry);
    setActiveQuickFace(face);
  };

  const resetView = () => {
    setRotX(-26);
    setRotY(-34);
    setActiveQuickFace(null);
  };

  const showBackView = () => {
    setRotX(-22);
    setRotY(145);
    setActiveQuickFace(null);
  };

  return (
    <div
      className={`cube3d-wrapper ${compact ? 'compact' : ''} ${
        large ? 'large' : ''
      }`}
    >
      <div
        className="cube3d-scene"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title={
          interactivePaint
            ? 'แตะที่ช่องสีเพื่อระบาย หรือลากเพื่อหมุนดู'
            : 'ลากเพื่อหมุนดูรูบิค 3 มิติ'
        }
      >
        <div
          className={`cube3d-body ${isDragging ? 'dragging' : 'smooth'}`}
          style={{
            transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          }}
        >
          {FACE_ORDER.map((face, fIdx) => {
            const offset = fIdx * perFace;
            const isTargetFace =
              activeStep?.face === face ||
              (!activeStep && (focusFace === face || activeQuickFace === face));
            const stripArrow = activeStep
              ? getStripArrowForFace(face, activeStep)
              : null;

            return (
              <div
                key={face}
                className={`cube3d-face ${isTargetFace ? 'face-active' : ''}`}
                style={{
                  transform: FACE_TRANSFORMS[face],
                  gridTemplateColumns: `repeat(${size}, 1fr)`,
                }}
              >
                {Array.from({ length: perFace }).map((_, i) => {
                  const stickerColor = state[offset + i];
                  const highlighted = activeStep
                    ? isStickerInMovingLayer(size, face, i, activeStep.face)
                    : false;
                  const isCenter = interactivePaint && i === centerLocalIdx;
                  const canPaint = interactivePaint && !isCenter;

                  return (
                    <div
                      key={i}
                      role={canPaint ? 'button' : undefined}
                      tabIndex={canPaint ? 0 : undefined}
                      className={`cube3d-sticker ${
                        highlighted ? 'sticker-highlight' : ''
                      } ${canPaint ? 'sticker-paintable' : ''} ${
                        isCenter ? 'sticker-center' : ''
                      }`}
                      style={{ backgroundColor: scheme[stickerColor].hex }}
                      onClick={() => {
                        if (canPaint && !lastDragMovedRef.current && onPaintSticker) {
                          onPaintSticker(offset + i);
                        }
                      }}
                    >
                      {isCenter && <Lock size={14} className="center-lock-icon" />}
                    </div>
                  );
                })}
                <span className="cube3d-face-tag" aria-hidden="true">
                  {FACE_LABELS_TH[face].short}
                </span>
                {isTargetFace && activeStep && (
                  <div className="cube3d-arrow-overlay" aria-hidden="true">
                    <CurvedFaceArrowSvg direction={activeStep.direction} />
                  </div>
                )}
                {stripArrow && <StripArrowSvg arrow={stripArrow} size={size} />}
              </div>
            );
          })}
        </div>
      </div>

      {show6FaceButtons ? (
        <div className="six-face-controls">
          <div className="six-face-label">หมุนดูทั้ง 6 ด้านเพื่อจิ้มสี:</div>
          <div className="six-face-grid">
            {SIX_FACE_BUTTONS.map((face) => (
              <button
                key={face}
                type="button"
                className={`face-quick-btn ${
                  activeQuickFace === face ? 'active' : ''
                }`}
                onClick={() => handleSelectFaceView(face)}
              >
                {FACE_LABELS_TH[face].short}
              </button>
            ))}
            <button
              type="button"
              className="face-quick-btn iso-btn"
              onClick={resetView}
              title="ดูมุม 3 ด้าน"
            >
              <RotateCcw size={13} /> 3 ด้าน
            </button>
          </div>
          <span className="drag-hint">
            👆 แตะที่ช่องเพื่อระบายสี หรือลากนิ้วเพื่อหมุนลูก
          </span>
        </div>
      ) : (
        <div className="cube3d-controls">
          <button type="button" className="mini-chip-btn" onClick={resetView}>
            <RotateCcw size={14} /> มุมหน้า-บน-ขวา
          </button>
          <button type="button" className="mini-chip-btn" onClick={showBackView}>
            🔄 ดูด้านหลัง
          </button>
          <span className="drag-hint">👆 ลากเพื่อหมุนดูรอบๆ</span>
        </div>
      )}
    </div>
  );
};
