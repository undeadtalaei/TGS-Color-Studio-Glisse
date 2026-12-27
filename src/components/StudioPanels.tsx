import { useMemo, useState } from "react";
import { Button, SearchField, SegmentedControl } from "glisse";
import { InlineColorPicker } from "./InlineColorPicker";
import {
  ColorMath,
  Concepts,
  LottieAST,
  renderThemeSampleSvg,
  type ColorCluster,
  type ConceptTemplate,
  type DetectedPack,
  type LegibilityResult,
  type LottieJSON,
} from "../core/headless";
import { DiffIcon, LockIcon, PlusIcon, ResetIcon, ShareIcon, SlidersIcon, SparkleIcon } from "./Icons";

interface StudioPanelsProps {
  studioTab: "palette" | "concepts";
  onStudioTabChange: (tab: "palette" | "concepts") => void;
  originalLottie: LottieJSON | null;
  workingLottie: LottieJSON | null;
  colorClusters: ColorCluster[];
  mutationDiffs: any[];
  lockedColors: string[];
  detectedPack: DetectedPack | null;
  activeConceptId: string | null;
  conceptsVersion: number;
  hasChanges: boolean;
  onChangeColor: (srcHex: string, dstHex: string) => void;
  onResetColor: (srcHex: string) => void;
  onToggleLockColor: (hex: string) => void;
  onToggleSmartLock: () => void;
  onApplyConcept: (cptId: string) => void;
  onRandomHarmony: () => void;
  onOpenAdvanced: () => void;
  onOpenSaveConcept: () => void;
  onOpenDiffModal: () => void;
  onOpenMatchReport: () => void;
  onOpenBundleModal: () => void;
  onToast: (msg: string, type?: string) => void;
}

const FEATURED_DUCKS = [
  { id: "cpt_builtin_utya_lime", label: "لایم", body: "#C2E755", stroke: "#5A8D3D", beak: "#FF5D1F" },
  { id: "cpt_builtin_utya_orange", label: "نارنجی", body: "#FF8000", stroke: "#B25900", beak: "#FF5D1F" },
  { id: "cpt_builtin_utya_pink", label: "صورتی", body: "#FF94DE", stroke: "#DB49C0", beak: "#FF5D1F" },
  { id: "cpt_builtin_utya_red", label: "قرمز", body: "#DD0412", stroke: "#B20B14", beak: "#1DD6D6" },
];


const _svgCache = new Map<string, string>();
function getCachedThemeSvg(c: ConceptTemplate, shape: "prism" | "ghost" | "emblem"): string {
  const key = `${c.id}_${shape}`;
  let html = _svgCache.get(key);
  if (!html) {
    html = renderThemeSampleSvg(c, shape);
    _svgCache.set(key, html);
  }
  return html;
}

