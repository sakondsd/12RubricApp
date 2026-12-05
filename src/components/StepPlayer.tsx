import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ChevronLeft,
  ChevronRight,
  Home,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { applyMove } from '../cube/cubeModel';
import { explainMoveStory } from '../cube/analyzer';
import type { ColorScheme, CubeSize, FaceKey, MoveStep } from '../cube/types';
import {
  isSpeechSupported,
  loadVoiceEnabled,
  saveVoiceEnabled,
  speakThai,
  stopSpeaking,
} from '../utils/speech';
import { CartoonMascot } from './CartoonMascot';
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
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => loadVoiceEnabled());
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechAvailable = isSpeechSupported();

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

  const spokenText = useMemo(() => {
    if (isDone) {
      return 'เย้! เก่งสุดๆ ไปเลยครับ! น้องแก้รูบิคสำเร็จครบทุกด้านแล้วครับผม!';
    }
    if (!currentStep || !moveStory) return '';
    const intro =
      stepIndex === 0
        ? 'มาเริ่มกันเลยนะครับ! ขั้นที่ 1'
        : `เก่งมากครับ! ต่อไปขั้นที่ ${stepIndex + 1} นะครับ`;
    return `${intro} ... ${currentStep.thaiTitle}ครับ ... ${moveStory.now} ... ${moveStory.why}`;
  }, [isDone, currentStep, moveStory, stepIndex]);

  useEffect(() => {
    if (!voiceEnabled || !spokenText) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    speakThai(spokenText, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }, [voiceEnabled, spokenText]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    if (isDone) {
      setIsPlaying(false);
      return;
    }
    const delayMs = voiceEnabled && speechAvailable ? 5200 : 1800;
    const timer = window.setTimeout(() => {
      setStepIndex((i) => Math.min(steps.length, i + 1));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isDone, stepIndex, steps.length, voiceEnabled, speechAvailable]);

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

  const toggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    saveVoiceEnabled(next);
    if (!next) {
      stopSpeaking();
      setIsSpeaking(false);
    }
  };

  const replaySpeech = () => {
    if (!spokenText) return;
    speakThai(spokenText, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="solver-view">
      <div className="solver-top-bar">
        <button
          type="button"
          className="secondary-btn"
          onClick={() => {
            stopSpeaking();
            onBackToEdit();
          }}
        >
          <Home size={18} /> หน้าแรก
        </button>

        <div className="solver-top-right">
          {speechAvailable && (
            <button
              type="button"
              className={`voice-toggle-btn ${voiceEnabled ? 'on' : 'off'}`}
              onClick={toggleVoice}
            >
              {voiceEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
              <span>{voiceEnabled ? 'เสียงพากย์: เปิด' : 'เสียงพากย์: ปิด'}</span>
            </button>
          )}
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
              <div className="celebration-mascot-row">
                <CartoonMascot isSpeaking={isSpeaking} isCelebrating />
                <div className="trophy-circle">
                  <Trophy size={44} />
                </div>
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
                  <div className="step-badge-actions">
                    {speechAvailable && (
                      <button
                        type="button"
                        className="mini-chip-btn speak-again-btn"
                        onClick={replaySpeech}
                      >
                        <Volume2 size={14} /> ฟังเสียง
                      </button>
                    )}
                    <span className="notation-badge">สัญลักษณ์: {currentStep.move}</span>
                  </div>
                </div>

                <div className="step-instruction-hero">
                  <div className="hero-visual-col">
                    <CartoonMascot isSpeaking={isSpeaking} />
                    <MoveGuideDiagram step={currentStep} />
                  </div>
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
