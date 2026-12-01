import React from 'react';
import type { CubeSize, FaceKey, MoveStep } from '../cube/types';

export type ArrowDir = 'up' | 'down' | 'left' | 'right';

export interface StripArrow {
  dir: ArrowDir;
  /** Position on the face: 'top' | 'bottom' | 'left' | 'right' */
  strip: 'top' | 'bottom' | 'left' | 'right';
  isDouble: boolean;
}

export function getStripArrowForFace(
  face: FaceKey,
  step: MoveStep
): StripArrow | null {
  const m = step.move[0] as FaceKey;
  const isDouble = step.direction === 'double';
  const dirFactor = step.direction === 'ccw' ? -1 : 1; // double uses cw direction + x2 badge

  const flip = (d: ArrowDir): ArrowDir => {
    if (dirFactor === 1) return d;
    if (d === 'up') return 'down';
    if (d === 'down') return 'up';
    if (d === 'left') return 'right';
    return 'left';
  };

  switch (m) {
    case 'U':
      if (face === 'F' || face === 'R' || face === 'B' || face === 'L') {
        return { strip: 'top', dir: flip('left'), isDouble };
      }
      return null;
    case 'D':
      if (face === 'F' || face === 'R' || face === 'B' || face === 'L') {
        return { strip: 'bottom', dir: flip('right'), isDouble };
      }
      return null;
    case 'R':
      if (face === 'F' || face === 'U' || face === 'D') {
        return { strip: 'right', dir: flip('up'), isDouble };
      }
      if (face === 'B') {
        return { strip: 'left', dir: flip('down'), isDouble };
      }
      return null;
    case 'L':
      if (face === 'F' || face === 'U' || face === 'D') {
        return { strip: 'left', dir: flip('down'), isDouble };
      }
      if (face === 'B') {
        return { strip: 'right', dir: flip('up'), isDouble };
      }
      return null;
    case 'F':
      if (face === 'U') return { strip: 'bottom', dir: flip('right'), isDouble };
      if (face === 'R') return { strip: 'left', dir: flip('down'), isDouble };
      if (face === 'D') return { strip: 'top', dir: flip('left'), isDouble };
      if (face === 'L') return { strip: 'right', dir: flip('up'), isDouble };
      return null;
    case 'B':
      if (face === 'U') return { strip: 'top', dir: flip('left'), isDouble };
      if (face === 'L') return { strip: 'left', dir: flip('down'), isDouble };
      if (face === 'D') return { strip: 'bottom', dir: flip('right'), isDouble };
      if (face === 'R') return { strip: 'right', dir: flip('up'), isDouble };
      return null;
  }
}

export const CurvedFaceArrowSvg: React.FC<{
  direction: 'cw' | 'ccw' | 'double';
}> = ({ direction }) => {
  const isCCW = direction === 'ccw';
  const isDouble = direction === 'double';

  return (
    <svg
      viewBox="0 0 100 100"
      className="curved-face-svg"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="36" fill="rgba(15, 23, 42, 0.55)" />
      {isCCW ? (
        <g>
          {/* CCW: bottom-left -> bottom -> right -> top pointing LEFT */}
          <path
            d="M 33 67 A 24 24 0 1 0 52 26"
            fill="none"
            stroke="#FACC15"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <polygon points="34,26 54,14 54,38" fill="#FACC15" />
        </g>
      ) : (
        <g>
          {/* CW: bottom-right -> bottom -> left -> top pointing RIGHT */}
          <path
            d="M 67 67 A 24 24 0 1 1 48 26"
            fill="none"
            stroke="#FACC15"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <polygon points="66,26 46,14 46,38" fill="#FACC15" />
        </g>
      )}
      {isDouble && (
        <text
          x="50"
          y="57"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="24"
          fontWeight="900"
        >
          ×2
        </text>
      )}
    </svg>
  );
};

