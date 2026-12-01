import React, { useState } from 'react';
import { Bookmark, Check, Palette, Sparkles, Trash2, X } from 'lucide-react';
import {
  FACE_LABELS_TH,
  FACE_ORDER,
  PALETTE_PRESETS,
  SWATCH_COLORS,
  cloneScheme,
  getContrastTextColor,
  loadSavedPalettes,
  saveSavedPalettes,
} from '../cube/palettes';
import type { SavedPalette } from '../cube/palettes';
import type { ColorScheme, FaceKey } from '../cube/types';

interface ColorCustomizerProps {
  scheme: ColorScheme;
  onChange: (newScheme: ColorScheme) => void;
  onClose: () => void;
}

export const ColorCustomizer: React.FC<ColorCustomizerProps> = ({
  scheme,
  onChange,
  onClose,
}) => {
  const [editingFace, setEditingFace] = useState<FaceKey | null>(null);
  const [savedPalettes, setSavedPalettes] = useState<SavedPalette[]>(() =>
    loadSavedPalettes()
  );
  const [saveName, setSaveName] = useState('');
  const [justSavedMsg, setJustSavedMsg] = useState<string | null>(null);

  const handleSelectPreset = (presetId: string) => {
    const preset = PALETTE_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      onChange(cloneScheme(preset.colors));
      setEditingFace(null);
    }
  };

  const handlePickSwatch = (face: FaceKey, name: string, hex: string) => {
    const next = cloneScheme(scheme);
    next[face] = { name, hex };
    onChange(next);
  };

  const handleSaveCurrentPalette = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = saveName.trim() || `รูบิคของฉัน #${savedPalettes.length + 1}`;
    const newEntry: SavedPalette = {
      id: `${Date.now()}`,
      name: trimmed,
      colors: cloneScheme(scheme),
    };
    const nextList = [newEntry, ...savedPalettes];
    setSavedPalettes(nextList);
    saveSavedPalettes(nextList);
    setSaveName('');
    setJustSavedMsg(`บันทึก "${trimmed}" แล้ว!`);
    window.setTimeout(() => setJustSavedMsg(null), 2500);
  };

  const handleApplySaved = (saved: SavedPalette) => {
    onChange(cloneScheme(saved.colors));
    setEditingFace(null);
  };

  const handleDeleteSaved = (id: string) => {
    const nextList = savedPalettes.filter((p) => p.id !== id);
    setSavedPalettes(nextList);
    saveSavedPalettes(nextList);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="ตั้งค่าสีรูบิค">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title-row">
            <Palette size={26} className="icon-accent" />
            <div>
              <h2>เลือกสีรูบิคของน้อง</h2>
              <p className="modal-subtitle">
                สีที่เลือกจะถูกจำไว้อัตโนมัติเมื่อกลับมาเปิดใหม่ หรือบันทึกเก็บไว้หลายๆ ชุดก็ได้!
              </p>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="ปิด">
            <X size={22} />
          </button>
        </div>

        {savedPalettes.length > 0 && (
          <section className="modal-section">
            <h3>
              <Bookmark size={18} /> ชุดสีที่บันทึกไว้
            </h3>
            <div className="saved-palettes-list">
              {savedPalettes.map((saved) => (
                <div key={saved.id} className="saved-palette-item">
                  <button
                    type="button"
                    className="saved-palette-apply"
                    onClick={() => handleApplySaved(saved)}
                  >
                    <span className="saved-palette-name">{saved.name}</span>
                    <span className="preset-dots">
                      {FACE_ORDER.map((f) => (
                        <span
                          key={f}
                          className="preset-dot"
                          style={{ backgroundColor: saved.colors[f].hex }}
                          title={saved.colors[f].name}
                        />
                      ))}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="saved-palette-del"
                    onClick={() => handleDeleteSaved(saved.id)}
                    aria-label={`ลบชุดสี ${saved.name}`}
                    title="ลบชุดสีนี้"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="modal-section">
          <h3>
            <Sparkles size={18} /> ชุดสียอดนิยม (กดเลือกได้เลย)
          </h3>
          <div className="preset-grid">
            {PALETTE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="preset-card"
                onClick={() => handleSelectPreset(preset.id)}
              >
                <div className="preset-top">
                  <span className="preset-emoji">{preset.emoji}</span>
                  <span className="preset-name">{preset.name}</span>
                </div>
                <p className="preset-desc">{preset.description}</p>
                <div className="preset-dots">
                  {FACE_ORDER.map((f) => (
                    <span
                      key={f}
                      className="preset-dot"
                      style={{ backgroundColor: preset.colors[f].hex }}
                      title={preset.colors[f].name}
                    />
                  ))}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="modal-section">
          <h3>🎨 หรือปรับสีเองทีละด้าน (แตะที่สีเพื่อเปลี่ยน)</h3>
          <div className="face-color-grid">
            {FACE_ORDER.map((face) => {
              const color = scheme[face];
              const isEditing = editingFace === face;
              const textColor = getContrastTextColor(color.hex);
              return (
                <button
                  key={face}
                  type="button"
                  className={`face-color-tile ${isEditing ? 'active' : ''}`}
                  style={{ backgroundColor: color.hex, color: textColor }}
                  onClick={() => setEditingFace(isEditing ? null : face)}
                >
                  <span className="face-tile-pos">{FACE_LABELS_TH[face].short}</span>
                  <span className="face-tile-name">{color.name}</span>
                  <span className="face-tile-hint">{FACE_LABELS_TH[face].hint}</span>
                </button>
              );
            })}
          </div>

          {editingFace && (
            <div className="swatch-picker-box">
              <div className="swatch-picker-header">
                <span>
                  กำลังเปลี่ยนสีของ <strong>{FACE_LABELS_TH[editingFace].full}</strong>
                </span>
                <label className="custom-hex-label">
                  <span>สีอื่นๆ:</span>
                  <input
                    type="color"
                    value={scheme[editingFace].hex}
                    onChange={(e) =>
                      handlePickSwatch(editingFace, 'สีกำหนดเอง', e.target.value.toUpperCase())
                    }
                  />
                </label>
              </div>
              <div className="swatch-grid">
                {SWATCH_COLORS.map((sw) => {
                  const selected =
                    scheme[editingFace].hex.toUpperCase() === sw.hex.toUpperCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      className={`swatch-btn ${selected ? 'selected' : ''}`}
                      style={{
                        backgroundColor: sw.hex,
                        color: getContrastTextColor(sw.hex),
                      }}
                      onClick={() => handlePickSwatch(editingFace, sw.name, sw.hex)}
                      title={sw.name}
                    >
                      {selected ? <Check size={18} strokeWidth={3} /> : null}
                      <span className="swatch-label">{sw.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <form className="save-palette-form" onSubmit={handleSaveCurrentPalette}>
          <input
            type="text"
            className="save-palette-input"
            placeholder="ตั้งชื่อชุดสี เช่น รูบิคพาสเทลของน้อง..."
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            maxLength={32}
          />
          <button type="submit" className="secondary-btn save-palette-btn">
            <Bookmark size={16} /> บันทึกชุดสีนี้เก็บไว้
          </button>
        </form>
        {justSavedMsg && <p className="saved-toast">✅ {justSavedMsg}</p>}

        <div className="modal-footer">
          <button type="button" className="primary-btn" onClick={onClose}>
            <Check size={20} /> ใช้ชุดสีนี้เลย!
          </button>
        </div>
      </div>
    </div>
  );
};
