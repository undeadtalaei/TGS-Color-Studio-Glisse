import { useEffect, useRef, useState } from "react";
import { Button, Combobox, Input, Modal, SegmentedControl, Sheet, Slider, Switch } from "glisse";
import {
  ColorMath,
  Concepts,
  Demos,
  LottieAST,
  nativeRenderer,
  renderStaticThumbnail,
  TgsCodec,
  Utils,
  type BatchItem,
  type ColorAdjustments,
  type ColorRule,
  type LottieJSON,
} from "../core/headless";

/* --------------------------------------------------------------------------
   1. ADVANCED FILTERS SHEET (Glisse Sheet)
   -------------------------------------------------------------------------- */
export function AdvancedFiltersSheet({
  open,
  onOpenChange,
  adjustments,
  onUpdateAdjustments,
  onResetAdjustments,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  adjustments: ColorAdjustments;
  onUpdateAdjustments: (patch: Partial<ColorAdjustments>) => void;
  onResetAdjustments: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="تنظیمات بیشتر رنگ" snapPoints={[0.62, 0.85]}>
      <div style={{ padding: "8px 18px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700 }}>
            <span>تغییر کلی رنگ‌ها</span>
            <span className="mono">{adjustments.hue}°</span>
          </div>
          <Slider
            dir="ltr"
            aria-label="تغییر کلی رنگ‌ها"
            min={-180}
            max={180}
            step={1}
            value={adjustments.hue}
            onValueChange={(v) => onUpdateAdjustments({ hue: v })}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700 }}>
            <span>پررنگی</span>
            <span className="mono">{adjustments.saturation}%</span>
          </div>
          <Slider
            dir="ltr"
            aria-label="پررنگی"
            min={-100}
            max={100}
            step={1}
            value={adjustments.saturation}
            onValueChange={(v) => onUpdateAdjustments({ saturation: v })}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700 }}>
            <span>روشنایی</span>
            <span className="mono">{adjustments.lightness}%</span>
          </div>
          <Slider
            dir="ltr"
            aria-label="روشنایی"
            min={-80}
            max={80}
            step={1}
            value={adjustments.lightness}
            onValueChange={(v) => onUpdateAdjustments({ lightness: v })}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700 }}>
            <span>تضاد رنگ</span>
            <span className="mono">{adjustments.contrast}%</span>
          </div>
          <Slider
            dir="ltr"
            aria-label="تضاد رنگ"
            min={-80}
            max={80}
            step={1}
            value={adjustments.contrast}
            onValueChange={(v) => onUpdateAdjustments({ contrast: v })}
          />
        </div>

        <div className="setting-row">
          <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", fontSize: 13, fontWeight: 700 }}>
            <span>حالت سیاه‌وسفید</span>
            <Switch
              dir="ltr"
              aria-label="حالت سیاه‌وسفید"
              checked={adjustments.grayscale}
              onCheckedChange={(c) => onUpdateAdjustments({ grayscale: c })}
            />
          </label>
        </div>

        <div className="setting-row">
          <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", fontSize: 13, fontWeight: 700 }}>
            <span>معکوس کردن رنگ‌ها</span>
            <Switch
              dir="ltr"
              aria-label="معکوس کردن رنگ‌ها"
              checked={adjustments.invert}
              onCheckedChange={(c) => onUpdateAdjustments({ invert: c })}
            />
          </label>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <Button onClick={onResetAdjustments} style={{ flex: 1 }}>
            ریست تنظیمات
          </Button>
          <Button variant="filled" onClick={() => onOpenChange(false)} style={{ flex: 1 }}>
            تایید
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

/* --------------------------------------------------------------------------
   2. DIFF-TO-TEMPLATE MODAL (Compare 2 Stickers & Extract Exact Template)
   -------------------------------------------------------------------------- */