export const StripArrowSvg: React.FC<{
  arrow: StripArrow;
  size: CubeSize;
}> = ({ arrow, size }) => {
  const rotationDeg =
    arrow.dir === 'up'
      ? 0
      : arrow.dir === 'right'
      ? 90
      : arrow.dir === 'down'
      ? 180
      : 270;

  // Position along the moving strip (50% for 2x2 outer half = 25% or 75%; for 3x3 = 17% or 83%)
  const edgePct = size === 2 ? '25%' : '18%';
  const style: React.CSSProperties = {
    position: 'absolute',
    pointerEvents: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  if (arrow.strip === 'top') {
    style.top = edgePct;
    style.left = '50%';
    style.transform = 'translate(-50%, -50%)';
    style.width = '78%';
    style.height = '34%';
  } else if (arrow.strip === 'bottom') {
    style.bottom = edgePct;
    style.left = '50%';
    style.transform = 'translate(-50%, 50%)';
    style.width = '78%';
    style.height = '34%';
  } else if (arrow.strip === 'left') {
    style.left = edgePct;
    style.top = '50%';
    style.transform = 'translate(-50%, -50%)';
    style.width = '34%';
    style.height = '78%';
  } else {
    style.right = edgePct;
    style.top = '50%';
    style.transform = 'translate(50%, -50%)';
    style.width = '34%';
    style.height = '78%';
  }

  return (
    <div style={style} className={`strip-arrow-wrap dir-${arrow.dir}`} aria-hidden="true">
      <svg
        viewBox="0 0 60 60"
        className="strip-arrow-svg"
        style={{ transform: `rotate(${rotationDeg}deg)` }}
      >
        <defs>
          <filter id="arrowShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#0F172A" floodOpacity="0.85" />
          </filter>
        </defs>
        <g filter="url(#arrowShadow)">
          <line
            x1="30"
            y1="50"
            x2="30"
            y2="18"
            stroke="#FACC15"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <polygon points="30,4 12,26 48,26" fill="#FACC15" />
        </g>
      </svg>
      {arrow.isDouble && <span className="strip-double-badge">×2</span>}
    </div>
  );
};

/** Visual mini-cube diagram for the instruction card */
export const MoveGuideDiagram: React.FC<{ step: MoveStep }> = ({ step }) => {
  const face = step.face;
  const dir = step.direction;

  const badgeText =
    dir === 'double' ? 'หมุน 2 ครั้ง' : 'หมุน 1 ครั้ง';

  // Show a clear 2D mini-diagram highlighting which face/row/col moves
  const isUpDown = face === 'R' || face === 'L';
  const isLeftRight = face === 'U' || face === 'D';

  let arrowRotation = 0;
  if (step.move === 'R' || step.move === "L'") arrowRotation = 0; // up
  else if (step.move === "R'" || step.move === 'L') arrowRotation = 180; // down
  else if (step.move === 'U' || step.move === "D'") arrowRotation = 270; // left
  else if (step.move === "U'" || step.move === 'D') arrowRotation = 90; // right

  return (
    <div className="move-guide-diagram" aria-hidden="true">
      <svg viewBox="0 0 80 80" className="guide-svg">
        {/* Cube face outline */}
        <rect x="8" y="8" width="64" height="64" rx="12" fill="#1E293B" />
        {/* 3x3 grid hint */}
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            let active = false;
            if (face === 'R' && c === 2) active = true;
            else if (face === 'L' && c === 0) active = true;
            else if (face === 'U' && r === 0) active = true;
            else if (face === 'D' && r === 2) active = true;
            else if (face === 'F' || face === 'B') active = true;

            return (
              <rect
                key={`${r}-${c}`}
                x={13 + c * 19}
                y={13 + r * 19}
                width="16"
                height="16"
                rx="3"
                fill={active ? '#FEF08A' : '#475569'}
              />
            );
          })
        )}

        {/* Bold direction arrow */}
        {isUpDown || isLeftRight ? (
          <g
            transform={`translate(${
              face === 'R' ? 59 : face === 'L' ? 21 : 40
            }, ${face === 'U' ? 21 : face === 'D' ? 59 : 40}) rotate(${arrowRotation})`}
          >
            <line
              x1="0"
              y1="20"
              x2="0"
              y2="-10"
              stroke="#EA580C"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <polygon points="0,-22 -11,-6 11,-6" fill="#EA580C" />
          </g>
        ) : dir === 'ccw' ? (
          <g>
            {/* CCW: bottom-left -> bottom -> right -> top pointing LEFT */}
            <path
              d="M 27 53 A 18 18 0 1 0 42 22"
              fill="none"
              stroke="#EA580C"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <polygon points="27,22 44,12 44,32" fill="#EA580C" />
          </g>
        ) : (
          <g>
            {/* CW: bottom-right -> bottom -> left -> top pointing RIGHT */}
            <path
              d="M 53 53 A 18 18 0 1 1 38 22"
              fill="none"
              stroke="#EA580C"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <polygon points="53,22 36,12 36,32" fill="#EA580C" />
          </g>
        )}
      </svg>
      <span className="guide-count-pill">{badgeText}</span>
    </div>
  );
};
