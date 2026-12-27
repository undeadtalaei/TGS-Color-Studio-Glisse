import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Combobox, Menu, Progress } from "glisse";
import {
  Batch,
  Concepts,
  renderStaticThumbnail,
  setBatchProgressHandler,
  Utils,
  type BatchItem,
} from "../core/headless";
import { DiffIcon, DownloadIcon, GridIcon, SparkleIcon, TrashIcon, UploadIcon } from "./Icons";

interface BatchViewProps {
  batchItems: BatchItem[];
  conceptsVersion: number;
  onOpenPackGrid: () => void;
  onOpenCompare: (itemId: string) => void;
  onOpenDiffModal: () => void;
  onRefreshBatch: () => void;
}

function BatchCard({
  item,
  onRemove,
  onCompare,
  onDownload,
}: {
  item: BatchItem;
  onRemove: () => void;
  onCompare: () => void;
  onDownload: () => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const origRef = useRef<HTMLCanvasElement | null>(null);
  const outRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "240px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (origRef.current && item.originalLottie) {
      renderStaticThumbnail(origRef.current, item.originalLottie, 0.25);
    }
    if (outRef.current) {
      if (item.outputLottie) {
        renderStaticThumbnail(outRef.current, item.outputLottie, 0.25);
      } else {
        const ctx = outRef.current.getContext("2d");
        if (ctx) ctx.clearRect(0, 0, outRef.current.width, outRef.current.height);
      }
    }
  }, [visible, item.originalLottie, item.outputLottie]);

  const isDone = item.status === "done";
  const isHeavy = isDone && item.outputBytes > 64 * 1024;

  return (
    <div ref={cardRef} className="batch-card-item">
      <div className="surface-card compact">
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
            <span className="mono" style={{ fontSize: 12, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {item.name}.tgs
            </span>
            <button type="button" className="mini-pill-btn danger icon-only" aria-label="حذف فایل" onClick={onRemove}>
              <TrashIcon />
            </button>
          </div>

          <div className="batch-thumb-pair" onClick={() => isDone && onCompare()}>
            <div className="batch-thumb-cell bg-checker">
              <canvas ref={origRef} width={144} height={144} />
              <span className="batch-thumb-tag">قبل</span>
            </div>
            <div className="batch-thumb-cell bg-checker">
              <canvas ref={outRef} width={144} height={144} />
              <span className="batch-thumb-tag">{isDone ? "بعد" : "..."}</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
            <span className={`status-pill ${isDone ? (isHeavy ? "err" : "ok") : "neutral"}`}>
              {isDone ? `${isHeavy ? "⚠ " : "✓ "}${Utils.formatBytes(item.outputBytes)}` : Utils.formatBytes(item.originalBytes)}
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <button type="button" className="mini-pill-btn" disabled={!isDone} onClick={onCompare}>
                مقایسه
              </button>
              <button type="button" className="mini-pill-btn primary" disabled={!isDone} onClick={onDownload}>
                دانلود
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BatchView({
  batchItems,
  conceptsVersion,
  onOpenPackGrid,
  onOpenCompare,
  onOpenDiffModal,
  onRefreshBatch,
}: BatchViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedConcept, setSelectedConcept] = useState("__STUDIO_CURRENT__");
  const [namingPattern, setNamingPattern] = useState("{name}_{concept}");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");

  useEffect(() => {
    setBatchProgressHandler((done, total, text) => {
      setProgress(total > 0 ? done / total : 0);
      setProgressLabel(text || "");
      onRefreshBatch();
    });
    return () => setBatchProgressHandler(() => {});
  }, [onRefreshBatch]);

  const selectItems = useMemo(() => {
    const list = Concepts.getAll();
    return [
      { value: "__STUDIO_CURRENT__", label: "رنگ‌های فعلی استودیو (با قفل‌ها)" },
      ...list.map((c) => ({
        value: c.id,
        label: `${c.name}${c.group ? ` — ${c.group}` : ""}`,
      })),
    ];
  }, [conceptsVersion]);

  const doneItems = batchItems.filter((b) => b.status === "done");
  const heavyItems = doneItems.filter((b) => b.outputBytes > 64 * 1024);

  const selectedLabel = selectItems.find((s) => s.value === selectedConcept)?.label || "recolored";

  const handleRun = async () => {
    if (!batchItems.length || running) return;
    setRunning(true);
    setProgress(0.12);
    try {
      await Batch.processAll(selectedConcept, true);
      setProgress(1);
      onRefreshBatch();
    } finally {
      setRunning(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Step 1: Multi-File Upload */}
      <div className="surface-card">
        <div className="glass-card-inner">
          <div style={{ fontSize: 14.5, fontWeight: 800 }}>۱. همه استیکرهات رو یکجا بیار</div>

          <div
            className={`dropzone-box ${dragOver ? "drag-over" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={async (e) => {
              e.preventDefault();
              setDragOver(false);
              if (e.dataTransfer?.files?.length) {
                await Batch.addFiles(e.dataTransfer.files);
                onRefreshBatch();
              }
            }}
          >
            <div style={{ width: 28, height: 28, opacity: 0.7 }}>
              <UploadIcon />
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 800 }}>لمس کن و چند استیکر .tgs رو با هم انتخاب کن</div>
            <div style={{ fontSize: 11.5, color: "var(--lg-muted)" }}>
              دیکُد موازی ۶تایی • پردازش در Web Worker • سبک‌سازی خودکار زیر 64KB
            </div>
          </div>

          <input
            ref={inputRef}
            type="file"
            multiple
            style={{ display: "none" }}
            onChange={async (e) => {
              const files = Array.from(e.target.files || []);
              e.target.value = "";
              if (files.length) {
                await Batch.addFiles(files);
                onRefreshBatch();
              }
            }}
          />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button size="sm" icon={<SparkleIcon />} onClick={() => { Batch.addDemoBatch(); onRefreshBatch(); }}>
                + ۳ استیکر نمونه
              </Button>
              {batchItems.length > 0 && (
                <Button variant="filled" size="sm" icon={<GridIcon />} onClick={onOpenPackGrid}>
                  ویترین پک تلگرام ({batchItems.length})
                </Button>
              )}
            </div>
            {batchItems.length > 0 && (
              <Button size="sm" destructive icon={<TrashIcon />} onClick={() => { Batch.clear(); setProgress(0); onRefreshBatch(); }}>
                پاک کردن لیست
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Step 2: Pick Template & Process */}
      <div className="surface-card">
        <div className="glass-card-inner">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 14.5, fontWeight: 800 }}>۲. تم دلخواهت رو بزن و خروجی بگیر</span>
            <Button size="sm" icon={<DiffIcon />} onClick={onOpenDiffModal}>
              کپی رنگ از ۲ استیکر
            </Button>
          </div>

          <div className="combobox-wrap">
            <Combobox
              aria-label="انتخاب قالب برای پردازش گروهی"
              placeholder="جستجو یا انتخاب قالب..."
              size="lg"
              value={selectedConcept}
              onValueChange={(v) => {
                if (v) setSelectedConcept(v);
              }}
              items={selectItems}
              empty="قالبی پیدا نشد"
              style={{ width: "100%" }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Button variant="filled" size="lg" loading={running} disabled={!batchItems.length} onClick={handleRun}>
              تغییر رنگ همه
            </Button>
            <Button
              size="lg"
              icon={<DownloadIcon />}
              disabled={doneItems.length === 0}
              onClick={() => Batch.downloadAllZip(namingPattern, selectedLabel)}
            >
              دانلود پک کامل (ZIP)
            </Button>
          </div>

          {(running || progress > 0) && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <Progress dir="ltr" aria-label="پیشرفت پردازش گروهی" value={running && progress === 0 ? undefined : progress} max={1} />
              {progressLabel && (
                <div style={{ fontSize: 11, color: "var(--lg-muted)", textAlign: "center" }}>{progressLabel}</div>
              )}
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, color: "var(--lg-muted)", fontWeight: 700 }}>
                نام‌گذاری:{" "}
                <strong style={{ color: "var(--lg-foreground)" }}>
                  {namingPattern === "{name}_{concept}"
                    ? "نام + قالب"
                    : namingPattern === "{index}_{name}"
                      ? "01_name"
                      : "sticker_01"}
                </strong>
              </span>
              <Menu
                aria-label="الگوی نام‌گذاری فایل‌ها"
                align="start"
                items={[
                  {
                    label: `${namingPattern === "{name}_{concept}" ? "✓ " : ""}نام فایل + نام قالب`,
                    onSelect: () => setNamingPattern("{name}_{concept}"),
                  },
                  {
                    label: `${namingPattern === "{index}_{name}" ? "✓ " : ""}شماره‌گذاری مرتب (01_name)`,
                    onSelect: () => setNamingPattern("{index}_{name}"),
                  },
                  {
                    label: `${namingPattern === "sticker_{index}" ? "✓ " : ""}کوتاه (sticker_01)`,
                    onSelect: () => setNamingPattern("sticker_{index}"),
                  },
                ]}
              />
            </div>
            {doneItems.length > 0 && (
              <span className={`status-pill ${heavyItems.length > 0 ? "warn" : "ok"}`}>
                {heavyItems.length > 0
                  ? `⚠ ${heavyItems.length} فایل بالای 64KB`
                  : `✓ همه ${doneItems.length} فایل آماده تلگرام`}
              </span>
            )}
          </div>

          {heavyItems.length > 0 && (
            <Button
              variant="filled"
              size="sm"
              onClick={async () => {
                await Batch.optimizeHeavyOnly();
                onRefreshBatch();
              }}
            >
              سبک کردن خودکار فایل‌های سنگین
            </Button>
          )}
        </div>
      </div>

      {/* Lazy Batch Item Cards */}
      {batchItems.length > 0 && (
        <div className="batch-cards-grid">
          {batchItems.map((item) => (
            <BatchCard
              key={item.id}
              item={item}
              onRemove={() => {
                Batch.removeItem(item.id);
                onRefreshBatch();
              }}
              onCompare={() => onOpenCompare(item.id)}
              onDownload={() => Batch.downloadSingle(item.id, namingPattern, selectedLabel)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
