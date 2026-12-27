export type LottieJSON = Record<string, any>;

export interface ColorRule {
  id: string;
  source: string;
  target: string;
  tolerance: number;
  enabled: boolean;
  label?: string;
}

export interface ColorAdjustments {
  hue: number;
  saturation: number;
  lightness: number;
  contrast: number;
  grayscale: boolean;
  invert: boolean;
}

export interface ColorNode {
  path: string;
  nodeKey: string;
  kind: string;
  layerName: string;
  layerKey: string;
  shapeName: string;
  hex: string;
  lab: { L: number; a: number; b: number };
}

export interface ColorCluster {
  hex: string;
  count: number;
  nodes: ColorNode[];
}

export interface LayerTreeItem {
  layerKey: string;
  opacityKey: string;
  name: string;
  opacity: number;
  colorNodes: ColorNode[];
  gradients: any[];
}

export interface ConceptTemplate {
  id: string;
  name: string;
  group?: string;
  description?: string;
  mode: "exact" | "palette" | "hybrid";
  defaultTolerance?: number;
  previewType?: string | null;
  previewColors?: {
    body: string;
    stroke: string;
    highlight: string;
    beak: string;
    beakStroke: string;
    beakHighlight: string;
    mouth: string;
  } | null;
  mappings: ColorRule[];
  palette: string[];
  adjustments?: ColorAdjustments;
  createdAt?: number;
}

export interface DetectedPack {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  group: string | null;
  lockLabel: string;
  protectedColors: string[];
}

export interface BatchItem {
  id: string;
  name: string;
  originalLottie: LottieJSON;
  originalBytes: number;
  outputLottie: LottieJSON | null;
  outputBytes: number;
  outputGzip: Uint8Array | null;
  mutations: number;
  optLevel: string;
  status: "ready" | "processing" | "done" | "error";
}

export interface LegibilityResult {
  lightRatio: number;
  darkRatio: number;
  lightOk: boolean;
  darkOk: boolean;
  status: string;
  label: string;
}

export interface ComplianceResult {
  passed: boolean;
  hasWarnings: boolean;
  issues: string[];
  legibility: LegibilityResult | null;
}

export function setToastHandler(fn: (msg: string, type?: string, duration?: number) => void): void;
export function setBatchProgressHandler(fn: (done: number, total: number, text?: string) => void): void;
export function defaultAdjustments(): ColorAdjustments;
export function renderStaticThumbnail(canvasEl: HTMLCanvasElement, lottieObj: LottieJSON, frameRatio?: number): void;
export function getConceptPreviewPalette(c: ConceptTemplate): string[];
export function renderThemeSampleSvg(c: ConceptTemplate, shape?: "prism" | "ghost" | "emblem"): string;

export const nativeRenderer: {
  renderFrame(ctx: CanvasRenderingContext2D, lottie: LottieJSON, frame: number, w: number, h: number): void;
};

export const Config: Record<string, any>;
export const Utils: {
  clamp(v: number, lo: number, hi: number): number;
  uid(prefix?: string): string;
  deepClone<T>(obj: T): T;
  formatBytes(bytes: number): string;
  stripExt(name: string): string;
  sanitizeTgsName(name: string): string;
  downloadBlob(blob: Blob, filename: string): void;
  escapeHtml(str: string): string;
};
export const Bus: {
  on(ev: string, fn: (...args: any[]) => void): () => void;
  emit(ev: string, ...args: any[]): void;
};
export const Storage: Record<string, any>;
export const Store: {
  state: Record<string, any>;
  pushHistory(label?: string): void;
  undo(): boolean;
  redo(): boolean;
  clearHistory(): void;
  getHistoryInfo(): { canUndo: boolean; canRedo: boolean };
  resetAdjustments(): void;
};
export const ColorMath: {
  normalizeHex(input: string, fallback?: string): string;
  isValidHex(input: string): boolean;
  hexToRgb(hex: string): { r: number; g: number; b: number };
  rgbToHex(r: number, g: number, b: number): string;
  luminance(hex: string): number;
  contrastRatio(hex1: string, hex2: string): number;
  deltaEHex(hex1: string, hex2: string): number;
  applyAdjustments(hex: string, adj: ColorAdjustments): string;
};
export const TgsCodec: {
  decodeFile(file: File): Promise<{ name: string; lottie: LottieJSON; originalBytes: number }>;
  encodeToTgsBytes(lottie: LottieJSON, opts?: { optimize?: boolean }): Promise<Uint8Array>;
  estimateTgsSize(lottie: LottieJSON, optimize?: boolean): Promise<number>;
};
export const ZipBuilder: any;
export const LottieAST: {
  scanLottie(lottie: LottieJSON): { colorNodes: ColorNode[]; layerTree: LayerTreeItem[]; stats: any };
  clusterColors(nodes: ColorNode[], tol?: number): ColorCluster[];
  applyRecolorPipeline(lottie: LottieJSON, opts: Record<string, any>): { workingLottie: LottieJSON; diffs: any[] };
  autoFitTelegram64KB(lottie: LottieJSON): Promise<{ lottie: LottieJSON; gzipBytes: Uint8Array; bytes: number; fits64KB: boolean; level: string }>;
  compareAndExtractTemplate(lottieA: LottieJSON, lottieB: LottieJSON, nameA?: string, nameB?: string): any;
  analyzeTemplateMatch(lottie: LottieJSON, concept: ConceptTemplate, mode?: string): any;
  detectStickerProfile(lottie: LottieJSON, nodes?: ColorNode[], layers?: LayerTreeItem[]): DetectedPack | null;
  recommendTopThemes(lottie: LottieJSON, nodes: ColorNode[], allConcepts: ConceptTemplate[], profile?: DetectedPack | null): ConceptTemplate[];
  checkTelegramLegibility(lottie: LottieJSON): LegibilityResult;
  checkTelegramCompliance(lottie: LottieJSON, bytes?: number): ComplianceResult;
};
export const Concepts: {
  getAll(): ConceptTemplate[];
  getById(id: string): ConceptTemplate | undefined;
  getGroups(): string[];
  upsert(data: Partial<ConceptTemplate>): ConceptTemplate;
  remove(id: string): void;
  applyToStudio(id: string, mode?: string): boolean;
  exportLibrary(): void;
  exportBundleFile(groupKey?: string): number;
  encodeBundleShareCode(groupKey?: string): { code: string; count: number } | null;
  importBundleShareCode(raw: string): number;
  importFromFile(file: File): Promise<number>;
};
export const Batch: {
  addFiles(fileList: FileList | File[]): Promise<void>;
  addDemoBatch(): void;
  removeItem(id: string): void;
  clear(): void;
  processAll(conceptSelectorValue: string, optimize?: boolean): Promise<void>;
  optimizeHeavyOnly(): Promise<void>;
  downloadSingle(id: string, pattern?: string, conceptLabel?: string): void;
  downloadAllZip(pattern?: string, conceptLabel?: string): Promise<void>;
};
export const Demos: {
  createPrismCore(): LottieJSON;
  createKawaiiGhost(): LottieJSON;
  createKineticEmblem(): LottieJSON;
  loadByKey(key: string): { name: string; lottie: LottieJSON } | null;
};
