import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Home,
  Palette,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { ColorCustomizer } from './components/ColorCustomizer';
import { Cube3D } from './components/Cube3D';
import { CubeAnalyzer } from './components/CubeAnalyzer';
import { CubeFaceStepper } from './components/CubeFaceStepper';
import { CubeNet2D } from './components/CubeNet2D';
import { StepPlayer } from './components/StepPlayer';
import { createSolvedState, generateScramble } from './cube/cubeModel';
import {
  FACE_ORDER,
  getContrastTextColor,
  loadActiveScheme,
  loadSavedCubeSize,
  saveActiveScheme,
  saveCubeSize,
} from './cube/palettes';
import { solve2x2 } from './cube/solver2x2';
import { ensure3x3SolverReady, solve3x3 } from './cube/solver3x3';
import { solveWithTwistFix } from './cube/twistFixer';
import { loadVoiceEnabled, saveVoiceEnabled, stopSpeaking } from './utils/speech';
import type { ColorScheme, CubeSize, FaceKey, MoveStep, SolveMode } from './cube/types';
import './App.css';

export function App() {
  const [size, setSize] = useState<CubeSize>(() => loadSavedCubeSize());
  const [scheme, setScheme] = useState<ColorScheme>(() => loadActiveScheme());
  const [cubeState, setCubeState] = useState<FaceKey[]>(() =>
    createSolvedState(loadSavedCubeSize())
  );
  const [selectedColor, setSelectedColor] = useState<FaceKey>('U');
  const [inputMode, setInputMode] = useState<'3d' | 'guided' | 'net'>('3d');
  const [activeEditFace, setActiveEditFace] = useState<FaceKey>('F');
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => loadVoiceEnabled());

  const [viewMode, setViewMode] = useState<'edit' | 'analyze' | 'solve'>('edit');
  const [solveMode, setSolveMode] = useState<SolveMode>('guide');
  const [solutionSteps, setSolutionSteps] = useState<MoveStep[]>([]);
  const [solveInitialState, setSolveInitialState] = useState<FaceKey[] | null>(null);
  const [fixedTwistNote, setFixedTwistNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSolving, setIsSolving] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        ensure3x3SolverReady();
      } catch {
        // Ignore if deferred
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, []);

  const targetPerColor = size * size;

  const colorCounts = useMemo(() => {
    const counts: Record<FaceKey, number> = { U: 0, R: 0, F: 0, D: 0, L: 0, B: 0 };
    for (const s of cubeState) {
      counts[s]++;
    }
    return counts;
  }, [cubeState]);

  const allCountsValid = FACE_ORDER.every((f) => colorCounts[f] === targetPerColor);

  const handleChangeSize = (newSize: CubeSize) => {
    if (newSize === size) return;
    setSize(newSize);
    saveCubeSize(newSize);
    setCubeState(createSolvedState(newSize));
    setViewMode('edit');
    setSolutionSteps([]);
    setErrorMsg(null);
  };

  const handlePaintSticker = (index: number) => {
    setCubeState((prev) => {
      const next = prev.slice();
      next[index] = selectedColor;
      return next;
    });
    setErrorMsg(null);
  };

  const handleScramble = () => {
    const { state } = generateScramble(size);
    setCubeState(state);
    setViewMode('edit');
    setSolutionSteps([]);
    setErrorMsg(null);
  };

  const handleReset = () => {
    setCubeState(createSolvedState(size));
    setViewMode('edit');
    setSolutionSteps([]);
    setErrorMsg(null);
  };

  const handleRunSolver = (
    targetMode: 'analyze' | 'solve',
    overrideSolveMode?: SolveMode
  ) => {
    const activeMode = overrideSolveMode ?? solveMode;
    setErrorMsg(null);
    setFixedTwistNote(null);
    setIsSolving(true);

    window.setTimeout(() => {
      let res;
      let startState = cubeState;

      if (activeMode === 'fix_twist') {
        const fixed = solveWithTwistFix(cubeState, size, scheme, 'guide');
        res = fixed.result;
        startState = fixed.fixedState;
      } else if (size === 2) {
        res = solve2x2(cubeState, scheme);
      } else {
        res = solve3x3(cubeState, scheme, activeMode === 'fast' ? 'fast' : 'guide');
      }

      setIsSolving(false);
      if (res.ok) {
        setSolveInitialState(startState);
        setFixedTwistNote(res.fixedTwistNote ?? null);
        setSolutionSteps(res.steps);
        setViewMode(targetMode);
      } else {
        setErrorMsg(res.error ?? 'ไม่สามารถแก้รูบิคได้ ลองเช็คสีอีกครั้งนะ');
      }
    }, 20);
  };

  const handleGoHome = () => {
    stopSpeaking();
    setViewMode('edit');
    setErrorMsg(null);
  };

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    saveVoiceEnabled(next);
    if (!next) {
      stopSpeaking();
    }
  };

  const renderSolveModeSelector = () => (
    <div className="solve-mode-selector" role="group" aria-label="เลือกวิธีแก้รูบิค">
      <button
        type="button"
        className={`solve-mode-btn ${solveMode === 'guide' ? 'active' : ''}`}
        onClick={() => setSolveMode('guide')}
      >
        📘 ตามคู่มือ (แนะนำ)
      </button>
      <button
        type="button"
        className={`solve-mode-btn ${solveMode === 'fast' ? 'active' : ''}`}
        onClick={() => setSolveMode('fast')}
      >
        ⚡ แบบเดิม (เร็วสุด)
      </button>
      <button
        type="button"
        className={`solve-mode-btn ${solveMode === 'fix_twist' ? 'active' : ''}`}
        onClick={() => setSolveMode('fix_twist')}
      >
        🔧 แก้โดนบิดมุม
      </button>
    </div>
  );

  return (
    <div className="app-shell">
      <header className="app-header">
        <button
          type="button"
          className="brand brand-home-btn"
          onClick={handleGoHome}
          title="กลับหน้าแรก"
        >
          <span className="brand-logo" aria-hidden="true">
            🧩
          </span>
          <div>
            <h1>นักแก้รูบิคน้อย</h1>
            <p className="brand-sub">ฝึกแก้รูบิค 2×2 และ 3×3 ทีละขั้น เข้าใจง่ายสำหรับเด็ก</p>
          </div>
        </button>

        <div className="header-controls">
          {viewMode !== 'edit' && (
            <button
              type="button"
              className="home-nav-btn"
              onClick={handleGoHome}
            >
              <Home size={18} />
              <span>หน้าแรก</span>
            </button>
          )}
          <div className="size-switcher" role="group" aria-label="เลือกขนาดรูบิค">
            <button
              type="button"
              className={`size-btn ${size === 2 ? 'active' : ''}`}
              onClick={() => handleChangeSize(2)}
            >
              2×2 (มินิ)
            </button>
            <button
              type="button"
              className={`size-btn ${size === 3 ? 'active' : ''}`}
              onClick={() => handleChangeSize(3)}
            >
              3×3 (คลาสสิก)
            </button>
          </div>

          <button
            type="button"
            className="palette-trigger-btn"
            onClick={() => setShowCustomizer(true)}
          >
            <Palette size={18} />
            <span>เลือกสีรูบิค</span>
            <span className="mini-dots">
              {FACE_ORDER.map((f) => (
                <span
                  key={f}
                  className="mini-dot"
                  style={{ backgroundColor: scheme[f].hex }}
                />
              ))}
            </span>
          </button>
        </div>
      </header>

      <main className="app-main">
        {viewMode === 'solve' ? (
          <StepPlayer
            size={size}
            initialState={solveInitialState ?? cubeState}
            steps={solutionSteps}
            scheme={scheme}
            fixedTwistNote={fixedTwistNote}
            voiceEnabled={voiceEnabled}
            onToggleVoice={handleToggleVoice}
            onBackToEdit={() => setViewMode('edit')}
            onNewScramble={handleScramble}
          />
        ) : viewMode === 'analyze' ? (
          <CubeAnalyzer
            size={size}
            state={cubeState}
            scheme={scheme}
            steps={solutionSteps}
            onBackToEdit={() => setViewMode('edit')}
            onStartSolve={() => setViewMode('solve')}
          />
        ) : (
          <>
            <section className="palette-bar-card sticky-palette-bar">
              <div className="palette-bar-header compact-header">
                <span className="compact-step-title">
                  1. แตะเลือกสี แล้วจิ้มระบายด้านล่าง
                </span>
                <div className="quick-actions">
                  <button type="button" className="mini-chip-btn" onClick={handleScramble}>
                    <Shuffle size={14} /> สุ่มโจทย์
                  </button>
                  <button type="button" className="mini-chip-btn" onClick={handleReset}>
                    <RotateCcw size={14} /> รีเซ็ต
                  </button>
                </div>
              </div>

              <div className="color-picker-row compact-picker-row">
                {FACE_ORDER.map((face) => {
                  const color = scheme[face];
                  const count = colorCounts[face];
                  const isOk = count === targetPerColor;
                  const isSelected = selectedColor === face;
                  const textColor = getContrastTextColor(color.hex);

                  return (
                    <button
                      key={face}
                      type="button"
                      className={`color-pick-btn compact-pick-btn ${isSelected ? 'selected' : ''}`}
                      style={{ backgroundColor: color.hex, color: textColor }}
                      onClick={() => setSelectedColor(face)}
                    >
                      <span className="pick-name-row">
                        <span className="pick-name">{color.name}</span>
                      </span>
                      <span className={`pick-count ${isOk ? 'ok' : 'warn'}`}>
                        {isOk ? <CheckCircle2 size={12} /> : null}
                        {count}/{targetPerColor}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {errorMsg && (
              <div className="error-banner" role="alert">
                <AlertCircle size={22} />
                <span className="error-text">{errorMsg}</span>
                <button
                  type="button"
                  className="mini-chip-btn fix-twist-quick-btn"
                  onClick={() => {
                    setSolveMode('fix_twist');
                    handleRunSolver('solve', 'fix_twist');
                  }}
                >
                  🔧 ลองซ่อมมุมบิด
                </button>
              </div>
            )}

            {inputMode === '3d' ? (
              <section className="card single-3d-card">
                <div className="card-title-row">
                  <h3>2. จิ้มระบายสีบนรูบิค 3 มิติได้เลย!</h3>
                  <div className="mode-pills">
                    <button
                      type="button"
                      className="mini-chip-btn active-chip"
                      onClick={() => setInputMode('3d')}
                    >
                      🧊 3 มิติ
                    </button>
                    <button
                      type="button"
                      className="mini-chip-btn"
                      onClick={() => setInputMode('guided')}
                    >
                      👆 ทีละด้าน
                    </button>
                    <button
                      type="button"
                      className="mini-chip-btn"
                      onClick={() => setInputMode('net')}
                    >
                      🗺️ กาง 2D
                    </button>
                  </div>
                </div>

                <Cube3D
                  size={size}
                  state={cubeState}
                  scheme={scheme}
                  large
                  interactivePaint
                  show6FaceButtons
                  onPaintSticker={handlePaintSticker}
                />

                <div className="solve-cta-box single-3d-cta">
                  {renderSolveModeSelector()}
                  <div className="cta-buttons-row">
                    <button
                      type="button"
                      className="secondary-btn analyze-big-btn"
                      onClick={() => handleRunSolver('analyze')}
                      disabled={isSolving}
                    >
                      <Compass size={20} />
                      วิเคราะห์โจทย์
                    </button>
                    <button
                      type="button"
                      className="primary-btn solve-big-btn"
                      onClick={() => handleRunSolver('solve')}
                      disabled={isSolving}
                    >
                      <Sparkles size={20} />
                      {isSolving ? 'กำลังคิด...' : 'แก้รูบิคเลย! ✨'}
                    </button>
                  </div>
                  {!allCountsValid && (
                    <p className="count-reminder">
                      💡 อย่าลืมระบายสีให้ครบสีละ {targetPerColor} ช่องก่อนกดวิเคราะห์หรือแก้นะครับ
                    </p>
                  )}
                </div>
              </section>
            ) : (
              <section className="workspace-grid">
                <div className="card net-card">
                  <div className="card-title-row">
                    <h3>
                      {inputMode === 'guided'
                        ? '2. ระบายสีทีละด้าน (หันลูกตามคำแนะนำ)'
                        : '2. กางรูบิคออก (แตะช่องเพื่อระบายสี)'}
                    </h3>
                    <div className="mode-pills">
                      <button
                        type="button"
                        className="mini-chip-btn"
                        onClick={() => setInputMode('3d')}
                      >
                        🧊 3 มิติ
                      </button>
                      <button
                        type="button"
                        className={`mini-chip-btn ${
                          inputMode === 'guided' ? 'active-chip' : ''
                        }`}
                        onClick={() => setInputMode('guided')}
                      >
                        👆 ทีละด้าน
                      </button>
                      <button
                        type="button"
                        className={`mini-chip-btn ${
                          inputMode === 'net' ? 'active-chip' : ''
                        }`}
                        onClick={() => setInputMode('net')}
                      >
                        🗺️ กาง 2D
                      </button>
                    </div>
                  </div>

                  {inputMode === 'guided' ? (
                    <CubeFaceStepper
                      size={size}
                      state={cubeState}
                      scheme={scheme}
                      activeFace={activeEditFace}
                      onChangeFace={setActiveEditFace}
                      onPaintSticker={handlePaintSticker}
                    />
                  ) : (
                    <CubeNet2D
                      size={size}
                      state={cubeState}
                      scheme={scheme}
                      selectedColor={selectedColor}
                      onPaintSticker={handlePaintSticker}
                    />
                  )}
                </div>

                <div className="card preview-card">
                  <div className="card-title-row">
                    <h3>3. ภาพ 3 มิติ (หมุนเช็คกับลูกจริง)</h3>
                  </div>
                  <Cube3D
                    size={size}
                    state={cubeState}
                    scheme={scheme}
                    focusFace={inputMode === 'guided' ? activeEditFace : null}
                    compact
                  />
                  <div className="solve-cta-box">
                    {renderSolveModeSelector()}
                    <div className="cta-buttons-row">
                      <button
                        type="button"
                        className="secondary-btn analyze-big-btn"
                        onClick={() => handleRunSolver('analyze')}
                        disabled={isSolving}
                      >
                        <Compass size={20} />
                        วิเคราะห์โจทย์
                      </button>
                      <button
                        type="button"
                        className="primary-btn solve-big-btn"
                        onClick={() => handleRunSolver('solve')}
                        disabled={isSolving}
                      >
                        <Sparkles size={20} />
                        {isSolving ? 'กำลังคิด...' : 'แก้รูบิคเลย! ✨'}
                      </button>
                    </div>
                    {!allCountsValid && (
                      <p className="count-reminder">
                        💡 อย่าลืมระบายสีให้ครบสีละ {targetPerColor} ช่องก่อนกดวิเคราะห์หรือแก้นะครับ
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {showCustomizer && (
        <ColorCustomizer
          scheme={scheme}
          onChange={(next) => {
            setScheme(next);
            saveActiveScheme(next);
            setErrorMsg(null);
          }}
          onClose={() => setShowCustomizer(false)}
        />
      )}
    </div>
  );
}

export default App;
