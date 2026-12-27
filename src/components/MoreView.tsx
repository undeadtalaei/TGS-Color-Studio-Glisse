import { useEffect, useState } from "react";
import { Button, Glass, Input, Switch } from "glisse";
import { Concepts, Utils, type LottieJSON } from "../core/headless";
import { DiffIcon, DownloadIcon, ShareIcon, TrashIcon } from "./Icons";

interface MoreViewProps {
  workingLottie: LottieJSON | null;
  fileName: string;
  estimatedBytes: number;
  darkTheme: boolean;
  onToggleDarkTheme: (dark: boolean) => void;
  conceptsVersion: number;
  onExportTgs: (customName?: string) => void;
  onExportPng: (customName?: string) => void;
  onExportJson: (customName?: string) => void;
  onOptimizeNow: () => void;
  onOpenDiffModal: () => void;
  onOpenBundleModal: () => void;
  onApplyConcept: (id: string) => void;
  onRefreshConcepts: () => void;
}

export function MoreView({
  workingLottie,
  fileName,
  estimatedBytes,
  darkTheme,
  onToggleDarkTheme,
  conceptsVersion,
  onExportTgs,
  onExportPng,
  onExportJson,
  onOptimizeNow,
  onOpenDiffModal,
  onOpenBundleModal,
  onApplyConcept,
  onRefreshConcepts,
}: MoreViewProps) {
  const [exportName, setExportName] = useState(() => `${Utils.stripExt(fileName || "sticker")}_recolored`);
  useEffect(() => {
    setExportName(`${Utils.stripExt(fileName || "sticker")}_recolored`);
  }, [fileName]);
  const all = Concepts.getAll();
  const customConcepts = all.filter((c) => !String(c.id || "").startsWith("cpt_builtin_"));
  void conceptsVersion;

  const fps = workingLottie ? Number(workingLottie.fr) || 0 : 0;
  const dur =
    workingLottie && fps > 0
      ? ((Number(workingLottie.op) || 0) - (Number(workingLottie.ip) || 0)) / fps
      : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* 4 Telegram Spec Glass Cards */}
      <div className="stats-4">
        <Glass variant="regular" style={{ borderRadius: 22, padding: 14 }}>
          <div style={{ fontSize: 11, color: "var(--lg-muted)" }}>حجم تلگرام (سقف 64KB)</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 800, marginTop: 4, color: estimatedBytes <= 64 * 1024 ? "var(--accent-ok)" : "var(--accent-err)" }}>
            {workingLottie ? Utils.formatBytes(estimatedBytes) : "-- KB"}
          </div>
        </Glass>
        <Glass variant="regular" style={{ borderRadius: 22, padding: 14 }}>
          <div style={{ fontSize: 11, color: "var(--lg-muted)" }}>اندازه تصویر</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>
            {workingLottie ? `${workingLottie.w || 0}×${workingLottie.h || 0}` : "512×512"}
          </div>
        </Glass>
        <Glass variant="regular" style={{ borderRadius: 22, padding: 14 }}>
          <div style={{ fontSize: 11, color: "var(--lg-muted)" }}>سرعت فریم</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>
            {workingLottie ? `${fps} FPS` : "--"}
          </div>
        </Glass>
        <Glass variant="regular" style={{ borderRadius: 22, padding: 14 }}>
          <div style={{ fontSize: 11, color: "var(--lg-muted)" }}>مدت انیمیشن</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>
            {workingLottie ? `${dur.toFixed(1)}s` : "--"}
          </div>
        </Glass>
      </div>

      {/* Export Current Sticker */}
      <Glass variant="regular" style={{ borderRadius: 28, padding: 16 }}>
        <div className="glass-card-inner">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <span style={{ fontSize: 14.5, fontWeight: 800 }}>ذخیره استیکر فعلی</span>
            <Button size="sm" disabled={!workingLottie} onClick={onOptimizeNow}>
              سبک کن برای تلگرام
            </Button>
          </div>
          <Input
            aria-label="نام فایل خروجی"
            placeholder="نام فایل خروجی"
            value={exportName}
            onValueChange={setExportName}
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <Button variant="filled" size="lg" icon={<DownloadIcon />} disabled={!workingLottie} onClick={() => onExportTgs(exportName)}>
              دانلود استیکر (.tgs)
            </Button>
            <Button size="lg" disabled={!workingLottie} onClick={() => onExportPng(exportName)}>
              ذخیره عکس (.png)
            </Button>
          </div>
          <Button size="sm" disabled={!workingLottie} onClick={() => onExportJson(exportName)}>
            دانلود فایل خام (.json)
          </Button>
        </div>
      </Glass>

      {/* Templates & Bundles Management */}
      <Glass variant="regular" style={{ borderRadius: 28, padding: 16 }}>
        <div className="glass-card-inner">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 14.5, fontWeight: 800 }}>قالب‌های شخصی و اشتراک‌گذاری</span>
            <span className="status-pill ok">{all.length} قالب آماده</span>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="filled" size="sm" icon={<ShareIcon />} onClick={onOpenBundleModal}>
              اشتراک بسته قالب (.tgsbundle)
            </Button>
            <Button size="sm" icon={<DiffIcon />} onClick={onOpenDiffModal}>
              + از ۲ استیکر
            </Button>
            <Button size="sm" onClick={() => Concepts.exportLibrary()}>
              گرفتن بکاپ کل لیست
            </Button>
          </div>

          {customConcepts.length === 0 ? (
            <div style={{ fontSize: 12, color: "var(--lg-muted)", paddingTop: 4 }}>
              هنوز قالب شخصی نساختی — از تب استودیو یا مقایسه ۲ استیکر هر قالبی بسازی اینجا میاد.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {customConcepts.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "8px 10px",
                    borderRadius: 16,
                    background: "rgba(128,128,128,0.08)",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800 }}>{c.name}</div>
                    <div style={{ fontSize: 11, color: "var(--lg-muted)" }}>{c.group || "قالب‌های من"}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Button size="sm" onClick={() => onApplyConcept(c.id)}>اعمال</Button>
                    <Button
                      size="sm"
                      destructive
                      icon={<TrashIcon />}
                      aria-label={`حذف ${c.name}`}
                      onClick={() => {
                        Concepts.remove(c.id);
                        onRefreshConcepts();
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Glass>

      {/* Glisse Appearance Settings */}
      <Glass variant="regular" style={{ borderRadius: 28, padding: 16 }}>
        <div className="glass-card-inner">
          <span style={{ fontSize: 14.5, fontWeight: 800 }}>تنظیمات ظاهر Glisse</span>
          <div className="setting-row">
            <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", fontSize: 13, fontWeight: 700 }}>
              <div>
                <div>حالت شب (Dark Liquid Glass)</div>
                <div style={{ fontSize: 11, color: "var(--lg-muted)", fontWeight: 500 }}>تغییر تم شیشه مایع بین روز و شب</div>
              </div>
              <Switch dir="ltr" aria-label="حالت شب" checked={darkTheme} onCheckedChange={onToggleDarkTheme} />
            </label>
          </div>
        </div>
      </Glass>
    </div>
  );
}
