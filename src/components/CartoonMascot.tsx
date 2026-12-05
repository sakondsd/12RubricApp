import React from 'react';

interface CartoonMascotProps {
  isSpeaking: boolean;
  isCelebrating?: boolean;
}

export const CartoonMascot: React.FC<CartoonMascotProps> = ({
  isSpeaking,
  isCelebrating = false,
}) => {
  return (
    <div
      className={`mascot-wrap ${isSpeaking ? 'speaking' : ''} ${
        isCelebrating ? 'celebrating' : ''
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className="mascot-svg">
        {/* Soft shadow */}
        <ellipse cx="60" cy="110" rx="34" ry="6" fill="rgba(15, 23, 42, 0.12)" />

        {/* Little waving arms */}
        <path
          d="M 24 68 Q 10 56 16 44"
          fill="none"
          stroke="#2563EB"
          strokeWidth="8"
          strokeLinecap="round"
          className="mascot-arm-left"
        />
        <circle cx="16" cy="43" r="6" fill="#FACC15" stroke="#1E293B" strokeWidth="2" />

        <path
          d="M 96 68 Q 110 56 104 44"
          fill="none"
          stroke="#2563EB"
          strokeWidth="8"
          strokeLinecap="round"
          className="mascot-arm-right"
        />
        <circle cx="104" cy="43" r="6" fill="#FACC15" stroke="#1E293B" strokeWidth="2" />

        {/* Cute Cube-Buddy Head / Body */}
        <rect
          x="24"
          y="22"
          width="72"
          height="74"
          rx="20"
          fill="#38BDF8"
          stroke="#1E293B"
          strokeWidth="3.5"
        />

        {/* Colorful mini Rubik headband/crown */}
        <rect x="34" y="14" width="16" height="12" rx="4" fill="#EF4444" stroke="#1E293B" strokeWidth="2.5" />
        <rect x="52" y="12" width="16" height="14" rx="4" fill="#FACC15" stroke="#1E293B" strokeWidth="2.5" />
        <rect x="70" y="14" width="16" height="12" rx="4" fill="#22C55E" stroke="#1E293B" strokeWidth="2.5" />

        {/* Face screen */}
        <rect
          x="32"
          y="34"
          width="56"
          height="48"
          rx="14"
          fill="#FFFBEB"
          stroke="#1E293B"
          strokeWidth="2.5"
        />

        {/* Rosy cheeks */}
        <ellipse cx="41" cy="63" rx="5.5" ry="3.5" fill="#FDA4AF" />
        <ellipse cx="79" cy="63" rx="5.5" ry="3.5" fill="#FDA4AF" />

        {/* Eyes */}
        {isCelebrating ? (
          <>
            <path d="M 40 53 Q 45 46 50 53" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 70 53 Q 75 46 80 53" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : (
          <g className="mascot-eyes">
            <circle cx="45" cy="52" r="5.2" fill="#1E293B" />
            <circle cx="43.5" cy="50" r="1.8" fill="#FFFFFF" />
            <circle cx="75" cy="52" r="5.2" fill="#1E293B" />
            <circle cx="73.5" cy="50" r="1.8" fill="#FFFFFF" />
          </g>
        )}

        {/* Mouth: animates open/closed while speaking */}
        {isSpeaking ? (
          <ellipse
            cx="60"
            cy="68"
            rx="7"
            ry="5.5"
            fill="#EF4444"
            stroke="#1E293B"
            strokeWidth="2.5"
            className="mascot-mouth-talk"
          />
        ) : isCelebrating ? (
          <path
            d="M 50 64 Q 60 77 70 64 Z"
            fill="#EF4444"
            stroke="#1E293B"
            strokeWidth="2.5"
          />
        ) : (
          <path
            d="M 52 66 Q 60 73 68 66"
            fill="none"
            stroke="#1E293B"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
      </svg>
      <span className="mascot-name-tag">น้องรูบิ</span>
    </div>
  );
};