export function StudioPanels({
  studioTab,
  onStudioTabChange,
  originalLottie,
  workingLottie,
  colorClusters,
  mutationDiffs,
  lockedColors,
  detectedPack,
  activeConceptId,
  conceptsVersion,
  hasChanges,
  onChangeColor,
  onResetColor,
  onToggleLockColor,
  onToggleSmartLock,
  onApplyConcept,
  onRandomHarmony,
  onOpenAdvanced,
  onOpenSaveConcept,
  onOpenDiffModal,
  onOpenMatchReport,
  onOpenBundleModal,
  onToast,
}: StudioPanelsProps) {
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("ALL");
  const [previewShape, setPreviewShape] = useState<"prism" | "ghost" | "emblem">("prism");
  const [openPickerHex, setOpenPickerHex] = useState<string | null>(null);
  const [showAllTemplates, setShowAllTemplates] = useState(false);

  const allConcepts = useMemo(() => Concepts.getAll(), [conceptsVersion]);
  const groups = useMemo(() => Concepts.getGroups(), [conceptsVersion]);

  const legibility: LegibilityResult | null = useMemo(() => {
    if (!workingLottie) return null;
    return LottieAST.checkTelegramLegibility(workingLottie);
  }, [workingLottie]);

  const top3Recs = useMemo(() => {
    if (!originalLottie) return [];
    const nodes = colorClusters.flatMap((c) => c.nodes);
    return LottieAST.recommendTopThemes(originalLottie, nodes, allConcepts, detectedPack);
  }, [originalLottie, colorClusters, allConcepts, detectedPack]);

  const filteredConcepts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allConcepts.filter((c) => {
      if (groupFilter !== "ALL" && (c.group || "").trim() !== groupFilter) return false;
      if (!q) return true;
      return `${c.name} ${c.group || ""} ${c.description || ""}`.toLowerCase().includes(q);
    });
  }, [allConcepts, groupFilter, search]);

  const isLocked = (hex: string) =>
    lockedColors.some((lh) => ColorMath.deltaEHex(lh, ColorMath.normalizeHex(hex)) <= 2.2);

  const getEffectiveColor = (cl: ColorCluster) => {
    const first = cl.nodes[0];
    if (!first) return cl.hex;
    const diff = mutationDiffs.find((d) => d.path === first.path);
    return diff ? diff.after : cl.hex;
  };

  return (
    <div className="studio-col">
      {/* Smart Utya Duck Auto-Detection Banner */}
      {originalLottie && detectedPack?.id === "utya_duck" && (
        <div className="surface-card compact tint-duck">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
              <span style={{ fontSize: 22 }}>{detectedPack.icon}</span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>{detectedPack.title}</div>
                <div style={{ fontSize: 11.5, color: "var(--lg-muted)" }}>{detectedPack.subtitle}</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <Button
                variant="filled"
                size="sm"
                onClick={() => {
                  if (detectedPack.group) setGroupFilter(detectedPack.group);
                  onStudioTabChange("concepts");
                }}
              >
                رنگ‌های اردک
              </Button>
              <Button size="sm" icon={<LockIcon locked={lockedColors.length > 0} />} onClick={onToggleSmartLock}>
                {lockedColors.length > 0 ? "باز کردن قفل" : "قفل چشم و نوک"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Glisse SegmentedControl: رنگ‌ها | تم آماده */}
      <SegmentedControl
        dir="ltr"
        aria-label="بخش ویرایش استودیو"
        size="lg"
        value={studioTab}
        onValueChange={(v) => onStudioTabChange(v as "palette" | "concepts")}
        items={[
          { value: "concepts", label: <span className="glisse-rtl-label">{`تم آماده (${allConcepts.length})`}</span> },
          { value: "palette", label: <span className="glisse-rtl-label">{`رنگ‌ها (${colorClusters.length})`}</span> },
        ]}
        style={{ width: "100%" }}
      />

      <div className="surface-card">
        {studioTab === "palette" ? (
          <div className="glass-card-inner">
            {originalLottie && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <Button
                  size="sm"
                  variant={lockedColors.length > 0 ? "filled" : "glass"}
                  icon={<LockIcon locked={lockedColors.length > 0} />}
                  onClick={onToggleSmartLock}
                >
                  {lockedColors.length > 0
                    ? `${lockedColors.length} رنگ قفل‌شده`
                    : detectedPack?.id === "utya_duck"
                      ? "قفل چشم و نوک"
                      : "قفل سفید و مشکی"}
                </Button>
                {legibility && (
                  <span className={`status-pill ${legibility.status === "ok" ? "ok" : "warn"}`}>
                    {legibility.label}
                  </span>
                )}
              </div>
            )}

            {!originalLottie ? (
              <div style={{ textAlign: "center", padding: "24px 8px", fontSize: 13, color: "var(--lg-muted)" }}>
                وقتی استیکر رو باز کنی، همه رنگ‌هاش اینجا میاد تا با یک لمس عوضشون کنی یا قفلشون کنی.
              </div>
            ) : (
              <div className="color-list">
                {colorClusters.map((cl, idx) => {
                  const eff = getEffectiveColor(cl);
                  const locked = isLocked(cl.hex);
                  const modified = eff !== cl.hex && !locked;
                  const isPickerOpen = openPickerHex === cl.hex && !locked;
                  return (
                    <div key={cl.hex} style={{ display: "flex", flexDirection: "column" }}>
                      <div
                        className={`color-row ${locked ? "locked" : ""}`}
                        style={{ cursor: locked ? "default" : "pointer" }}
                        onClick={() => {
                          if (!locked) setOpenPickerHex((cur) => (cur === cl.hex ? null : cl.hex));
                        }}
                      >
                        <div className="color-row-left">
                          <div className="swatch-btn" title={locked ? "قفل شده" : "لمس برای تغییر رنگ درجا"}>
                            <div style={{ width: "100%", height: "100%", background: eff }} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              {modified && (
                                <>
                                  <span className="swatch-mini" style={{ background: cl.hex }} />
                                  <span style={{ fontSize: 11, opacity: 0.5 }}>➔</span>
                                </>
                              )}
                              <button
                                type="button"
                                className="mono"
                                style={{
                                  border: "none",
                                  background: "transparent",
                                  padding: 0,
                                  color: "inherit",
                                  fontSize: 13,
                                  fontWeight: 700,
                                  cursor: "copy",
                                }}
                                title="کپی کد رنگ"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigator.clipboard?.writeText(eff).catch(() => {});
                                  onToast(`کد رنگ کپی شد: ${eff}`, "info");
                                }}
                              >
                                {eff}
                              </button>
                            </div>
                            <div style={{ fontSize: 11, color: "var(--lg-muted)" }}>
                              رنگ {idx + 1} {locked ? "• قفل‌شده (محافظت)" : modified ? "• تغییر یافته" : "• لمس برای ویرایش"}
                            </div>
                          </div>
                        </div>

                        <div className="color-row-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className={`mini-pill-btn icon-only ${locked ? "primary" : ""}`}
                            aria-label={locked ? "باز کردن قفل رنگ" : "قفل کردن رنگ"}
                            onClick={() => {
                              if (!locked && openPickerHex === cl.hex) setOpenPickerHex(null);
                              onToggleLockColor(cl.hex);
                            }}
                          >
                            <LockIcon locked={locked} />
                          </button>
                          {modified && (
                            <button
                              type="button"
                              className="mini-pill-btn icon-only"
                              aria-label="برگشت به رنگ قبل"
                              onClick={() => onResetColor(cl.hex)}
                            >
                              <ResetIcon />
                            </button>
                          )}
                        </div>
                      </div>

                      {isPickerOpen && (
                        <InlineColorPicker
                          value={eff}
                          onChange={(nextHex) => onChangeColor(cl.hex, nextHex)}
                          onClose={() => setOpenPickerHex(null)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {originalLottie && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, flexWrap: "wrap", paddingTop: 4 }}>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {hasChanges && (
                    <Button variant="filled" size="sm" icon={<PlusIcon />} onClick={onOpenSaveConcept}>
                      ذخیره این رنگ‌ها
                    </Button>
                  )}
                  {activeConceptId && (
                    <Button size="sm" onClick={onOpenMatchReport}>
                      چی عوض شد؟
                    </Button>
                  )}
                </div>
                <Button size="sm" icon={<SlidersIcon />} onClick={onOpenAdvanced}>
                  تنظیمات بیشتر
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="glass-card-inner">
            {/* Featured 1-Tap Utya Duck Strip */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 13, fontWeight: 800 }}>🦆 رنگ‌های آماده اردک (یک‌کلیکی)</span>
                <span className="status-pill neutral">مخصوص اردک زرد</span>
              </div>
              <div className="duck-quick-grid">
                {FEATURED_DUCKS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`duck-tile ${activeConceptId === d.id ? "active" : ""}`}
                    onClick={() => onApplyConcept(d.id)}
                  >
                    <span className="duck-dot" style={{ background: d.body, borderColor: d.stroke }}>
                      <span className="duck-beak-dot" style={{ background: d.beak }} />
                    </span>
                    <span>{d.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Smart Top-3 Recommendations */}
            {top3Recs.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12.5, fontWeight: 800 }}>✨ ۳ پیشنهاد ویژه برای این استیکر</span>
                  <span className="status-pill ok">یک‌کلیکی</span>
                </div>
                <div className="recs-grid">
                  {top3Recs.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`rec-tile ${activeConceptId === c.id ? "active" : ""}`}
                      onClick={() => onApplyConcept(c.id)}
                    >
                      <div
                        className="rec-thumb"
                        dangerouslySetInnerHTML={{ __html: getCachedThemeSvg(c, previewShape) }}
                      />
                      <span className="rec-name">{c.name.replace(/\s*\([^)]*\)/g, "")}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions: Diff-to-Template + Search + Shape */}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button size="sm" icon={<DiffIcon />} onClick={onOpenDiffModal} style={{ flex: 1 }}>
                کپی رنگ از ۲ استیکر
              </Button>
              <Button size="sm" icon={<SparkleIcon />} onClick={onRandomHarmony}>
                شانسی
              </Button>
              <Button size="sm" icon={<ShareIcon />} onClick={onOpenBundleModal}>
                بسته قالب
              </Button>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <SearchField
                aria-label="جستجو در قالب‌های آماده"
                placeholder="جستجو (اردک، قرمز، نئون...)"
                value={search}
                onValueChange={setSearch}
                style={{ flex: 1 }}
              />
              <SegmentedControl
                dir="ltr"
                aria-label="شکل پیش‌نمایش قالب‌ها"
                size="sm"
                value={previewShape}
                onValueChange={(v) => setPreviewShape(v as "prism" | "ghost" | "emblem")}
                items={[
                  { value: "prism", label: "💎" },
                  { value: "ghost", label: "👻" },
                  { value: "emblem", label: "⚡" },
                ]}
              />
            </div>

            {/* Category Filter Pills */}
            <div className="cat-pills-row">
              <button
                type="button"
                className={`cat-pill ${groupFilter === "ALL" ? "active" : ""}`}
                onClick={() => setGroupFilter("ALL")}
              >
                همه ({allConcepts.length})
              </button>
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`cat-pill ${groupFilter === g ? "active" : ""}`}
                  onClick={() => setGroupFilter(g)}
                >
                  {g}
                </button>
              ))}
            </div>

            {/* 104-Template Scrollable Gallery */}
            <div className="templates-scroll">
              {(showAllTemplates || search.trim() || groupFilter !== "ALL" ? filteredConcepts : filteredConcepts.slice(0, 24)).map((c: ConceptTemplate) => {
                const isAct = activeConceptId === c.id;
                const swatches = c.palette?.length ? c.palette : (c.mappings || []).map((m) => m.target);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`tpl-row ${isAct ? "active" : ""}`}
                    onClick={() => onApplyConcept(c.id)}
                  >
                    <div
                      className="tpl-thumb"
                      dangerouslySetInnerHTML={{ __html: getCachedThemeSvg(c, previewShape) }}
                    />
                    <div className="tpl-body">
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {c.name}
                          </div>
                          <div style={{ fontSize: 10.5, color: "var(--lg-muted)" }}>{c.group || "عمومی"}</div>
                        </div>
                        <span className={`status-pill ${isAct ? "ok" : "neutral"}`}>
                          {isAct ? "فعال ✓" : c.mode === "exact" ? `دقیق (${c.mappings?.length || 0})` : "تم کامل"}
                        </span>
                      </div>
                      <div className="tpl-strip">
                        {(swatches.length ? swatches.slice(0, 6) : ["#222", "#888", "#eee"]).map((hex, i) => (
                          <span key={`${c.id}_${i}`} style={{ background: hex }} />
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
              {!showAllTemplates && !search.trim() && groupFilter === "ALL" && filteredConcepts.length > 24 && (
                <button
                  type="button"
                  className="mini-pill-btn"
                  style={{ width: "100%", height: 38, marginTop: 4 }}
                  onClick={() => setShowAllTemplates(true)}
                >
                  نمایش همه {filteredConcepts.length} قالب آماده
                </button>
              )}
            </div>

            <Button variant="filled" size="md" icon={<PlusIcon />} onClick={onOpenSaveConcept} style={{ width: "100%" }}>
              ساخت قالب جدید از رنگ‌های فعلی
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
