import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { applyMove } from '../cube/cubeModel';
import { explainMoveStory } from '../cube/analyzer';
import type { ColorScheme, CubeSize, FaceKey, MoveStep } from '../cube/types';
import { Cube3D } from './Cube3D';
import { MoveGuideDiagram } from './MoveArrowSvg';

interface StepPlayerProps {
  size: CubeSize;
  initialState: FaceKey[];
  steps: MoveStep[];
  scheme: ColorScheme;
  onBackToEdit: () => void;
  onNewScramble: () => void;
}

export const StepPlayer: React.FC<StepPlayerProps> = ({
  size,
  initialState,
  steps,
  scheme,
  onBackToEdit,
  onNewScramble,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Precompute cube state at every step 0..steps.length
  const timeline = useMemo(() => {
    const states: FaceKey[][] = [initialState];
    let curr = initialState;
    for (const s of steps) {
      curr = applyMove(curr, size, s.move);
      states.push(curr);
    }
    return states;
  }, [initialState, steps, size]);

  const isDone = stepIndex >= steps.length;
  const currentStep = isDone ? null : steps[stepIndex];
  const currentState = timeline[stepIndex] ?? initialState;
  const nextState = !isDone ? timeline[stepIndex + 1] ?? currentState : currentState;
  const nextAfterState =
    !isDone && stepIndex + 2 < timeline.length ? timeline[stepIndex + 2] : undefined;
  const moveStory =
    currentStep !== null
      ? explainMoveStory(
          currentState,
          nextState,
          size,
          stepIndex,
          steps.length,
          currentStep,
          scheme,
          nextAfterState
        )
      : null;

  useEffect(() => {
    if (!isPlaying) return;
    if (isDone) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((i) => Math.min(steps.length, i + 1));
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isDone, stepIndex, steps.length]);

  useEffect(() => {
    if (isDone) {
      try {
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignore confetti errors in headless/test environments
      }
    }
  }, [isDone]);

  const progressPct = steps.length === 0 ? 100 : Math.round((stepIndex / steps.length) * 100);

  return (
    <div className="solver-view">
      <div className="solver-top-bar">
        <button type="button" className="secondary-btn" onClick={onBackToEdit}>
          <ChevronLeft size={18} /> กลับไปแก้สี
        </button>
        <div className="progress-pill">
          <span>
            {isDone
              ? 'สำเร็จแล้ว! 🎉'
              : `ขั้นตอนที่ ${stepIndex + 1} จาก ${steps.length}`}
          </span>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      <div className="solver-main-grid">
        <div className="solver-cube-card">
          <div className="hold-reminder">
            <span>👀 ถือรูบิคให้</span>
            <span
              className="color-chip-inline"
              style={{ backgroundColor: scheme.U.hex }}
            />
            <strong>{scheme.U.name}</strong>
            <span>อยู่ด้านบน และ</span>
            <span
              className="color-chip-inline"
              style={{ backgroundColor: scheme.F.hex }}
            />
            <strong>{scheme.F.name}</strong>
            <span>หันเข้าหาตัว</span>
          </div>

          <Cube3D
            size={size}
            state={currentState}
            scheme={scheme}
            activeStep={currentStep}
          />
        </div>

        <div className="solver-instruction-card">
          {isDone ? (
            <div className="celebration-box">
              <div className="trophy-circle">
                <Trophy size={48} />
              </div>
              <h2>เก่งมาก! แก้รูบิคสำเร็จแล้ว! 🎉</h2>
              <p>
                {steps.length === 0
                  ? 'รูบิคลูกนี้เรียงสีครบเรียบร้อยแล้ว!'
                  : `น้องทำครบทั้ง ${steps.length} ขั้นตอนเลย สุดยอดมาก! ⭐`}
              </p>
              <div className="celebration-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setStepIndex(0)}
                >
                  <RotateCcw size={18} /> ดูวิธีทำอีกรอบ
                </button>
                <button type="button" className="primary-btn" onClick={onNewScramble}>
                  <Sparkles size={18} /> ลองสุ่มโจทย์ใหม่
                </button>
              </div>
            </div>
          ) : (
            currentStep && (
              <>
                <div className="step-badge-row">
                  <span className="step-number-badge">ขั้นที่ {stepIndex + 1}</span>
                  <span className="notation-badge">สัญลักษณ์: {currentStep.move}</span>
                </div>

                <div className="step-instruction-hero">
                  <MoveGuideDiagram step={currentStep} />
                  <div className="step-hero-text">
                    <h2 className="step-thai-title">{currentStep.thaiTitle}</h2>
                    <p className="step-thai-detail">{currentStep.thaiDetail}</p>
                    {moveStory && (
                      <div className="step-story-card">
                        <div className="story-row">
                          <span className="story-badge now">👀 ตอนนี้</span>
                          <span>{moveStory.now}</span>
                        </div>
                        <div className="story-row">
                          <span className="story-badge act">✋ ทำอะไร</span>
                          <span>{moveStory.action}</span>
                        </div>
                        <div className="story-row">
                          <span className="story-badge why">🎯 เพื่ออะไร</span>
                          <span>{moveStory.why}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="player-controls">
                  <button
                    type="button"
                    className="control-btn"
                    disabled={stepIndex === 0}
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((i) => Math.max(0, i - 1));
                    }}
                  >
                    <ChevronLeft size={22} /> ย้อนกลับ
                  </button>

                  <button
                    type="button"
                    className={`control-btn play-btn ${isPlaying ? 'playing' : ''}`}
                    onClick={() => setIsPlaying((p) => !p)}
                  >
                    {isPlaying ? <Pause size={22} /> : <Play size={22} />}
                    {isPlaying ? 'หยุด' : 'เล่นอัตโนมัติ'}
                  </button>

                  <button
                    type="button"
                    className="control-btn next-btn"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((i) => Math.min(steps.length, i + 1));
                    }}
                  >
                    ทำแล้ว ถัดไป <ChevronRight size={22} />
                  </button>
                </div>
              </>
            )
          )}

          {steps.length > 0 && (
            <div className="step-pills-section">
              <div className="step-pills-label">ขั้นตอนทั้งหมด ({steps.length} ก้าว):</div>
              <div className="step-pills-list">
                {steps.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`step-pill ${
                      idx === stepIndex
                        ? 'current'
                        : idx < stepIndex
                        ? 'completed'
                        : ''
                    }`}
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex(idx);
                    }}
                    title={s.thaiTitle}
                  >
                    <span className="pill-idx">{idx + 1}.</span> {s.move}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
