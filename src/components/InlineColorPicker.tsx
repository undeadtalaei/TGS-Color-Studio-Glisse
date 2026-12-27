import { useEffect, useState } from "react";
import { Slider } from "glisse";
import { ColorMath } from "../core/headless";

const QUICK_SWATCHES = [
  "#FF3B30", "#FF5D1F", "#FF9500", "#FFD527",
  "#C2E755", "#34C759", "#00C7BE", "#1DD6D6",
  "#007AFF", "#5856D6", "#AF52DE", "#FF2D55",
  "#FF94DE", "#FFFFFF", "#8E8E93", "#111318",
];

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r: r255, g: g255, b: b255 } = ColorMath.hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return ColorMath.rgbToHex(
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255)
  );
}

export function InlineColorPicker({
  value,
  onChange,
  onClose,
}: {
  value: string;
  onChange: (hex: string) => void;
  onClose?: () => void;
}) {
  const norm = ColorMath.normalizeHex(value);
  const [hsl, setHsl] = useState(() => hexToHsl(norm));
  const [hexDraft, setHexDraft] = useState(norm);

  useEffect(() => {
    const n = ColorMath.normalizeHex(value);
    setHexDraft(n);
    setHsl(hexToHsl(n));
  }, [value]);

  const applyHsl = (next: { h: number; s: number; l: number }) => {
    setHsl(next);
    const h = hslToHex(next.h, next.s, next.l);
    setHexDraft(h);
    onChange(h);
  };

  return (
    <div className="inline-picker-box" onClick={(e) => e.stopPropagation()}>
      <div className="inline-swatches">
        {QUICK_SWATCHES.map((sw) => (
          <button
            key={sw}
            type="button"
            className={`inline-sw ${ColorMath.normalizeHex(sw) === norm ? "active" : ""}`}
            style={{ background: sw }}
            aria-label={sw}
            onClick={() => onChange(sw)}
          />
        ))}
      </div>

      <div className="inline-slider-row">
        <span className="inline-slider-lbl">رنگ</span>
        <div className="inline-hue-wrap">
          <Slider
            dir="ltr"
            aria-label="انتخاب طیف رنگ"
            min={0}
            max={359}
            step={1}
            value={hsl.h}
            onValueChange={(v) => applyHsl({ ...hsl, h: v, s: Math.max(hsl.s, 70) })}
          />
        </div>
      </div>

      <div className="inline-slider-row">
        <span className="inline-slider-lbl">نور</span>
        <div style={{ flex: 1 }}>
          <Slider
            dir="ltr"
            aria-label="روشنایی رنگ"
            min={5}
            max={96}
            step={1}
            value={hsl.l}
            onValueChange={(v) => applyHsl({ ...hsl, l: v })}
          />
        </div>
      </div>

      <div className="inline-picker-foot">
        <input
          type="text"
          className="inline-hex-input mono"
          value={hexDraft}
          maxLength={7}
          aria-label="کد رنگ هگز"
          onChange={(e) => {
            const raw = e.target.value.toUpperCase();
            setHexDraft(raw);
            if (/^#?[0-9A-F]{6}$/.test(raw)) {
              onChange(ColorMath.normalizeHex(raw));
            }
          }}
        />
        {onClose && (
          <button type="button" className="mini-pill-btn primary" onClick={onClose}>
            تایید
          </button>
        )}
      </div>
    </div>
  );
}
