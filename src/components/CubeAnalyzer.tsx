import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  Compass,
  Lightbulb,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import { analyzeCube } from '../cube/analyzer';
import { getContrastTextColor } from '../cube/palettes';
import type { ColorScheme, CubeSize, FaceKey, MoveStep } from '../cube/types';
import { Cube3D } from './Cube3D';

interface CubeAnalyzerProps {
  size: CubeSize;
  state: FaceKey[];
  scheme: ColorScheme;
  steps: MoveStep[];
  onBackToEdit: () => void;
  onStartSolve: () => void;
}

export const CubeAnalyzer: React.FC<CubeAnalyzerProps> = ({
  size,
  state,
  scheme,
  steps,
  onBackToEdit,
  onStartSolve,
}) => {
  const analysis = useMemo(
    () => analyzeCube(state, size, scheme, steps),
    [state, size, scheme, steps]
  );

  const [pickedMove, setPickedMove] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  const quiz = analysis.firstMoveQuiz;
  const pickedCorrect = quiz && pickedMove === quiz.correctMove;

  return (
    <div className="analyzer-view">
      <div className="solver-top-bar">
        <button type="button" className="secondary-btn" onClick={onBackToEdit}>
          <ChevronLeft size={18} /> กลับไปแก้สี
        </button>
        <div className="analyzer-header-title">
          <Compass size={20} className="icon-accent" />
          <span>โหมดวิเคราะห์โจทย์ (ฝึกคิดก่อนแก้)</span>
        </div>
        <button type="button" className="primary-btn" onClick={onStartSolve}>
          <Sparkles size={18} /> ดูวิธีแก้ทีละขั้น
        </button>
      </div>

      <div className="analyzer-grid">
        <div className="card analyzer-cube-card">
          <h3>👀 หมุนดูโจทย์รอบๆ เพื่อสังเกตสี</h3>
          <Cube3D size={size} state={state} scheme={scheme} />

          <div className="stat-pills-grid">
            <div className="stat-box">
              <span className="stat-label">ระดับความยาก</span>
              <span className="stat-value">
                {analysis.difficultyStars > 0
                  ? '⭐'.repeat(analysis.difficultyStars)
                  : '🏆'}{' '}
                {analysis.difficultyLabel}
              </span>
            </div>
            <div className="stat-box">
              <span className="stat-label">จำนวนก้าวที่แก้ได้</span>
              <span className="stat-value">{analysis.totalMoves} ก้าว</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">ด้านที่เสร็จแล้ว</span>
              <span className="stat-value">{analysis.solvedFacesCount} / 6 ด้าน</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">ช่องที่สีตรงกัน</span>
              <span className="stat-value">
                {analysis.totalMatchedStickers} / {analysis.totalStickers} ช่อง
              </span>
            </div>
          </div>

          {size === 3 && analysis.crossCount3x3 !== undefined && (
            <div className="cross-badge-bar">
              <Target size={18} />
              <span>
                กากบาทด้านบน (Cross): ตรงสีแล้ว{' '}
                <strong>{analysis.crossCount3x3} / 4</strong> ชิ้น
              </span>
            </div>
          )}
        </div>

        <div className="analyzer-right-col">
          <div className="card">
            <h3>📊 ความคืบหน้าของแต่ละด้าน</h3>
            <div className="face-progress-list">
              {analysis.faceProgress.map((fp) => {
                const pct = Math.round((fp.matchedCount / fp.totalPerFace) * 100);
                return (
                  <div key={fp.face} className="face-progress-row">
                    <div className="fp-label">
                      <span
                        className="fp-dot"
                        style={{
                          backgroundColor: fp.hex,
                          color: getContrastTextColor(fp.hex),
                        }}
                      >
                        {fp.faceLabel}
                      </span>
                      <span className="fp-name">{fp.colorName}</span>
                    </div>
                    <div className="fp-bar-track">
                      <div
                        className={`fp-bar-fill ${fp.isSolved ? 'solved' : ''}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="fp-count">
                      {fp.matchedCount}/{fp.totalPerFace} {fp.isSolved ? '✅' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card tips-card">
            <h3>
              <Lightbulb size={18} className="icon-accent" /> จุดสังเกตสำหรับน้อง
            </h3>
            <ul className="tips-list">
              {analysis.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>

          {quiz && (
            <div className="card quiz-card">
              <div className="quiz-header">
                <h3>🤔 ฝึกคิด: ก้าวแรกควรหมุนด้านไหนดี?</h3>
                <button
                  type="button"
                  className="mini-chip-btn"
                  onClick={() => setShowHint((h) => !h)}
                >
                  💡 {showHint ? 'ซ่อนคำใบ้' : 'ขอคำใบ้'}
                </button>
              </div>
              {showHint && <p className="quiz-hint">คำใบ้: {quiz.hint}</p>}

              <div className="quiz-options">
                {quiz.options.map((opt) => {
                  const isPicked = pickedMove === opt.move;
                  let cls = 'quiz-opt-btn';
                  if (isPicked) {
                    cls += opt.isCorrect ? ' correct' : ' wrong';
                  }
                  return (
                    <button
                      key={opt.move}
                      type="button"
                      className={cls}
                      onClick={() => setPickedMove(opt.move)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {pickedMove && (
                <div className={`quiz-feedback ${pickedCorrect ? 'ok' : 'retry'}`}>
                  {pickedCorrect ? (
                    <>
                      <Star size={18} /> เยี่ยมมาก! ตาไวสุดๆ ก้าวแรกคือ{' '}
                      <strong>{quiz.correctLabel}</strong>
                    </>
                  ) : (
                    <>เกือบถูกแล้ว! ลองสังเกตแถวที่ใกล้เรียงครบแล้วทายใหม่อีกทีนะ</>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
