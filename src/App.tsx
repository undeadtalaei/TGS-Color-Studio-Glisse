import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Glass, ScrollArea, TabBar, Toolbar, ToolbarTitle } from "glisse";
import {
  Batch,
  ColorMath,
  Concepts,
  defaultAdjustments,
  Demos,
  LottieAST,
  nativeRenderer,
  setToastHandler,
  Store,
  TgsCodec,
  Utils,
  type BatchItem,
  type ColorAdjustments,
  type ColorCluster,
  type ColorRule,
  type DetectedPack,
  type LottieJSON,
} from "./core/headless";
import { BatchView } from "./components/BatchView";
import { BatchIcon, DownloadIcon, MoreIcon, StudioIcon, SunMoonIcon, UploadIcon } from "./components/Icons";
import { MoreView } from "./components/MoreView";
import { PackGridModal } from "./components/PackGridModal";
import { StudioCanvas } from "./components/StudioCanvas";
import {
  AdvancedFiltersSheet,
  BatchCompareModal,
  BundleShareModal,
  DiffTemplateModal,
  MatchReportModal,
  SaveConceptModal,
} from "./components/StudioOverlays";
import { StudioPanels } from "./components/StudioPanels";

type ActiveTab = "studio" | "batch" | "more";
interface ToastItem {
  id: string;
  msg: string;
  type: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("studio");
  const [studioTab, setStudioTab] = useState<"palette" | "concepts">("palette");
  const [darkTheme, setDarkTheme] = useState<boolean>(() => {
    try {
      return localStorage.getItem("tgs_glisse_theme") === "dark";
    } catch {
      return false;
    }
  });

  // Document & Recolor Pipeline State
  const [fileName, setFileName] = useState("");
  const [originalLottie, setOriginalLottie] = useState<LottieJSON | null>(null);
  const [workingLottie, setWorkingLottie] = useState<LottieJSON | null>(null);
  const [colorClusters, setColorClusters] = useState<ColorCluster[]>([]);
  const [mutationDiffs, setMutationDiffs] = useState<any[]>([]);
  const [rules, setRules] = useState<ColorRule[]>([]);
  const [activePaletteRemap, setActivePaletteRemap] = useState<string[] | null>(null);
  const [lockedColors, setLockedColors] = useState<string[]>([]);
  const [adjustments, setAdjustments] = useState<ColorAdjustments>(defaultAdjustments());
  const [activeConceptId, setActiveConceptId] = useState<string | null>(null);
  const [detectedPack, setDetectedPack] = useState<DetectedPack | null>(null);
  const [estimatedBytes, setEstimatedBytes] = useState(0);

  // Undo History Stack (clean immutable snapshots)
  const [history, setHistory] = useState<
    Array<{
      rules: ColorRule[];
      palette: string[] | null;
      locked: string[];
      adj: ColorAdjustments;
      cptId: string | null;
    }>
  >([]);

  // Batch & Concepts Sync Counters
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [conceptsVersion, setConceptsVersion] = useState(0);

