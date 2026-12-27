import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Modal, SegmentedControl } from "glisse";
import {
  Batch,
  LottieAST,
  renderStaticThumbnail,
  type BatchItem,
} from "../core/headless";

interface PackGridModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  batchItems: BatchItem[];
  onOpenCompare: (itemId: string) => void;
  onRefreshBatch: () => void;
}

type PackBg = "tg-light" | "tg-dark" | "tg-amoled" | "bg-checker";

export function PackGridModal({
  open,
  onOpenChange,
  batchItems,
  onOpenCompare,
  onRefreshBatch,
}: PackGridModalProps) {
  const [bgMode, setBgMode] = useState<PackBg>("tg-dark");
  const hasDone = batchItems.some((b) => b.status === "done" && b.outputLottie);
  const [showAfter, setShowAfter] = useState(true);
  const [cellPx, setCellPx] = useState(106);

  const vpRef = useRef<HTMLDivElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) setShowAfter(hasDone);
  }, [open, hasDone]);

  // ResizeObserver guarantees exact square pixel height even after Glisse Modal open animation!
  useEffect(() => {
    if (!open) return;
    const syncSize = () => {
      const vp = vpRef.current;
      if (!vp || vp.clientWidth < 60) return;
      const cols = window.innerWidth >= 560 ? 4 : 3;
      const gap = cols === 4 ? 10 : 8;
      const innerW = Math.max(200, vp.clientWidth - 20);
      setCellPx(Math.max(82, Math.floor((innerW - (cols - 1) * gap) / cols)));
    };
    const raf = requestAnimationFrame(syncSize);
    const t = window.setTimeout(syncSize, 120);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && vpRef.current) {
      ro = new ResizeObserver(syncSize);
      ro.observe(vpRef.current);
    }
    window.addEventListener("resize", syncSize);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
      ro?.disconnect();
      window.removeEventListener("resize", syncSize);
    };
  }, [open, batchItems.length]);

  const evaluations = useMemo(() => {
    if (!open) return [];
    return batchItems.map((item) => {
      const useOut = showAfter && item.status === "done" && item.outputLottie;
      const lottie = useOut ? item.outputLottie! : item.originalLottie;
      const bytes = useOut ? item.outputBytes : item.originalBytes;
      const comp = LottieAST.checkTelegramCompliance(lottie, bytes);
      return { item, lottie, useOut, bytes, comp };
    });
  }, [open, batchItems, showAfter]);

  const readyCount = evaluations.filter((e) => e.comp.passed).length;
  const heavyCount = evaluations.filter((e) => e.useOut && e.bytes > 64 * 1024).length;
  const contrastWarnCount = evaluations.filter((e) => e.comp.hasWarnings).length;

  // Lazy IntersectionObserver + chunked rAF thumbnail queue (instant 120Hz even on 200+ stickers!)
  useEffect(() => {
    if (!open || !vpRef.current || !trayRef.current) return;
    const vp = vpRef.current;
    const tray = trayRef.current;
    vp.scrollTop = 0;

    const lottieById = new Map(evaluations.map((e) => [e.item.id, e.lottie]));
    const drawn = new Set<string>();
    const queue: HTMLCanvasElement[] = [];
    let rafId: number | null = null;
    let cancelled = false;

    const flush = () => {
      rafId = null;
      if (cancelled) return;
      const t0 = performance.now();
      while (queue.length && performance.now() - t0 < 8) {
        const cv = queue.shift()!;
        const id = cv.dataset.id || "";
        if (!id || drawn.has(id)) continue;
        drawn.add(id);
        const lottie = lottieById.get(id);
        if (lottie) renderStaticThumbnail(cv, lottie, 0.25);
      }
      if (queue.length && !cancelled) {
        rafId = requestAnimationFrame(flush);
      }
    };

    const enqueue = (cv: HTMLCanvasElement) => {
      const id = cv.dataset.id || "";
      if (!id || drawn.has(id)) return;
      queue.push(cv);
      if (rafId === null) rafId = requestAnimationFrame(flush);
    };

    const canvases = Array.from(tray.querySelectorAll<HTMLCanvasElement>("canvas[data-id]"));
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          for (const ent of entries) {
            if (ent.isIntersecting) {
              enqueue(ent.target as HTMLCanvasElement);
              io?.unobserve(ent.target);
            }
          }
        },
        { root: vp, rootMargin: "220px 0px" }
      );
      canvases.forEach((cv, idx) => {
        if (idx < 16) enqueue(cv);
        else io!.observe(cv);
      });
    } else {
      canvases.forEach(enqueue);
    }

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, [open, evaluations]);

  return (
    <Modal open={open} onOpenChange={onOpenChange} style={{ width: "min(680px, calc(100vw - 24px))" }}>
      <Modal.Header>
        <Modal.Title>ویترین پک در تلگرام ({batchItems.length})</Modal.Title>
        <Modal.Close />
      </Modal.Header>

      <Modal.Body>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <SegmentedControl
              dir="ltr"
              aria-label="پس‌زمینه ویترین تلگرام"
              size="sm"
              value={bgMode}
              onValueChange={(v) => setBgMode(v as PackBg)}
              items={[
                { value: "tg-light", label: "☀️ روز" },
                { value: "tg-dark", label: "🌙 شب" },
                { value: "tg-amoled", label: "⬛ مشکی" },
                { value: "bg-checker", label: "شفاف" },
              ]}
            />
            <Button
              size="sm"
              variant={showAfter ? "filled" : "glass"}
              disabled={!hasDone}
              onClick={() => setShowAfter((s) => !s)}
            >
              {showAfter ? "نمایش: بعد ✓" : "نمایش: قبل"}
            </Button>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 12 }}>
            <span className={`status-pill ${readyCount === batchItems.length ? "ok" : "err"}`}>
              {readyCount === batchItems.length
                ? `✓ همه ${batchItems.length} استیکر استاندارد و آماده تلگرام هستن`
                : `⚠ ${readyCount}/${batchItems.length} سالم`}
            </span>
            <span className={`status-pill ${contrastWarnCount === 0 ? "ok" : "warn"}`}>
              {contrastWarnCount === 0 ? "خوانایی روز و شب: عالی ✓" : `${contrastWarnCount} مورد کم‌کنتراست`}
            </span>
          </div>

          {/* Dedicated pure block scroller separated from CSS Grid */}
          <div ref={vpRef} className={`pack-grid-viewport ${bgMode}`}>
            <div ref={trayRef} className="pack-grid-tray" style={{ gridAutoRows: `${cellPx}px` }}>
              {evaluations.map(({ item, comp }, idx) => {
                const dotCls = !comp.passed ? "err" : comp.hasWarnings ? "warn" : "ok";
                const isHash = /ag[a-z0-9]{8,}/i.test(item.name) || item.name.length > 16;
                const shortLabel = isHash ? `#${String(idx + 1).padStart(2, "0")}` : item.name;
                return (
                  <div
                    key={item.id}
                    className="pack-tile"
                    title={`${item.name} — ${comp.passed ? comp.legibility?.label || "آماده" : comp.issues.join(" • ")}`}
                    onClick={() => {
                      if (item.status === "done") onOpenCompare(item.id);
                    }}
                  >
                    <canvas data-id={item.id} width={144} height={144} />
                    <span className={`pack-tile-dot ${dotCls}`} />
                    <span className="pack-tile-badge">{shortLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Modal.Body>

      <Modal.Footer>
        {heavyCount > 0 && (
          <Button
            variant="filled"
            onClick={async () => {
              await Batch.optimizeHeavyOnly();
              onRefreshBatch();
            }}
          >
            سبک کردن سنگین‌ها ({heavyCount})
          </Button>
        )}
        <Modal.Close>بستن</Modal.Close>
      </Modal.Footer>
    </Modal>
  );
}
