import { useEffect, useRef, useState } from "react";
import { Button, Slider } from "glisse";
import { InlineColorPicker } from "./InlineColorPicker";
import { ColorMath, nativeRenderer, type ColorCluster, type LottieJSON } from "../core/headless";
import { PauseIcon, PlayIcon, ResetIcon, SplitIcon, UndoIcon, UploadIcon } from "./Icons";

export type StageBg = "bg-checker" | "bg-light" | "bg-tg-dark" | "bg-amoled";

interface StudioCanvasProps {
  isActive: boolean;
  originalLottie: LottieJSON | null;
  workingLottie: LottieJSON | null;
  colorClusters: ColorCluster[];
  hasChanges: boolean;
  canUndo: boolean;
  isHeavy: boolean;
  estimatedBytesLabel: string;
  onOpenFile: () => void;
  onLoadDemo: () => void;
  onUndo: () => void;
  onResetAll: () => void;
  onLightenNow: () => void;
  onApplyColorRule: (srcHex: string, dstHex: string, tol: number) => void;
}

export function StudioCanvas({
  isActive,
  originalLottie,
  workingLottie,
  colorClusters,
  hasChanges,
  canUndo,
  isHeavy,
  estimatedBytesLabel,
  onOpenFile,
  onLoadDemo,
  onUndo,
  onResetAll,
  onLightenNow,
  onApplyColorRule,
}: StudioCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const origOffRef = useRef<HTMLCanvasElement | null>(null);
  const workOffRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef(0);

  const [playing, setPlaying] = useState(true);
  const [splitOn, setSplitOn] = useState(false);
  const [splitPos, setSplitPos] = useState(0.5);
  const splitOnRef = useRef(false);
  const splitPosRef = useRef(0.5);
  splitOnRef.current = splitOn;
  splitPosRef.current = splitPos;
  const [stageBg, setStageBg] = useState<StageBg>("bg-checker");
  const [zoom, setZoom] = useState(1);
  const [frameUI, setFrameUI] = useState(0);

  const [picked, setPicked] = useState<{ srcHex: string; targetHex: string; tol: number } | null>(null);

  const totalFrames = workingLottie
    ? Math.max(1, Math.round((Number(workingLottie.op) || 60) - (Number(workingLottie.ip) || 0)))
    : 1;
  const fps = workingLottie ? Number(workingLottie.fr) || 60 : 60;

  // Reset split/zoom/picked cleanly when loading a new sticker
  useEffect(() => {
    frameRef.current = 0;
    setFrameUI(0);
    setSplitOn(false);
    setZoom(1);
    setPicked(null);
    setPlaying(true);
  }, [originalLottie]);

  // Draw helper
  const drawFrame = (fRel: number) => {
    const cv = canvasRef.current;
    if (!cv || !workingLottie) return;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    if (!origOffRef.current) {
      origOffRef.current = document.createElement("canvas");
      origOffRef.current.width = 512;
      origOffRef.current.height = 512;
    }
    if (!workOffRef.current) {
      workOffRef.current = document.createElement("canvas");
      workOffRef.current.width = 512;
      workOffRef.current.height = 512;
    }

    const ip = Number(workingLottie.ip) || 0;
    const absF = ip + fRel;
    const workCtx = workOffRef.current.getContext("2d");
    if (!workCtx) return;

    nativeRenderer.renderFrame(workCtx, workingLottie, absF, 512, 512);
    ctx.clearRect(0, 0, 512, 512);

    if (splitOnRef.current && originalLottie) {
      const origCtx = origOffRef.current.getContext("2d");
      if (origCtx) {
        nativeRenderer.renderFrame(origCtx, originalLottie, absF, 512, 512);
        const sx = Math.round(512 * Math.max(0.04, Math.min(0.96, splitPosRef.current)));
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, sx, 512);
        ctx.clip();
        ctx.drawImage(origOffRef.current, 0, 0);
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, 0, 512 - sx, 512);
        ctx.clip();
        ctx.drawImage(workOffRef.current, 0, 0);
        ctx.restore();
        return;
      }
    }

    ctx.drawImage(workOffRef.current, 0, 0);
  };

  // Demand-driven rAF loop (0% idle CPU when paused or empty!)
  useEffect(() => {
    if (!workingLottie) return;
    drawFrame(frameRef.current);

    if (!isActive || !playing || totalFrames <= 1) return;

    lastTickRef.current = 0;
    const tick = (now: number) => {
      if (document.hidden) {
        lastTickRef.current = 0;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      if (lastTickRef.current === 0) lastTickRef.current = now;
      const dt = Math.min(0.06, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;
      frameRef.current = (frameRef.current + dt * fps) % totalFrames;
      drawFrame(frameRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [isActive, workingLottie, originalLottie, playing, totalFrames, fps]);

  // Instant redraw when dragging split bar while paused (without restarting rAF!)
  useEffect(() => {
    if (workingLottie && !playing) {
      drawFrame(frameRef.current);
    }
  }, [splitOn, splitPos, workingLottie, playing]);

  // Tap on sticker canvas -> Eyedropper picks exact underlying AST cluster color!
  const handleStageTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!originalLottie || !workingLottie || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = Math.max(0, Math.min(511, Math.floor(((e.clientX - rect.left) / rect.width) * 512)));
    const y = Math.max(0, Math.min(511, Math.floor(((e.clientY - rect.top) / rect.height) * 512)));

    // Render original frame to sample true source color
    if (!origOffRef.current) {
      origOffRef.current = document.createElement("canvas");
      origOffRef.current.width = 512;
      origOffRef.current.height = 512;
    }
    const octx = origOffRef.current.getContext("2d", { willReadFrequently: true });
    if (!octx) return;
    const ip = Number(originalLottie.ip) || 0;
    nativeRenderer.renderFrame(octx, originalLottie, ip + frameRef.current, 512, 512);
    const px = octx.getImageData(x, y, 1, 1).data;
    if (px[3] < 24) return;

    const sampledHex = ColorMath.rgbToHex(px[0], px[1], px[2]);
    let bestHex = sampledHex;
    let bestDe = Infinity;
    for (const cl of colorClusters) {
      const de = ColorMath.deltaEHex(sampledHex, cl.hex);
      if (de < bestDe) {
        bestDe = de;
        bestHex = cl.hex;
      }
    }
    setPicked({ srcHex: bestHex, targetHex: bestHex, tol: 5 });
  };

  const handleSplitDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const vp = e.currentTarget.parentElement?.parentElement;
    if (!vp) return;
    e.stopPropagation();
    const target = e.currentTarget;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const update = (clientX: number) => {
      const rect = vp.getBoundingClientRect();
      if (rect.width > 0) {
        setSplitPos(Math.max(0.05, Math.min(0.95, (clientX - rect.left) / rect.width)));
      }
    };
    const onMove = (ev: PointerEvent) => update(ev.clientX);
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div className="surface-card">
      <div className="glass-card-inner">
        {workingLottie && !hasChanges && (
          <div style={{ fontSize: 12, color: "var(--lg-muted)", textAlign: "center" }}>
            روی هر رنگی از استیکر لمس کن تا مستقیم عوضش کنی ✨
          </div>
        )}

        <div className={`stage-viewport ${stageBg}`}>
          <canvas
            ref={canvasRef}
            width={512}
            height={512}
            className="stage-canvas"
            style={{ transform: `scale(${zoom})` }}
            onClick={handleStageTap}
          />

          {workingLottie && zoom !== 1 && (
            <div className="stage-zoom-float">
              <Button size="sm" onClick={() => setZoom(1)}>
                {Math.round(zoom * 100)}% ↺
              </Button>
            </div>
          )}

          {workingLottie && splitOn && (
            <>
              <div className="stage-split-badges">
                <span className="status-pill neutral" style={{ background: "rgba(12,16,22,0.72)", color: "#fff" }}>
                  قبل
                </span>
                <span className="status-pill neutral" style={{ background: "rgba(12,16,22,0.72)", color: "#fff" }}>
                  بعد
                </span>
              </div>
              <div className="stage-split-line" style={{ left: `${splitPos * 100}%` }}>
                <div className="stage-split-knob" onPointerDown={handleSplitDrag} title="بکش برای مقایسه قبل و بعد">
                  ⇄
                </div>
              </div>
            </>
          )}

          {!workingLottie && (
            <div className="stage-empty">
              <div
                style={{
                  borderRadius: 999,
                  width: 58,
                  height: 58,
                  display: "grid",
                  placeItems: "center",
                  background: "var(--lg-surface)",
                  border: "1px solid var(--lg-surface-edge)",
                }}
              >
                <div style={{ width: 26, height: 26 }}>
                  <UploadIcon />
                </div>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>استیکرت رو بیار، رنگش رو عوض کن</div>
              <div style={{ fontSize: 12.5, color: "var(--lg-muted)", maxWidth: 260 }}>
                با شیشه واقعی Glisse — فایل <span className="mono">.tgs</span> انتخاب کن یا با نمونه تست کن.
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginTop: 4 }}>
                <Button variant="filled" size="lg" icon={<UploadIcon />} onClick={onOpenFile}>
                  انتخاب استیکر
                </Button>
                <Button size="lg" onClick={onLoadDemo}>
                  تست با استیکر نمونه
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* 1-Tap Lighten Banner if > 64KB */}
        {workingLottie && isHeavy && (
          <div className="surface-card compact tint-warn">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>
                حجمش ({estimatedBytesLabel}) برای تلگرام یکم زیاده
              </span>
              <Button variant="filled" size="sm" onClick={onLightenNow}>
                سبکش کن برای تلگرام
              </Button>
            </div>
          </div>
        )}

        {/* In-Place Eyedropper Color Picker (NO native Android popup!) */}
        {workingLottie && picked && (
          <div className="surface-card compact">
            <div className="eyedropper-pill">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="swatch-mini" style={{ background: picked.srcHex, width: 22, height: 22 }} />
                <span style={{ opacity: 0.55 }}>➔</span>
                <span className="swatch-mini" style={{ background: picked.targetHex, width: 22, height: 22 }} />
                <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                  {picked.targetHex}
                </span>
              </div>
              <button type="button" className="mini-pill-btn" onClick={() => setPicked(null)}>
                بستن
              </button>
            </div>
            <InlineColorPicker
              value={picked.targetHex}
              onChange={(next) => {
                setPicked((p) => (p ? { ...p, targetHex: next } : null));
                onApplyColorRule(picked.srcHex, next, picked.tol);
              }}
              onClose={() => setPicked(null)}
            />
          </div>
        )}

        {/* Stage Control Bar */}
        {workingLottie && (
          <>
            <div className="stage-controls-row">
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <Button
                  size="sm"
                  icon={playing ? <PauseIcon /> : <PlayIcon />}
                  aria-label={playing ? "توقف پخش" : "پخش انیمیشن"}
                  onClick={() => setPlaying((p) => !p)}
                />
                <Button
                  size="sm"
                  variant={splitOn ? "filled" : "glass"}
                  icon={<SplitIcon />}
                  onClick={() => setSplitOn((s) => !s)}
                >
                  قبل / بعد
                </Button>
                <Button size="sm" icon={<UndoIcon />} disabled={!canUndo} onClick={onUndo}>
                  برگشت
                </Button>
                {hasChanges && (
                  <Button size="sm" icon={<ResetIcon />} onClick={onResetAll}>
                    اولیه
                  </Button>
                )}
              </div>

              <div className="stage-bg-dots" aria-label="پس‌زمینه پیش‌نمایش">
                {(
                  [
                    ["bg-checker", "شفاف", undefined],
                    ["bg-light", "سفید", "#ffffff"],
                    ["bg-tg-dark", "شب تلگرام", "#0e1621"],
                    ["bg-amoled", "مشکی", "#000000"],
                  ] as const
                ).map(([key, label, col]) => (
                  <button
                    key={key}
                    type="button"
                    className={`bg-dot-btn ${key === "bg-checker" ? "bg-checker" : ""} ${stageBg === key ? "active" : ""}`}
                    style={col ? { background: col } : undefined}
                    title={label}
                    aria-label={label}
                    onClick={() => setStageBg(key)}
                  />
                ))}
              </div>
            </div>

            {totalFrames > 1 && (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 11, color: "var(--lg-muted)", whiteSpace: "nowrap" }}>فریم</span>
                <Slider
                  dir="ltr"
                  aria-label="فریم انیمیشن"
                  min={0}
                  max={Math.max(1, totalFrames - 1)}
                  step={1}
                  value={frameUI}
                  onValueChange={(v) => {
                    setPlaying(false);
                    frameRef.current = v;
                    setFrameUI(v);
                    drawFrame(v);
                  }}
                  style={{ flex: 1 }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