  // Modals & Sheets
  const [packGridOpen, setPackGridOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [diffOpen, setDiffOpen] = useState(false);
  const [saveCptOpen, setSaveCptOpen] = useState(false);
  const [matchReportOpen, setMatchReportOpen] = useState(false);
  const [bundleOpen, setBundleOpen] = useState(false);
  const [compareItemId, setCompareItemId] = useState<string | null>(null);

  // Toast Stack (max 2)
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wallpaperRef = useRef<HTMLCanvasElement | null>(null);
  const lastRuleSnapRef = useRef<{ src: string; ts: number }>({ src: "", ts: 0 });

  const pushToast = useCallback((msg: string, type = "info", duration = 2600) => {
    const id = Utils.uid("toast");
    setToasts((prev) => [...prev.slice(-1), { id, msg, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  useEffect(() => {
    setToastHandler(pushToast);
  }, [pushToast]);

  // Apply light/dark theme to <html> so Glisse switches its --lg-* tokens natively!
  useEffect(() => {
    const mode = darkTheme ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", mode);
    const meta = document.getElementById("metaThemeColor");
    if (meta) meta.setAttribute("content", darkTheme ? "#0b0e14" : "#eef2f8");
    try {
      localStorage.setItem("tgs_glisse_theme", mode);
    } catch {
      // ignore
    }
  }, [darkTheme]);

  // Paint real pixels onto <canvas data-glisse-backdrop=""> so Glisse refracts actual live sticker hues!
  useEffect(() => {
    const cv = wallpaperRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const w = cv.width;
    const h = cv.height;
    ctx.fillStyle = darkTheme ? "#0b0e14" : "#eef2f8";
    ctx.fillRect(0, 0, w, h);

    const defaults = darkTheme
      ? ["#0ea5e9", "#8b5cf6", "#84cc16"]
      : ["#38bdf8", "#a78bfa", "#b8dc46"];
    const hexes = colorClusters.length
      ? colorClusters.slice(0, 3).map((c, idx) => {
          const first = c.nodes[0];
          const diff = first ? mutationDiffs.find((d) => d.path === first.path) : null;
          return diff ? diff.after : c.hex || defaults[idx];
        })
      : defaults;
    while (hexes.length < 3) hexes.push(defaults[hexes.length]);

    const orbs: Array<[number, number, number, string]> = [
      [w * 0.16, h * 0.14, Math.max(w, h) * 0.56, hexes[0]],
      [w * 0.85, h * 0.22, Math.max(w, h) * 0.52, hexes[1]],
      [w * 0.50, h * 0.88, Math.max(w, h) * 0.58, hexes[2]],
    ];
    const alpha = darkTheme ? 0.34 : 0.42;
    for (const [cx, cy, rad, hex] of orbs) {
      const { r, g, b } = ColorMath.hexToRgb(hex);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }, [colorClusters, mutationDiffs, darkTheme]);

  // Keep headless Store synced so BatchEngine "__STUDIO_CURRENT__" & Bundles read live state!
  useEffect(() => {
    Store.state.rules = rules;
    Store.state.activePaletteRemap = activePaletteRemap;
    Store.state.lockedColors = lockedColors;
    Store.state.adjustments = adjustments;
    Store.state.originalLottie = originalLottie;
    Store.state.workingLottie = workingLottie;
  }, [rules, activePaletteRemap, lockedColors, adjustments, originalLottie, workingLottie]);

  // Recompute workingLottie whenever pipeline inputs change
  useEffect(() => {
    if (!originalLottie) {
      setWorkingLottie(null);
      setMutationDiffs([]);
      setEstimatedBytes(0);
      return;
    }
    const { workingLottie: nextWork, diffs } = LottieAST.applyRecolorPipeline(originalLottie, {
      rules,
      paletteRemap: activePaletteRemap,
      lockedColors,
      adjustments,
    });
    setWorkingLottie(nextWork);
    setMutationDiffs(diffs);

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const bytes = await TgsCodec.estimateTgsSize(nextWork, true);
        if (!cancelled) setEstimatedBytes(bytes);
      } catch {
        // ignore
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [originalLottie, rules, activePaletteRemap, lockedColors, adjustments]);

  const snapshotHistory = useCallback(() => {
    setHistory((prev) => [
      ...prev.slice(-24),
      {
        rules: Utils.deepClone(rules),
        palette: activePaletteRemap ? [...activePaletteRemap] : null,
        locked: [...lockedColors],
        adj: { ...adjustments },
        cptId: activeConceptId,
      },
    ]);
  }, [rules, activePaletteRemap, lockedColors, adjustments, activeConceptId]);

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (!prev.length) return prev;
      const last = prev[prev.length - 1];
      setRules(last.rules);
      setActivePaletteRemap(last.palette);
      setLockedColors(last.locked);
      setAdjustments(last.adj);
      setActiveConceptId(last.cptId);
      return prev.slice(0, -1);
    });
    pushToast("برگشت انجام شد", "info", 1400);
  }, [pushToast]);

  const loadDocument = useCallback(
    (name: string, lottie: LottieJSON) => {
      const clean = Utils.deepClone(lottie);
      const scan = LottieAST.scanLottie(clean);
      const clusters = LottieAST.clusterColors(scan.colorNodes, 3);
      const prof = LottieAST.detectStickerProfile(clean, scan.colorNodes, scan.layerTree);

      setFileName(name);
      setOriginalLottie(clean);
      setColorClusters(clusters);
      setDetectedPack(prof);
      setRules([]);
      setActivePaletteRemap(null);
      setLockedColors([]);
      setAdjustments(defaultAdjustments());
      setActiveConceptId(null);
      setHistory([]);
      setActiveTab("studio");
      pushToast(`باز شد: ${name}`, "success");
    },
    [pushToast]
  );

  const handleFilePicked = useCallback(
    async (file: File) => {
      try {
        const dec = await TgsCodec.decodeFile(file);
        loadDocument(dec.name, dec.lottie);
      } catch (err: any) {
        pushToast(`خطا در خواندن فایل: ${err?.message || "فایل نامعتبر"}`, "error", 3600);
      }
    },
    [loadDocument, pushToast]
  );

  const handleApplyColorRule = useCallback(
    (srcHex: string, dstHex: string, tol = 4) => {
      const src = ColorMath.normalizeHex(srcHex);
      const dst = ColorMath.normalizeHex(dstHex);
      const now = Date.now();
      if (lastRuleSnapRef.current.src !== src || now - lastRuleSnapRef.current.ts > 700) {
        snapshotHistory();
        lastRuleSnapRef.current = { src, ts: now };
      } else {
        lastRuleSnapRef.current.ts = now;
      }
      setRules((prev) => {
        const idx = prev.findIndex((r) => ColorMath.normalizeHex(r.source) === src);
        if (idx >= 0) {
          return prev.map((r, i) => (i === idx ? { ...r, target: dst, tolerance: tol, enabled: true } : r));
        }
        return [...prev, { id: Utils.uid("rule"), source: src, target: dst, tolerance: tol, enabled: true }];
      });
    },
    [snapshotHistory]
  );

  const handleResetColor = useCallback(
    (srcHex: string) => {
      snapshotHistory();
      setRules((prev) => prev.filter((r) => ColorMath.deltaEHex(r.source, srcHex) > 4.5));
    },
    [snapshotHistory]
  );

  const handleResetAll = useCallback(() => {
    snapshotHistory();
    setRules([]);
    setActivePaletteRemap(null);
    setLockedColors([]);
    setAdjustments(defaultAdjustments());
    setActiveConceptId(null);
    pushToast("رنگ‌ها به حالت اول برگشت", "info", 1600);
  }, [snapshotHistory, pushToast]);

  const handleToggleLockColor = useCallback(
    (hex: string) => {
      const norm = ColorMath.normalizeHex(hex);
      snapshotHistory();
      setLockedColors((prev) => {
        const exists = prev.some((lh) => ColorMath.deltaEHex(lh, norm) <= 2.2);
        if (exists) {
          pushToast(`قفل رنگ ${norm} باز شد`, "info", 1400);
          return prev.filter((lh) => ColorMath.deltaEHex(lh, norm) > 2.2);
        }
        pushToast(`رنگ ${norm} قفل شد — با هیچ قالبی عوض نمی‌شه 🔒`, "success", 1800);
        return [...prev, norm];
      });
    },
    [snapshotHistory, pushToast]
  );

  const handleToggleSmartLock = useCallback(() => {
    if (!originalLottie) return;
    snapshotHistory();
    if (lockedColors.length > 0) {
      setLockedColors([]);
      pushToast("قفل همه رنگ‌ها باز شد 🔓", "info", 1500);
      return;
    }
    const targets = detectedPack?.protectedColors || [];
    if (targets.length > 0) {
      setLockedColors([...targets]);
      pushToast(
        detectedPack?.id === "utya_duck"
          ? `چشم‌ها و نوک اردک (${targets.length} رنگ) قفل شدن 🔒`
          : `${targets.length} رنگ کلیدی قفل شدن 🔒`,
        "success",
        2200
      );
    }
  }, [originalLottie, lockedColors.length, detectedPack, snapshotHistory, pushToast]);

  const handleApplyConcept = useCallback(
    (cptId: string) => {
      const cpt = Concepts.getById(cptId);
      if (!cpt) return;

      // Auto-load demo if empty (except for Utya Duck where user wants their own duck)
      if (!originalLottie) {
        if (cpt.previewType === "utya_duck") {
          pushToast("اول فایل اردک زردت رو انتخاب کن تا این رنگ روش بشینه 🦆", "info", 2800);
          fileInputRef.current?.click();
          return;
        }
        const demo = Demos.loadByKey("prism");
        if (demo) loadDocument(demo.name, demo.lottie);
      }

      snapshotHistory();
      const mode = cpt.mode || (cpt.mappings?.length ? "exact" : "palette");
      if (mode === "exact") {
        setRules(Utils.deepClone(cpt.mappings || []));
        setActivePaletteRemap(null);
      } else if (mode === "palette") {
        setRules([]);
        setActivePaletteRemap(cpt.palette?.length ? [...cpt.palette] : (cpt.mappings || []).map((m) => m.target));
      } else {
        setRules(Utils.deepClone(cpt.mappings || []));
        setActivePaletteRemap(cpt.palette?.length ? [...cpt.palette] : null);
      }
      setAdjustments(Utils.deepClone(cpt.adjustments || defaultAdjustments()));
      setActiveConceptId(cpt.id);
      pushToast(`قالب «${cpt.name}» اعمال شد ✓`, "success", 1800);
    },
    [originalLottie, loadDocument, snapshotHistory, pushToast]
  );

  const handleRandomHarmony = useCallback(() => {
    const palettes = Concepts.getAll().filter((c) => c.mode === "palette");
    if (!palettes.length) return;
    const pick = palettes[Math.floor(Math.random() * palettes.length)];
    handleApplyConcept(pick.id);
  }, [handleApplyConcept]);

  const handleExportTgs = useCallback(
    async (customName?: string) => {
      if (!workingLottie) return;
      try {
        const bytes = await TgsCodec.encodeToTgsBytes(workingLottie, { optimize: true });
        const base = customName?.trim() || `${Utils.stripExt(fileName || "sticker")}_recolored`;
        const fname = Utils.sanitizeTgsName(base);
        // application/octet-stream prevents Android/iOS from ever appending .gz!
        Utils.downloadBlob(new Blob([bytes as BlobPart], { type: "application/octet-stream" }), fname);
        pushToast(`دانلود شد: ${fname} (${Utils.formatBytes(bytes.byteLength)})`, "success");
      } catch (err: any) {
        pushToast(`خطا در خروجی: ${err?.message || ""}`, "error");
      }
    },
    [workingLottie, fileName, pushToast]
  );

  const handleExportPng = useCallback(
    (customName?: string) => {
      if (!workingLottie) return;
      const cv = document.createElement("canvas");
      cv.width = 512;
      cv.height = 512;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      nativeRenderer.renderFrame(ctx, workingLottie, Number(workingLottie.ip) || 0, 512, 512);
      cv.toBlob((blob) => {
        if (!blob) return;
        const base = customName?.trim() || Utils.stripExt(fileName || "sticker");
        Utils.downloadBlob(blob, `${base}.png`);
        pushToast("عکس PNG ذخیره شد ✓", "success");
      }, "image/png");
    },
    [workingLottie, fileName, pushToast]
  );

  const handleExportJson = useCallback(
    (customName?: string) => {
      if (!workingLottie) return;
      const base = customName?.trim() || Utils.stripExt(fileName || "sticker");
      Utils.downloadBlob(new Blob([JSON.stringify(workingLottie, null, 2)], { type: "application/json" }), `${base}.json`);
      pushToast("فایل JSON دانلود شد ✓", "success");
    },
    [workingLottie, fileName, pushToast]
  );

  const handleLightenNow = useCallback(async () => {
    if (!workingLottie) return;
    const fit = await LottieAST.autoFitTelegram64KB(workingLottie);
    setWorkingLottie(fit.lottie);
    setEstimatedBytes(fit.bytes);
    pushToast(
      fit.fits64KB
        ? `سبک شد (${fit.level}): ${Utils.formatBytes(fit.bytes)} — آماده تلگرام ✓`
        : `حداکثر فشرده‌سازی انجام شد: ${Utils.formatBytes(fit.bytes)}`,
      fit.fits64KB ? "success" : "warn"
    );
  }, [workingLottie, pushToast]);

  const refreshBatch = useCallback(() => {
    setBatchItems([...(Store.state.batchItems || [])]);
  }, []);

  const refreshConcepts = useCallback(() => {
    setConceptsVersion((v) => v + 1);
  }, []);

  const hasChanges = mutationDiffs.length > 0;
  const compareItem = useMemo(
    () => batchItems.find((b) => b.id === compareItemId) || null,
    [batchItems, compareItemId]
  );

  const headerSubtitle = originalLottie
    ? `${colorClusters.length} رنگ • ${Utils.formatBytes(estimatedBytes)} (${estimatedBytes <= 64 * 1024 ? "آماده تلگرام" : "یکم سنگین"})`
    : "استودیو رنگ استیکر تلگرام • ۱۰۰٪ Glisse";

  return (
    <>
      {/* Real Pixel Canvas marked with data-glisse-backdrop="" for authentic optical rim refraction in all browsers */}
      <canvas ref={wallpaperRef} width={640} height={640} className="app-wallpaper" data-glisse-backdrop="" aria-hidden="true" />

      <div className="app-frame">
        {/* Top Floating Glisse Toolbar */}
        <div className="top-bar-slot">
          <div className="top-bar-inner">
            <Toolbar
              aria-label="نوار ابزار TGS Color Studio"
              items={[
                <ToolbarTitle
                  key="title"
                  title={originalLottie ? Utils.stripExt(fileName) : "TGS Color Studio"}
                  subtitle={headerSubtitle}
                />,
                "spacer",
                [
                  {
                    label: darkTheme ? "حالت روز" : "حالت شب",
                    icon: <SunMoonIcon dark={darkTheme} />,
                    onSelect: () => setDarkTheme((d) => !d),
                  },
                  {
                    label: "باز کردن فایل",
                    icon: <UploadIcon />,
                    onSelect: () => fileInputRef.current?.click(),
                  },
                  ...(workingLottie
                    ? [
                        {
                          label: "دانلود استیکر",
                          icon: <DownloadIcon />,
                          onSelect: () => handleExportTgs(),
                        },
                      ]
                    : []),
                ],
              ]}
            />
          </div>
        </div>

        {/* Glisse ScrollArea: blurs scrolling content gracefully under Top Toolbar & Bottom TabBar */}
        <ScrollArea className="app-scroll-area" bar={72} foot={88}>
          <div className="page-container">
            {activeTab === "studio" && (
              <div className="studio-grid">
                <div className="studio-stage-sticky">
                  <StudioCanvas
                    originalLottie={originalLottie}
                    workingLottie={workingLottie}
                    colorClusters={colorClusters}
                    hasChanges={hasChanges}
                    canUndo={history.length > 0}
                    isHeavy={estimatedBytes > 64 * 1024}
                    estimatedBytesLabel={Utils.formatBytes(estimatedBytes)}
                    onOpenFile={() => fileInputRef.current?.click()}
                    onLoadDemo={() => {
                      const d = Demos.loadByKey("prism");
                      if (d) loadDocument(d.name, d.lottie);
                    }}
                    onUndo={handleUndo}
                    onResetAll={handleResetAll}
                    onLightenNow={handleLightenNow}
                    onApplyColorRule={handleApplyColorRule}
                  />
                </div>

                <StudioPanels
                  studioTab={studioTab}
                  onStudioTabChange={setStudioTab}
                  originalLottie={originalLottie}
                  workingLottie={workingLottie}
                  colorClusters={colorClusters}
                  mutationDiffs={mutationDiffs}
                  lockedColors={lockedColors}
                  detectedPack={detectedPack}
                  activeConceptId={activeConceptId}
                  conceptsVersion={conceptsVersion}
                  hasChanges={hasChanges}
                  onChangeColor={(src, dst) => handleApplyColorRule(src, dst, 4)}
                  onResetColor={handleResetColor}
                  onToggleLockColor={handleToggleLockColor}
                  onToggleSmartLock={handleToggleSmartLock}
                  onApplyConcept={handleApplyConcept}
                  onRandomHarmony={handleRandomHarmony}
                  onOpenAdvanced={() => setAdvancedOpen(true)}
                  onOpenSaveConcept={() => setSaveCptOpen(true)}
                  onOpenDiffModal={() => setDiffOpen(true)}
                  onOpenMatchReport={() => setMatchReportOpen(true)}
                  onOpenBundleModal={() => setBundleOpen(true)}
                  onToast={pushToast}
                />
              </div>
            )}

            {activeTab === "batch" && (
              <BatchView
                batchItems={batchItems}
                conceptsVersion={conceptsVersion}
                onOpenPackGrid={() => setPackGridOpen(true)}
                onOpenCompare={(id) => setCompareItemId(id)}
                onOpenDiffModal={() => setDiffOpen(true)}
                onRefreshBatch={refreshBatch}
              />
            )}

            {activeTab === "more" && (
              <MoreView
                workingLottie={workingLottie}
                fileName={fileName}
                estimatedBytes={estimatedBytes}
                darkTheme={darkTheme}
                onToggleDarkTheme={setDarkTheme}
                conceptsVersion={conceptsVersion}
                onExportTgs={handleExportTgs}
                onExportPng={handleExportPng}
                onExportJson={handleExportJson}
                onOptimizeNow={handleLightenNow}
                onOpenDiffModal={() => setDiffOpen(true)}
                onOpenBundleModal={() => setBundleOpen(true)}
                onApplyConcept={(id) => {
                  handleApplyConcept(id);
                  setActiveTab("studio");
                }}
                onRefreshConcepts={refreshConcepts}
              />
            )}
          </div>
        </ScrollArea>

        {/* Bottom Floating Glisse TabBar (Native Liquid Lens on Tap & Drag!) */}
        <div className="bottom-bar-slot">
          <div className="bottom-bar-inner">
            <TabBar
              dir="ltr"
              aria-label="منوی اصلی برنامه"
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as ActiveTab)}
              items={[
                { value: "more", label: <span className="glisse-rtl-label">بیشتر</span>, icon: <MoreIcon /> },
                {
                  value: "batch",
                  label: <span className="glisse-rtl-label">{batchItems.length > 0 ? `گروهی (${batchItems.length})` : "گروهی"}</span>,
                  icon: <BatchIcon />,
                },
                { value: "studio", label: <span className="glisse-rtl-label">استودیو</span>, icon: <StudioIcon /> },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Hidden Single Sticker Input */}
      <input
        ref={fileInputRef}
        type="file"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) handleFilePicked(f);
        }}
      />

      {/* Floating Glisse Glass Toasts */}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <Glass key={t.id} variant="regular" style={{ borderRadius: 999, padding: "9px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 700 }}>
              <span className={`toast-dot ${t.type}`} />
              <span>{t.msg}</span>
            </div>
          </Glass>
        ))}
      </div>