export function DiffTemplateModal({
  open,
  onOpenChange,
  currentOriginal,
  currentFileName,
  onSaved,
  onToast,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  currentOriginal: LottieJSON | null;
  currentFileName: string;
  onSaved: (cptId: string, applyNow: boolean) => void;
  onToast: (msg: string, type?: string) => void;
}) {
  const [docA, setDocA] = useState<{ name: string; lottie: LottieJSON } | null>(null);
  const [docB, setDocB] = useState<{ name: string; lottie: LottieJSON } | null>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [mappings, setMappings] = useState<ColorRule[]>([]);
  const [tplName, setTplName] = useState("");
  const [tol, setTol] = useState("2");

  const refA = useRef<HTMLInputElement | null>(null);
  const refB = useRef<HTMLInputElement | null>(null);
  const cvA = useRef<HTMLCanvasElement | null>(null);
  const cvB = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (docA && cvA.current) renderStaticThumbnail(cvA.current, docA.lottie, 0.25);
  }, [docA, open]);

  useEffect(() => {
    if (docB && cvB.current) renderStaticThumbnail(cvB.current, docB.lottie, 0.25);
  }, [docB, open]);

  useEffect(() => {
    if (!docA || !docB) {
      setAnalysis(null);
      setMappings([]);
      return;
    }
    const res = LottieAST.compareAndExtractTemplate(docA.lottie, docB.lottie, docA.name, docB.name);
    setAnalysis(res);
    setMappings(res?.mappings || []);
    setTplName(`قالب ${Utils.stripExt(docB.name)}`);
  }, [docA, docB]);

  const handleLoadSlot = async (which: "A" | "B", file: File) => {
    try {
      const dec = await TgsCodec.decodeFile(file);
      if (which === "A") setDocA({ name: dec.name, lottie: dec.lottie });
      else setDocB({ name: dec.name, lottie: dec.lottie });
    } catch (err: any) {
      onToast(`خطا در خواندن فایل: ${err?.message || "نامعتبر"}`, "error");
    }
  };

  const handleSave = (applyNow: boolean) => {
    const active = mappings.filter((m) => m.enabled !== false);
    if (!active.length) {
      onToast("حداقل یک رنگ تغییریافته باید تیک داشته باشه", "warn");
      return;
    }
    const tolNum = Number(tol) || 2;
    const saved = Concepts.upsert({
      name: tplName.trim() || "قالب استخراج‌شده",
      group: "قالب‌های من",
      mode: "exact",
      defaultTolerance: tolNum,
      mappings: active.map((m) => ({ ...m, tolerance: tolNum, enabled: true })),
      palette: [],
    });
    onOpenChange(false);
    onSaved(saved.id, applyNow);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} style={{ width: "min(540px, calc(100vw - 24px))" }}>
      <Modal.Header>
        <Modal.Title>کپی رنگ از روی ۲ استیکر</Modal.Title>
        <Modal.Close />
      </Modal.Header>

      <Modal.Body>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {currentOriginal && (
              <Button
                size="sm"
                onClick={() => setDocA({ name: currentFileName || "current.tgs", lottie: Utils.deepClone(currentOriginal) })}
              >
                فایل فعلی = اولی
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => {
                const orig = Demos.createPrismCore();
                const recolored = LottieAST.applyRecolorPipeline(orig, {
                  rules: [
                    { id: "d1", source: "#FF4D6D", target: "#F59E0B", tolerance: 2, enabled: true },
                    { id: "d2", source: "#7B2CBF", target: "#10B981", tolerance: 2, enabled: true },
                    { id: "d3", source: "#00F5D4", target: "#FDE047", tolerance: 2, enabled: true },
                  ],
                }).workingLottie;
                setDocA({ name: "prism_original.tgs", lottie: orig });
                setDocB({ name: "prism_recolored.tgs", lottie: recolored });
              }}
            >
              تست با ۲ نمونه
            </Button>
          </div>

          <div className="diff-slots-grid">
            <div className="diff-slot-box" onClick={() => refA.current?.click()}>
              <span className="status-pill neutral">۱. استیکر اصلی</span>
              <canvas ref={cvA} width={144} height={144} className="bg-checker" />
              <span style={{ fontSize: 11, color: "var(--lg-muted)", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {docA ? docA.name : "انتخاب اولی"}
              </span>
            </div>
            <span style={{ fontSize: 18, opacity: 0.55 }}>➔</span>
            <div className="diff-slot-box" onClick={() => refB.current?.click()}>
              <span className="status-pill neutral">۲. نسخه رنگ‌شده</span>
              <canvas ref={cvB} width={144} height={144} className="bg-checker" />
              <span style={{ fontSize: 11, color: "var(--lg-muted)", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {docB ? docB.name : "انتخاب دومی"}
              </span>
            </div>
          </div>

          <input ref={refA} type="file" style={{ display: "none" }} onChange={(e) => { if (e.target.files?.[0]) handleLoadSlot("A", e.target.files[0]); e.target.value = ""; }} />
          <input ref={refB} type="file" style={{ display: "none" }} onChange={(e) => { if (e.target.files?.[0]) handleLoadSlot("B", e.target.files[0]); e.target.value = ""; }} />

          {analysis && (
            <>
              <span className={`status-pill ${mappings.length > 0 ? "ok" : "warn"}`}>
                {mappings.length > 0
                  ? `✓ ${mappings.length} تغییر رنگ پیدا شد (بقیه رنگ‌ها دست‌نخورده می‌مونن)`
                  : "تفاوت رنگی بین این دو فایل پیدا نشد"}
              </span>

              {mappings.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 170, overflowY: "auto" }}>
                  {mappings.map((m, idx) => (
                    <label
                      key={m.id || idx}
                      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 10px", borderRadius: 12, background: "rgba(128,128,128,0.08)" }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8, direction: "ltr" }}>
                        <span className="swatch-mini" style={{ background: m.source, width: 18, height: 18 }} />
                        <span className="mono" style={{ fontSize: 11 }}>{m.source}</span>
                        <span>➔</span>
                        <span className="swatch-mini" style={{ background: m.target, width: 18, height: 18 }} />
                        <span className="mono" style={{ fontSize: 11, fontWeight: 700 }}>{m.target}</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={m.enabled !== false}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setMappings((prev) => prev.map((it, i) => (i === idx ? { ...it, enabled: checked } : it)));
                        }}
                      />
                    </label>
                  ))}
                </div>
              )}

              <Input aria-label="نام قالب جدید" placeholder="اسم قالب (مثلاً قالب اردک من)" value={tplName} onValueChange={setTplName} />
              <SegmentedControl
                dir="ltr"
                aria-label="حساسیت تشخیص رنگ"
                size="sm"
                value={tol}
                onValueChange={setTol}
                items={[
                  { value: "5", label: <span className="glisse-rtl-label">سایه نزدیک</span> },
                  { value: "2", label: <span className="glisse-rtl-label">دقیق (پیشنهادی)</span> },
                  { value: "0", label: <span className="glisse-rtl-label">عین رنگ</span> },
                ]}
                style={{ width: "100%" }}
              />
            </>
          )}
        </div>
      </Modal.Body>

      <Modal.Footer>
        <Modal.Close>بستن</Modal.Close>
        <Button disabled={!mappings.some((m) => m.enabled !== false)} onClick={() => handleSave(false)}>
          ذخیره قالب
        </Button>
        {currentOriginal && (
          <Button variant="filled" disabled={!mappings.some((m) => m.enabled !== false)} onClick={() => handleSave(true)}>
            ذخیره و اعمال
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}

/* --------------------------------------------------------------------------
   3. SAVE CURRENT COLORS AS TEMPLATE MODAL
   -------------------------------------------------------------------------- */
export function SaveConceptModal({
  open,
  onOpenChange,
  rules,
  mutationDiffs,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  rules: ColorRule[];
  mutationDiffs: any[];
  onSaved: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const [group, setGroup] = useState("قالب‌های من");

  const handleSave = () => {
    const bySrc = new Map<string, ColorRule>();
    for (const r of rules) {
      if (r.enabled !== false && ColorMath.deltaEHex(r.source, r.target) > 0.5) {
        bySrc.set(ColorMath.normalizeHex(r.source), { ...r, tolerance: 2, enabled: true });
      }
    }
    if (bySrc.size === 0) {
      for (const d of mutationDiffs) {
        if (!bySrc.has(d.before) && ColorMath.deltaEHex(d.before, d.after) > 0.5) {
          bySrc.set(d.before, {
            id: Utils.uid("map"),
            source: d.before,
            target: d.after,
            tolerance: 2,
            enabled: true,
          });
        }
      }
    }
    const saved = Concepts.upsert({
      name: name.trim() || "قالب شخصی من",
      group: group.trim() || "قالب‌های من",
      mode: bySrc.size > 0 ? "exact" : "palette",
      defaultTolerance: 2,
      mappings: Array.from(bySrc.values()),
      palette: [],
    });
    setName("");
    onOpenChange(false);
    onSaved(saved.name);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Header>
        <Modal.Title>ذخیره به عنوان قالب آماده</Modal.Title>
        <Modal.Close />
      </Modal.Header>
      <Modal.Body>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Input aria-label="نام قالب" placeholder="مثلاً: اردک آبی من" value={name} onValueChange={setName} />
          <Input aria-label="نام دسته" placeholder="دسته (مثلاً: قالب‌های من)" value={group} onValueChange={setGroup} />
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Modal.Close>انصراف</Modal.Close>
        <Button variant="filled" onClick={handleSave}>
          ذخیره قالب
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

/* --------------------------------------------------------------------------
   4. MATCH REPORT MODAL ("چه رنگ‌هایی عوض شد؟")
   -------------------------------------------------------------------------- */
export function MatchReportModal({
  open,
  onOpenChange,
  originalLottie,
  activeConceptId,
  onApplyNearest,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  originalLottie: LottieJSON | null;
  activeConceptId: string | null;
  onApplyNearest: (src: string, dst: string) => void;
}) {
  const cpt = activeConceptId ? Concepts.getById(activeConceptId) : null;
  const report = open && originalLottie && cpt ? LottieAST.analyzeTemplateMatch(originalLottie, cpt, "auto") : null;

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Header>
        <Modal.Title>چه رنگ‌هایی عوض شد؟</Modal.Title>
        <Modal.Close />
      </Modal.Header>
      <Modal.Body>
        {!report ? (
          <div style={{ fontSize: 13, color: "var(--lg-muted)" }}>اول یک قالب روی استیکر اعمال کن.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span className="status-pill ok">
                پیداشده: {report.mode === "palette" ? "کل پالت" : `${report.matchedRuleCount}/${report.totalRuleCount}`}
              </span>
              <span className="status-pill neutral">تغییرات: {report.totalMatchedNodes}</span>
            </div>

            {report.mode === "palette" ? (
              <div style={{ fontSize: 12.5 }}>این تم کامل است و کل رنگ‌های استیکر را با پالت هماهنگ کرده است.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 240, overflowY: "auto" }}>
                {(report.ruleReports || []).map((r: any, idx: number) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      padding: "7px 10px",
                      borderRadius: 12,
                      background: "rgba(128,128,128,0.08)",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6, direction: "ltr" }}>
                      <span className="swatch-mini" style={{ background: r.source, width: 16, height: 16 }} />
                      <span className="mono" style={{ fontSize: 11 }}>{r.source}</span>
                      <span>➔</span>
                      <span className="swatch-mini" style={{ background: r.target, width: 16, height: 16 }} />
                      <span className="mono" style={{ fontSize: 11, fontWeight: 700 }}>{r.target}</span>
                    </div>
                    {r.status === "matched" ? (
                      <span className="status-pill ok">✓ {r.matchedCount} شکل</span>
                    ) : r.closestHex ? (
                      <Button size="sm" onClick={() => onApplyNearest(r.closestHex, r.target)}>
                        بزن روی {r.closestHex}
                      </Button>
                    ) : (
                      <span className="status-pill warn">نبود</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Modal.Close>بستن</Modal.Close>
      </Modal.Footer>
    </Modal>
  );
}

/* --------------------------------------------------------------------------
   5. BATCH BEFORE/AFTER LIVE SPLIT COMPARE MODAL
   -------------------------------------------------------------------------- */
export function BatchCompareModal({
  open,
  onOpenChange,
  item,
  onDownload,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  item: BatchItem | null;
  onDownload: () => void;
}) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef(0);
  const drawRef = useRef<(() => void) | null>(null);
  const [splitPos, setSplitPos] = useState(50);
  const splitPosRef = useRef(50);
  splitPosRef.current = splitPos;
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!open || !item || !item.outputLottie || !cvRef.current) return;
    const cv = cvRef.current;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const origCv = document.createElement("canvas");
    origCv.width = 512;
    origCv.height = 512;
    const origCtx = origCv.getContext("2d")!;

    const outCv = document.createElement("canvas");
    outCv.width = 512;
    outCv.height = 512;
    const outCtx = outCv.getContext("2d")!;

    const ip = Number(item.originalLottie.ip) || 0;
    const op = Number(item.originalLottie.op) || 60;
    const total = Math.max(1, Math.round(op - ip));
    const fps = Number(item.originalLottie.fr) || 60;
    let lastTick = performance.now();
    let rafId: number | null = null;

    const draw = () => {
      nativeRenderer.renderFrame(origCtx, item.originalLottie, ip + frameRef.current, 512, 512);
      nativeRenderer.renderFrame(outCtx, item.outputLottie!, ip + frameRef.current, 512, 512);
      const sx = Math.round(512 * (splitPosRef.current / 100));
      ctx.clearRect(0, 0, 512, 512);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, sx, 512);
      ctx.clip();
      ctx.drawImage(origCv, 0, 0);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, 0, 512 - sx, 512);
      ctx.clip();
      ctx.drawImage(outCv, 0, 0);
      ctx.restore();
    };

    draw();
    if (!playing || total <= 1) return;

    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - lastTick) / 1000);
      lastTick = now;
      frameRef.current = (frameRef.current + dt * fps) % total;
      draw();
      rafId = requestAnimationFrame(tick);
    };
    drawRef.current = draw;
    rafId = requestAnimationFrame(tick);

    return () => {
      drawRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [open, item, playing]);

  useEffect(() => {
    if (!playing && drawRef.current) drawRef.current();
  }, [splitPos, playing]);

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Header>
        <Modal.Title>{item ? `${item.name}.tgs` : "مقایسه قبل و بعد"}</Modal.Title>
        <Modal.Close />
      </Modal.Header>
      <Modal.Body>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ position: "relative", width: "100%", aspectRatio: "1/1", borderRadius: 18, overflow: "hidden" }} className="bg-checker">
            <canvas ref={cvRef} width={512} height={512} style={{ width: "100%", height: "100%", display: "block" }} />
            <div className="stage-split-line" style={{ left: `${splitPos}%` }} />
          </div>
          <Slider dir="ltr" aria-label="خط مقایسه قبل و بعد" min={5} max={95} step={1} value={splitPos} onValueChange={setSplitPos} />
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button onClick={() => setPlaying((p) => !p)}>{playing ? "توقف" : "پخش"}</Button>
        <Button variant="filled" onClick={onDownload}>دانلود .tgs</Button>
      </Modal.Footer>
    </Modal>
  );
}

