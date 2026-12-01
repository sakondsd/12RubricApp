import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { FACE_ORDER } from '../cube/palettes';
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
}

const FACE_TRANSFORMS: Record<FaceKey, string> = {
  F: 'rotateY(0deg) translateZ(var(--cube-half))',
  B: 'rotateY(180deg) translateZ(var(--cube-half))',
  R: 'rotateY(90deg) translateZ(var(--cube-half))',
  L: 'rotateY(-90deg) translateZ(var(--cube-half))',
  U: 'rotateX(90deg) translateZ(var(--cube-half))',
  D: 'rotateX(-90deg) translateZ(var(--cube-half))',
};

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
      return { rx: -14, ry: -16 };
    case 'R':
      return { rx: -14, ry: -98 };
    case 'B':
      return { rx: -14, ry: 170 };
    case 'L':
      return { rx: -14, ry: 82 };
    case 'U':
      return { rx: -78, ry: -12 };
    case 'D':
      return { rx: 78, ry: -12 };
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
}) => {
  const [rotX, setRotX] = useState(-26);
  const [rotY, setRotY] = useState(-34);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);

  useEffect(() => {
    if (activeStep) {
      const view = getBestViewForFace(activeStep.face);
      setRotX(view.rx);
      setRotY(view.ry);
    } else if (focusFace) {
      const view = getDirectViewForFace(focusFace);
      setRotX(view.rx);
      setRotY(view.ry);
    }
  }, [activeStep?.face, activeStep?.move, focusFace]);

  const perFace = size * size;

  const handlePointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = { x: e.clientX, y: e.clientY, rx: rotX, ry: rotY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setRotY(dragRef.current.ry + dx * 0.65);
    setRotX(Math.max(-85, Math.min(85, dragRef.current.rx - dy * 0.65)));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragRef.current = null;
  };

  const resetView = () => {
    setRotX(-26);
    setRotY(-34);
  };

  const showBackView = () => {
    setRotX(-22);
    setRotY(145);
  };

  return (
    <div className={`cube3d-wrapper ${compact ? 'compact' : ''}`}>
      <div
        className="cube3d-scene"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title="ลากเพื่อหมุนดูรูบิค 3 มิติ"
      >
        <div
          className={`cube3d-body ${isDragging ? 'dragging' : 'smooth'}`}
          style={{
            transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          }}
        >
          {FACE_ORDER.map((face, fIdx) => {
            const offset = fIdx * perFace;
            const isTargetFace = activeStep?.face === face || (!activeStep && focusFace === face);
            const stripArrow = activeStep ? getStripArrowForFace(face, activeStep) : null;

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
                  return (
                    <div
                      key={i}
                      className={`cube3d-sticker ${highlighted ? 'sticker-highlight' : ''}`}
                      style={{ backgroundColor: scheme[stickerColor].hex }}
                    />
                  );
                })}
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

      <div className="cube3d-controls">
        <button type="button" className="mini-chip-btn" onClick={resetView}>
          <RotateCcw size={14} /> มุมหน้า-บน-ขวา
        </button>
        <button type="button" className="mini-chip-btn" onClick={showBackView}>
          🔄 ดูด้านหลัง
        </button>
        <span className="drag-hint">👆 ลากเพื่อหมุนดูรอบๆ</span>
      </div>
    </div>
  );
};