      {/* Glisse Overlays & Modals */}
      <PackGridModal
        open={packGridOpen}
        onOpenChange={setPackGridOpen}
        batchItems={batchItems}
        onOpenCompare={(id) => setCompareItemId(id)}
        onRefreshBatch={refreshBatch}
      />

      <AdvancedFiltersSheet
        open={advancedOpen}
        onOpenChange={setAdvancedOpen}
        adjustments={adjustments}
        onUpdateAdjustments={(patch) => setAdjustments((prev) => ({ ...prev, ...patch }))}
        onResetAdjustments={() => setAdjustments(defaultAdjustments())}
      />

      <DiffTemplateModal
        open={diffOpen}
        onOpenChange={setDiffOpen}
        currentOriginal={originalLottie}
        currentFileName={fileName}
        onSaved={(cptId, applyNow) => {
          refreshConcepts();
          if (applyNow) handleApplyConcept(cptId);
          else pushToast("قالب جدید ساخته و ذخیره شد ✓", "success");
        }}
        onToast={pushToast}
      />

      <SaveConceptModal
        open={saveCptOpen}
        onOpenChange={setSaveCptOpen}
        rules={rules}
        mutationDiffs={mutationDiffs}
        onSaved={(savedName) => {
          refreshConcepts();
          pushToast(`قالب «${savedName}» ذخیره شد ✓`, "success");
        }}
      />

      <MatchReportModal
        open={matchReportOpen}
        onOpenChange={setMatchReportOpen}
        originalLottie={originalLottie}
        activeConceptId={activeConceptId}
        onApplyNearest={(src, dst) => {
          handleApplyColorRule(src, dst, 4);
          pushToast(`رنگ ${src} تغییر داده شد ✓`, "success");
        }}
      />

      <BatchCompareModal
        open={Boolean(compareItemId)}
        onOpenChange={(o) => {
          if (!o) setCompareItemId(null);
        }}
        item={compareItem}
        onDownload={() => {
          if (compareItem) Batch.downloadSingle(compareItem.id, "{name}_{concept}", "recolored");
        }}
      />

      <BundleShareModal
        open={bundleOpen}
        onOpenChange={setBundleOpen}
        conceptsVersion={conceptsVersion}
        onImported={refreshConcepts}
        onToast={pushToast}
      />
    </>
  );
}