/* --------------------------------------------------------------------------
   6. .TGSBUNDLE & TELEGRAM SHARE CODE MODAL
   -------------------------------------------------------------------------- */
export function BundleShareModal({
  open,
  onOpenChange,
  conceptsVersion,
  onImported,
  onToast,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  conceptsVersion: number;
  onImported: () => void;
  onToast: (msg: string, type?: string) => void;
}) {
  const [tab, setTab] = useState<"export" | "import">("export");
  const [groupKey, setGroupKey] = useState("🦆 اردک (Utya Duck)");
  const [codeOut, setCodeOut] = useState("");
  const [codeIn, setCodeIn] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const all = Concepts.getAll();
  const customCount = all.filter((c) => !String(c.id || "").startsWith("cpt_builtin_")).length;
  const groups = Concepts.getGroups();

  const items = [
    { value: "__CUSTOM__", label: `همه قالب‌های شخصی من (${customCount})` },
    ...groups.map((g) => ({
      value: g,
      label: `دسته: ${g} (${all.filter((c) => (c.group || "").trim() === g).length})`,
    })),
  ];

  useEffect(() => {
    if (open) setCodeOut("");
  }, [open, conceptsVersion]);

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Header>
        <Modal.Title>اشتراک‌گذاری و دریافت بسته قالب</Modal.Title>
        <Modal.Close />
      </Modal.Header>
      <Modal.Body>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <SegmentedControl
            dir="ltr"
            aria-label="حالت بسته قالب"
            value={tab}
            onValueChange={(v) => setTab(v as "export" | "import")}
            items={[
              { value: "export", label: "ارسال بسته قالب" },
              { value: "import", label: "دریافت از دوستت" },
            ]}
            style={{ width: "100%" }}
          />

          {tab === "export" ? (
            <>
              <Combobox
                aria-label="انتخاب دسته برای ارسال"
                placeholder="انتخاب دسته..."
                value={groupKey}
                onValueChange={(v) => {
                  if (v) setGroupKey(v);
                }}
                items={items}
                empty="دسته‌ای پیدا نشد"
                style={{ width: "100%" }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <Button
                  onClick={() => {
                    const n = Concepts.exportBundleFile(groupKey);
                    if (n > 0) onToast(`بسته شامل ${n} قالب دانلود شد ✓`, "success");
                    else onToast("قالبی توی این دسته نیست", "warn");
                  }}
                >
                  دانلود .tgsbundle
                </Button>
                <Button
                  variant="filled"
                  onClick={() => {
                    const res = Concepts.encodeBundleShareCode(groupKey);
                    if (!res || !res.count) {
                      onToast("قالبی توی این دسته نیست", "warn");
                      return;
                    }
                    setCodeOut(res.code);
                    navigator.clipboard?.writeText(res.code).catch(() => {});
                    onToast(`کد اشتراک ${res.count} قالب کپی شد ✓`, "success");
                  }}
                >
                  کپی کد برای تلگرام
                </Button>
              </div>
              {codeOut && <textarea className="code-textarea" readOnly value={codeOut} />}
            </>
          ) : (
            <>
              <textarea
                className="code-textarea"
                placeholder="TGSBUNDLE:v1:..."
                value={codeIn}
                onChange={(e) => setCodeIn(e.target.value)}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <Button
                  variant="filled"
                  onClick={() => {
                    try {
                      const n = Concepts.importBundleShareCode(codeIn);
                      setCodeIn("");
                      onImported();
                      onOpenChange(false);
                      onToast(`ایول! ${n} قالب جدید اضافه شد ✓`, "success");
                    } catch (err: any) {
                      onToast(`کد معتبر نیست: ${err?.message || ""}`, "error");
                    }
                  }}
                >
                  افزودن از کد
                </Button>
                <Button onClick={() => fileRef.current?.click()}>انتخاب فایل بسته</Button>
              </div>
              <input
                ref={fileRef}
                type="file"
                
                style={{ display: "none" }}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    const n = await Concepts.importFromFile(f);
                    onImported();
                    onOpenChange(false);
                    onToast(`${n} قالب از فایل اضافه شد ✓`, "success");
                  } catch (err: any) {
                    onToast(`خطا در فایل: ${err?.message || ""}`, "error");
                  }
                }}
              />
            </>
          )}
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Modal.Close>بستن</Modal.Close>
      </Modal.Footer>
    </Modal>
  );
}
