# TGS Color Studio — 100% Glisse Edition

A complete React 19 + TypeScript rebuild of **TGS Color Studio**, powered 100% natively by **[Glisse](https://github.com/0kzh/glisse)** (Apple iOS 26 / macOS Tahoe Liquid Glass for the web) on top of our proven **Headless TGS Core Engine**.

## Highlights
- **100% Native Glisse UI:** Built strictly with Glisse's `Glass`, `Toolbar`, `TabBar`, `SegmentedControl`, `ScrollArea`, `Button`, `Slider`, `Switch`, `Select`, `Input`, `SearchField`, `Progress`, `Modal`, and `Sheet`, paired with a dynamic `data-glisse-backdrop` ambient canvas that syncs with the active sticker's palette.
- **Full Headless Core (`src/core/headless.js`):**
  - Exact **CIEDE2000** color matching & non-destructive Lottie AST pipeline.
  - **104 Ready-Made Templates** including the dedicated **🦆 Utya Duck** category (Lime, Orange, Pink, Red Cyan-Beak) with automatic yellow Utya Duck detection.
  - **Protected Color Locks (`🔒`):** Shield eyes, beak, or any chosen color across single-sticker edits and batch processing.
  - **Web Worker Batch Engine & Bulletproof Pack Grid:** Parallel 6× decoding, automatic 64KB Telegram fitting, clean `.tgs` export (never appends `.gz`), and a fixed-row `IntersectionObserver` Pack Grid Showcase tested for 56–200+ stickers.
  - **Diff-to-Template Extractor & `.tgsbundle` Sharing:** Compare 2 stickers to extract exact color rules and share categories via `.tgsbundle` files or compact `TGSBUNDLE:v1:...` Telegram share codes.

## Local Development
```bash
npm install
npm run dev
```

## Build & Typecheck
```bash
npm run typecheck
npm run build
```
