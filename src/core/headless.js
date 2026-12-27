// @ts-nocheck
/* ============================================================================
   TGS COLOR STUDIO — HEADLESS CORE ENGINE (ESM)
   Extracted 100% intact from v4.2.1: CIEDE2000 ColorMath, Lottie AST,
   Protected Color Locks, 4 Official Utya Duck + 100 Curated Templates,
   Web Worker Batch Engine, Pure-JS ZIP Builder, Native Canvas2D Renderer,
   Telegram 64KB Auto-Fitter, Diff-to-Template, Legibility & .tgsbundle Codec.
   ============================================================================ */

const globalRoot = typeof window !== "undefined" ? window : globalThis;
if (typeof globalThis.location === "undefined") { globalThis.location = { protocol: "https:", origin: "https://localhost", href: "https://localhost/" }; }
const NS = (globalRoot.TGSStudio = globalRoot.TGSStudio || {});

// Bridge for headless toast notifications into React UI
let _toastHandler = null;
let _batchProgressHandler = null;
NS.UI = {
  toast(msg, type = "info", duration = 2600) {
    if (_toastHandler) _toastHandler(msg, type, duration);
  },
};

export function setToastHandler(fn) {
  _toastHandler = fn;
}
export function setBatchProgressHandler(fn) {
  _batchProgressHandler = fn;
}

(function (NS) {
"use strict";
const CONFIG = {
VERSION: "4.2.1",
CATALOG_VERSION: "3.9.6",
STORAGE_KEYS: {
CONCEPTS: "tgs_color_studio_concepts_v1",
PREFS: "tgs_color_studio_prefs_v3",
CATALOG_VER: "tgs_color_studio_catalog_ver",
},
TELEGRAM_SPEC: {
WIDTH: 512,
HEIGHT: 512,
MAX_BYTES: 64 * 1024, 
MAX_DURATION_SEC: 3.05,
VALID_FPS: [30, 60],
},
MAX_HISTORY: 40,
LOTTIE_CDN_URLS: [
"https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie.min.js",
"https://cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie.min.js",
"https://fastly.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie.min.js",
"https://gcore.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie.min.js",
"https://unpkg.com/lottie-web@5.12.2/build/player/lottie.min.js",
],
};
const I18N = {
fa: {
openFile: "باز کردن TGS",
loadDemo: "✨ استیکرهای نمونه...",
tabStudio: "استودیو",
tabConcepts: "کانسپت‌ها",
tabBatch: "پردازش گروهی",
tabInspector: "بازرس ساختار",
exportTgs: "خروجی TGS",
paletteTab: "پالت رنگ‌ها",
layersTab: "لایه‌ها",
clusterTol: "تلورانس ادغام رنگ مشابه (ΔE):",
eyedropper: "قطره‌چکان",
sysPicker: "سیستمی",
compare: "قبل/بعد",
dropTitle: "فایل TGS یا Lottie JSON را اینجا رها کن",
dropDesc: "روی هر نقطه از پیش‌نمایش متحرک با قطره‌چکان کلیک کن تا کد رنگش رو تشخیص بده و زنده جایگزین کنی — یا با یک کلیک کانسپت آماده روش اعمال کنی.",
rulesTab: "قوانین رنگ",
quickConceptsTab: "کانسپت‌ها",
toastLoaded: "فایل با موفقیت بارگذاری شد",
toastExported: "فایل خروجی آماده و دانلود شد",
toastConceptSaved: "کانسپت با موفقیت ذخیره شد",
toastConceptApplied: "کانسپت روی استیکر اعمال شد",
toastTransparentPixel: "نقطه انتخاب‌شده شفاف است — روی بخش رنگی استیکر کلیک کن",
toastCopied: "کپی شد",
toastUndo: "بازگشت انجام شد",
toastRedo: "جلو رفتن انجام شد",
allGroups: "همه دسته‌ها",
},
en: {
openFile: "Open TGS",
loadDemo: "✨ Demo Stickers...",
tabStudio: "Studio",
tabConcepts: "Concepts",
tabBatch: "Batch Engine",
tabInspector: "Inspector",
exportTgs: "Export TGS",
paletteTab: "Palette",
layersTab: "Layers",
clusterTol: "Merge Tolerance (ΔE):",
eyedropper: "Eyedropper",
sysPicker: "System",
compare: "Before/After",
dropTitle: "Drop a .TGS or Lottie .JSON file here",
dropDesc: "Click any color on the live animated preview with the Eyedropper to detect its code and replace it live — or apply a saved Concept in one click.",
rulesTab: "Color Rules",
quickConceptsTab: "Concepts",
toastLoaded: "Sticker loaded successfully",
toastExported: "Output file exported",
toastConceptSaved: "Concept saved to library",
toastConceptApplied: "Concept applied to sticker",
toastTransparentPixel: "Clicked pixel is transparent — pick a colored region",
toastCopied: "Copied to clipboard",
toastUndo: "Undid last change",
toastRedo: "Redid change",
allGroups: "All Groups",
},
};
NS.Config = CONFIG;
NS.I18N = I18N;
})(NS);
(function (NS) {
"use strict";
class EventBus {
constructor() {
this._listeners = new Map();
}
on(event, fn) {
if (!this._listeners.has(event)) this._listeners.set(event, new Set());
this._listeners.get(event).add(fn);
return () => this.off(event, fn);
}
off(event, fn) {
const set = this._listeners.get(event);
if (set) set.delete(fn);
}
emit(event, payload) {
const set = this._listeners.get(event);
if (!set) return;
for (const fn of set) {
try {
fn(payload);
} catch (err) {
console.error(`[EventBus] Error in listener for "${event}":`, err);
}
}
}
}
const Utils = {
uid(prefix = "id") {
return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
},
deepClone(obj) {
if (obj === null || typeof obj !== "object") return obj;
if (typeof structuredClone === "function") {
try {
return structuredClone(obj);
} catch (_) {}
}
return JSON.parse(JSON.stringify(obj));
},
clamp(v, min, max) {
return Math.max(min, Math.min(max, v));
},
debounce(fn, wait = 120) {
let timer = null;
return function (...args) {
clearTimeout(timer);
timer = setTimeout(() => fn.apply(this, args), wait);
};
},
formatBytes(bytes) {
if (bytes == null || isNaN(bytes)) return "-- KB";
if (bytes < 1024) return `${bytes} B`;
return `${(bytes / 1024).toFixed(1)} KB`;
},
escapeHtml(str) {
return String(str ?? "")
.replace(/&/g, "&amp;")
.replace(/</g, "&lt;")
.replace(/>/g, "&gt;")
.replace(/"/g, "&quot;")
.replace(/'/g, "&#39;");
},
downloadBlob(blob, filename) {
const url = URL.createObjectURL(blob);
const a = document.createElement("a");
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
setTimeout(() => {
document.body.removeChild(a);
URL.revokeObjectURL(url);
}, 250);
},
stripExt(name) {
return String(name || "sticker").replace(/(\.tgs|\.gz|\.json)+$/gi, "");
},
sanitizeTgsName(name) {
const clean = String(name || "sticker_recolored")
.trim()
.replace(/(\.tgs|\.gz|\.json)+$/gi, "")
.replace(/[\\/:*?"<>|]+/g, "_") || "sticker_recolored";
return `${clean}.tgs`;
},
};
function defaultAdjustments() {
return {
hue: 0,
saturation: 0,
lightness: 0,
contrast: 0,
grayscale: false,
invert: false,
};
}
class Store {
constructor(bus) {
this.bus = bus;
this.state = {
lang: "fa",
theme: "light",
activeView: "studio",
engine: "native", 
userPinnedEngine: false,
lottieLibReady: false,
fileName: null,
originalSizeBytes: 0,
estimatedTgsBytes: 0,
originalLottie: null,
workingLottie: null,
hiddenLayers: new Set(),
colorNodes: [],       
colorClusters: [],    
layerTree: [],        
mutationDiffs: [],    
clusterTolerance: 3.0,
rules: [],            
layerOverrides: {},   
opacityOverrides: {}, 
lockedColors: [],     
detectedPack: null,   
adjustments: defaultAdjustments(),
activeConceptId: null,
activePaletteRemap: null, 
lastMatchReport: null,
activeTool: "eyedropper", 
sampleSource: "original", 
splitEnabled: false,
splitPos: 0.5,
zoom: 1,
panX: 0,
panY: 0,
canvasBg: "checker",
playing: true,
loop: true,
pingPong: false,
speed: 1.0,
currentFrame: 0,
totalFrames: 60,
fps: 60,
pickedPixel: null,    
selectedClusterHex: null,
conceptFilterGroup: "ALL",
conceptSearch: "",
conceptPreviewShape: "prism", 
batchItems: [],       
};
this._undoStack = [];
this._redoStack = [];
this._loadPrefs();
}
_loadPrefs() {
try {
const raw = localStorage.getItem(NS.Config.STORAGE_KEYS.PREFS);
if (!raw) return;
const prefs = JSON.parse(raw);
if (prefs.lang === "fa" || prefs.lang === "en") this.state.lang = prefs.lang;
if (prefs.theme === "dark" || prefs.theme === "light") this.state.theme = prefs.theme;
} catch (_) {}
}
savePrefs() {
try {
localStorage.setItem(
NS.Config.STORAGE_KEYS.PREFS,
JSON.stringify({ lang: this.state.lang, theme: this.state.theme })
);
} catch (_) {}
}
t(key) {
const dict = NS.I18N[this.state.lang] || NS.I18N.fa;
return dict[key] || key;
}
_captureSnapshot() {
return Utils.deepClone({
rules: this.state.rules,
layerOverrides: this.state.layerOverrides,
opacityOverrides: this.state.opacityOverrides,
lockedColors: this.state.lockedColors,
adjustments: this.state.adjustments,
activeConceptId: this.state.activeConceptId,
activePaletteRemap: this.state.activePaletteRemap,
});
}
pushHistory(label = "") {
this._undoStack.push({ snap: this._captureSnapshot(), label });
if (this._undoStack.length > NS.Config.MAX_HISTORY) {
this._undoStack.shift();
}
this._redoStack = [];
this.bus.emit("history:changed", this.getHistoryInfo());
}
undo() {
if (!this._undoStack.length) return false;
this._redoStack.push({ snap: this._captureSnapshot(), label: "redo" });
const prev = this._undoStack.pop();
this._restoreSnapshot(prev.snap);
this.bus.emit("history:changed", this.getHistoryInfo());
this.bus.emit("pipeline:recompute");
return true;
}
redo() {
if (!this._redoStack.length) return false;
this._undoStack.push({ snap: this._captureSnapshot(), label: "undo" });
const next = this._redoStack.pop();
this._restoreSnapshot(next.snap);
this.bus.emit("history:changed", this.getHistoryInfo());
this.bus.emit("pipeline:recompute");
return true;
}
_restoreSnapshot(snap) {
this.state.rules = Utils.deepClone(snap.rules || []);
this.state.layerOverrides = Utils.deepClone(snap.layerOverrides || {});
this.state.opacityOverrides = Utils.deepClone(snap.opacityOverrides || {});
this.state.lockedColors = Array.isArray(snap.lockedColors) ? [...snap.lockedColors] : [];
this.state.adjustments = Utils.deepClone(snap.adjustments || defaultAdjustments());
this.state.activeConceptId = snap.activeConceptId || null;
this.state.activePaletteRemap = snap.activePaletteRemap ? [...snap.activePaletteRemap] : null;
}
clearHistory() {
this._undoStack = [];
this._redoStack = [];
this.bus.emit("history:changed", this.getHistoryInfo());
}
getHistoryInfo() {
return {
canUndo: this._undoStack.length > 0,
canRedo: this._redoStack.length > 0,
undoCount: this._undoStack.length,
redoCount: this._redoStack.length,
};
}
resetAdjustments() {
this.state.adjustments = defaultAdjustments();
}
}
class PersistentStorage {
constructor() {
this.dbName = "TGSStudioVaultDB";
this.storeName = "kv";
this._dbPromise = null;
this.localOk = this._probeLocalStorage();
this.idbOk = false;
this.isOpaqueOrigin =
location.protocol === "content:" ||
location.origin === "null" ||
location.protocol === "about:";
this.isFileProtocol = location.protocol === "file:";
this.ready = this._initAsync();
}
_probeLocalStorage() {
try {
const k = "__tgs_probe_" + Date.now();
localStorage.setItem(k, "1");
const v = localStorage.getItem(k);
localStorage.removeItem(k);
return v === "1";
} catch (_) {
return false;
}
}
_openDb() {
if (this._dbPromise) return this._dbPromise;
this._dbPromise = new Promise((resolve) => {
if (typeof indexedDB === "undefined") return resolve(null);
try {
const req = indexedDB.open(this.dbName, 1);
req.onupgradeneeded = () => {
const db = req.result;
if (!db.objectStoreNames.contains(this.storeName)) {
db.createObjectStore(this.storeName);
}
};
req.onsuccess = () => resolve(req.result);
req.onerror = () => resolve(null);
req.onblocked = () => resolve(null);
} catch (_) {
resolve(null);
}
});
return this._dbPromise;
}
async _initAsync() {
try {
if (navigator.storage && typeof navigator.storage.persist === "function") {
navigator.storage.persist().catch(() => {});
}
} catch (_) {}
const db = await this._openDb();
if (db) {
try {
const ok = await this._idbSet("__probe__", "1");
const val = ok ? await this._idbGet("__probe__") : null;
this.idbOk = val === "1";
} catch (_) {
this.idbOk = false;
}
}
NS.Bus.emit("storage:status", this.getStatus());
return this.getStatus();
}
_idbGet(key) {
return new Promise(async (resolve) => {
const db = await this._openDb();
if (!db) return resolve(null);
try {
const tx = db.transaction(this.storeName, "readonly");
const req = tx.objectStore(this.storeName).get(key);
req.onsuccess = () => resolve(req.result ?? null);
req.onerror = () => resolve(null);
} catch (_) {
resolve(null);
}
});
}
_idbSet(key, val) {
return new Promise(async (resolve) => {
const db = await this._openDb();
if (!db) return resolve(false);
try {
const tx = db.transaction(this.storeName, "readwrite");
tx.objectStore(this.storeName).put(val, key);
tx.oncomplete = () => resolve(true);
tx.onerror = () => resolve(false);
} catch (_) {
resolve(false);
}
});
}
getSync(key) {
if (!this.localOk) return null;
try {
const raw = localStorage.getItem(key);
return raw ? JSON.parse(raw) : null;
} catch (_) {
return null;
}
}
async getAsync(key) {
const idbVal = await this._idbGet(key);
if (idbVal != null) return idbVal;
return this.getSync(key);
}
set(key, value) {
let wroteLocal = false;
if (this.localOk) {
try {
localStorage.setItem(key, JSON.stringify(value));
wroteLocal = true;
} catch (err) {
console.warn("[Storage] localStorage write failed:", err);
}
}
this._idbSet(key, value).catch(() => {});
return wroteLocal || this.idbOk;
}
getStatus() {
const canPersist = (this.localOk || this.idbOk) && !this.isOpaqueOrigin;
const warnEphemeral =
!canPersist ||
(this.isFileProtocol && !this.idbOk);
return {
canPersist,
warnEphemeral,
localOk: this.localOk,
idbOk: this.idbOk,
isOpaqueOrigin: this.isOpaqueOrigin,
isFileProtocol: this.isFileProtocol,
};
}
readEmbeddedData() {
try {
const el = document.getElementById("tgsEmbeddedData");
if (!el || !el.textContent) return null;
return JSON.parse(el.textContent);
} catch (_) {
return null;
}
}
async exportSelfContainedHtml(conceptsList) {
let baseHtml = window.__TGS_PRISTINE_HTML__;
if (!baseHtml && (location.protocol === "https:" || location.protocol === "http:")) {
try {
const resp = await fetch("./index.html", { cache: "force-cache" });
if (resp.ok) baseHtml = await resp.text();
} catch (_) {}
}
if (!baseHtml) {
baseHtml = "<!DOCTYPE html>\n" + document.documentElement.outerHTML;
}
const payload = JSON.stringify({
savedAt: new Date().toISOString(),
concepts: conceptsList,
}).replace(/<\//g, "<\\/");
const tagRegex = /(<script id="tgsEmbeddedData" type="application\/json">)[\s\S]*?(<\/script>)/;
if (!tagRegex.test(baseHtml)) {
throw new Error("بخش تگ ذخیره‌سازی داخلی پیدا نشد.");
}
const updatedHtml = baseHtml.replace(tagRegex, (_, openTag, closeTag) => `${openTag}${payload}${closeTag}`);
const blob = new Blob([updatedHtml], { type: "text/html;charset=utf-8" });
NS.Utils.downloadBlob(blob, "TGS_Color_Studio_MyThemes.html");
}
}
NS.Utils = Utils;
NS.Bus = new EventBus();
NS.Storage = new PersistentStorage();
NS.Store = new Store(NS.Bus);
NS.defaultAdjustments = defaultAdjustments;
})(NS);
(function (NS) {
"use strict";
const clamp = NS.Utils.clamp;
const ColorMath = {
normalizeHex(input, fallback = "#000000") {
if (typeof input !== "string") return fallback;
let h = input.trim().replace(/^#/, "");
if (/^[0-9a-fA-F]{3}$/.test(h)) {
h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
}
if (/^[0-9a-fA-F]{8}$/.test(h)) {
h = h.slice(0, 6);
}
if (!/^[0-9a-fA-F]{6}$/.test(h)) return fallback;
return "#" + h.toUpperCase();
},
isValidHex(input) {
if (typeof input !== "string") return false;
const h = input.trim().replace(/^#/, "");
return /^[0-9a-fA-F]{3}$/.test(h) || /^[0-9a-fA-F]{6}$/.test(h);
},
hexToRgb(hex) {
const n = this.normalizeHex(hex).slice(1);
return {
r: parseInt(n.slice(0, 2), 16),
g: parseInt(n.slice(2, 4), 16),
b: parseInt(n.slice(4, 6), 16),
};
},
rgbToHex(r, g, b) {
const toHex = (v) =>
clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0").toUpperCase();
return "#" + toHex(r) + toHex(g) + toHex(b);
},
lottieToRgb(arr) {
if (!Array.isArray(arr) || arr.length < 3) return { r: 0, g: 0, b: 0 };
const r0 = Number(arr[0]) || 0;
const g0 = Number(arr[1]) || 0;
const b0 = Number(arr[2]) || 0;
const is255 = r0 > 1.01 || g0 > 1.01 || b0 > 1.01;
const scale = is255 ? 1 : 255;
return {
r: clamp(Math.round(r0 * scale), 0, 255),
g: clamp(Math.round(g0 * scale), 0, 255),
b: clamp(Math.round(b0 * scale), 0, 255),
was255: is255,
};
},
hexToLottieRgb(hex, as255 = false) {
const { r, g, b } = this.hexToRgb(hex);
if (as255) return [r, g, b];
return [
Number((r / 255).toFixed(4)),
Number((g / 255).toFixed(4)),
Number((b / 255).toFixed(4)),
];
},
rgbToHsl(r, g, b) {
r /= 255;
g /= 255;
b /= 255;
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
case b:
h = (r - g) / d + 4;
break;
}
h *= 60;
}
return { h, s: s * 100, l: l * 100 };
},
hslToRgb(h, s, l) {
h = ((h % 360) + 360) % 360;
s = clamp(s, 0, 100) / 100;
l = clamp(l, 0, 100) / 100;
const c = (1 - Math.abs(2 * l - 1)) * s;
const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
const m = l - c / 2;
let r = 0, g = 0, b = 0;
if (h < 60) { r = c; g = x; b = 0; }
else if (h < 120) { r = x; g = c; b = 0; }
else if (h < 180) { r = 0; g = c; b = x; }
else if (h < 240) { r = 0; g = x; b = c; }
else if (h < 300) { r = x; g = 0; b = c; }
else { r = c; g = 0; b = x; }
return {
r: Math.round((r + m) * 255),
g: Math.round((g + m) * 255),
b: Math.round((b + m) * 255),
};
},
luminance(hex) {
const { r, g, b } = this.hexToRgb(hex);
const lin = (c) => {
const s = c / 255;
return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};
return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
},
contrastRatio(hex1, hex2) {
const l1 = this.luminance(hex1);
const l2 = this.luminance(hex2);
const hi = Math.max(l1, l2);
const lo = Math.min(l1, l2);
return (hi + 0.05) / (lo + 0.05);
},
rgbToLab(r, g, b) {
const pivotRgb = (v) => {
v /= 255;
return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92;
};
const rl = pivotRgb(r);
const gl = pivotRgb(g);
const bl = pivotRgb(b);
let x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
let y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750) / 1.00000;
let z = (rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041) / 1.08883;
const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
x = f(x);
y = f(y);
z = f(z);
return {
L: 116 * y - 16,
a: 500 * (x - y),
b: 200 * (y - z),
};
},
hexToLab(hex) {
const { r, g, b } = this.hexToRgb(hex);
return this.rgbToLab(r, g, b);
},
deltaE2000(lab1, lab2) {
const rad = (deg) => (deg * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const avgL = (lab1.L + lab2.L) / 2;
const C1 = Math.hypot(lab1.a, lab1.b);
const C2 = Math.hypot(lab2.a, lab2.b);
const avgC = (C1 + C2) / 2;
const avgC7 = Math.pow(avgC, 7);
const G = 0.5 * (1 - Math.sqrt(avgC7 / (avgC7 + 6103515625))); 
const a1p = (1 + G) * lab1.a;
const a2p = (1 + G) * lab2.a;
const C1p = Math.hypot(a1p, lab1.b);
const C2p = Math.hypot(a2p, lab2.b);
const avgCp = (C1p + C2p) / 2;
const hp = (b, ap) => {
if (b === 0 && ap === 0) return 0;
const h = deg(Math.atan2(b, ap));
return h >= 0 ? h : h + 360;
};
const h1p = hp(lab1.b, a1p);
const h2p = hp(lab2.b, a2p);
const dLp = lab2.L - lab1.L;
const dCp = C2p - C1p;
let dhp = 0;
if (C1p * C2p !== 0) {
const diff = h2p - h1p;
if (Math.abs(diff) <= 180) dhp = diff;
else if (diff > 180) dhp = diff - 360;
else dhp = diff + 360;
}
const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dhp / 2));
let avgHp = h1p + h2p;
if (C1p * C2p !== 0) {
if (Math.abs(h1p - h2p) <= 180) avgHp = (h1p + h2p) / 2;
else if (h1p + h2p < 360) avgHp = (h1p + h2p + 360) / 2;
else avgHp = (h1p + h2p - 360) / 2;
}
const T =
1 -
0.17 * Math.cos(rad(avgHp - 30)) +
0.24 * Math.cos(rad(2 * avgHp)) +
0.32 * Math.cos(rad(3 * avgHp + 6)) -
0.20 * Math.cos(rad(4 * avgHp - 63));
const dTheta = 30 * Math.exp(-Math.pow((avgHp - 275) / 25, 2));
const avgCp7 = Math.pow(avgCp, 7);
const RC = 2 * Math.sqrt(avgCp7 / (avgCp7 + 6103515625));
const avgL50sq = Math.pow(avgL - 50, 2);
const SL = 1 + (0.015 * avgL50sq) / Math.sqrt(20 + avgL50sq);
const SC = 1 + 0.045 * avgCp;
const SH = 1 + 0.015 * avgCp * T;
const RT = -Math.sin(rad(2 * dTheta)) * RC;
const tL = dLp / SL;
const tC = dCp / SC;
const tH = dHp / SH;
return Math.sqrt(tL * tL + tC * tC + tH * tH + RT * tC * tH);
},
deltaEHex(hex1, hex2) {
const h1 = this.normalizeHex(hex1);
const h2 = this.normalizeHex(hex2);
if (h1 === h2) return 0;
return this.deltaE2000(this.hexToLab(h1), this.hexToLab(h2));
},
applyAdjustments(hex, adj) {
if (!adj) return this.normalizeHex(hex);
const hasAny =
adj.hue !== 0 ||
adj.saturation !== 0 ||
adj.lightness !== 0 ||
adj.contrast !== 0 ||
adj.grayscale ||
adj.invert;
if (!hasAny) return this.normalizeHex(hex);
let { r, g, b } = this.hexToRgb(hex);
if (adj.contrast !== 0) {
const c = (adj.contrast / 100) * 255;
const factor = (259 * (c + 255)) / (255 * (259 - c));
r = clamp(factor * (r - 128) + 128, 0, 255);
g = clamp(factor * (g - 128) + 128, 0, 255);
b = clamp(factor * (b - 128) + 128, 0, 255);
}
if (adj.grayscale) {
const y = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
r = y;
g = y;
b = y;
}
if (adj.hue !== 0 || adj.saturation !== 0 || adj.lightness !== 0) {
const hsl = this.rgbToHsl(r, g, b);
hsl.h = (hsl.h + adj.hue + 360) % 360;
hsl.s = clamp(hsl.s + adj.saturation, 0, 100);
hsl.l = clamp(hsl.l + adj.lightness, 0, 100);
const rgb2 = this.hslToRgb(hsl.h, hsl.s, hsl.l);
r = rgb2.r;
g = rgb2.g;
b = rgb2.b;
}
if (adj.invert) {
r = 255 - r;
g = 255 - g;
b = 255 - b;
}
return this.rgbToHex(r, g, b);
},
lerpHex(hexA, hexB, t) {
const a = this.hexToRgb(hexA);
const b = this.hexToRgb(hexB);
const u = clamp(t, 0, 1);
return this.rgbToHex(
a.r + (b.r - a.r) * u,
a.g + (b.g - a.g) * u,
a.b + (b.b - a.b) * u
);
},
generateHarmonyPalette(count = 5) {
const baseHue = Math.floor(Math.random() * 360);
const schemes = [
[0, 30, 180, 210, 60],
[0, 120, 240, 60, 180],
[0, 15, -15, 165, 195],
[0, 40, 80, 200, 220],
];
const offsets = schemes[Math.floor(Math.random() * schemes.length)];
const out = [];
for (let i = 0; i < count; i++) {
const h = (baseHue + offsets[i % offsets.length] + 360) % 360;
const s = clamp(52 + ((i * 17) % 38), 30, 92);
const l = clamp(14 + (i / Math.max(1, count - 1)) * 74, 12, 92);
const rgb = this.hslToRgb(h, s, l);
out.push(this.rgbToHex(rgb.r, rgb.g, rgb.b));
}
return out.sort((a, b) => this.luminance(a) - this.luminance(b));
},
};
NS.ColorMath = ColorMath;
})(NS);
(function (NS) {
"use strict";
const TgsCodec = {
isGzip(bytes) {
return bytes && bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
},
async decodeFile(file) {
const buffer = await file.arrayBuffer();
const bytes = new Uint8Array(buffer);
const jsonObj = await this.decodeBytes(bytes);
return {
name: file.name,
originalBytes: bytes.byteLength,
lottie: jsonObj,
};
},
async decodeBytes(bytes) {
let text;
if (this.isGzip(bytes)) {
if (typeof DecompressionStream === "undefined") {
throw new Error("مرورگر شما از DecompressionStream پشتیبانی نمی‌کند (Chrome/Edge/Firefox بروز نیاز است).");
}
const ds = new DecompressionStream("gzip");
const stream = new Blob([bytes]).stream().pipeThrough(ds);
text = await new Response(stream).text();
} else {
text = new TextDecoder("utf-8").decode(bytes);
}
const parsed = JSON.parse(text);
if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.layers)) {
throw new Error("ساختار فایل Lottie/TGS معتبر نیست (آرایه layers یافت نشد).");
}
return parsed;
},
async encodeToTgsBytes(lottieObj, options = {}) {
const prepared = options.optimize
? NS.LottieAST.optimizeForTelegram(lottieObj)
: NS.Utils.deepClone(lottieObj);
if (prepared.tgs === undefined) prepared.tgs = 1;
const jsonStr = JSON.stringify(prepared);
const rawBytes = new TextEncoder().encode(jsonStr);
if (typeof CompressionStream === "undefined") {
throw new Error("مرورگر شما از CompressionStream برای ساخت فایل .tgs پشتیبانی نمی‌کند.");
}
const cs = new CompressionStream("gzip");
const stream = new Blob([rawBytes]).stream().pipeThrough(cs);
const compressedBuf = await new Response(stream).arrayBuffer();
return new Uint8Array(compressedBuf);
},
async estimateTgsSize(lottieObj, optimize = true) {
try {
const bytes = await this.encodeToTgsBytes(lottieObj, { optimize });
return bytes.byteLength;
} catch (_) {
return new TextEncoder().encode(JSON.stringify(lottieObj)).byteLength;
}
},
};
const ZipBuilder = (function () {
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
let c = n;
for (let k = 0; k < 8; k++) {
c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
}
crcTable[n] = c >>> 0;
}
function crc32(bytes) {
let crc = 0xffffffff;
for (let i = 0; i < bytes.length; i++) {
crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
}
return (crc ^ 0xffffffff) >>> 0;
}
function build(entries) {
const enc = new TextEncoder();
const now = new Date();
const dosTime =
((now.getHours() & 0x1f) << 11) |
((now.getMinutes() & 0x3f) << 5) |
((now.getSeconds() >> 1) & 0x1f);
const dosDate =
(((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
(((now.getMonth() + 1) & 0x0f) << 5) |
(now.getDate() & 0x1f);
const localChunks = [];
const centralChunks = [];
let offset = 0;
for (const entry of entries) {
const nameBytes = enc.encode(entry.name);
const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
const crc = crc32(data);
const size = data.byteLength;
const lh = new Uint8Array(30 + nameBytes.length);
const lhv = new DataView(lh.buffer);
lhv.setUint32(0, 0x04034b50, true); 
lhv.setUint16(4, 20, true);         
lhv.setUint16(6, 0x0800, true);     
lhv.setUint16(8, 0, true);          
lhv.setUint16(10, dosTime, true);
lhv.setUint16(12, dosDate, true);
lhv.setUint32(14, crc, true);
lhv.setUint32(18, size, true);
lhv.setUint32(22, size, true);
lhv.setUint16(26, nameBytes.length, true);
lhv.setUint16(28, 0, true);
lh.set(nameBytes, 30);
localChunks.push(lh, data);
const ch = new Uint8Array(46 + nameBytes.length);
const chv = new DataView(ch.buffer);
chv.setUint32(0, 0x02014b50, true);
chv.setUint16(4, 20, true);
chv.setUint16(6, 20, true);
chv.setUint16(8, 0x0800, true);
chv.setUint16(10, 0, true);
chv.setUint16(12, dosTime, true);
chv.setUint16(14, dosDate, true);
chv.setUint32(16, crc, true);
chv.setUint32(20, size, true);
chv.setUint32(24, size, true);
chv.setUint16(28, nameBytes.length, true);
chv.setUint16(30, 0, true);
chv.setUint16(32, 0, true);
chv.setUint16(34, 0, true);
chv.setUint16(36, 0, true);
chv.setUint32(38, 0, true);
chv.setUint32(42, offset, true);
ch.set(nameBytes, 46);
centralChunks.push(ch);
offset += lh.byteLength + size;
}
const centralSize = centralChunks.reduce((s, c) => s + c.byteLength, 0);
const eocd = new Uint8Array(22);
const ev = new DataView(eocd.buffer);
ev.setUint32(0, 0x06054b50, true);
ev.setUint16(4, 0, true);
ev.setUint16(6, 0, true);
ev.setUint16(8, entries.length, true);
ev.setUint16(10, entries.length, true);
ev.setUint32(12, centralSize, true);
ev.setUint32(16, offset, true);
ev.setUint16(20, 0, true);
return new Blob([...localChunks, ...centralChunks, eocd], {
type: "application/zip",
});
}
return { build, crc32 };
})();
NS.TgsCodec = TgsCodec;
NS.ZipBuilder = ZipBuilder;
})(NS);
(function (NS) {
"use strict";
const CM = NS.ColorMath;
const LAYER_TYPE_NAMES = {
0: "Precomp",
1: "Solid",
2: "Image",
3: "Null",
4: "Shape",
5: "Text",
};
function isColorArray(arr) {
return (
Array.isArray(arr) &&
arr.length >= 3 &&
typeof arr[0] === "number" &&
typeof arr[1] === "number" &&
typeof arr[2] === "number"
);
}
function scanLottie(lottie) {
const colorNodes = [];
const layerTree = [];
const stats = {
layers: 0,
precomps: 0,
fills: 0,
strokes: 0,
gradients: 0,
solids: 0,
effects: 0,
keyframes: 0,
};
if (!lottie || !Array.isArray(lottie.layers)) {
return { colorNodes, layerTree, stats };
}
function pushColorNode(info) {
const hex = CM.normalizeHex(info.hex);
const node = {
nodeKey: info.path,
path: info.path,
kind: info.kind, 
animated: Boolean(info.animated),
layerId: info.layerId,
layerName: info.layerName,
shapeName: info.shapeName || "",
hex,
rgb: CM.hexToRgb(hex),
lab: CM.hexToLab(hex),
was255: Boolean(info.was255),
stopIndex: info.stopIndex ?? null,
stopOffset: info.stopOffset ?? null,
gradPath: info.gradPath ?? null,
gradCount: info.gradCount ?? null,
};
colorNodes.push(node);
return node;
}
function scanColorProp(prop, basePath, kind, ctx, layerEntry) {
if (!prop || prop.k == null) return;
if (Array.isArray(prop.k) && prop.k.length > 0 && typeof prop.k[0] === "object" && prop.k[0] !== null) {
prop.k.forEach((kf, ki) => {
if (!kf || typeof kf !== "object") return;
if (isColorArray(kf.s)) {
stats.keyframes++;
const rgb = CM.lottieToRgb(kf.s);
const node = pushColorNode({
path: `${basePath}.k[${ki}].s`,
kind,
animated: true,
hex: CM.rgbToHex(rgb.r, rgb.g, rgb.b),
was255: rgb.was255,
...ctx,
});
layerEntry.colors.push(node);
}
if (isColorArray(kf.e)) {
stats.keyframes++;
const rgb = CM.lottieToRgb(kf.e);
const node = pushColorNode({
path: `${basePath}.k[${ki}].e`,
kind,
animated: true,
hex: CM.rgbToHex(rgb.r, rgb.g, rgb.b),
was255: rgb.was255,
...ctx,
});
layerEntry.colors.push(node);
}
});
} else if (isColorArray(prop.k)) {
const rgb = CM.lottieToRgb(prop.k);
const node = pushColorNode({
path: `${basePath}.k`,
kind,
animated: false,
hex: CM.rgbToHex(rgb.r, rgb.g, rgb.b),
was255: rgb.was255,
...ctx,
});
layerEntry.colors.push(node);
}
}
function _readStaticOpacity(oProp) {
if (!oProp) return 100;
if (typeof oProp.k === "number") return NS.Utils.clamp(Math.round(oProp.k), 0, 100);
if (Array.isArray(oProp.k) && typeof oProp.k[0] === "number") return NS.Utils.clamp(Math.round(oProp.k[0]), 0, 100);
if (Array.isArray(oProp.k) && oProp.k[0] && oProp.k[0].s != null) {
const s0 = Array.isArray(oProp.k[0].s) ? oProp.k[0].s[0] : oProp.k[0].s;
return NS.Utils.clamp(Math.round(Number(s0) || 100), 0, 100);
}
return 100;
}
function scanGradientArray(arr, stopCount, basePath, animated, ctx, layerEntry, kfMeta = null) {
if (!Array.isArray(arr) || stopCount <= 0) return;
const safeCount = Math.min(stopCount, Math.floor(arr.length / 4));
const alphaStops = [];
for (let i = safeCount * 4; i + 1 < arr.length; i += 2) {
alphaStops.push({ offset: Number(arr[i]) || 0, alpha: NS.Utils.clamp(Number(arr[i + 1]) ?? 1, 0, 1) });
}
const getStopAlphaPct = (off) => {
if (!alphaStops.length) return 100;
let best = alphaStops[0], bestD = Infinity;
for (const a of alphaStops) {
const d = Math.abs(a.offset - off);
if (d < bestD) { bestD = d; best = a; }
}
return Math.round(best.alpha * 100);
};
const gradGroup = {
type: "gradient",
gradPath: basePath,
gradBasePath: ctx.gradBasePath || basePath,
opacityPath: ctx.shapeOpacityPath || null,
opacityVal: ctx.shapeOpacityVal ?? 100,
shapeName: ctx.shapeName,
animated,
kfIndex: kfMeta ? kfMeta.ki : null,
kfTime: kfMeta ? kfMeta.t : null,
kfSide: kfMeta ? kfMeta.side : null,
stops: [],
};
for (let s = 0; s < safeCount; s++) {
const idx = s * 4;
const offset = Number(arr[idx]) || 0;
const rgb = CM.lottieToRgb([arr[idx + 1], arr[idx + 2], arr[idx + 3]]);
const alphaPct = getStopAlphaPct(offset);
const node = pushColorNode({
path: `${basePath}#stop${s}`,
kind: "gradient-stop",
animated,
hex: CM.rgbToHex(rgb.r, rgb.g, rgb.b),
was255: rgb.was255,
stopIndex: s,
stopOffset: offset,
gradPath: basePath,
gradCount: safeCount,
...ctx,
});
node.alphaKey = `${basePath}#alpha${s}`;
node.alphaPct = alphaPct;
gradGroup.stops.push(node);
}
if (gradGroup.stops.length > 0) {
layerEntry.gradients.push(gradGroup);
}
}
function scanGradientProp(gObj, basePath, ctx, layerEntry) {
if (!gObj || !gObj.k) return;
const stopCount = Number(gObj.p) || 0;
const prop = gObj.k;
const gCtx = { ...ctx, gradBasePath: basePath };
if (Array.isArray(prop.k) && prop.k.length > 0 && typeof prop.k[0] === "object" && prop.k[0] !== null) {
prop.k.forEach((kf, ki) => {
if (!kf || typeof kf !== "object") return;
const tVal = Math.round(Number(kf.t) || 0);
if (Array.isArray(kf.s)) {
stats.keyframes++;
scanGradientArray(kf.s, stopCount, `${basePath}.k.k[${ki}].s`, true, gCtx, layerEntry, { ki, t: tVal, side: "s" });
}
if (Array.isArray(kf.e)) {
stats.keyframes++;
scanGradientArray(kf.e, stopCount, `${basePath}.k.k[${ki}].e`, true, gCtx, layerEntry, { ki, t: tVal, side: "e" });
}
});
} else if (Array.isArray(prop.k)) {
scanGradientArray(prop.k, stopCount, `${basePath}.k.k`, false, gCtx, layerEntry, null);
}
}
function walkShapes(items, basePath, ctx, layerEntry) {
if (!Array.isArray(items)) return;
items.forEach((item, idx) => {
if (!item || typeof item !== "object") return;
const itemPath = `${basePath}[${idx}]`;
const shapeName = item.nm || ctx.shapeName || item.ty || "Shape";
const subCtx = { ...ctx, shapeName };
if (item.ty === "gr" && Array.isArray(item.it)) {
walkShapes(item.it, `${itemPath}.it`, subCtx, layerEntry);
} else if (item.ty === "fl" && item.c) {
stats.fills++;
scanColorProp(item.c, `${itemPath}.c`, "fill", subCtx, layerEntry);
} else if (item.ty === "st" && item.c) {
stats.strokes++;
scanColorProp(item.c, `${itemPath}.c`, "stroke", subCtx, layerEntry);
} else if ((item.ty === "gf" || item.ty === "gs") && item.g) {
stats.gradients++;
scanGradientProp(
item.g,
`${itemPath}.g`,
{ ...subCtx, shapeOpacityPath: `${itemPath}.o`, shapeOpacityVal: _readStaticOpacity(item.o) },
layerEntry
);
}
});
}
function walkLayers(layers, scopePrefix) {
if (!Array.isArray(layers)) return;
layers.forEach((layer, li) => {
if (!layer || typeof layer !== "object") return;
stats.layers++;
const layerPath = `${scopePrefix}.layers[${li}]`;
const layerId = `${scopePrefix}_L${layer.ind ?? li}_${li}`;
const layerName = layer.nm || `${LAYER_TYPE_NAMES[layer.ty] || "Layer"} ${li + 1}`;
const layerEntry = {
layerId,
layerPath,
scope: scopePrefix,
index: li,
ind: layer.ind ?? li,
name: layerName,
ty: layer.ty,
typeName: LAYER_TYPE_NAMES[layer.ty] || `Type ${layer.ty}`,
hiddenByFile: Boolean(layer.hd),
opacityPath: `${layerPath}.ks.o`,
opacityVal: _readStaticOpacity(layer.ks && layer.ks.o),
colors: [],
gradients: [],
};
const ctx = { layerId, layerName, shapeName: "" };
if (layer.ty === 1 && typeof layer.sc === "string" && CM.isValidHex(layer.sc)) {
stats.solids++;
const node = pushColorNode({
path: `${layerPath}.sc`,
kind: "solid",
animated: false,
hex: layer.sc,
...ctx,
});
layerEntry.colors.push(node);
}
if (Array.isArray(layer.shapes)) {
walkShapes(layer.shapes, `${layerPath}.shapes`, ctx, layerEntry);
}
if (Array.isArray(layer.ef)) {
layer.ef.forEach((eff, ei) => {
if (!eff || !Array.isArray(eff.ef)) return;
eff.ef.forEach((param, pi) => {
if (param && param.ty === 2 && param.v) {
stats.effects++;
scanColorProp(
param.v,
`${layerPath}.ef[${ei}].ef[${pi}].v`,
"effect",
{ ...ctx, shapeName: eff.nm || param.nm || "Effect" },
layerEntry
);
}
});
});
}
layerTree.push(layerEntry);
});
}
walkLayers(lottie.layers, "root");
if (Array.isArray(lottie.assets)) {
lottie.assets.forEach((asset, ai) => {
if (asset && Array.isArray(asset.layers)) {
stats.precomps++;
walkLayers(asset.layers, `assets[${ai}]`);
}
});
}
return { colorNodes, layerTree, stats };
}
function clusterColors(colorNodes, tolerance = 3.0) {
const freqMap = new Map();
for (const node of colorNodes) {
let entry = freqMap.get(node.hex);
if (!entry) {
entry = { hex: node.hex, lab: node.lab, count: 0, nodes: [], kinds: {} };
freqMap.set(node.hex, entry);
}
entry.count++;
entry.nodes.push(node);
entry.kinds[node.kind] = (entry.kinds[node.kind] || 0) + 1;
}
const uniques = Array.from(freqMap.values()).sort((a, b) => b.count - a.count);
const clusters = [];
for (const item of uniques) {
let matched = null;
if (tolerance > 0) {
let bestDe = Infinity;
for (const cl of clusters) {
const de = CM.deltaE2000(item.lab, cl.lab);
if (de <= tolerance && de < bestDe) {
bestDe = de;
matched = cl;
}
}
}
if (matched) {
matched.count += item.count;
matched.memberHexes.push(item.hex);
matched.nodes.push(...item.nodes);
for (const [k, v] of Object.entries(item.kinds)) {
matched.kinds[k] = (matched.kinds[k] || 0) + v;
}
} else {
clusters.push({
hex: item.hex,
rgb: CM.hexToRgb(item.hex),
lab: item.lab,
luminance: CM.luminance(item.hex),
count: item.count,
memberHexes: [item.hex],
nodes: [...item.nodes],
kinds: { ...item.kinds },
});
}
}
return clusters;
}
function buildSmartPaletteLookup(colorNodes, targetPaletteHexes) {
const lookup = new Map();
if (!Array.isArray(targetPaletteHexes) || targetPaletteHexes.length === 0) return lookup;
const sortedTarget = [...targetPaletteHexes]
.map((h) => CM.normalizeHex(h))
.sort((a, b) => CM.luminance(a) - CM.luminance(b));
const uniqueHexes = Array.from(new Set(colorNodes.map((n) => n.hex)));
if (uniqueHexes.length === 0) return lookup;
const sortedSrc = uniqueHexes.sort((a, b) => CM.luminance(a) - CM.luminance(b));
if (sortedSrc.length === 1) {
lookup.set(sortedSrc[0], sortedTarget[Math.floor(sortedTarget.length / 2)]);
return lookup;
}
const maxIdx = sortedTarget.length - 1;
sortedSrc.forEach((srcHex, idx) => {
const pos = (idx / (sortedSrc.length - 1)) * maxIdx;
const lo = Math.floor(pos);
const hi = Math.min(maxIdx, Math.ceil(pos));
const frac = pos - lo;
const mapped = frac < 0.01 ? sortedTarget[lo] : CM.lerpHex(sortedTarget[lo], sortedTarget[hi], frac);
lookup.set(srcHex, mapped);
});
return lookup;
}
function resolveNodeColor(node, pipeline) {
const origHex = node.hex;
let curHex = origHex;
let reason = null;
if (Array.isArray(pipeline.lockedLabs) && pipeline.lockedLabs.length > 0) {
for (const lLab of pipeline.lockedLabs) {
if (CM.deltaE2000(node.lab, lLab) <= 2.2) {
return { hex: origHex, changed: false, reason: "Locked" };
}
}
}
if (pipeline.layerOverrides && pipeline.layerOverrides[node.nodeKey]) {
curHex = CM.normalizeHex(pipeline.layerOverrides[node.nodeKey]);
reason = "Layer Override";
} else {
let matchedRule = null;
let bestDe = Infinity;
const rules = pipeline.rules || [];
for (const rule of rules) {
if (!rule.enabled) continue;
const de = CM.deltaE2000(node.lab, rule._srcLab || CM.hexToLab(rule.source));
const tol = Number(rule.tolerance ?? 8);
if (de <= tol && de < bestDe) {
bestDe = de;
matchedRule = rule;
}
}
if (matchedRule) {
curHex = CM.normalizeHex(matchedRule.target);
reason = matchedRule.label ? `Rule: ${matchedRule.label}` : `Rule (${matchedRule.source})`;
} else if (pipeline.paletteLookup && pipeline.paletteLookup.has(origHex)) {
curHex = pipeline.paletteLookup.get(origHex);
reason = "Smart Palette";
}
}
if (pipeline.adjustments) {
const afterAdj = CM.applyAdjustments(curHex, pipeline.adjustments);
if (afterAdj !== curHex) {
curHex = afterAdj;
reason = reason ? `${reason} + Global` : "Global Adj";
}
}
return { hex: curHex, changed: curHex !== origHex, reason };
}
function applyRecolorPipeline(originalLottie, options = {}) {
if (!originalLottie) return { workingLottie: null, diffs: [] };
const working = NS.Utils.deepClone(originalLottie);
const hiddenSet = options.hiddenLayers instanceof Set ? options.hiddenLayers : new Set();
const rules = (options.rules || []).map((r) => ({
...r,
source: CM.normalizeHex(r.source),
target: CM.normalizeHex(r.target),
_srcLab: CM.hexToLab(r.source),
}));
const scan = options.preScanned || scanLottie(originalLottie);
const paletteLookup =
Array.isArray(options.paletteRemap) && options.paletteRemap.length > 0
? buildSmartPaletteLookup(scan.colorNodes, options.paletteRemap)
: null;
const opacityOverrides = options.opacityOverrides || {};
const lockedLabs = (options.lockedColors || [])
.filter((h) => CM.isValidHex(h))
.map((h) => CM.hexToLab(CM.normalizeHex(h)));
const pipeline = {
rules,
layerOverrides: options.layerOverrides || {},
opacityOverrides,
lockedLabs,
adjustments: options.adjustments || null,
paletteLookup,
};
function applyOpacityPropOverride(parentObj, propName, opPath) {
if (opacityOverrides[opPath] == null) return;
const pct = NS.Utils.clamp(Math.round(Number(opacityOverrides[opPath])), 0, 100);
if (!parentObj[propName] || typeof parentObj[propName] !== "object") {
parentObj[propName] = { a: 0, k: pct };
} else {
parentObj[propName].a = 0;
parentObj[propName].k = pct;
}
}
const diffs = [];
function writeColorArray(arr, targetHex, was255) {
const rgb = CM.hexToLottieRgb(targetHex, was255);
arr[0] = rgb[0];
arr[1] = rgb[1];
arr[2] = rgb[2];
}
function processColorProp(prop, basePath, kind) {
if (!prop || prop.k == null) return;
if (Array.isArray(prop.k) && prop.k.length > 0 && typeof prop.k[0] === "object" && prop.k[0] !== null) {
prop.k.forEach((kf, ki) => {
if (!kf || typeof kf !== "object") return;
for (const key of ["s", "e"]) {
if (isColorArray(kf[key])) {
const path = `${basePath}.k[${ki}].${key}`;
const rgb = CM.lottieToRgb(kf[key]);
const origHex = CM.rgbToHex(rgb.r, rgb.g, rgb.b);
const res = resolveNodeColor(
{ nodeKey: path, hex: origHex, lab: CM.hexToLab(origHex) },
pipeline
);
if (res.changed) {
writeColorArray(kf[key], res.hex, rgb.was255);
diffs.push({ path, kind, before: origHex, after: res.hex, reason: res.reason });
}
}
}
});
} else if (isColorArray(prop.k)) {
const path = `${basePath}.k`;
const rgb = CM.lottieToRgb(prop.k);
const origHex = CM.rgbToHex(rgb.r, rgb.g, rgb.b);
const res = resolveNodeColor(
{ nodeKey: path, hex: origHex, lab: CM.hexToLab(origHex) },
pipeline
);
if (res.changed) {
writeColorArray(prop.k, res.hex, rgb.was255);
diffs.push({ path, kind, before: origHex, after: res.hex, reason: res.reason });
}
}
}
function processGradientArray(arr, stopCount, basePath) {
if (!Array.isArray(arr) || stopCount <= 0) return;
const safeCount = Math.min(stopCount, Math.floor(arr.length / 4));
let hasAnyAlphaOv = false;
for (let s = 0; s < safeCount; s++) {
const idx = s * 4;
const path = `${basePath}#stop${s}`;
if (opacityOverrides[`${basePath}#alpha${s}`] != null) hasAnyAlphaOv = true;
const rgb = CM.lottieToRgb([arr[idx + 1], arr[idx + 2], arr[idx + 3]]);
const origHex = CM.rgbToHex(rgb.r, rgb.g, rgb.b);
const res = resolveNodeColor(
{ nodeKey: path, hex: origHex, lab: CM.hexToLab(origHex) },
pipeline
);
if (res.changed) {
const outRgb = CM.hexToLottieRgb(res.hex, rgb.was255);
arr[idx + 1] = outRgb[0];
arr[idx + 2] = outRgb[1];
arr[idx + 3] = outRgb[2];
diffs.push({
path,
kind: "gradient-stop",
before: origHex,
after: res.hex,
reason: res.reason,
});
}
}
if (hasAnyAlphaOv) {
const prevAlphas = [];
for (let i = safeCount * 4; i + 1 < arr.length; i += 2) {
prevAlphas.push({ offset: Number(arr[i]) || 0, alpha: NS.Utils.clamp(Number(arr[i + 1]) ?? 1, 0, 1) });
}
const getPrev = (off) => {
if (!prevAlphas.length) return 1;
let best = prevAlphas[0], bd = Infinity;
for (const p of prevAlphas) {
const d = Math.abs(p.offset - off);
if (d < bd) { bd = d; best = p; }
}
return best.alpha;
};
const newTail = [];
for (let s = 0; s < safeCount; s++) {
const off = Number(arr[s * 4]) || 0;
const ov = opacityOverrides[`${basePath}#alpha${s}`];
const alphaVal = ov != null ? Number((NS.Utils.clamp(Number(ov), 0, 100) / 100).toFixed(3)) : getPrev(off);
newTail.push(off, alphaVal);
}
arr.length = safeCount * 4;
for (const v of newTail) arr.push(v);
}
}
function processGradientProp(gObj, basePath) {
if (!gObj || !gObj.k) return;
const stopCount = Number(gObj.p) || 0;
const prop = gObj.k;
if (Array.isArray(prop.k) && prop.k.length > 0 && typeof prop.k[0] === "object" && prop.k[0] !== null) {
prop.k.forEach((kf, ki) => {
if (!kf || typeof kf !== "object") return;
if (Array.isArray(kf.s)) {
processGradientArray(kf.s, stopCount, `${basePath}.k.k[${ki}].s`);
}
if (Array.isArray(kf.e)) {
processGradientArray(kf.e, stopCount, `${basePath}.k.k[${ki}].e`);
}
});
} else if (Array.isArray(prop.k)) {
processGradientArray(prop.k, stopCount, `${basePath}.k.k`);
}
}
function mutateShapes(items, basePath) {
if (!Array.isArray(items)) return;
items.forEach((item, idx) => {
if (!item || typeof item !== "object") return;
const itemPath = `${basePath}[${idx}]`;
if (item.ty === "gr" && Array.isArray(item.it)) {
mutateShapes(item.it, `${itemPath}.it`);
} else if (item.ty === "fl" && item.c) {
processColorProp(item.c, `${itemPath}.c`, "fill");
} else if (item.ty === "st" && item.c) {
processColorProp(item.c, `${itemPath}.c`, "stroke");
} else if ((item.ty === "gf" || item.ty === "gs") && item.g) {
processGradientProp(item.g, `${itemPath}.g`);
applyOpacityPropOverride(item, "o", `${itemPath}.o`);
}
});
}
function mutateLayers(layers, scopePrefix) {
if (!Array.isArray(layers)) return;
layers.forEach((layer, li) => {
if (!layer || typeof layer !== "object") return;
const layerPath = `${scopePrefix}.layers[${li}]`;
const layerId = `${scopePrefix}_L${layer.ind ?? li}_${li}`;
if (hiddenSet.has(layerId)) {
layer.hd = true;
}
if (layer.ks) {
applyOpacityPropOverride(layer.ks, "o", `${layerPath}.ks.o`);
}
if (layer.ty === 1 && typeof layer.sc === "string" && CM.isValidHex(layer.sc)) {
const path = `${layerPath}.sc`;
const origHex = CM.normalizeHex(layer.sc);
const res = resolveNodeColor(
{ nodeKey: path, hex: origHex, lab: CM.hexToLab(origHex) },
pipeline
);
if (res.changed) {
layer.sc = res.hex;
diffs.push({ path, kind: "solid", before: origHex, after: res.hex, reason: res.reason });
}
}
if (Array.isArray(layer.shapes)) {
mutateShapes(layer.shapes, `${layerPath}.shapes`);
}
if (Array.isArray(layer.ef)) {
layer.ef.forEach((eff, ei) => {
if (!eff || !Array.isArray(eff.ef)) return;
eff.ef.forEach((param, pi) => {
if (param && param.ty === 2 && param.v) {
processColorProp(param.v, `${layerPath}.ef[${ei}].ef[${pi}].v`, "effect");
}
});
});
}
});
}
mutateLayers(working.layers, "root");
if (Array.isArray(working.assets)) {
working.assets.forEach((asset, ai) => {
if (asset && Array.isArray(asset.layers)) {
mutateLayers(asset.layers, `assets[${ai}]`);
}
});
}
return { workingLottie: working, diffs };
}
function validateTelegramSpec(lottie, estimatedBytes = 0) {
if (!lottie) return [];
const spec = NS.Config.TELEGRAM_SPEC;
const fps = Number(lottie.fr) || 0;
const ip = Number(lottie.ip) || 0;
const op = Number(lottie.op) || 0;
const duration = fps > 0 ? (op - ip) / fps : 0;
let hasTextOrImage = false;
let hasExpressions = false;
const checkLayers = (layers) => {
if (!Array.isArray(layers)) return;
for (const l of layers) {
if (l.ty === 2 || l.ty === 5) hasTextOrImage = true;
if (JSON.stringify(l).includes('"x":')) hasExpressions = true;
}
};
checkLayers(lottie.layers);
if (Array.isArray(lottie.assets)) {
lottie.assets.forEach((a) => checkLayers(a.layers));
}
return [
{
label: "ابعاد بوم (Canvas Size)",
value: `${lottie.w || 0}×${lottie.h || 0}`,
status: lottie.w === spec.WIDTH && lottie.h === spec.HEIGHT ? "ok" : "warn",
hint: "استاندارد تلگرام: 512×512",
},
{
label: "حجم فایل فشرده TGS",
value: NS.Utils.formatBytes(estimatedBytes),
status:
estimatedBytes === 0
? "ok"
: estimatedBytes <= spec.MAX_BYTES
? "ok"
: "err",
hint: "حداکثر مجاز تلگرام: 64 KB",
},
{
label: "نرخ فریم (FPS)",
value: `${fps} FPS`,
status: spec.VALID_FPS.includes(fps) ? "ok" : "warn",
hint: "تلگرام 30 یا 60 FPS می‌پذیرد",
},
{
label: "مدت زمان انیمیشن",
value: `${duration.toFixed(2)}s`,
status: duration > 0 && duration <= spec.MAX_DURATION_SEC ? "ok" : "warn",
hint: "حداکثر 3.0 ثانیه برای استیکر",
},
{
label: "فیلد استاندارد tgs: 1",
value: lottie.tgs === 1 ? "فعال (1)" : "اضافه می‌شود در خروجی",
status: "ok",
hint: "هنگام خروجی خودکار تنظیم می‌شود",
},
{
label: "عدم استفاده از لایه متن/تصویر/Expression",
value: !hasTextOrImage && !hasExpressions ? "پاک و سازگار" : "هشدار ناسازگاری",
status: !hasTextOrImage && !hasExpressions ? "ok" : "err",
hint: "تلگرام لایه Image/Text/Expression را رد می‌کند",
},
];
}
function optimizeForTelegram(lottie, precision = 3, stripNames = false) {
const clone = NS.Utils.deepClone(lottie);
clone.tgs = 1;
delete clone.markers;
delete clone.meta;
const factor = Math.pow(10, precision);
function roundWalk(val, isRoot) {
if (typeof val === "number") {
if (Number.isInteger(val)) return val;
return Math.round(val * factor) / factor;
}
if (Array.isArray(val)) {
for (let i = 0; i < val.length; i++) {
val[i] = roundWalk(val[i], false);
}
return val;
}
if (val && typeof val === "object") {
if (stripNames && !isRoot && "nm" in val) delete val.nm;
for (const k of Object.keys(val)) {
val[k] = roundWalk(val[k], false);
}
}
return val;
}
return roundWalk(clone, true);
}
function _extractGeometryTokens(lottie) {
const tokens = [];
if (!lottie || !Array.isArray(lottie.layers)) return tokens;
const walkShapes = (items) => {
if (!Array.isArray(items)) return;
for (const it of items) {
if (!it || typeof it !== "object") continue;
if (it.ty === "gr") {
tokens.push("gr");
walkShapes(it.it);
} else if (it.ty === "sh") {
let vLen = 0;
let closed = 0;
const k = it.ks && it.ks.k;
if (k && Array.isArray(k.v)) {
vLen = k.v.length;
closed = k.c ? 1 : 0;
} else if (Array.isArray(k) && k[0] && k[0].s) {
const sd = Array.isArray(k[0].s) ? k[0].s[0] : k[0].s;
if (sd && Array.isArray(sd.v)) {
vLen = sd.v.length;
closed = sd.c ? 1 : 0;
}
}
tokens.push(`sh:${vLen}:${closed}`);
} else if (it.ty === "el" || it.ty === "rc") {
const sk = it.s && it.s.k;
const sz = Array.isArray(sk) && typeof sk[0] === "number"
? `${Math.round(sk[0])}x${Math.round(sk[1] || 0)}`
: "anim";
tokens.push(`${it.ty}:${sz}`);
} else if (it.ty === "sr") {
const pt = it.pt && typeof it.pt.k === "number" ? Math.round(it.pt.k) : "a";
tokens.push(`sr:${it.sy || 1}:${pt}`);
} else if (it.ty === "gf" || it.ty === "gs") {
tokens.push(`${it.ty}:${it.g && it.g.p ? it.g.p : 0}`);
} else if (it.ty === "fl" || it.ty === "st" || it.ty === "tm" || it.ty === "rp") {
tokens.push(it.ty);
}
}
};
const walkLayers = (layers) => {
if (!Array.isArray(layers)) return;
for (const l of layers) {
if (!l || typeof l !== "object") continue;
tokens.push(`L:${l.ty}:${l.parent != null ? 1 : 0}`);
if (Array.isArray(l.shapes)) walkShapes(l.shapes);
}
};
walkLayers(lottie.layers);
if (Array.isArray(lottie.assets)) {
for (const a of lottie.assets) {
if (a && Array.isArray(a.layers)) {
tokens.push("PRECOMP");
walkLayers(a.layers);
}
}
}
return tokens;
}
function _sequenceSimilarity(a, b) {
const maxLen = Math.max(a.length, b.length);
if (maxLen === 0) return 0;
let exactPos = 0;
const minLen = Math.min(a.length, b.length);
for (let i = 0; i < minLen; i++) {
if (a[i] === b[i]) exactPos++;
}
const mapA = new Map();
for (const t of a) mapA.set(t, (mapA.get(t) || 0) + 1);
let bagOverlap = 0;
for (const t of b) {
const c = mapA.get(t) || 0;
if (c > 0) {
bagOverlap++;
mapA.set(t, c - 1);
}
}
const posScore = exactPos / maxLen;
const bagScore = bagOverlap / maxLen;
return posScore * 0.65 + bagScore * 0.35;
}
function compareAndExtractTemplate(lottieA, lottieB) {
const scanA = scanLottie(lottieA);
const scanB = scanLottie(lottieB);
const nodesA = scanA.colorNodes;
const nodesB = scanB.colorNodes;
const mapBByPath = new Map();
for (const nb of nodesB) mapBByPath.set(nb.path, nb);
const matchedPairs = [];
const usedBPaths = new Set();
const unmatchedA = [];
for (const na of nodesA) {
const nb = mapBByPath.get(na.path);
if (nb && nb.kind === na.kind) {
matchedPairs.push({ a: na, b: nb, matchType: "exact" });
usedBPaths.add(nb.path);
} else {
unmatchedA.push(na);
}
}
const exactPathRatio =
Math.max(nodesA.length, nodesB.length) > 0
? matchedPairs.length / Math.max(nodesA.length, nodesB.length)
: 0;
const geomA = _extractGeometryTokens(lottieA);
const geomB = _extractGeometryTokens(lottieB);
const geomScore = _sequenceSimilarity(geomA, geomB);
const layerCountA = scanA.layerTree.length;
const layerCountB = scanB.layerTree.length;
const layerRatio =
Math.max(layerCountA, layerCountB) > 0
? Math.min(layerCountA, layerCountB) / Math.max(layerCountA, layerCountB)
: 0;
const dimMatch = lottieA.w === lottieB.w && lottieA.h === lottieB.h ? 1 : 0;
const durA = Math.round((Number(lottieA.op) || 0) - (Number(lottieA.ip) || 0));
const durB = Math.round((Number(lottieB.op) || 0) - (Number(lottieB.ip) || 0));
const durMatch = Math.abs(durA - durB) <= 2 ? 1 : 0;
const metaScore = layerRatio * 0.5 + dimMatch * 0.25 + durMatch * 0.25;
if (unmatchedA.length > 0 && geomScore >= 0.72) {
const unmatchedB = nodesB.filter((nb) => !usedBPaths.has(nb.path));
const bByKind = new Map();
for (const nb of unmatchedB) {
if (!bByKind.has(nb.kind)) bByKind.set(nb.kind, []);
bByKind.get(nb.kind).push(nb);
}
for (const na of unmatchedA) {
const list = bByKind.get(na.kind);
if (list && list.length > 0) {
const nb = list.shift();
matchedPairs.push({ a: na, b: nb, matchType: "structural" });
usedBPaths.add(nb.path);
}
}
}
const totalMatchedRatio =
Math.max(nodesA.length, nodesB.length) > 0
? matchedPairs.length / Math.max(nodesA.length, nodesB.length)
: 0;
const pathScore = exactPathRatio * 0.7 + totalMatchedRatio * 0.3;
const similarityPct = Math.round((pathScore * 0.45 + geomScore * 0.40 + metaScore * 0.15) * 100);
const status =
similarityPct >= 80 && matchedPairs.length > 0
? "match"
: similarityPct >= 55 && matchedPairs.length > 0
? "partial"
: "mismatch";
const bySource = new Map();
for (const pair of matchedPairs) {
const src = pair.a.hex;
const dst = pair.b.hex;
if (!bySource.has(src)) {
bySource.set(src, { source: src, targets: new Map(), totalNodes: 0 });
}
const entry = bySource.get(src);
entry.totalNodes++;
entry.targets.set(dst, (entry.targets.get(dst) || 0) + 1);
}
const allSourceHexes = Array.from(bySource.keys());
const mappings = [];
const unchanged = [];
for (const entry of bySource.values()) {
const sortedTargets = Array.from(entry.targets.entries()).sort((x, y) => y[1] - x[1]);
const dominantTarget = sortedTargets[0][0];
const dominantCount = sortedTargets[0][1];
const de = CM.deltaEHex(entry.source, dominantTarget);
let minOtherDist = 40;
for (const other of allSourceHexes) {
if (other === entry.source) continue;
const d = CM.deltaEHex(entry.source, other);
if (d < minOtherDist) minOtherDist = d;
}
const safeTolerance = Number(Math.min(2, Math.max(0, minOtherDist * 0.35)).toFixed(1));
if (de > 0.8) {
mappings.push({
id: NS.Utils.uid("dmap"),
source: entry.source,
target: dominantTarget,
tolerance: safeTolerance,
enabled: true,
count: entry.totalNodes,
dominantCount,
splitVariants: sortedTargets.length,
deltaE: Number(de.toFixed(1)),
label: `${entry.source} → ${dominantTarget}`,
});
} else {
unchanged.push({
hex: entry.source,
count: entry.totalNodes,
});
}
}
mappings.sort((a, b) => b.count - a.count);
const clustersB = clusterColors(nodesB, 3.0);
const paletteSet = new Set();
for (const m of mappings) paletteSet.add(m.target);
for (const cl of clustersB) {
if (paletteSet.size >= 7) break;
paletteSet.add(cl.hex);
}
const targetPalette = Array.from(paletteSet).sort((a, b) => CM.luminance(a) - CM.luminance(b));
return {
status, 
isSameSticker: status === "match",
similarityPct,
geomScorePct: Math.round(geomScore * 100),
pathScorePct: Math.round(exactPathRatio * 100),
layersA: layerCountA,
layersB: layerCountB,
nodesA: nodesA.length,
nodesB: nodesB.length,
matchedNodeCount: matchedPairs.length,
mappings,
unchanged,
targetPalette,
identicalColors: mappings.length === 0 && status !== "mismatch",
};
}
function analyzeTemplateMatch(originalLottie, concept, overrideMode = "auto") {
if (!originalLottie || !concept) return null;
const mode = overrideMode === "auto" ? concept.mode : overrideMode;
const scan = scanLottie(originalLottie);
const nodes = scan.colorNodes;
const uniqueHexes = Array.from(new Set(nodes.map((n) => n.hex)));
const activeRules =
mode === "palette"
? []
: (concept.mappings || []).filter((m) => m && m.enabled !== false);
const matchedLayers = new Set();
let totalMatchedNodes = 0;
const ruleReports = activeRules.map((rule) => {
const srcHex = CM.normalizeHex(rule.source);
const dstHex = CM.normalizeHex(rule.target);
const srcLab = CM.hexToLab(srcHex);
const tol = Number(rule.tolerance ?? concept.defaultTolerance ?? 2);
let matchedCount = 0;
const layerHits = new Set();
let closestHex = null;
let closestDeltaE = Infinity;
for (const n of nodes) {
const de = CM.deltaE2000(n.lab, srcLab);
if (de < closestDeltaE) {
closestDeltaE = de;
closestHex = n.hex;
}
if (de <= tol) {
matchedCount++;
totalMatchedNodes++;
layerHits.add(n.layerName || n.layerId);
matchedLayers.add(n.layerName || n.layerId);
}
}
return {
source: srcHex,
target: dstHex,
tolerance: tol,
matchedCount,
layerCount: layerHits.size,
status: matchedCount > 0 ? "matched" : "missed",
closestHex,
closestDeltaE: Number.isFinite(closestDeltaE) ? Number(closestDeltaE.toFixed(1)) : null,
};
});
return {
conceptId: concept.id,
conceptName: concept.name,
mode,
totalNodes: nodes.length,
uniqueSourceColors: uniqueHexes.length,
totalMatchedNodes,
matchedLayerCount: matchedLayers.size,
matchedRuleCount: ruleReports.filter((r) => r.status === "matched").length,
totalRuleCount: ruleReports.length,
ruleReports,
};
}
function detectMappingCollisions(mappings) {
const active = (mappings || [])
.map((m, idx) => ({ ...m, _idx: idx }))
.filter((m) => m.enabled !== false && CM.isValidHex(m.source) && CM.isValidHex(m.target));
const issues = [];
for (let i = 0; i < active.length; i++) {
const a = active[i];
const srcA = CM.normalizeHex(a.source);
const dstA = CM.normalizeHex(a.target);
if (srcA === dstA) {
issues.push({
type: "noop",
indices: [a._idx],
text: `رنگ ${srcA} به خودش تبدیل شده (بی‌اثر).`,
});
}
for (let j = i + 1; j < active.length; j++) {
const b = active[j];
const srcB = CM.normalizeHex(b.source);
const de = CM.deltaEHex(srcA, srcB);
const tolSum = Number(a.tolerance ?? 2) + Number(b.tolerance ?? 2);
if (srcA === srcB) {
issues.push({
type: "duplicate",
indices: [a._idx, b._idx],
deltaE: 0,
text: `رنگ مبدأ ${srcA} دو بار تعریف شده است.`,
});
} else if (de <= tolSum) {
issues.push({
type: "overlap",
indices: [a._idx, b._idx],
deltaE: Number(de.toFixed(1)),
text: `هم‌پوشانی بین ${srcA} و ${srcB} (فاصله ΔE=${de.toFixed(1)} ≤ مجموع تلورانس ${tolSum}).`,
});
}
}
}
return issues;
}
function resolveMappingCollisions(mappings) {
const seen = new Set();
const cleaned = [];
for (const m of mappings || []) {
if (!CM.isValidHex(m.source) || !CM.isValidHex(m.target)) continue;
const src = CM.normalizeHex(m.source);
const dst = CM.normalizeHex(m.target);
if (src === dst) continue;
if (seen.has(src)) continue;
seen.add(src);
cleaned.push({ ...m, source: src, target: dst });
}
for (let i = 0; i < cleaned.length; i++) {
let minDist = 40;
for (let j = 0; j < cleaned.length; j++) {
if (i === j) continue;
const d = CM.deltaEHex(cleaned[i].source, cleaned[j].source);
if (d < minDist) minDist = d;
}
const curTol = Number(cleaned[i].tolerance ?? 2);
const safeMax = Number(Math.max(0, Math.floor(minDist * 4) / 10).toFixed(1));
if (curTol * 2 >= minDist) {
cleaned[i].tolerance = Math.min(curTol, safeMax);
}
}
return cleaned;
}
async function autoFitTelegram64KB(lottieObj) {
const MAX = NS.Config.TELEGRAM_SPEC.MAX_BYTES;
const levels = [
{ precision: 3, stripNames: false, label: "استاندارد (دقت 3)" },
{ precision: 2, stripNames: false, label: "بهینه (دقت 2)" },
{ precision: 1, stripNames: false, label: "فشرده (دقت 1)" },
{ precision: 1, stripNames: true, label: "فشرده حداکثری (حذف نام لایه‌ها)" },
];
let best = null;
for (const lv of levels) {
const optLottie = optimizeForTelegram(lottieObj, lv.precision, lv.stripNames);
const gzipBytes = await NS.TgsCodec.encodeToTgsBytes(optLottie, { optimize: false });
best = {
lottie: optLottie,
gzipBytes,
bytes: gzipBytes.byteLength,
level: lv.label,
fits64KB: gzipBytes.byteLength <= MAX,
};
if (best.fits64KB) return best;
}
return best;
}
function detectStickerProfile(lottie, colorNodes = null, layerTree = null) {
if (!lottie) return null;
const scan = colorNodes ? { colorNodes, layerTree: layerTree || [] } : scanLottie(lottie);
const nodes = scan.colorNodes || [];
const uniqueHexes = Array.from(new Set(nodes.map((n) => n.hex)));
const hasColorNear = (targetHex, maxDe = 4.5) =>
uniqueHexes.find((h) => CM.deltaEHex(h, targetHex) <= maxDe) || null;
const utyaBodyHits = ["#FFD527", "#FA9016", "#FCEE21"].filter((h) => Boolean(hasColorNear(h, 4.5))).length;
const utyaBeakHits = ["#FF5D1F", "#CF3502", "#FFB484", "#7D0909"].filter((h) => Boolean(hasColorNear(h, 4.5))).length;
const nmStr = `${lottie.nm || ""} ${(scan.layerTree || []).map((l) => l.name || "").join(" ")}`.toLowerCase();
const hasDuckName = nmStr.includes("duck") || nmStr.includes("utya") || nmStr.includes("beak");
const whiteMatch = hasColorNear("#FFFFFF", 3.5);
const blackMatch = hasColorNear("#000000", 3.5);
if (utyaBodyHits >= 2 && (utyaBeakHits >= 1 || hasDuckName)) {
const protectedColors = [];
for (const h of ["#FFFFFF", "#000000", "#FF5D1F", "#CF3502", "#FFB484", "#7D0909"]) {
const m = hasColorNear(h, 4.0);
if (m && !protectedColors.includes(m)) protectedColors.push(m);
}
return {
id: "utya_duck",
icon: "🦆",
title: "اردک زرد (Utya Duck) شناسایی شد!",
subtitle: "۴ رنگ اختصاصی اردک برات آماده‌ست — چشم‌ها و نوکش هم قابل قفل شدنه",
group: "🦆 اردک (Utya Duck)",
lockLabel: "🔒 قفل چشم و نوک",
protectedColors,
};
}
const protectedColors = [];
if (whiteMatch) protectedColors.push(whiteMatch);
if (blackMatch) protectedColors.push(blackMatch);
return {
id: "general",
icon: "✨",
title: "",
subtitle: "",
group: null,
lockLabel: protectedColors.length ? "🔒 قفل سفید و مشکی" : "🔒 قفل رنگ اول",
protectedColors: protectedColors.length ? protectedColors : uniqueHexes.slice(0, 1),
};
}
function recommendTopThemes(lottie, colorNodes, allConcepts, detectedProfile = null) {
if (!Array.isArray(allConcepts) || !allConcepts.length) return [];
if (detectedProfile && detectedProfile.id === "utya_duck") {
const duckThemes = allConcepts.filter((c) => c.previewType === "utya_duck");
if (duckThemes.length >= 3) {
return [
duckThemes.find((c) => c.id === "cpt_builtin_utya_lime") || duckThemes[0],
duckThemes.find((c) => c.id === "cpt_builtin_utya_pink") || duckThemes[1],
duckThemes.find((c) => c.id === "cpt_builtin_utya_red") || duckThemes[2],
].filter(Boolean).slice(0, 3);
}
}
const uniqueHexes = Array.from(new Set((colorNodes || []).map((n) => n.hex)));
const avgLum = uniqueHexes.length
? uniqueHexes.reduce((s, h) => s + CM.luminance(h), 0) / uniqueHexes.length
: 0.5;
const avgSat = uniqueHexes.length
? uniqueHexes.reduce((s, h) => {
const rgb = CM.hexToRgb(h);
return s + CM.rgbToHsl(rgb.r, rgb.g, rgb.b).s;
}, 0) / uniqueHexes.length
: 50;
const candidates = allConcepts.filter((c) => c.mode === "palette" && Array.isArray(c.palette) && c.palette.length >= 4);
const scored = candidates.map((c) => {
const pLums = c.palette.map((h) => CM.luminance(h));
const pSpread = Math.max(...pLums) - Math.min(...pLums);
const pAvgLum = pLums.reduce((a, b) => a + b, 0) / pLums.length;
const pAvgSat =
c.palette.reduce((s, h) => {
const rgb = CM.hexToRgb(h);
return s + CM.rgbToHsl(rgb.r, rgb.g, rgb.b).s;
}, 0) / c.palette.length;
const darkContrast = Math.max(...c.palette.map((h) => CM.contrastRatio(h, "#0E1621")));
const lightContrast = Math.max(...c.palette.map((h) => CM.contrastRatio(h, "#FFFFFF")));
const legibilityBonus = Math.min(darkContrast, lightContrast) >= 3.5 ? 22 : 8;
const lumMatch = 25 - Math.abs(pAvgLum - avgLum) * 32;
const satMatch = 20 - Math.abs(pAvgSat - avgSat) * 0.22;
const spreadScore = pSpread * 28;
const hashNudge = ((uniqueHexes.length * 7 + c.name.length * 3) % 9) * 0.6;
return { concept: c, score: legibilityBonus + lumMatch + satMatch + spreadScore + hashNudge };
});
scored.sort((a, b) => b.score - a.score);
const picked = [];
const usedGroups = new Set();
for (const item of scored) {
const grp = item.concept.group || "";
if (usedGroups.has(grp)) continue;
usedGroups.add(grp);
picked.push(item.concept);
if (picked.length === 3) break;
}
return picked;
}
function checkTelegramLegibility(lottie) {
if (!lottie) {
return { lightRatio: 1, darkRatio: 1, lightOk: true, darkOk: true, status: "ok", label: "آماده بررسی" };
}
const scan = scanLottie(lottie);
const nodes = scan.colorNodes || [];
if (!nodes.length) {
return { lightRatio: 1, darkRatio: 1, lightOk: true, darkOk: true, status: "ok", label: "بدون رنگ" };
}
const freq = new Map();
for (const n of nodes) {
const weight = n.kind === "stroke" ? 2.2 : 1.0;
freq.set(n.hex, (freq.get(n.hex) || 0) + weight);
}
const topColors = Array.from(freq.entries())
.sort((a, b) => b[1] - a[1])
.slice(0, 6)
.map((x) => x[0]);
const lightRatio = Math.max(...topColors.map((h) => CM.contrastRatio(h, "#FFFFFF")));
const darkRatio = Math.max(...topColors.map((h) => CM.contrastRatio(h, "#0E1621")));
const lightOk = lightRatio >= 2.2;
const darkOk = darkRatio >= 2.2;
let status = "ok";
let label = "✓ خوانا در روز و شب تلگرام";
if (!lightOk && !darkOk) {
status = "warn_both";
label = "⚠ در روز و شب تلگرام یکم محوه";
} else if (!lightOk) {
status = "warn_light";
label = "⚠ در تم روشن تلگرام کم‌رنگه";
} else if (!darkOk) {
status = "warn_dark";
label = "⚠ در تم شب تلگرام خیلی تیره‌ست";
}
return {
lightRatio: Number(lightRatio.toFixed(1)),
darkRatio: Number(darkRatio.toFixed(1)),
lightOk,
darkOk,
status,
label,
};
}
function checkTelegramCompliance(lottie, bytes = 0) {
if (!lottie) return { passed: false, issues: ["فایل خالی است"], legibility: null };
const spec = NS.Config.TELEGRAM_SPEC;
const issues = [];
const fps = Number(lottie.fr) || 0;
const dur = fps > 0 ? ((Number(lottie.op) || 0) - (Number(lottie.ip) || 0)) / fps : 0;
if (lottie.w !== spec.WIDTH || lottie.h !== spec.HEIGHT) {
issues.push(`ابعاد ${lottie.w || 0}×${lottie.h || 0} (تلگرام ۵۱۲×۵۱۲ می‌خواد)`);
}
if (bytes > spec.MAX_BYTES) {
issues.push(`حجم ${NS.Utils.formatBytes(bytes)} از سقف ۶۴ کیلوبایت بیشتره`);
}
if (!spec.VALID_FPS.includes(fps)) {
issues.push(`سرعت ${fps} فریم (تلگرام ۳۰ یا ۶۰ فریم می‌خواد)`);
}
if (dur <= 0 || dur > spec.MAX_DURATION_SEC) {
issues.push(`مدت ${dur.toFixed(1)} ثانیه (سقف ۳ ثانیه)`);
}
const legibility = checkTelegramLegibility(lottie);
return {
passed: issues.length === 0,
hasWarnings: legibility.status !== "ok",
issues,
legibility,
};
}
NS.LottieAST = {
scanLottie,
clusterColors,
buildSmartPaletteLookup,
applyRecolorPipeline,
validateTelegramSpec,
optimizeForTelegram,
autoFitTelegram64KB,
compareAndExtractTemplate,
analyzeTemplateMatch,
detectMappingCollisions,
resolveMappingCollisions,
detectStickerProfile,
recommendTopThemes,
checkTelegramLegibility,
checkTelegramCompliance,
};
})(NS);

(function (NS) {
"use strict";
const clamp = NS.Utils.clamp;
const fin = (v, fb = 0) => (Number.isFinite(v) ? v : fb);
function solveCubicBezier(t, x1, y1, x2, y2) {
if (t <= 0) return 0;
if (t >= 1) return 1;
if (x1 === y1 && x2 === y2) return t;
const sampleX = (u) => ((3 * x1 - 3 * x2 + 1) * u + (-6 * x1 + 3 * x2)) * u * u + 3 * x1 * u;
const sampleY = (u) => ((3 * y1 - 3 * y2 + 1) * u + (-6 * y1 + 3 * y2)) * u * u + 3 * y1 * u;
const derivX = (u) => (3 * (3 * x1 - 3 * x2 + 1) * u + 2 * (-6 * x1 + 3 * x2)) * u + 3 * x1;
let u = t;
for (let i = 0; i < 6; i++) {
const err = sampleX(u) - t;
if (Math.abs(err) < 1e-5) return sampleY(u);
const d = derivX(u);
if (Math.abs(d) < 1e-6) break;
u = clamp(u - err / d, 0, 1);
}
let lo = 0, hi = 1;
u = t;
for (let i = 0; i < 10; i++) {
const x = sampleX(u);
if (Math.abs(x - t) < 1e-5) break;
if (x < t) lo = u;
else hi = u;
u = (lo + hi) * 0.5;
}
return sampleY(u);
}
function getEaseVal(obj, axis, idx, fallback) {
if (!obj || obj[axis] == null) return fallback;
const v = obj[axis];
if (Array.isArray(v)) return fin(Number(v[Math.min(idx, v.length - 1)]), fallback);
return fin(Number(v), fallback);
}
function isKeyframeArray(k) {
return (
Array.isArray(k) &&
k.length > 0 &&
typeof k[0] === "object" &&
k[0] !== null &&
("t" in k[0] || "s" in k[0])
);
}
function evalSpatialBezier(p0, p1, to, ti, t) {
const dim = Math.min(p0.length, p1.length);
const c1 = new Array(dim);
const c2 = new Array(dim);
let hasCurve = false;
for (let d = 0; d < dim; d++) {
const tod = fin(Number(to[d]), 0);
const tid = fin(Number(ti[d]), 0);
if (Math.abs(tod) > 1e-4 || Math.abs(tid) > 1e-4) hasCurve = true;
c1[d] = p0[d] + tod;
c2[d] = p1[d] + tid;
}
if (!hasCurve) {
const out = new Array(dim);
for (let d = 0; d < dim; d++) out[d] = p0[d] + (p1[d] - p0[d]) * t;
return out;
}
const STEPS = 16;
const cumLen = new Float64Array(STEPS + 1);
let prevX = p0[0], prevY = p0[1];
for (let i = 1; i <= STEPS; i++) {
const u = i / STEPS;
const mu = 1 - u;
const b0 = mu * mu * mu;
const b1 = 3 * mu * mu * u;
const b2 = 3 * mu * u * u;
const b3 = u * u * u;
const px = b0 * p0[0] + b1 * c1[0] + b2 * c2[0] + b3 * p1[0];
const py = b0 * p0[1] + b1 * c1[1] + b2 * c2[1] + b3 * p1[1];
cumLen[i] = cumLen[i - 1] + Math.hypot(px - prevX, py - prevY);
prevX = px;
prevY = py;
}
const totalLen = cumLen[STEPS];
let uParam = t;
if (totalLen > 1e-5) {
const targetLen = t * totalLen;
for (let i = 1; i <= STEPS; i++) {
if (cumLen[i] >= targetLen) {
const seg = cumLen[i] - cumLen[i - 1];
const frac = seg > 1e-6 ? (targetLen - cumLen[i - 1]) / seg : 0;
uParam = (i - 1 + frac) / STEPS;
break;
}
}
}
const mu = 1 - uParam;
const b0 = mu * mu * mu;
const b1 = 3 * mu * mu * uParam;
const b2 = 3 * mu * uParam * uParam;
const b3 = uParam * uParam * uParam;
const out = new Array(dim);
for (let d = 0; d < dim; d++) {
out[d] = b0 * p0[d] + b1 * c1[d] + b2 * c2[d] + b3 * p1[d];
}
return out;
}
function evalProp(prop, frame, defaultVal) {
if (prop == null) return defaultVal;
if (prop.s === true && (prop.x != null || prop.y != null)) {
return [
evalScalar(prop.x, frame, 0),
evalScalar(prop.y, frame, 0),
prop.z != null ? evalScalar(prop.z, frame, 0) : 0,
];
}
if (typeof prop === "number" || Array.isArray(prop)) return prop;
const k = prop.k;
if (k == null) return defaultVal;
if (!isKeyframeArray(k)) {
return k;
}
if (frame <= (k[0].t ?? 0)) {
return k[0].s !== undefined ? k[0].s : defaultVal;
}
const last = k[k.length - 1];
if (frame >= (last.t ?? 0)) {
if (last.s !== undefined) return last.s;
if (k.length >= 2 && k[k.length - 2].e !== undefined) return k[k.length - 2].e;
if (k.length >= 2 && k[k.length - 2].s !== undefined) return k[k.length - 2].s;
return defaultVal;
}
let segIdx = 0;
for (let i = 0; i < k.length - 1; i++) {
if (frame >= (k[i].t ?? 0) && frame < (k[i + 1].t ?? 0)) {
segIdx = i;
break;
}
}
const kf = k[segIdx];
const nextKf = k[segIdx + 1];
const startVal = kf.s;
const endVal = kf.e !== undefined ? kf.e : nextKf.s;
if (kf.h === 1 || endVal === undefined || startVal === undefined) {
return startVal !== undefined ? startVal : defaultVal;
}
const dt = (nextKf.t ?? 0) - (kf.t ?? 0);
const rawT = dt > 0 ? clamp((frame - (kf.t ?? 0)) / dt, 0, 1) : 0;
if (typeof startVal === "number" && typeof endVal === "number") {
const eased = solveCubicBezier(
rawT,
getEaseVal(kf.o, "x", 0, 0),
getEaseVal(kf.o, "y", 0, 0),
getEaseVal(kf.i, "x", 0, 1),
getEaseVal(kf.i, "y", 0, 1)
);
return startVal + (endVal - startVal) * eased;
}
if (Array.isArray(startVal) && Array.isArray(endVal)) {
if (startVal[0] && typeof startVal[0] === "object" && Array.isArray(startVal[0].v)) {
const eased = solveCubicBezier(
rawT,
getEaseVal(kf.o, "x", 0, 0),
getEaseVal(kf.o, "y", 0, 0),
getEaseVal(kf.i, "x", 0, 1),
getEaseVal(kf.i, "y", 0, 1)
);
return lerpPathShape(startVal[0], endVal[0], eased);
}
if (Array.isArray(kf.to) && Array.isArray(kf.ti) && startVal.length >= 2) {
const eased = solveCubicBezier(
rawT,
getEaseVal(kf.o, "x", 0, 0),
getEaseVal(kf.o, "y", 0, 0),
getEaseVal(kf.i, "x", 0, 1),
getEaseVal(kf.i, "y", 0, 1)
);
return evalSpatialBezier(startVal, endVal, kf.to, kf.ti, eased);
}
const len = Math.min(startVal.length, endVal.length);
const out = new Array(len);
for (let idx = 0; idx < len; idx++) {
const eased = solveCubicBezier(
rawT,
getEaseVal(kf.o, "x", idx, 0),
getEaseVal(kf.o, "y", idx, 0),
getEaseVal(kf.i, "x", idx, 1),
getEaseVal(kf.i, "y", idx, 1)
);
out[idx] = fin(startVal[idx], 0) + (fin(endVal[idx], 0) - fin(startVal[idx], 0)) * eased;
}
return out;
}
if (startVal && typeof startVal === "object" && Array.isArray(startVal.v) && endVal && Array.isArray(endVal.v)) {
const eased = solveCubicBezier(
rawT,
getEaseVal(kf.o, "x", 0, 0),
getEaseVal(kf.o, "y", 0, 0),
getEaseVal(kf.i, "x", 0, 1),
getEaseVal(kf.i, "y", 0, 1)
);
return lerpPathShape(startVal, endVal, eased);
}
return startVal;
}
function evalScalar(prop, frame, defVal = 0) {
let v = evalProp(prop, frame, defVal);
while (Array.isArray(v)) v = v[0];
return fin(Number(v), defVal);
}
function evalVec2(prop, frame, defVal = [0, 0]) {
const v = evalProp(prop, frame, defVal);
if (Array.isArray(v)) {
let x = v[0];
let y = v[1];
if (Array.isArray(x)) x = x[0];
if (Array.isArray(y)) y = y[0];
return [fin(Number(x), defVal[0]), fin(Number(y), defVal[1])];
}
return defVal;
}
function lerpPathShape(s1, s2, t) {
if (!s2 || !Array.isArray(s1.v) || !Array.isArray(s2.v) || s1.v.length !== s2.v.length) {
return s1;
}
const lerpPts = (a, b) =>
a.map((pt, i) => [
pt[0] + (b[i][0] - pt[0]) * t,
pt[1] + (b[i][1] - pt[1]) * t,
]);
return {
c: Boolean(s1.c),
v: lerpPts(s1.v, s2.v),
i: lerpPts(s1.i, s2.i),
o: lerpPts(s1.o, s2.o),
};
}
function lottieColorToCss(arr, alpha = 1) {
const rgb = NS.ColorMath.lottieToRgb(arr);
const a = clamp(alpha, 0, 1);
return `rgba(${rgb.r},${rgb.g},${rgb.b},${a.toFixed(4)})`;
}
function matIdentity() {
return [1, 0, 0, 1, 0, 0];
}
function matMul(a, b) {
return [
a[0] * b[0] + a[2] * b[1],
a[1] * b[0] + a[3] * b[1],
a[0] * b[2] + a[2] * b[3],
a[1] * b[2] + a[3] * b[3],
a[0] * b[4] + a[2] * b[5] + a[4],
a[1] * b[4] + a[3] * b[5] + a[5],
];
}
function matTransformPt(m, x, y) {
return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}
function buildTransformMatrix(ks, frame, autoOrientAngleRad = 0) {
if (!ks) return matIdentity();
const p = evalVec2(ks.p, frame, [0, 0]);
const a = evalVec2(ks.a, frame, [0, 0]);
const s = evalVec2(ks.s, frame, [100, 100]);
const rDeg = ks.r != null ? evalScalar(ks.r, frame, 0) : evalScalar(ks.rz, frame, 0);
const rRad = (rDeg * Math.PI) / 180 + autoOrientAngleRad;
const skDeg = evalScalar(ks.sk, frame, 0);
const saDeg = evalScalar(ks.sa, frame, 0);
let m = [1, 0, 0, 1, p[0], p[1]];
if (Math.abs(rRad) > 1e-6) {
const c = Math.cos(rRad), si = Math.sin(rRad);
m = matMul(m, [c, si, -si, c, 0, 0]);
}
if (Math.abs(skDeg) > 1e-6) {
const skRad = (-skDeg * Math.PI) / 180;
const saRad = (saDeg * Math.PI) / 180;
const ca = Math.cos(saRad), sa = Math.sin(saRad);
m = matMul(m, [ca, -sa, sa, ca, 0, 0]);
m = matMul(m, [1, 0, Math.tan(skRad), 1, 0, 0]);
m = matMul(m, [ca, sa, -sa, ca, 0, 0]);
}
const sx = s[0] / 100;
const sy = s[1] / 100;
if (sx !== 1 || sy !== 1) {
m = matMul(m, [sx, 0, 0, sy, 0, 0]);
}
if (a[0] !== 0 || a[1] !== 0) {
m = matMul(m, [1, 0, 0, 1, -a[0], -a[1]]);
}
return m;
}
function bezierLength(x0, y0, x1, y1, x2, y2, x3, y3) {
let len = 0, px = x0, py = y0;
const N = 8;
for (let i = 1; i <= N; i++) {
const u = i / N, mu = 1 - u;
const nx = mu*mu*mu*x0 + 3*mu*mu*u*x1 + 3*mu*u*u*x2 + u*u*u*x3;
const ny = mu*mu*mu*y0 + 3*mu*mu*u*y1 + 3*mu*u*u*y2 + u*u*u*y3;
len += Math.hypot(nx - px, ny - py);
px = nx; py = ny;
}
return len;
}
function splitCubic(x0, y0, x1, y1, x2, y2, x3, y3, t) {
const x01 = x0 + (x1 - x0) * t, y01 = y0 + (y1 - y0) * t;
const x12 = x1 + (x2 - x1) * t, y12 = y1 + (y2 - y1) * t;
const x23 = x2 + (x3 - x2) * t, y23 = y2 + (y3 - y2) * t;
const x012 = x01 + (x12 - x01) * t, y012 = y01 + (y12 - y01) * t;
const x123 = x12 + (x23 - x12) * t, y123 = y12 + (y23 - y12) * t;
const x0123 = x012 + (x123 - x012) * t, y0123 = y012 + (y123 - y012) * t;
return [
[x0, y0, x01, y01, x012, y012, x0123, y0123],
[x0123, y0123, x123, y123, x23, y23, x3, y3],
];
}
function subCubic(seg, t0, t1) {
let s = seg;
if (t0 > 0) {
s = splitCubic(s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], t0)[1];
t1 = (t1 - t0) / (1 - t0);
}
if (t1 < 1) {
s = splitCubic(s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], t1)[0];
}
return s;
}
function geoToCubicSegments(geo, frame) {
const segs = [];
const KAPPA = 0.5522847498;
if (geo.ty === "el") {
const s = evalVec2(geo.s, frame, [100, 100]);
const p = evalVec2(geo.p, frame, [0, 0]);
const rx = Math.abs(s[0]) * 0.5;
const ry = Math.abs(s[1]) * 0.5;
if (rx <= 0 || ry <= 0) return { segs, closed: false };
const kx = rx * KAPPA, ky = ry * KAPPA;
const cx = p[0], cy = p[1];
const ccw = geo.d === 3;
if (!ccw) {
segs.push([cx, cy - ry, cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy]);
segs.push([cx + rx, cy, cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry]);
segs.push([cx, cy + ry, cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy]);
segs.push([cx - rx, cy, cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry]);
} else {
segs.push([cx, cy - ry, cx - kx, cy - ry, cx - rx, cy - ky, cx - rx, cy]);
segs.push([cx - rx, cy, cx - rx, cy + ky, cx - kx, cy + ry, cx, cy + ry]);
segs.push([cx, cy + ry, cx + kx, cy + ry, cx + rx, cy + ky, cx + rx, cy]);
segs.push([cx + rx, cy, cx + rx, cy - ky, cx + kx, cy - ry, cx, cy - ry]);
}
return { segs, closed: true };
}
if (geo.ty === "rc") {
const s = evalVec2(geo.s, frame, [100, 100]);
const p = evalVec2(geo.p, frame, [0, 0]);
const rRaw = Math.max(0, evalScalar(geo.r, frame, 0));
const w = Math.abs(s[0]), h = Math.abs(s[1]);
if (w <= 0 || h <= 0) return { segs, closed: false };
const x = p[0] - w * 0.5, y = p[1] - h * 0.5;
const r = Math.min(rRaw, w * 0.5, h * 0.5);
const k = r * KAPPA;
const line = (ax, ay, bx, by) => segs.push([ax, ay, ax, ay, bx, by, bx, by]);
line(x + r, y, x + w - r, y);
if (r > 0) segs.push([x + w - r, y, x + w - r + k, y, x + w, y + r - k, x + w, y + r]);
line(x + w, y + r, x + w, y + h - r);
if (r > 0) segs.push([x + w, y + h - r, x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h]);
line(x + w - r, y + h, x + r, y + h);
if (r > 0) segs.push([x + r, y + h, x + r - k, y + h, x, y + h - r + k, x, y + h - r]);
line(x, y + h - r, x, y + r);
if (r > 0) segs.push([x, y + r, x, y + r - k, x + r - k, y, x + r, y]);
return { segs, closed: true };
}
if (geo.ty === "sr") {
const pts = Math.max(3, Math.round(evalScalar(geo.pt, frame, 5)));
const p = evalVec2(geo.p, frame, [0, 0]);
const rot = ((evalScalar(geo.r, frame, 0) - 90) * Math.PI) / 180;
const outerR = evalScalar(geo.or, frame, 100);
const innerR = evalScalar(geo.ir, frame, 50);
const isStar = geo.sy === 1;
const total = isStar ? pts * 2 : pts;
const verts = [];
for (let i = 0; i < total; i++) {
const rad = isStar && i % 2 === 1 ? innerR : outerR;
const ang = rot + (i * Math.PI * 2) / total;
verts.push([p[0] + Math.cos(ang) * rad, p[1] + Math.sin(ang) * rad]);
}
for (let i = 0; i < total; i++) {
const a = verts[i], b = verts[(i + 1) % total];
segs.push([a[0], a[1], a[0], a[1], b[0], b[1], b[0], b[1]]);
}
return { segs, closed: true };
}
if (geo.ty === "sh") {
let sd = evalProp(geo.ks, frame, null);
if (Array.isArray(sd)) sd = sd[0];
if (!sd || !Array.isArray(sd.v) || sd.v.length < 2) return { segs, closed: false };
const v = sd.v, inp = sd.i || [], outp = sd.o || [];
const closed = Boolean(sd.c);
const n = v.length;
const count = closed ? n : n - 1;
for (let i = 0; i < count; i++) {
const next = (i + 1) % n;
const v1 = v[i], v2 = v[next];
const o1 = outp[i] || [0, 0];
const i2 = inp[next] || [0, 0];
segs.push([
v1[0], v1[1],
v1[0] + o1[0], v1[1] + o1[1],
v2[0] + i2[0], v2[1] + i2[1],
v2[0], v2[1],
]);
}
return { segs, closed };
}
return { segs, closed: false };
}
function appendSegmentsToPath(path, segs, closed, matrix, trim) {
if (!segs.length) return;
const transformSeg = (s) => {
if (!matrix) return s;
const p0 = matTransformPt(matrix, s[0], s[1]);
const p1 = matTransformPt(matrix, s[2], s[3]);
const p2 = matTransformPt(matrix, s[4], s[5]);
const p3 = matTransformPt(matrix, s[6], s[7]);
return [p0[0], p0[1], p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]];
};
const drawRange = (tSegs, startFrac, endFrac, isFullClosed) => {
const lengths = tSegs.map((s) => bezierLength(s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7]));
const total = lengths.reduce((a, b) => a + b, 0);
if (total <= 1e-5) return;
const d0 = startFrac * total;
const d1 = endFrac * total;
let acc = 0;
let started = false;
for (let i = 0; i < tSegs.length; i++) {
const l = lengths[i];
const nextAcc = acc + l;
if (nextAcc >= d0 && acc <= d1 && l > 1e-6) {
const u0 = clamp((d0 - acc) / l, 0, 1);
const u1 = clamp((d1 - acc) / l, 0, 1);
if (u1 - u0 > 1e-5) {
const sub = u0 === 0 && u1 === 1 ? tSegs[i] : subCubic(tSegs[i], u0, u1);
if (!started) {
path.moveTo(sub[0], sub[1]);
started = true;
}
path.bezierCurveTo(sub[2], sub[3], sub[4], sub[5], sub[6], sub[7]);
}
}
acc = nextAcc;
}
if (isFullClosed && started) path.closePath();
};
const tSegs = segs.map(transformSeg);
if (!trim) {
path.moveTo(tSegs[0][0], tSegs[0][1]);
for (const s of tSegs) {
path.bezierCurveTo(s[2], s[3], s[4], s[5], s[6], s[7]);
}
if (closed) path.closePath();
return;
}
let sPct = trim.s;
let ePct = trim.e;
if (sPct > ePct) { const tmp = sPct; sPct = ePct; ePct = tmp; }
const span = ePct - sPct;
if (span <= 0.001) return;
if (span >= 99.99) {
drawRange(tSegs, 0, 1, closed);
return;
}
let off = ((trim.o % 360) + 360) / 360;
let a = (sPct / 100 + off) % 1;
let b = (ePct / 100 + off) % 1;
if (a < b) {
drawRange(tSegs, a, b, false);
} else {
drawRange(tSegs, a, 1, false);
drawRange(tSegs, 0, b, false);
}
}
const BLEND_MODES = {
0: "source-over",
1: "multiply",
2: "screen",
3: "overlay",
4: "darken",
5: "lighten",
6: "color-dodge",
7: "color-burn",
8: "hard-light",
9: "soft-light",
10: "difference",
11: "exclusion",
12: "hue",
13: "saturation",
14: "color",
15: "luminosity",
};
class NativeLottieRenderer {
constructor() {
this._pool = [];
}
_acquireBuf(w, h) {
let c = this._pool.pop();
if (!c) c = document.createElement("canvas");
if (c.width !== w) c.width = w;
if (c.height !== h) c.height = h;
const ctx = c.getContext("2d");
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.clearRect(0, 0, w, h);
return { canvas: c, ctx };
}
_releaseBuf(buf) {
if (buf && buf.canvas && this._pool.length < 8) {
this._pool.push(buf.canvas);
}
}
renderFrame(ctx, lottie, frame, targetW, targetH) {
if (!ctx || !lottie) return;
const w = Number(lottie.w) || 512;
const h = Number(lottie.h) || 512;
ctx.save();
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.clearRect(0, 0, targetW, targetH);
const scale = Math.min(targetW / w, targetH / h);
const offX = (targetW - w * scale) * 0.5;
const offY = (targetH - h * scale) * 0.5;
ctx.translate(offX, offY);
ctx.scale(scale, scale);
ctx.beginPath();
ctx.rect(0, 0, w, h);
ctx.clip();
this._renderComp(ctx, lottie, lottie.layers || [], frame, 1.0, w, h);
ctx.restore();
}
_renderComp(ctx, rootLottie, layers, frame, parentOpacity, compW, compH) {
if (!Array.isArray(layers) || layers.length === 0) return;
const byInd = new Map();
const matteSourceIndices = new Set();
const matteSourceInds = new Set();
for (let i = 0; i < layers.length; i++) {
const l = layers[i];
if (!l) continue;
if (l.ind != null) byInd.set(String(l.ind), l);
if (l.td === 1) matteSourceIndices.add(i);
if (l.tt > 0) {
if (l.tp != null) matteSourceInds.add(String(l.tp));
else if (i > 0) matteSourceIndices.add(i - 1);
}
}
for (let i = 0; i < layers.length; i++) {
const l = layers[i];
if (l && l.ind != null && matteSourceInds.has(String(l.ind))) {
matteSourceIndices.add(i);
}
}
for (let i = layers.length - 1; i >= 0; i--) {
const layer = layers[i];
if (!layer || layer.hd === true || layer.ty === 3) continue;
if (matteSourceIndices.has(i)) continue; 
const ip = layer.ip ?? 0;
const op = layer.op ?? (rootLottie.op || 60);
if (frame < ip || frame >= op) continue;
if (layer.tt > 0) {
let matteLayer = null;
if (layer.tp != null) matteLayer = byInd.get(String(layer.tp)) || null;
else if (i > 0) matteLayer = layers[i - 1];
if (matteLayer) {
this._renderLayerWithTrackMatte(
ctx,
rootLottie,
layer,
matteLayer,
byInd,
frame,
parentOpacity,
compW,
compH
);
continue;
}
}
this._renderSingleLayer(ctx, rootLottie, layer, byInd, frame, parentOpacity, compW, compH);
}
}
_renderLayerWithTrackMatte(ctx, rootLottie, layer, matteLayer, byInd, frame, parentOpacity, compW, compH) {
const w = Math.max(1, Math.round(compW));
const h = Math.max(1, Math.round(compH));
const contentBuf = this._acquireBuf(w, h);
const matteBuf = this._acquireBuf(w, h);
try {
this._renderSingleLayer(contentBuf.ctx, rootLottie, layer, byInd, frame, parentOpacity, compW, compH);
const mIp = matteLayer.ip ?? 0;
const mOp = matteLayer.op ?? (rootLottie.op || 60);
if (frame >= mIp && frame < mOp) {
this._renderSingleLayer(matteBuf.ctx, rootLottie, matteLayer, byInd, frame, 1.0, compW, compH);
}
if (layer.tt === 3 || layer.tt === 4) {
const img = matteBuf.ctx.getImageData(0, 0, w, h);
const d = img.data;
for (let p = 0; p < d.length; p += 4) {
const luma = 0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2];
d[p + 3] = Math.round((luma * d[p + 3]) / 255);
}
matteBuf.ctx.putImageData(img, 0, 0);
}
contentBuf.ctx.save();
contentBuf.ctx.globalCompositeOperation =
layer.tt === 2 || layer.tt === 4 ? "destination-out" : "destination-in";
contentBuf.ctx.drawImage(matteBuf.canvas, 0, 0);
contentBuf.ctx.restore();
ctx.save();
if (layer.bm && BLEND_MODES[layer.bm]) {
ctx.globalCompositeOperation = BLEND_MODES[layer.bm];
}
ctx.drawImage(contentBuf.canvas, 0, 0);
ctx.restore();
} finally {
this._releaseBuf(contentBuf);
this._releaseBuf(matteBuf);
}
}
_renderSingleLayer(ctx, rootLottie, layer, byInd, frame, parentOpacity, compW, compH) {
const masks = Array.isArray(layer.masksProperties)
? layer.masksProperties.filter((m) => m && m.mode && m.mode !== "n")
: [];
const needsOffscreenMask =
masks.length > 1 ||
(masks.length === 1 && (masks[0].mode !== "a" || masks[0].inv === true));
if (needsOffscreenMask) {
const w = Math.max(1, Math.round(compW));
const h = Math.max(1, Math.round(compH));
const layerBuf = this._acquireBuf(w, h);
const maskBuf = this._acquireBuf(w, h);
try {
this._drawLayerBody(layerBuf.ctx, rootLottie, layer, byInd, frame, parentOpacity, []);
this._buildCompositeMask(maskBuf.ctx, layer, byInd, frame, masks, w, h);
layerBuf.ctx.save();
layerBuf.ctx.globalCompositeOperation = "destination-in";
layerBuf.ctx.drawImage(maskBuf.canvas, 0, 0);
layerBuf.ctx.restore();
ctx.save();
if (layer.bm && BLEND_MODES[layer.bm]) ctx.globalCompositeOperation = BLEND_MODES[layer.bm];
ctx.drawImage(layerBuf.canvas, 0, 0);
ctx.restore();
} finally {
this._releaseBuf(layerBuf);
this._releaseBuf(maskBuf);
}
return;
}
ctx.save();
if (layer.bm && BLEND_MODES[layer.bm]) {
ctx.globalCompositeOperation = BLEND_MODES[layer.bm];
}
this._drawLayerBody(ctx, rootLottie, layer, byInd, frame, parentOpacity, masks);
ctx.restore();
}
_buildCompositeMask(mctx, layer, byInd, frame, masks, w, h) {
mctx.save();
this._applyLayerTransformChain(mctx, layer, byInd, frame, 1.0);
const first = masks[0];
if (first.mode === "s" || first.inv) {
mctx.save();
mctx.setTransform(1, 0, 0, 1, 0, 0);
mctx.fillStyle = "#FFFFFF";
mctx.fillRect(0, 0, w, h);
mctx.restore();
}
for (const mask of masks) {
const path = this._evalMaskPath(mask, frame);
if (!path) continue;
const mOp = clamp(evalScalar(mask.o, frame, 100) / 100, 0, 1);
mctx.save();
mctx.globalAlpha = mOp;
if (mask.mode === "s" || (mask.mode === "a" && mask.inv)) {
mctx.globalCompositeOperation = "destination-out";
mctx.fillStyle = "#FFFFFF";
mctx.fill(path);
} else if (mask.mode === "i") {
mctx.globalCompositeOperation = "destination-in";
mctx.fillStyle = "#FFFFFF";
mctx.fill(path);
} else {
mctx.globalCompositeOperation = "source-over";
mctx.fillStyle = "#FFFFFF";
mctx.fill(path);
}
mctx.restore();
}
mctx.restore();
}
_evalMaskPath(mask, frame) {
if (!mask || !mask.pt) return null;
const { segs } = geoToCubicSegments({ ty: "sh", ks: mask.pt }, frame);
if (!segs.length) return null;
const p = new Path2D();
appendSegmentsToPath(p, segs, true, null, null);
return p;
}
_drawLayerBody(ctx, rootLottie, layer, byInd, frame, parentOpacity, simpleMasks) {
ctx.save();
const combinedOpacity = this._applyLayerTransformChain(ctx, layer, byInd, frame, parentOpacity);
if (combinedOpacity > 0.001) {
if (simpleMasks && simpleMasks.length === 1) {
const mp = this._evalMaskPath(simpleMasks[0], frame);
if (mp) ctx.clip(mp);
}
if (layer.ty === 1) {
this._renderSolidLayer(ctx, layer, combinedOpacity);
} else if (layer.ty === 4) {
this._renderShapeItems(ctx, layer.shapes || [], frame, combinedOpacity, null);
} else if (layer.ty === 0 && layer.refId && Array.isArray(rootLottie.assets)) {
const asset = rootLottie.assets.find((a) => a.id === layer.refId);
if (asset && Array.isArray(asset.layers)) {
const pw = Number(layer.w) || Number(asset.w) || Number(rootLottie.w) || 512;
const ph = Number(layer.h) || Number(asset.h) || Number(rootLottie.h) || 512;
ctx.beginPath();
ctx.rect(0, 0, pw, ph);
ctx.clip();
const subFrame = layer.tm
? evalScalar(layer.tm, frame, 0) * (Number(rootLottie.fr) || 60)
: (frame - (layer.st || 0)) / (layer.sr || 1);
this._renderComp(ctx, rootLottie, asset.layers, subFrame, combinedOpacity, pw, ph);
}
}
}
ctx.restore();
}
_applyLayerTransformChain(ctx, layer, byInd, frame, baseOpacity) {
const chain = [];
let cur = layer;
let guard = 0;
while (cur && guard++ < 24) {
chain.unshift(cur);
cur = cur.parent != null ? byInd.get(String(cur.parent)) : null;
}
for (const node of chain) {
let aoRad = 0;
if (node.ao === 1 && node.ks && node.ks.p) {
const p0 = evalVec2(node.ks.p, frame - 0.1, [0, 0]);
const p1 = evalVec2(node.ks.p, frame + 0.1, [0, 0]);
const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
if (Math.hypot(dx, dy) > 1e-4) aoRad = Math.atan2(dy, dx);
}
const m = buildTransformMatrix(node.ks, frame, aoRad);
ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
}
const ownOpacity = clamp(evalScalar(layer.ks && layer.ks.o, frame, 100) / 100, 0, 1);
return baseOpacity * ownOpacity;
}
_renderSolidLayer(ctx, layer, opacity) {
if (!layer.sc) return;
ctx.save();
ctx.globalAlpha = opacity;
ctx.fillStyle = layer.sc;
ctx.fillRect(0, 0, layer.sw || 512, layer.sh || 512);
ctx.restore();
}
_collectGeometriesUpTo(items, upToIdx, frame, matrix, trim, outPath) {
for (let i = 0; i < upToIdx; i++) {
const it = items[i];
if (!it || it.hd === true) continue;
if (it.ty === "sh" || it.ty === "el" || it.ty === "rc" || it.ty === "sr") {
const { segs, closed } = geoToCubicSegments(it, frame);
appendSegmentsToPath(outPath, segs, closed, matrix, trim);
} else if (it.ty === "gr" && Array.isArray(it.it)) {
let subTr = null;
let subTrim = trim;
for (const sub of it.it) {
if (!sub || sub.hd === true) continue;
if (sub.ty === "tr") subTr = sub;
else if (sub.ty === "tm") {
subTrim = {
s: evalScalar(sub.s, frame, 0),
e: evalScalar(sub.e, frame, 100),
o: evalScalar(sub.o, frame, 0),
};
}
}
const subMat = subTr ? matMul(matrix, buildTransformMatrix(subTr, frame, 0)) : matrix;
this._collectGeometriesUpTo(it.it, it.it.length, frame, subMat, subTrim, outPath);
}
}
}
_renderShapeItems(ctx, items, frame, opacity, inheritedTrim) {
if (!Array.isArray(items) || items.length === 0) return;
let trItem = null;
let localTrim = inheritedTrim;
let repeater = null;
for (const it of items) {
if (!it || it.hd === true) continue;
if (it.ty === "tr") trItem = it;
else if (it.ty === "tm") {
localTrim = {
s: evalScalar(it.s, frame, 0),
e: evalScalar(it.e, frame, 100),
o: evalScalar(it.o, frame, 0),
};
} else if (it.ty === "rp") {
repeater = it;
}
}
const drawOnce = (drawOpacity) => {
ctx.save();
let groupOpacity = drawOpacity;
if (trItem) {
const m = buildTransformMatrix(trItem, frame, 0);
ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
groupOpacity *= clamp(evalScalar(trItem.o, frame, 100) / 100, 0, 1);
}
if (groupOpacity > 0.001) {
for (let i = items.length - 1; i >= 0; i--) {
const it = items[i];
if (!it || it.hd === true) continue;
if (it.ty === "gr" && Array.isArray(it.it)) {
this._renderShapeItems(ctx, it.it, frame, groupOpacity, localTrim);
} else if (it.ty === "fl" || it.ty === "st" || it.ty === "gf" || it.ty === "gs") {
const path = new Path2D();
this._collectGeometriesUpTo(items, i, frame, matIdentity(), localTrim, path);
this._applyPaint(ctx, path, it, frame, groupOpacity);
}
}
}
ctx.restore();
};
if (!repeater) {
drawOnce(opacity);
return;
}
const copies = clamp(Math.round(evalScalar(repeater.c, frame, 1)), 0, 64);
const offset = evalScalar(repeater.o, frame, 0);
const rtr = repeater.tr || {};
const so = clamp(evalScalar(rtr.so, frame, 100) / 100, 0, 1);
const eo = clamp(evalScalar(rtr.eo, frame, 100) / 100, 0, 1);
const rp = evalVec2(rtr.p, frame, [0, 0]);
const ra = evalVec2(rtr.a, frame, [0, 0]);
const rs = evalVec2(rtr.s, frame, [100, 100]);
const rr = (evalScalar(rtr.r, frame, 0) * Math.PI) / 180;
for (let c = 0; c < copies; c++) {
const k = c + offset;
const copyAlpha = copies > 1 ? so + ((eo - so) * c) / (copies - 1) : so;
ctx.save();
ctx.translate(rp[0] * k, rp[1] * k);
if (rr !== 0) ctx.rotate(rr * k);
const sx = Math.pow(rs[0] / 100, k);
const sy = Math.pow(rs[1] / 100, k);
if (Number.isFinite(sx) && Number.isFinite(sy)) ctx.scale(sx, sy);
ctx.translate(-ra[0] * k, -ra[1] * k);
drawOnce(opacity * copyAlpha);
ctx.restore();
}
}
_buildCanvasGradient(ctx, paint, frame) {
const s = evalVec2(paint.s, frame, [0, 0]);
const e = evalVec2(paint.e, frame, [100, 100]);
let grad;
if (paint.t === 2) {
const radius = Math.max(0.01, Math.hypot(e[0] - s[0], e[1] - s[1]));
grad = ctx.createRadialGradient(s[0], s[1], 0, s[0], s[1], radius);
} else {
grad = ctx.createLinearGradient(s[0], s[1], e[0], e[1]);
}
const gObj = paint.g;
if (!gObj || !gObj.k) return grad;
const arr = evalProp(gObj.k, frame, []);
const pCount = Number(gObj.p) || 0;
const safeCount = Math.min(pCount, Math.floor(arr.length / 4));
const opStops = [];
for (let i = pCount * 4; i + 1 < arr.length; i += 2) {
opStops.push({ offset: clamp(arr[i], 0, 1), alpha: clamp(arr[i + 1], 0, 1) });
}
const getAlphaAt = (off) => {
if (opStops.length === 0) return 1;
if (off <= opStops[0].offset) return opStops[0].alpha;
const last = opStops[opStops.length - 1];
if (off >= last.offset) return last.alpha;
for (let i = 0; i < opStops.length - 1; i++) {
if (off >= opStops[i].offset && off <= opStops[i + 1].offset) {
const span = opStops[i + 1].offset - opStops[i].offset;
const u = span > 0 ? (off - opStops[i].offset) / span : 0;
return opStops[i].alpha + (opStops[i + 1].alpha - opStops[i].alpha) * u;
}
}
return 1;
};
for (let i = 0; i < safeCount; i++) {
const idx = i * 4;
const offset = clamp(Number(arr[idx]) || 0, 0, 1);
const alpha = getAlphaAt(offset);
grad.addColorStop(offset, lottieColorToCss([arr[idx + 1], arr[idx + 2], arr[idx + 3]], alpha));
}
return grad;
}
_applyPaint(ctx, path, paint, frame, groupOpacity) {
const paintO = clamp(evalScalar(paint.o, frame, 100) / 100, 0, 1);
const finalAlpha = groupOpacity * paintO;
if (finalAlpha <= 0.001) return;
ctx.save();
ctx.globalAlpha = finalAlpha;
if (paint.ty === "fl" || paint.ty === "gf") {
if (paint.ty === "fl") {
const c = evalProp(paint.c, frame, [0, 0, 0, 1]);
ctx.fillStyle = lottieColorToCss(c, 1);
} else {
ctx.fillStyle = this._buildCanvasGradient(ctx, paint, frame);
}
const rule = paint.r === 2 ? "evenodd" : "nonzero";
ctx.fill(path, rule);
} else if (paint.ty === "st" || paint.ty === "gs") {
const w = Math.max(0, evalScalar(paint.w, frame, 2));
if (w > 0) {
ctx.lineWidth = w;
ctx.lineCap = paint.lc === 2 ? "round" : paint.lc === 3 ? "square" : "butt";
ctx.lineJoin = paint.lj === 2 ? "round" : paint.lj === 3 ? "bevel" : "miter";
if (paint.ml) ctx.miterLimit = paint.ml;
if (Array.isArray(paint.d) && paint.d.length > 0) {
const dashes = [];
let dashOffset = 0;
for (const d of paint.d) {
if (d.n === "o") dashOffset = evalScalar(d.v, frame, 0);
else dashes.push(Math.max(0, evalScalar(d.v, frame, 0)));
}
if (dashes.length) {
ctx.setLineDash(dashes);
ctx.lineDashOffset = dashOffset;
}
}
if (paint.ty === "st") {
const c = evalProp(paint.c, frame, [0, 0, 0, 1]);
ctx.strokeStyle = lottieColorToCss(c, 1);
} else {
ctx.strokeStyle = this._buildCanvasGradient(ctx, paint, frame);
}
ctx.stroke(path);
}
}
ctx.restore();
}
}
NS.NativeLottieRenderer = NativeLottieRenderer;
})(NS);


(function (NS) {
"use strict";
const CM = NS.ColorMath;
const BUILTIN_THEME_SPECS = [["swiss_mono", "Swiss Monochrome", "مینیمال و سوئیسی", ["#0A0B0E", "#262932", "#6C7382", "#C7CCD6", "#FAFAFC"]], ["bauhaus_signal", "Bauhaus Signal", "مینیمال و سوئیسی", ["#111111", "#2F323A", "#E63946", "#F4A261", "#F7F6F2"]], ["paper_ink", "Paper & Ink", "مینیمال و سوئیسی", ["#141413", "#3B3A37", "#7A7770", "#CFCBC2", "#F5F2EA"]], ["nordic_ash", "Nordic Ash", "مینیمال و سوئیسی", ["#1C2026", "#3E4652", "#7C8796", "#C4CCD4", "#F2F5F8"]], ["concrete_mist", "Concrete Mist", "مینیمال و سوئیسی", ["#212322", "#474B49", "#818784", "#C2C8C5", "#EFF2F0"]], ["graphite_studio", "Graphite Studio", "مینیمال و سوئیسی", ["#0E0F11", "#25282E", "#525866", "#9DA4B2", "#E6E9EF"]], ["ivory_gallery", "Ivory Gallery", "مینیمال و سوئیسی", ["#231F1B", "#524940", "#9E8F7E", "#DDD3C5", "#FAF7F2"]], ["crimson_editorial", "Crimson Editorial", "مینیمال و سوئیسی", ["#111111", "#3D3A39", "#DC2626", "#F87171", "#F5F2EB"]], ["slate_precision", "Slate Precision", "مینیمال و سوئیسی", ["#0F172A", "#334155", "#64748B", "#CBD5E1", "#F8FAFC"]], ["chalk_charcoal", "Chalk & Charcoal", "مینیمال و سوئیسی", ["#161618", "#35363B", "#6B6E78", "#B9BDC7", "#FFFFFF"]], ["cyber_mint", "Cyber Mint & Void", "نئون و سایبر", ["#090D1A", "#172542", "#0EA5E9", "#00F5D4", "#E6FFFA"]], ["tokyo_drift", "Tokyo Drift", "نئون و سایبر", ["#0E081F", "#2B1055", "#FF007F", "#00E5FF", "#FFE5F4"]], ["acid_lime_tech", "Acid Lime Tech", "نئون و سایبر", ["#0A0D08", "#1E2916", "#65A30D", "#BEF264", "#F7FEE7"]], ["electric_indigo", "Electric Indigo", "نئون و سایبر", ["#0B0724", "#24176B", "#6366F1", "#38BDF8", "#EEF2FF"]], ["hyper_magenta", "Hyper Magenta", "نئون و سایبر", ["#19051D", "#4A0E5C", "#D946EF", "#F472B6", "#FDF4FF"]], ["laser_cyan", "Laser Cyan", "نئون و سایبر", ["#04121C", "#0C354D", "#06B6D4", "#22D3EE", "#ECFEFF"]], ["tron_grid", "Tron Grid", "نئون و سایبر", ["#050A14", "#10233F", "#0284C7", "#38BDF8", "#F97316"]], ["plasma_violet", "Plasma Violet", "نئون و سایبر", ["#110724", "#3B1578", "#8B5CF6", "#C084FC", "#F5F3FF"]], ["glitch_arcade", "Glitch Arcade", "نئون و سایبر", ["#0D0D14", "#232338", "#FF2A6D", "#05D9E8", "#D1F7FF"]], ["synthwave_2099", "Synthwave 2099", "نئون و سایبر", ["#140A28", "#431259", "#F72585", "#FF9E00", "#FFF3B0"]], ["midnight_gold", "Midnight Gold", "تاریک و لوکس", ["#0D0B08", "#2B2318", "#9A7428", "#EAB308", "#FEF3C7"]], ["obsidian_emerald", "Obsidian Emerald", "تاریک و لوکس", ["#07120E", "#123528", "#059669", "#34D399", "#D1FAE5"]], ["velvet_burgundy", "Velvet Burgundy", "تاریک و لوکس", ["#16070B", "#4A1120", "#9F1239", "#FB7185", "#FFE4E6"]], ["royal_sapphire", "Royal Sapphire", "تاریک و لوکس", ["#070D1F", "#172554", "#2563EB", "#60A5FA", "#DBEAFE"]], ["champagne_noir", "Champagne Noir", "تاریک و لوکس", ["#12100E", "#2D2823", "#8E7A62", "#D6C2A5", "#FAF5EE"]], ["dark_espresso", "Dark Espresso", "تاریک و لوکس", ["#140D0A", "#382219", "#7C4D3A", "#C89B7B", "#F6ECE4"]], ["titanium_smoke", "Titanium Smoke", "تاریک و لوکس", ["#0B0C0E", "#24272D", "#565D6A", "#9FA7B5", "#E4E7EC"]], ["rose_quartz_dark", "Rose Quartz Dark", "تاریک و لوکس", ["#180D12", "#432230", "#9D536F", "#E6A5BE", "#FCEBF1"]], ["imperial_bronze", "Imperial Bronze", "تاریک و لوکس", ["#140E0A", "#3D2818", "#925E32", "#D49B63", "#FBF0E4"]], ["onyx_pearl", "Onyx & Pearl", "تاریک و لوکس", ["#090A0C", "#1F2229", "#4B5263", "#D8DCE6", "#F9FAFB"]], ["pastel_cloud", "Pastel Cloud", "پاستلی و رویایی", ["#475569", "#818CF8", "#F472B6", "#93C5FD", "#FFF1F2"]], ["matcha_cream", "Matcha Cream", "پاستلی و رویایی", ["#2E3D2F", "#5F7A61", "#98B88C", "#D5E6C8", "#F9FBF5"]], ["peach_sorbet", "Peach Sorbet", "پاستلی و رویایی", ["#54332C", "#B86B5A", "#F4978E", "#FBC4AB", "#FFF5F0"]], ["lavender_milk", "Lavender Milk", "پاستلی و رویایی", ["#3B3355", "#7668A6", "#B19CD9", "#DCD3F2", "#F8F6FF"]], ["cotton_candy", "Cotton Candy", "پاستلی و رویایی", ["#4A3B5C", "#9A6FB0", "#F7A8C4", "#A8D8F7", "#FFF7FB"]], ["mint_gelato", "Mint Gelato", "پاستلی و رویایی", ["#23423C", "#4E897E", "#88D4C2", "#C7F0E6", "#F2FCF9"]], ["buttercup_sky", "Buttercup Sky", "پاستلی و رویایی", ["#3B4659", "#6B8BB8", "#9CC5F2", "#FDE68A", "#FEFCE8"]], ["sakura_blossom", "Sakura Blossom", "پاستلی و رویایی", ["#4D2D3A", "#A85C7A", "#F29CB8", "#FAD2E1", "#FFF6F9"]], ["lilac_haze", "Lilac Haze", "پاستلی و رویایی", ["#3C2E4F", "#7E649E", "#C3A6E8", "#E6D9F7", "#FAF7FF"]], ["baby_blue_dream", "Baby Blue Dream", "پاستلی و رویایی", ["#2C3E55", "#5B82B0", "#8BB8E8", "#C8E1FA", "#F4F9FF"]], ["forest_moss", "Forest Moss", "طبیعت و ارگانیک", ["#112117", "#264631", "#4B7F52", "#95C68C", "#E9F5E3"]], ["desert_terracotta", "Desert Terracotta", "طبیعت و ارگانیک", ["#2C1914", "#7C3A28", "#C96A4B", "#E6AD87", "#FAF0E6"]], ["ocean_deep", "Ocean Deep", "طبیعت و ارگانیک", ["#061A29", "#0D3B5C", "#16709E", "#52B6D9", "#E0F7FF"]], ["alpine_glacier", "Alpine Glacier", "طبیعت و ارگانیک", ["#132433", "#2D5270", "#6295B8", "#B8D8EB", "#F2F9FC"]], ["autumn_maple", "Autumn Maple", "طبیعت و ارگانیک", ["#29110A", "#7A2816", "#C84B24", "#F29F3D", "#FEF3DC"]], ["sage_sand", "Sage & Sand", "طبیعت و ارگانیک", ["#262E28", "#55685A", "#8DA392", "#D9D2C0", "#F7F4EC"]], ["coral_reef", "Coral Reef", "طبیعت و ارگانیک", ["#0B2A36", "#166270", "#2BB3B1", "#FF7F6B", "#FFF1EC"]], ["olive_grove", "Olive Grove", "طبیعت و ارگانیک", ["#1E2414", "#4A582C", "#7F914B", "#C5CE8A", "#F6F8E8"]], ["canyon_clay", "Canyon Clay", "طبیعت و ارگانیک", ["#2A1713", "#6E3529", "#B55B45", "#DF9D81", "#F8EAE2"]], ["bamboo_rain", "Bamboo Rain", "طبیعت و ارگانیک", ["#10201C", "#234C40", "#49876E", "#99C9B1", "#EAF6EF"]], ["liminal_poolroom", "Liminal Poolroom", "سینما و لیمینال", ["#0E2A33", "#1F5D6B", "#46A8B8", "#A7E3EB", "#F0FBFB"]], ["backrooms_amber", "Backrooms Amber", "سینما و لیمینال", ["#2B2412", "#665626", "#A68E42", "#DCD08F", "#F7F4D7"]], ["blade_runner_rain", "Blade Runner Rain", "سینما و لیمینال", ["#0A121C", "#18364A", "#00A6A6", "#F26419", "#F6AE2D"]], ["wes_pastel_hotel", "Grand Pastel Hotel", "سینما و لیمینال", ["#3A1F2B", "#8F3D59", "#E58DA8", "#F4C28E", "#FDF0D5"]], ["noir_detective", "Noir Detective", "سینما و لیمینال", ["#090A0C", "#20242B", "#4A5260", "#9EA6B2", "#E8EAED"]], ["analog_kodak", "Analog Kodak 400", "سینما و لیمینال", ["#1F1A17", "#59483B", "#B5835A", "#E6C28B", "#FBF4E4"]], ["twilight_fog", "Twilight Fog", "سینما و لیمینال", ["#121824", "#2E3B52", "#617494", "#A9B8CF", "#E7EDF5"]], ["vhs_midnight", "VHS Midnight", "سینما و لیمینال", ["#0E0C1D", "#29235C", "#6E44FF", "#FF5D8F", "#DCE7FF"]], ["teal_orange_cine", "Teal & Orange Cine", "سینما و لیمینال", ["#0B2027", "#184E59", "#2E8A99", "#F28F3B", "#FFE5C2"]], ["silent_hill_ash", "Silent Hill Ash", "سینما و لیمینال", ["#1C1D1B", "#464943", "#7F837A", "#BDC0B7", "#EBEDE8"]], ["gameboy_pocket", "GameBoy Pocket", "گیمینگ و رترو", ["#0F380F", "#306230", "#658F46", "#8BAC0F", "#9BBC0F"]], ["famicom_classic", "Famicom Classic", "گیمینگ و رترو", ["#261216", "#7A1C24", "#C82333", "#D9B45A", "#F4EFE2"]], ["sunset_vapor", "Vapor Sunset", "گیمینگ و رترو", ["#1A0B2E", "#5B21B6", "#EC4899", "#FB923C", "#FDE68A"]], ["arcade_crt", "Arcade CRT", "گیمینگ و رترو", ["#0B0B1A", "#241E57", "#E11D48", "#22D3EE", "#FACC15"]], ["pixel_dungeon", "Pixel Dungeon", "گیمینگ و رترو", ["#181425", "#3E2731", "#A22633", "#FEAE34", "#F7F3E3"]], ["portal_aperture", "Portal Aperture", "گیمینگ و رترو", ["#14181F", "#3B4252", "#00A2FF", "#FF7B00", "#F3F5F8"]], ["cyberpunk_yellow", "Night City Yellow", "گیمینگ و رترو", ["#0D0D12", "#262136", "#E11D48", "#00F0FF", "#FCEE0A"]], ["mana_health", "Mana & Health", "گیمینگ و رترو", ["#131124", "#322B59", "#EF4444", "#3B82F6", "#F8FAFC"]], ["golden_cartridge", "Golden Cartridge", "گیمینگ و رترو", ["#1B1508", "#523D12", "#A87E1E", "#E8C04F", "#FFF5CC"]], ["hollow_abyss", "Hollow Abyss", "گیمینگ و رترو", ["#090B10", "#1E2538", "#4E5E82", "#A6B5D4", "#F4F7FC"]], ["apple_liquid_ice", "Apple Liquid Ice", "برندینگ و مدرن", ["#111827", "#3B82F6", "#60A5FA", "#DBEAFE", "#FFFFFF"]], ["linear_purple", "Linear Deep Purple", "برندینگ و مدرن", ["#0B0C14", "#232542", "#5E6AD2", "#9FA8F6", "#EEF0FF"]], ["stripe_blurple", "Stripe Blurple", "برندینگ و مدرن", ["#0A2540", "#1D4068", "#635BFF", "#00D4FF", "#F6F9FC"]], ["spotify_neon", "Spotify Neon Dark", "برندینگ و مدرن", ["#0D0D0D", "#1E1E1E", "#15803D", "#1DB954", "#ECFDF5"]], ["telegram_ocean", "Telegram Ocean", "برندینگ و مدرن", ["#0E1621", "#182533", "#229ED9", "#64C5F2", "#EAF7FE"]], ["notion_warm", "Notion Warm Mono", "برندینگ و مدرن", ["#191919", "#37352F", "#787774", "#E3E2E0", "#FFFFFF"]], ["figma_creative", "Figma Creative", "برندینگ و مدرن", ["#1E1E1E", "#A259FF", "#F24E1E", "#1ABCFE", "#0ACF83"]], ["discord_midnight", "Discord Midnight", "برندینگ و مدرن", ["#1E1F22", "#313338", "#5865F2", "#99AAB5", "#FFFFFF"]], ["vercel_contrast", "Vercel Pure Contrast", "برندینگ و مدرن", ["#000000", "#171717", "#525252", "#D4D4D4", "#FFFFFF"]], ["framer_cobalt", "Framer Cobalt", "برندینگ و مدرن", ["#050816", "#0D2468", "#0055FF", "#66A3FF", "#F0F6FF"]], ["solar_flare", "Solar Flare", "انرژی و فصلی", ["#240905", "#8A1C0B", "#EA580C", "#FACC15", "#FEF9C3"]], ["arctic_aurora", "Arctic Aurora", "انرژی و فصلی", ["#071422", "#143D59", "#00C896", "#64DFDF", "#E0FBF7"]], ["cherry_pop", "Cherry Pop", "انرژی و فصلی", ["#240710", "#7A0F2E", "#E11D48", "#FB7185", "#FFF0F3"]], ["mango_tango", "Mango Tango", "انرژی و فصلی", ["#2E1505", "#8F3B0B", "#F97316", "#FDBA74", "#FFF7ED"]], ["berry_punch", "Berry Punch", "انرژی و فصلی", ["#210924", "#6B1B6E", "#C026D3", "#F472B6", "#FDF2F8"]], ["electric_lemonade", "Electric Lemonade", "انرژی و فصلی", ["#171C08", "#3F5410", "#84CC16", "#FDE047", "#FEFCE8"]], ["sunset_flamingo", "Sunset Flamingo", "انرژی و فصلی", ["#2B1124", "#872B5E", "#F43F5E", "#FB923C", "#FFEDD5"]], ["tropical_lagoon", "Tropical Lagoon", "انرژی و فصلی", ["#062129", "#0E5A6D", "#14B8A6", "#5EEAD4", "#F0FDFA"]], ["winter_frost", "Winter Frost", "انرژی و فصلی", ["#0F1C2E", "#2A4D73", "#60A5FA", "#BAE6FD", "#F0F9FF"]], ["spring_meadow", "Spring Meadow", "انرژی و فصلی", ["#132919", "#2E693D", "#4ADE80", "#BEF264", "#F7FEE7"]], ["persian_turquoise", "فیروزه نیشابور", "هنری و ایرانی", ["#0A2229", "#134E5E", "#1CA3B5", "#6EE0E8", "#EBFBFB"]], ["saffron_lapis", "لاجورد و زعفران", "هنری و ایرانی", ["#0D1838", "#1E3A8A", "#2563EB", "#F59E0B", "#FEF3C7"]], ["pomegranate_ink", "انار و مرکب", "هنری و ایرانی", ["#1C090C", "#66141F", "#B91C1C", "#EF4444", "#FAF2EA"]], ["isfahan_tile", "کاشی اصفهان", "هنری و ایرانی", ["#0F1E36", "#1D4E89", "#00B2CA", "#F79256", "#FBD1A2"]], ["shiraz_rose", "گل سرخ شیراز", "هنری و ایرانی", ["#240E17", "#6B2440", "#C44569", "#F78FB3", "#FFF2F6"]], ["risograph_blue", "Risograph Blue", "هنری و ایرانی", ["#0F173B", "#2238B8", "#3D63FF", "#FF5C8A", "#FFF8F0"]], ["ukiyoe_indigo", "Ukiyo-e Indigo", "هنری و ایرانی", ["#111D30", "#26466D", "#5B84B1", "#D95D39", "#F5EFE0"]], ["pop_art_comic", "Pop Art Comic", "هنری و ایرانی", ["#111111", "#2563EB", "#EF4444", "#FACC15", "#FFFFFF"]], ["copper_patina", "Copper Patina", "هنری و ایرانی", ["#172421", "#2F5C53", "#4AA38F", "#C87D55", "#F5E9DF"]], ["ceramic_cobalt", "Ceramic Cobalt", "هنری و ایرانی", ["#0D1A40", "#1E40AF", "#60A5FA", "#DBEAFE", "#FAFBFD"]]];
const UTYA_DUCK_CONCEPTS = [
{
id: "cpt_builtin_utya_lime",
name: "Lime Utya Duck (اردک لایم)",
group: "🦆 اردک (Utya Duck)",
description: "تبدیل اردک زرد اصلی به اردک سبز لیمویی — رنگ نوک و چشم‌ها دست‌نخورده می‌ماند",
mode: "exact",
defaultTolerance: 3,
previewType: "utya_duck",
previewColors: {
body: "#C2E755",
stroke: "#5A8D3D",
highlight: "#D2FB20",
beak: "#FF5D1F",
beakStroke: "#CF3502",
beakHighlight: "#FFB484",
mouth: "#7D0909",
},
mappings: [
{ id: "utya_lime_1", source: "#FFD527", target: "#C2E755", tolerance: 3, enabled: true, label: "بدن زرد ← لایم" },
{ id: "utya_lime_2", source: "#FA9016", target: "#5A8D3D", tolerance: 3, enabled: true, label: "دورخط بدن ← سبز تیره" },
{ id: "utya_lime_3", source: "#FCEE21", target: "#D2FB20", tolerance: 3, enabled: true, label: "هایلایت بدن ← لیمویی روشن" },
],
palette: [],
adjustments: NS.defaultAdjustments(),
createdAt: 1766100000000,
},
{
id: "cpt_builtin_utya_orange",
name: "Orange Utya Duck (اردک نارنجی)",
group: "🦆 اردک (Utya Duck)",
description: "تبدیل اردک زرد اصلی به اردک نارنجی — رنگ نوک و چشم‌ها دست‌نخورده می‌ماند",
mode: "exact",
defaultTolerance: 3,
previewType: "utya_duck",
previewColors: {
body: "#FF8000",
stroke: "#B25900",
highlight: "#FABF83",
beak: "#FF5D1F",
beakStroke: "#CF3502",
beakHighlight: "#FFB484",
mouth: "#7D0909",
},
mappings: [
{ id: "utya_orange_1", source: "#FFD527", target: "#FF8000", tolerance: 3, enabled: true, label: "بدن زرد ← نارنجی" },
{ id: "utya_orange_2", source: "#FA9016", target: "#B25900", tolerance: 3, enabled: true, label: "دورخط بدن ← قهوه‌ای نارنجی" },
{ id: "utya_orange_3", source: "#FCEE21", target: "#FABF83", tolerance: 3, enabled: true, label: "هایلایت بدن ← هلویی روشن" },
],
palette: [],
adjustments: NS.defaultAdjustments(),
createdAt: 1766100001000,
},
{
id: "cpt_builtin_utya_pink",
name: "Pink Utya Duck (اردک صورتی)",
group: "🦆 اردک (Utya Duck)",
description: "تبدیل اردک زرد اصلی به اردک صورتی — رنگ اصلی نوک و چشم‌ها حفظ می‌شود",
mode: "exact",
defaultTolerance: 3,
previewType: "utya_duck",
previewColors: {
body: "#FF94DE",
stroke: "#DB49C0",
highlight: "#FFBBEA",
beak: "#FF5D1F",
beakStroke: "#CF3502",
beakHighlight: "#FE9268",
mouth: "#7D0909",
},
mappings: [
{ id: "utya_pink_1", source: "#FFD527", target: "#FF94DE", tolerance: 3, enabled: true, label: "بدن زرد ← صورتی" },
{ id: "utya_pink_2", source: "#FA9016", target: "#DB49C0", tolerance: 3, enabled: true, label: "دورخط بدن ← سرخابی" },
{ id: "utya_pink_3", source: "#FCEE21", target: "#FFBBEA", tolerance: 3, enabled: true, label: "هایلایت بدن ← صورتی روشن" },
{ id: "utya_pink_4", source: "#FFB484", target: "#FE9268", tolerance: 3, enabled: true, label: "هایلایت نوک ← نارنجی روشن" },
],
palette: [],
adjustments: NS.defaultAdjustments(),
createdAt: 1766100002000,
},
{
id: "cpt_builtin_utya_red",
name: "Red Utya Duck (اردک قرمز • نوک آبی)",
group: "🦆 اردک (Utya Duck)",
description: "تبدیل اردک زرد اصلی به اردک قرمز با نوک فیروزه‌ای/آبی دقیقاً مطابق نسخه اصلی",
mode: "exact",
defaultTolerance: 3,
previewType: "utya_duck",
previewColors: {
body: "#DD0412",
stroke: "#B20B14",
highlight: "#F5414D",
beak: "#1DD6D6",
beakStroke: "#00726F",
beakHighlight: "#DDFFDD",
mouth: "#015351",
},
mappings: [
{ id: "utya_red_1", source: "#FFD527", target: "#DD0412", tolerance: 3, enabled: true, label: "بدن زرد ← قرمز" },
{ id: "utya_red_2", source: "#FA9016", target: "#B20B14", tolerance: 3, enabled: true, label: "دورخط بدن ← زرشکی" },
{ id: "utya_red_3", source: "#FCEE21", target: "#F5414D", tolerance: 3, enabled: true, label: "هایلایت بدن ← قرمز روشن" },
{ id: "utya_red_4", source: "#FF5D1F", target: "#1DD6D6", tolerance: 3, enabled: true, label: "نوک ← فیروزه‌ای/آبی" },
{ id: "utya_red_5", source: "#CF3502", target: "#00726F", tolerance: 3, enabled: true, label: "دورخط نوک ← فیروزه‌ای تیره" },
{ id: "utya_red_6", source: "#FFB484", target: "#DDFFDD", tolerance: 3, enabled: true, label: "هایلایت نوک ← نعنایی روشن" },
{ id: "utya_red_7", source: "#7D0909", target: "#015351", tolerance: 3, enabled: true, label: "خط دهان ← سبز آبی تیره" },
],
palette: [],
adjustments: NS.defaultAdjustments(),
createdAt: 1766100003000,
},
];
const DEFAULT_CONCEPTS = [
...UTYA_DUCK_CONCEPTS,
...BUILTIN_THEME_SPECS.map(([slug, name, group, palette], idx) => ({
id: `cpt_builtin_${slug}`,
name,
group,
description: `قالب آماده ${group}`,
mode: "palette",
defaultTolerance: 12,
mappings: [],
palette,
adjustments: NS.defaultAdjustments(),
createdAt: 1766000000000 + idx * 1000,
})),
];
class ConceptManager {
constructor() {
this.concepts = [];
this._userHasModified = false;
this.load();
this._hydrateFromIndexedDB();
}
_migrateList(list) {
let migrated = false;
for (const c of list) {
if (
c &&
!String(c.id || "").startsWith("cpt_builtin_") &&
c.mode === "hybrid" &&
Array.isArray(c.mappings) &&
c.mappings.length > 0
) {
c.mode = "exact";
c.palette = [];
c.defaultTolerance = Math.min(2, Number(c.defaultTolerance ?? 2));
for (const m of c.mappings) {
if (Number(m.tolerance) > 4) m.tolerance = 2;
}
migrated = true;
}
}
return migrated;
}
_mergeConceptLists(primary, secondary) {
const byId = new Map();
const order = [];
const addItem = (c) => {
if (!c || !c.id) return;
const prev = byId.get(c.id);
if (!prev) {
byId.set(c.id, c);
order.push(c.id);
} else if ((c.updatedAt || c.createdAt || 0) > (prev.updatedAt || prev.createdAt || 0)) {
byId.set(c.id, c);
}
};
for (const c of primary || []) addItem(c);
for (const c of secondary || []) addItem(c);
return order.map((id) => byId.get(id));
}
load() {
const embedded = NS.Storage.readEmbeddedData();
const embeddedList = Array.isArray(embedded?.concepts) && embedded.concepts.length > 0 ? embedded.concepts : null;
const localList = NS.Storage.getSync(NS.Config.STORAGE_KEYS.CONCEPTS);
let loaded = null;
if (Array.isArray(localList) && localList.length > 0 && embeddedList) {
loaded = this._mergeConceptLists(localList, embeddedList);
} else if (Array.isArray(localList) && localList.length > 0) {
loaded = localList;
} else if (embeddedList) {
loaded = NS.Utils.deepClone(embeddedList);
}
if (loaded && loaded.length > 0) {
const migrated = this._migrateList(loaded);
const merged = this._ensureBuiltinCatalog(loaded);
this.concepts = merged.list;
if (migrated || merged.changed) this.save(true);
return;
}
this.concepts = NS.Utils.deepClone(DEFAULT_CONCEPTS);
}
_ensureBuiltinCatalog(list) {
const savedVer = NS.Storage.getSync(NS.Config.STORAGE_KEYS.CATALOG_VER);
const existingIds = new Set((list || []).map((c) => c && c.id));
const missingBuiltins = DEFAULT_CONCEPTS.filter((d) => !existingIds.has(d.id));
if (savedVer === NS.Config.CATALOG_VERSION && missingBuiltins.length === 0) {
return { list, changed: false };
}
const userItems = (list || []).filter((c) => c && !String(c.id || "").startsWith("cpt_builtin_"));
const existingBuiltins = (list || []).filter((c) => c && String(c.id || "").startsWith("cpt_builtin_"));
const mergedBuiltins = this._mergeConceptLists(NS.Utils.deepClone(DEFAULT_CONCEPTS), existingBuiltins);
NS.Storage.set(NS.Config.STORAGE_KEYS.CATALOG_VER, NS.Config.CATALOG_VERSION);
return { list: [...userItems, ...mergedBuiltins], changed: true };
}
async _hydrateFromIndexedDB() {
try {
await NS.Storage.ready;
const idbList = await NS.Storage.getAsync(NS.Config.STORAGE_KEYS.CONCEPTS);
if (Array.isArray(idbList) && idbList.length > 0) {
this._migrateList(idbList);
if (this._userHasModified) {
this.concepts = this._mergeConceptLists(this.concepts, idbList);
} else {
const embedded = NS.Storage.readEmbeddedData();
const embeddedList = Array.isArray(embedded?.concepts) ? embedded.concepts : [];
const localList = NS.Storage.getSync(NS.Config.STORAGE_KEYS.CONCEPTS) || [];
const combined = this._mergeConceptLists(
localList.length ? localList : idbList,
this._mergeConceptLists(idbList, embeddedList)
);
this.concepts = this._ensureBuiltinCatalog(combined).list;
}
if (NS.Storage.localOk) {
try {
localStorage.setItem(NS.Config.STORAGE_KEYS.CONCEPTS, JSON.stringify(this.concepts));
} catch (_) {}
}
NS.Bus.emit("concepts:changed", this.concepts);
}
} catch (err) {
console.warn("[ConceptManager] IndexedDB hydration warning:", err);
}
}
save(silent = false) {
this._userHasModified = true;
const persisted = NS.Storage.set(NS.Config.STORAGE_KEYS.CONCEPTS, this.concepts);
NS.Bus.emit("concepts:changed", this.concepts);
if (!silent && !persisted) {
NS.UI?.toast(
"هشدار: مرورگر روی فایل آفلاین حافظه را قفل کرده — برای موندگاری، دکمه «ذخیره فایل با تم‌های من» را بزن!",
"warn",
4800
);
}
return persisted;
}
getAll() {
return this.concepts;
}
getById(id) {
return this.concepts.find((c) => c.id === id) || null;
}
getGroups() {
const set = new Set();
for (const c of this.concepts) {
if (c.group && c.group.trim()) set.add(c.group.trim());
}
return Array.from(set);
}
upsert(conceptData) {
const now = Date.now();
const cleanMappings = (conceptData.mappings || [])
.filter((m) => CM.isValidHex(m.source) && CM.isValidHex(m.target))
.map((m) => ({
id: m.id || NS.Utils.uid("map"),
source: CM.normalizeHex(m.source),
target: CM.normalizeHex(m.target),
tolerance: Number(m.tolerance ?? conceptData.defaultTolerance ?? 12),
enabled: m.enabled !== false,
label: m.label || "",
}));
const cleanPalette = (conceptData.palette || [])
.filter((h) => CM.isValidHex(h))
.map((h) => CM.normalizeHex(h));
const record = {
id: conceptData.id || NS.Utils.uid("cpt"),
name: (conceptData.name || "کانسپت بدون نام").trim(),
group: (conceptData.group || "عمومی").trim(),
description: (conceptData.description || "").trim(),
mode: conceptData.mode || (cleanMappings.length > 0 ? "exact" : "palette"),
defaultTolerance: Number(conceptData.defaultTolerance ?? 2),
mappings: cleanMappings,
palette: (conceptData.mode || (cleanMappings.length > 0 ? "exact" : "palette")) === "exact" ? [] : cleanPalette,
previewType: conceptData.previewType || null,
previewColors: conceptData.previewColors ? NS.Utils.deepClone(conceptData.previewColors) : null,
adjustments: NS.Utils.deepClone(conceptData.adjustments || NS.defaultAdjustments()),
createdAt: conceptData.createdAt || now,
updatedAt: now,
};
const idx = this.concepts.findIndex((c) => c.id === record.id);
if (idx >= 0) this.concepts[idx] = record;
else this.concepts.unshift(record);
this.save();
return record;
}
duplicate(id) {
const orig = this.getById(id);
if (!orig) return null;
const copy = NS.Utils.deepClone(orig);
copy.id = NS.Utils.uid("cpt");
copy.name = `${orig.name} (کپی)`;
copy.createdAt = Date.now();
return this.upsert(copy);
}
remove(id) {
this.concepts = this.concepts.filter((c) => c.id !== id);
if (NS.Store.state.activeConceptId === id) {
NS.Store.state.activeConceptId = null;
}
this.save();
}
applyToStudio(conceptId, overrideMode = "auto") {
const cpt = this.getById(conceptId);
if (!cpt) return false;
const st = NS.Store.state;
NS.Store.pushHistory(`Apply Concept: ${cpt.name}`);
const mode = overrideMode === "auto" ? cpt.mode : overrideMode;
st.activeConceptId = cpt.id;
st.layerOverrides = {};
st.adjustments = NS.Utils.deepClone(cpt.adjustments || NS.defaultAdjustments());
if (mode === "exact") {
st.rules = NS.Utils.deepClone(cpt.mappings || []);
st.activePaletteRemap = null;
} else if (mode === "palette") {
st.rules = [];
st.activePaletteRemap =
cpt.palette && cpt.palette.length > 0
? [...cpt.palette]
: (cpt.mappings || []).map((m) => m.target);
} else {
st.rules = NS.Utils.deepClone(cpt.mappings || []);
st.activePaletteRemap =
cpt.palette && cpt.palette.length > 0 ? [...cpt.palette] : null;
}
NS.Bus.emit("pipeline:recompute");
if (mode === "exact") {
const changedUnique = new Set((st.mutationDiffs || []).map((d) => d.before)).size;
if (changedUnique > 0) {
NS.UI.toast(`قالب «${cpt.name}» اعمال شد — فقط ${changedUnique} رنگ عوض شد، بقیه دست‌نخورده`, "success", 3000);
} else {
NS.UI.toast(`هیچ‌کدام از رنگ‌های قالب «${cpt.name}» در این استیکر نبود`, "warn", 3200);
}
} else {
NS.UI.toast(`تم کامل «${cpt.name}» اعمال شد`, "success");
}
return true;
}
applyConceptToLottie(originalLottie, concept, overrideMode = "auto") {
if (!concept) return NS.LottieAST.applyRecolorPipeline(originalLottie, {});
const mode = overrideMode === "auto" ? concept.mode : overrideMode;
let rules = [];
let paletteRemap = null;
if (mode === "exact") {
rules = concept.mappings || [];
} else if (mode === "palette") {
paletteRemap =
concept.palette && concept.palette.length > 0
? concept.palette
: (concept.mappings || []).map((m) => m.target);
} else {
rules = concept.mappings || [];
paletteRemap = concept.palette && concept.palette.length > 0 ? concept.palette : null;
}
return NS.LottieAST.applyRecolorPipeline(originalLottie, {
rules,
paletteRemap,
adjustments: concept.adjustments || NS.defaultAdjustments(),
});
}
exportSingle(id) {
const cpt = this.getById(id);
if (!cpt) return;
const payload = {
format: "tgs-color-studio-concept",
version: NS.Config.VERSION,
exportedAt: new Date().toISOString(),
concepts: [cpt],
};
const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
NS.Utils.downloadBlob(blob, `${cpt.name.replace(/\s+/g, "_")}.tgsconcept.json`);
}
exportLibrary() {
const payload = {
format: "tgs-color-studio-concept-library",
version: NS.Config.VERSION,
exportedAt: new Date().toISOString(),
concepts: this.concepts,
};
const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
NS.Utils.downloadBlob(blob, `TGS_Color_Studio_Concepts_${Date.now()}.json`);
}
_collectBundleItems(groupKey) {
if (groupKey === "__CUSTOM__") {
return this.concepts.filter((c) => !String(c.id || "").startsWith("cpt_builtin_"));
}
return this.concepts.filter((c) => (c.group || "").trim() === groupKey);
}
exportBundleFile(groupKey = "__CUSTOM__") {
const items = this._collectBundleItems(groupKey);
if (!items.length) return 0;
const bundleName = groupKey === "__CUSTOM__" ? "My_Templates" : groupKey;
const payload = {
format: "tgs-color-studio-bundle",
version: NS.Config.VERSION,
bundleName,
exportedAt: new Date().toISOString(),
lockedColors: [...(NS.Store.state.lockedColors || [])],
concepts: items,
};
const safeName = String(bundleName).replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]+/g, "_").replace(/^_|_$/g, "") || "pack";
const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/octet-stream" });
NS.Utils.downloadBlob(blob, `${safeName}.tgsbundle`);
return items.length;
}
encodeBundleShareCode(groupKey = "__CUSTOM__") {
const items = this._collectBundleItems(groupKey);
if (!items.length) return null;
const compact = {
v: 1,
n: groupKey === "__CUSTOM__" ? "بسته اشتراکی" : groupKey,
l: NS.Store.state.lockedColors || [],
c: items.map((c) => ({
name: c.name,
group: c.group,
mode: c.mode,
defaultTolerance: c.defaultTolerance,
mappings: (c.mappings || []).map((m) => ({
source: m.source,
target: m.target,
tolerance: m.tolerance,
enabled: m.enabled !== false,
})),
palette: c.palette || [],
previewType: c.previewType || null,
previewColors: c.previewColors || null,
})),
};
const utf8Bytes = new TextEncoder().encode(JSON.stringify(compact));
let bin = "";
for (let i = 0; i < utf8Bytes.length; i++) bin += String.fromCharCode(utf8Bytes[i]);
const b64 = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
return { code: `TGSBUNDLE:v1:${b64}`, count: items.length };
}
importBundleShareCode(rawStr) {
const cleaned = String(rawStr || "").trim();
const match = cleaned.match(/TGSBUNDLE:v1:([A-Za-z0-9\-_]+)/);
if (!match) {
throw new Error("فرمت کد باید با TGSBUNDLE:v1: شروع بشه");
}
let b64 = match[1].replace(/-/g, "+").replace(/_/g, "/");
while (b64.length % 4) b64 += "=";
const bin = atob(b64);
const bytes = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
const parsed = JSON.parse(new TextDecoder("utf-8").decode(bytes));
const list = Array.isArray(parsed?.c) ? parsed.c : Array.isArray(parsed?.concepts) ? parsed.concepts : [];
if (!list.length) throw new Error("هیچ قالبی داخل کد پیدا نشد");
let count = 0;
for (const item of list) {
this.upsert({ ...item, id: NS.Utils.uid("cpt") });
count++;
}
return count;
}
async importFromFile(file) {
const text = (await file.text()).trim();
if (text.startsWith("TGSBUNDLE:v1:")) {
return this.importBundleShareCode(text);
}
const parsed = JSON.parse(text);
const list = Array.isArray(parsed)
? parsed
: Array.isArray(parsed.concepts)
? parsed.concepts
: parsed && parsed.name
? [parsed]
: [];
if (!list.length) {
throw new Error("فایل قالب معتبر نیست.");
}
let count = 0;
for (const item of list) {
const copy = { ...item, id: NS.Utils.uid("cpt") };
this.upsert(copy);
count++;
}
return count;
}
}
NS.Concepts = new ConceptManager();
})(NS);

(function (NS) {
"use strict";
const BATCH_WORKER_SOURCE = `
    "use strict";
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    const CM = {
      normalizeHex(input, fallback = "#000000") {
        if (typeof input !== "string") return fallback;
        let h = input.trim().replace(/^#/, "");
        if (/^[0-9a-fA-F]{3}$/.test(h)) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
        if (/^[0-9a-fA-F]{8}$/.test(h)) h = h.slice(0, 6);
        if (!/^[0-9a-fA-F]{6}$/.test(h)) return fallback;
        return "#" + h.toUpperCase();
      },
      isValidHex(input) {
        if (typeof input !== "string") return false;
        const h = input.trim().replace(/^#/, "");
        return /^[0-9a-fA-F]{3}$/.test(h) || /^[0-9a-fA-F]{6}$/.test(h);
      },
      hexToRgb(hex) {
        const n = this.normalizeHex(hex).slice(1);
        return { r: parseInt(n.slice(0, 2), 16), g: parseInt(n.slice(2, 4), 16), b: parseInt(n.slice(4, 6), 16) };
      },
      rgbToHex(r, g, b) {
        const th = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0").toUpperCase();
        return "#" + th(r) + th(g) + th(b);
      },
      lottieToRgb(arr) {
        if (!Array.isArray(arr) || arr.length < 3) return { r: 0, g: 0, b: 0, was255: false };
        const r0 = Number(arr[0]) || 0, g0 = Number(arr[1]) || 0, b0 = Number(arr[2]) || 0;
        const is255 = r0 > 1.01 || g0 > 1.01 || b0 > 1.01;
        const scale = is255 ? 1 : 255;
        return { r: clamp(Math.round(r0 * scale), 0, 255), g: clamp(Math.round(g0 * scale), 0, 255), b: clamp(Math.round(b0 * scale), 0, 255), was255: is255 };
      },
      hexToLottieRgb(hex, as255 = false) {
        const { r, g, b } = this.hexToRgb(hex);
        if (as255) return [r, g, b];
        return [Number((r / 255).toFixed(4)), Number((g / 255).toFixed(4)), Number((b / 255).toFixed(4))];
      },
      rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
        let h = 0, s = 0;
        if (max !== min) {
          const d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
          else if (max === g) h = (b - r) / d + 2;
          else h = (r - g) / d + 4;
          h *= 60;
        }
        return { h, s: s * 100, l: l * 100 };
      },
      hslToRgb(h, s, l) {
        h = ((h % 360) + 360) % 360;
        s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = l - c / 2;
        let r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
        return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
      },
      luminance(hex) {
        const { r, g, b } = this.hexToRgb(hex);
        const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      },
      rgbToLab(r, g, b) {
        const p = (v) => { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; };
        const rl = p(r), gl = p(g), bl = p(b);
        const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
        const x = f((rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047);
        const y = f((rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750) / 1.0);
        const z = f((rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041) / 1.08883);
        return { L: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
      },
      hexToLab(hex) { const { r, g, b } = this.hexToRgb(hex); return this.rgbToLab(r, g, b); },
      deltaE2000(lab1, lab2) {
        const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
        const avgL = (lab1.L + lab2.L) / 2;
        const C1 = Math.hypot(lab1.a, lab1.b), C2 = Math.hypot(lab2.a, lab2.b);
        const avgC = (C1 + C2) / 2, avgC7 = Math.pow(avgC, 7);
        const G = 0.5 * (1 - Math.sqrt(avgC7 / (avgC7 + 6103515625)));
        const a1p = (1 + G) * lab1.a, a2p = (1 + G) * lab2.a;
        const C1p = Math.hypot(a1p, lab1.b), C2p = Math.hypot(a2p, lab2.b), avgCp = (C1p + C2p) / 2;
        const hp = (b, ap) => (b === 0 && ap === 0 ? 0 : (deg(Math.atan2(b, ap)) + 360) % 360);
        const h1p = hp(lab1.b, a1p), h2p = hp(lab2.b, a2p);
        const dLp = lab2.L - lab1.L, dCp = C2p - C1p;
        let dhp = 0;
        if (C1p * C2p !== 0) {
          const diff = h2p - h1p;
          dhp = Math.abs(diff) <= 180 ? diff : diff > 180 ? diff - 360 : diff + 360;
        }
        const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dhp / 2));
        let avgHp = h1p + h2p;
        if (C1p * C2p !== 0) {
          if (Math.abs(h1p - h2p) <= 180) avgHp = (h1p + h2p) / 2;
          else if (h1p + h2p < 360) avgHp = (h1p + h2p + 360) / 2;
          else avgHp = (h1p + h2p - 360) / 2;
        }
        const T = 1 - 0.17 * Math.cos(rad(avgHp - 30)) + 0.24 * Math.cos(rad(2 * avgHp)) + 0.32 * Math.cos(rad(3 * avgHp + 6)) - 0.20 * Math.cos(rad(4 * avgHp - 63));
        const dTheta = 30 * Math.exp(-Math.pow((avgHp - 275) / 25, 2));
        const avgCp7 = Math.pow(avgCp, 7);
        const RC = 2 * Math.sqrt(avgCp7 / (avgCp7 + 6103515625));
        const avgL50sq = Math.pow(avgL - 50, 2);
        const SL = 1 + (0.015 * avgL50sq) / Math.sqrt(20 + avgL50sq);
        const SC = 1 + 0.045 * avgCp, SH = 1 + 0.015 * avgCp * T;
        const RT = -Math.sin(rad(2 * dTheta)) * RC;
        const tL = dLp / SL, tC = dCp / SC, tH = dHp / SH;
        return Math.sqrt(tL * tL + tC * tC + tH * tH + RT * tC * tH);
      },
      lerpHex(aHex, bHex, t) {
        const a = this.hexToRgb(aHex), b = this.hexToRgb(bHex), u = clamp(t, 0, 1);
        return this.rgbToHex(a.r + (b.r - a.r) * u, a.g + (b.g - a.g) * u, a.b + (b.b - a.b) * u);
      },
      applyAdjustments(hex, adj) {
        if (!adj) return this.normalizeHex(hex);
        if (!adj.hue && !adj.saturation && !adj.lightness && !adj.contrast && !adj.grayscale && !adj.invert) return this.normalizeHex(hex);
        let { r, g, b } = this.hexToRgb(hex);
        if (adj.contrast) {
          const c = (adj.contrast / 100) * 255, f = (259 * (c + 255)) / (255 * (259 - c));
          r = clamp(f * (r - 128) + 128, 0, 255); g = clamp(f * (g - 128) + 128, 0, 255); b = clamp(f * (b - 128) + 128, 0, 255);
        }
        if (adj.grayscale) { const y = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b); r = g = b = y; }
        if (adj.hue || adj.saturation || adj.lightness) {
          const hsl = this.rgbToHsl(r, g, b);
          const rgb2 = this.hslToRgb((hsl.h + adj.hue + 360) % 360, clamp(hsl.s + adj.saturation, 0, 100), clamp(hsl.l + adj.lightness, 0, 100));
          r = rgb2.r; g = rgb2.g; b = rgb2.b;
        }
        if (adj.invert) { r = 255 - r; g = 255 - g; b = 255 - b; }
        return this.rgbToHex(r, g, b);
      }
    };

    const isColorArr = (a) => Array.isArray(a) && a.length >= 3 && typeof a[0] === "number" && typeof a[1] === "number" && typeof a[2] === "number";

    function collectUniqueHexes(lottie) {
      const set = new Set();
      const addArr = (a) => { const rgb = CM.lottieToRgb(a); set.add(CM.rgbToHex(rgb.r, rgb.g, rgb.b)); };
      const scanC = (p) => {
        if (!p || p.k == null) return;
        if (Array.isArray(p.k) && p.k.length && typeof p.k[0] === "object" && p.k[0] !== null) {
          for (const kf of p.k) { if (kf && isColorArr(kf.s)) addArr(kf.s); if (kf && isColorArr(kf.e)) addArr(kf.e); }
        } else if (isColorArr(p.k)) addArr(p.k);
      };
      const scanG = (g) => {
        if (!g || !g.k) return;
        const cnt = Number(g.p) || 0, p = g.k;
        const arrWalk = (a) => { const n = Math.min(cnt, Math.floor(a.length / 4)); for (let s = 0; s < n; s++) addArr([a[s*4+1], a[s*4+2], a[s*4+3]]); };
        if (Array.isArray(p.k) && p.k.length && typeof p.k[0] === "object" && p.k[0] !== null) {
          for (const kf of p.k) { if (kf && Array.isArray(kf.s)) arrWalk(kf.s); if (kf && Array.isArray(kf.e)) arrWalk(kf.e); }
        } else if (Array.isArray(p.k)) arrWalk(p.k);
      };
      const walkS = (items) => {
        if (!Array.isArray(items)) return;
        for (const it of items) {
          if (!it || typeof it !== "object") continue;
          if (it.ty === "gr") walkS(it.it);
          else if ((it.ty === "fl" || it.ty === "st") && it.c) scanC(it.c);
          else if ((it.ty === "gf" || it.ty === "gs") && it.g) scanG(it.g);
        }
      };
      const walkL = (layers) => {
        if (!Array.isArray(layers)) return;
        for (const l of layers) {
          if (!l) continue;
          if (l.ty === 1 && typeof l.sc === "string" && CM.isValidHex(l.sc)) set.add(CM.normalizeHex(l.sc));
          if (Array.isArray(l.shapes)) walkS(l.shapes);
          if (Array.isArray(l.ef)) for (const e of l.ef) if (e && Array.isArray(e.ef)) for (const pr of e.ef) if (pr && pr.ty === 2 && pr.v) scanC(pr.v);
        }
      };
      walkL(lottie.layers);
      if (Array.isArray(lottie.assets)) for (const a of lottie.assets) if (a && Array.isArray(a.layers)) walkL(a.layers);
      return Array.from(set);
    }

    function applyPipeline(original, opts) {
      const working = JSON.parse(JSON.stringify(original));
      const rules = (opts.rules || []).filter((r) => r.enabled !== false).map((r) => ({
        ...r, source: CM.normalizeHex(r.source), target: CM.normalizeHex(r.target), _lab: CM.hexToLab(r.source)
      }));
      let palLookup = null;
      if (Array.isArray(opts.paletteRemap) && opts.paletteRemap.length) {
        palLookup = new Map();
        const tgt = [...opts.paletteRemap].map((h) => CM.normalizeHex(h)).sort((a, b) => CM.luminance(a) - CM.luminance(b));
        const src = collectUniqueHexes(original).sort((a, b) => CM.luminance(a) - CM.luminance(b));
        if (src.length === 1) palLookup.set(src[0], tgt[Math.floor(tgt.length / 2)]);
        else {
          const mx = tgt.length - 1;
          src.forEach((h, i) => {
            const pos = (i / Math.max(1, src.length - 1)) * mx;
            const lo = Math.floor(pos), hi = Math.min(mx, Math.ceil(pos)), frac = pos - lo;
            palLookup.set(h, frac < 0.01 ? tgt[lo] : CM.lerpHex(tgt[lo], tgt[hi], frac));
          });
        }
      }

      const lockedLabs = (opts.lockedColors || []).filter((h) => CM.isValidHex(h)).map((h) => CM.hexToLab(h));
      let mutations = 0;
      const resolveHex = (origHex) => {
        const lab = CM.hexToLab(origHex);
        for (const lLab of lockedLabs) {
          if (CM.deltaE2000(lab, lLab) <= 2.2) return origHex;
        }
        let cur = origHex;
        let bestRule = null, bestDe = Infinity;
        for (const r of rules) {
          const de = CM.deltaE2000(lab, r._lab);
          const tol = Number(r.tolerance ?? 2);
          if (de <= tol && de < bestDe) { bestDe = de; bestRule = r; }
        }
        if (bestRule) cur = bestRule.target;
        else if (palLookup && palLookup.has(origHex)) cur = palLookup.get(origHex);
        if (opts.adjustments) cur = CM.applyAdjustments(cur, opts.adjustments);
        return cur;
      };

      const mutArr = (arr) => {
        const rgb = CM.lottieToRgb(arr);
        const orig = CM.rgbToHex(rgb.r, rgb.g, rgb.b);
        const next = resolveHex(orig);
        if (next !== orig) {
          const out = CM.hexToLottieRgb(next, rgb.was255);
          arr[0] = out[0]; arr[1] = out[1]; arr[2] = out[2];
          mutations++;
        }
      };
      const mutC = (p) => {
        if (!p || p.k == null) return;
        if (Array.isArray(p.k) && p.k.length && typeof p.k[0] === "object" && p.k[0] !== null) {
          for (const kf of p.k) { if (kf && isColorArr(kf.s)) mutArr(kf.s); if (kf && isColorArr(kf.e)) mutArr(kf.e); }
        } else if (isColorArr(p.k)) mutArr(p.k);
      };
      const mutG = (g) => {
        if (!g || !g.k) return;
        const cnt = Number(g.p) || 0, p = g.k;
        const walkA = (a) => {
          const n = Math.min(cnt, Math.floor(a.length / 4));
          for (let s = 0; s < n; s++) {
            const i = s * 4;
            const rgb = CM.lottieToRgb([a[i+1], a[i+2], a[i+3]]);
            const orig = CM.rgbToHex(rgb.r, rgb.g, rgb.b);
            const next = resolveHex(orig);
            if (next !== orig) {
              const out = CM.hexToLottieRgb(next, rgb.was255);
              a[i+1] = out[0]; a[i+2] = out[1]; a[i+3] = out[2];
              mutations++;
            }
          }
        };
        if (Array.isArray(p.k) && p.k.length && typeof p.k[0] === "object" && p.k[0] !== null) {
          for (const kf of p.k) { if (kf && Array.isArray(kf.s)) walkA(kf.s); if (kf && Array.isArray(kf.e)) walkA(kf.e); }
        } else if (Array.isArray(p.k)) walkA(p.k);
      };
      const mutS = (items) => {
        if (!Array.isArray(items)) return;
        for (const it of items) {
          if (!it || typeof it !== "object") continue;
          if (it.ty === "gr") mutS(it.it);
          else if ((it.ty === "fl" || it.ty === "st") && it.c) mutC(it.c);
          else if ((it.ty === "gf" || it.ty === "gs") && it.g) mutG(it.g);
        }
      };
      const mutL = (layers) => {
        if (!Array.isArray(layers)) return;
        for (const l of layers) {
          if (!l) continue;
          if (l.ty === 1 && typeof l.sc === "string" && CM.isValidHex(l.sc)) {
            const orig = CM.normalizeHex(l.sc), next = resolveHex(orig);
            if (next !== orig) { l.sc = next; mutations++; }
          }
          if (Array.isArray(l.shapes)) mutS(l.shapes);
          if (Array.isArray(l.ef)) for (const e of l.ef) if (e && Array.isArray(e.ef)) for (const pr of e.ef) if (pr && pr.ty === 2 && pr.v) mutC(pr.v);
        }
      };
      mutL(working.layers);
      if (Array.isArray(working.assets)) for (const a of working.assets) if (a && Array.isArray(a.layers)) mutL(a.layers);
      return { workingLottie: working, mutations };
    }

    function optimizeLottie(lottie, precision = 3, stripNames = false) {
      const clone = JSON.parse(JSON.stringify(lottie));
      clone.tgs = 1;
      delete clone.markers;
      delete clone.meta;
      const f = Math.pow(10, precision);
      const walk = (v, isRoot) => {
        if (typeof v === "number") return Number.isInteger(v) ? v : Math.round(v * f) / f;
        if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = walk(v[i], false); return v; }
        if (v && typeof v === "object") {
          if (stripNames && !isRoot && "nm" in v) delete v.nm;
          for (const k of Object.keys(v)) v[k] = walk(v[k], false);
        }
        return v;
      };
      return walk(clone, true);
    }

    async function gzipJson(obj) {
      const raw = new TextEncoder().encode(JSON.stringify(obj));
      const cs = new CompressionStream("gzip");
      const stream = new Blob([raw]).stream().pipeThrough(cs);
      const buf = await new Response(stream).arrayBuffer();
      return new Uint8Array(buf);
    }

    self.onmessage = async (ev) => {
      const { reqId, task, lottie, pipelineOpts, optimize, autoFit64KB } = ev.data;
      try {
        let outLottie = lottie;
        let mutations = 0;

        if (task === "recolor") {
          const res = applyPipeline(lottie, pipelineOpts || {});
          outLottie = res.workingLottie;
          mutations = res.mutations;
        }

        let gzipBytes = null;
        let optLevel = "استاندارد";

        if (autoFit64KB) {
          const levels = [
            { p: 3, sn: false, lbl: "دقت 3" },
            { p: 2, sn: false, lbl: "دقت 2" },
            { p: 1, sn: false, lbl: "دقت 1" },
            { p: 1, sn: true, lbl: "حداکثری" },
          ];
          for (const lv of levels) {
            const cand = optimizeLottie(outLottie, lv.p, lv.sn);
            const gz = await gzipJson(cand);
            outLottie = cand;
            gzipBytes = gz;
            optLevel = lv.lbl;
            if (gz.byteLength <= 64 * 1024) break;
          }
        } else {
          if (optimize) outLottie = optimizeLottie(outLottie, 3, false);
          else if (outLottie.tgs === undefined) outLottie.tgs = 1;
          gzipBytes = await gzipJson(outLottie);
        }

        self.postMessage(
          { reqId, ok: true, outputLottie: outLottie, gzipBuf: gzipBytes.buffer, outputBytes: gzipBytes.byteLength, mutations, optLevel },
          [gzipBytes.buffer]
        );
      } catch (err) {
        self.postMessage({ reqId, ok: false, error: err && err.message ? err.message : String(err) });
      }
    };
  `;
class BatchWorkerBridge {
constructor() {
this._worker = null;
this._url = null;
this._available = null; 
this._pending = new Map();
this._seq = 1;
}
_ensureWorker() {
if (this._available === false) return null;
if (this._worker) return this._worker;
if (typeof Worker === "undefined" || typeof CompressionStream === "undefined") {
this._available = false;
return null;
}
try {
const blob = new Blob([BATCH_WORKER_SOURCE], { type: "application/javascript" });
this._url = URL.createObjectURL(blob);
this._worker = new Worker(this._url);
this._worker.onmessage = (ev) => {
const d = ev.data || {};
const entry = this._pending.get(d.reqId);
if (!entry) return;
this._pending.delete(d.reqId);
if (d.ok) entry.resolve(d);
else entry.reject(new Error(d.error || "Worker error"));
};
this._worker.onerror = () => {
this._available = false;
for (const entry of this._pending.values()) entry.reject(new Error("Worker crashed"));
this._pending.clear();
this.dispose();
};
this._available = true;
return this._worker;
} catch (_) {
this._available = false;
return null;
}
}
run(payload) {
const w = this._ensureWorker();
if (!w) return Promise.reject(new Error("Worker unavailable"));
const reqId = this._seq++;
return new Promise((resolve, reject) => {
this._pending.set(reqId, { resolve, reject });
w.postMessage({ ...payload, reqId });
});
}
isActive() {
return this._available === true;
}
dispose() {
try { if (this._worker) this._worker.terminate(); } catch (_) {}
try { if (this._url) URL.revokeObjectURL(this._url); } catch (_) {}
this._worker = null;
this._url = null;
}
}
class BatchEngine {
constructor() {
this.workerBridge = new BatchWorkerBridge();
this.usedWorkerLastRun = false;
}
async addFiles(fileList) {
const files = Array.from(fileList || []);
if (!files.length) return;
const st = NS.Store.state;
let added = 0;
let failed = 0;
const CHUNK = 6;
for (let i = 0; i < files.length; i += CHUNK) {
const slice = files.slice(i, i + CHUNK);
const results = await Promise.all(
slice.map(async (file) => {
try {
const decoded = await NS.TgsCodec.decodeFile(file);
return { ok: true, decoded };
} catch (err) {
console.warn(`[BatchEngine] Failed to decode ${file.name}:`, err);
return { ok: false };
}
})
);
for (const r of results) {
if (r.ok) {
st.batchItems.push({
id: NS.Utils.uid("batch"),
name: NS.Utils.stripExt(r.decoded.name),
originalLottie: r.decoded.lottie,
originalBytes: r.decoded.originalBytes,
outputLottie: null,
outputBytes: 0,
outputGzip: null,
mutations: 0,
optLevel: "",
status: "ready",
});
added++;
} else {
failed++;
}
}
}
NS.Bus.emit("batch:changed");
if (added > 0 && failed === 0) {
NS.UI.toast(`${added} فایل با موفقیت به صف گروهی اضافه شد`, "success");
} else if (added > 0 && failed > 0) {
NS.UI.toast(`${added} فایل اضافه شد (${failed} فایل نامعتبر رد شد)`, "warn", 3200);
} else if (failed > 0) {
NS.UI.toast(`فایل‌های انتخاب‌شده فرمت .tgs یا Lottie JSON معتبر نبودند`, "error", 3200);
}
}
addDemoBatch() {
const st = NS.Store.state;
const demos = [
{ name: "prism_core", lottie: NS.Demos.createPrismCore() },
{ name: "kawaii_ghost", lottie: NS.Demos.createKawaiiGhost() },
{ name: "kinetic_emblem", lottie: NS.Demos.createKineticEmblem() },
];
for (const d of demos) {
st.batchItems.push({
id: NS.Utils.uid("batch"),
name: d.name,
originalLottie: d.lottie,
originalBytes: new TextEncoder().encode(JSON.stringify(d.lottie)).byteLength,
outputLottie: null,
outputBytes: 0,
outputGzip: null,
mutations: 0,
optLevel: "",
status: "ready",
});
}
NS.Bus.emit("batch:changed");
NS.UI.toast("۳ استیکر نمونه به صف پردازش گروهی اضافه شد", "success");
}
clear() {
NS.Store.state.batchItems = [];
const progressFill = document.getElementById("batchProgressFill");
if (progressFill) progressFill.style.width = "0%";
NS.Bus.emit("batch:changed");
}
removeItem(id) {
NS.Store.state.batchItems = NS.Store.state.batchItems.filter((it) => it.id !== id);
NS.Bus.emit("batch:changed");
}
_buildPipelineOpts(conceptSelectorValue) {
const st = NS.Store.state;
if (conceptSelectorValue === "__STUDIO_CURRENT__") {
return {
rules: st.rules || [],
paletteRemap: st.activePaletteRemap || null,
lockedColors: st.lockedColors || [],
adjustments: st.adjustments || NS.defaultAdjustments(),
};
}
const concept = NS.Concepts.getById(conceptSelectorValue);
if (!concept) return { rules: [], paletteRemap: null, adjustments: NS.defaultAdjustments() };
const mode = concept.mode || (concept.mappings?.length ? "exact" : "palette");
let rules = [];
let paletteRemap = null;
if (mode === "exact") {
rules = concept.mappings || [];
} else if (mode === "palette") {
paletteRemap = concept.palette?.length ? concept.palette : (concept.mappings || []).map((m) => m.target);
} else {
rules = concept.mappings || [];
paletteRemap = concept.palette?.length ? concept.palette : null;
}
return {
rules,
paletteRemap,
adjustments: concept.adjustments || NS.defaultAdjustments(),
};
}
async processAll(conceptSelectorValue, optimize = true) {
const st = NS.Store.state;
if (!st.batchItems.length) {
NS.UI.toast("ابتدا فایل‌های .tgs را به صف اضافه کن", "warn");
return;
}
const pipelineOpts = this._buildPipelineOpts(conceptSelectorValue);
const progressFill = document.getElementById("batchProgressFill");
const statusEl = document.getElementById("batchWorkerStatus");
if (progressFill) progressFill.style.width = "0%";
let usedWorker = false;
for (let i = 0; i < st.batchItems.length; i++) {
const item = st.batchItems[i];
item.status = "processing";
try {
try {
const res = await this.workerBridge.run({
task: "recolor",
lottie: item.originalLottie,
pipelineOpts,
optimize,
autoFit64KB: Boolean(optimize),
});
usedWorker = true;
item.outputLottie = res.outputLottie;
item.outputGzip = new Uint8Array(res.gzipBuf);
item.outputBytes = res.outputBytes;
item.mutations = res.mutations;
item.optLevel = res.optLevel || "دقت 3";
item.status = "done";
} catch (_) {
await new Promise((r) => setTimeout(r, 0));
const result = NS.LottieAST.applyRecolorPipeline(item.originalLottie, pipelineOpts);
item.outputLottie = result.workingLottie;
item.mutations = result.diffs.length;
if (optimize) {
const fit = await NS.LottieAST.autoFitTelegram64KB(item.outputLottie);
item.outputLottie = fit.lottie;
item.outputGzip = fit.gzipBytes;
item.outputBytes = fit.bytes;
item.optLevel = fit.level;
} else {
const gzipBytes = await NS.TgsCodec.encodeToTgsBytes(item.outputLottie, { optimize: false });
item.outputGzip = gzipBytes;
item.outputBytes = gzipBytes.byteLength;
item.optLevel = "عادی";
}
item.status = "done";
}
} catch (err) {
console.error("[BatchEngine] Failed item:", item.name, err);
item.status = "error";
}
if (progressFill) {
progressFill.style.width = `${Math.round(((i + 1) / st.batchItems.length) * 100)}%`;
}
if (statusEl) {
statusEl.textContent = `در حال آماده‌سازی استیکر ${i + 1} از ${st.batchItems.length}...`;
}
}
this.usedWorkerLastRun = usedWorker;
const heavyCount = st.batchItems.filter((b) => b.status === "done" && b.outputBytes > 64 * 1024).length;
if (statusEl) {
statusEl.textContent = "✓ همه استیکرها آماده و بهینه شدن!";
}
NS.Bus.emit("batch:changed");
if (heavyCount > 0) {
NS.UI.toast(`پردازش انجام شد — ${heavyCount} فایل بالای 64KB است (دکمه بهینه‌سازی سنگین‌ها آماده است)`, "warn", 3800);
} else {
NS.UI.toast(`همه ${st.batchItems.length} استیکر زیر 64KB و آماده تلگرام هستند ✓`, "success");
}
}
async optimizeHeavyOnly() {
const st = NS.Store.state;
const heavyItems = st.batchItems.filter((b) => b.status === "done" && b.outputBytes > 64 * 1024 && b.outputLottie);
if (!heavyItems.length) {
NS.UI.toast("همه فایل‌ها از قبل زیر 64KB هستند ✓", "success");
return;
}
const progressFill = document.getElementById("batchProgressFill");
let fixed = 0;
for (let i = 0; i < heavyItems.length; i++) {
const item = heavyItems[i];
try {
try {
const res = await this.workerBridge.run({
task: "optimize",
lottie: item.outputLottie,
optimize: true,
autoFit64KB: true,
});
item.outputLottie = res.outputLottie;
item.outputGzip = new Uint8Array(res.gzipBuf);
item.outputBytes = res.outputBytes;
item.optLevel = res.optLevel;
} catch (_) {
const fit = await NS.LottieAST.autoFitTelegram64KB(item.outputLottie);
item.outputLottie = fit.lottie;
item.outputGzip = fit.gzipBytes;
item.outputBytes = fit.bytes;
item.optLevel = fit.level;
}
if (item.outputBytes <= 64 * 1024) fixed++;
} catch (err) {
console.warn("[BatchEngine] Heavy optimize failed:", item.name, err);
}
if (progressFill) {
progressFill.style.width = `${Math.round(((i + 1) / heavyItems.length) * 100)}%`;
}
}
NS.Bus.emit("batch:changed");
if (fixed === heavyItems.length) {
NS.UI.toast(`تمام ${fixed} فایل سنگین زیر 64KB و آماده ارسال به تلگرام شدند ✓`, "success", 3200);
} else {
NS.UI.toast(`${fixed} از ${heavyItems.length} فایل زیر 64KB آمد (بقیه ساختار بسیار سنگینی دارند)`, "warn", 3800);
}
}
buildOutputFileName(item, pattern, conceptLabel, index = 0) {
const safeConcept = String(conceptLabel || "recolored")
.replace(/^تم:\s*/u, "")
.replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]+/g, "_")
.replace(/^_|_$/g, "");
const idxStr = String(index + 1).padStart(2, "0");
const base = (pattern || "{name}_{concept}")
.replace(/\{name\}/g, item.name)
.replace(/\{concept\}/g, safeConcept || "recolored")
.replace(/\{index\}/g, idxStr);
return NS.Utils.sanitizeTgsName(base);
}
downloadSingle(id, pattern, conceptLabel) {
const idx = NS.Store.state.batchItems.findIndex((b) => b.id === id);
const item = NS.Store.state.batchItems[idx];
if (!item || !item.outputGzip) return;
const fname = NS.Utils.sanitizeTgsName(this.buildOutputFileName(item, pattern, conceptLabel, Math.max(0, idx)));
NS.Utils.downloadBlob(new Blob([item.outputGzip], { type: "application/octet-stream" }), fname);
}
downloadZip(pattern, conceptLabel) {
const ready = NS.Store.state.batchItems.filter((b) => b.status === "done" && b.outputGzip);
if (!ready.length) {
NS.UI.toast("هیچ فایل پردازش‌شده‌ای برای دانلود ZIP آماده نیست", "warn");
return;
}
const usedNames = new Set();
const entries = ready.map((item, idx) => {
let fname = this.buildOutputFileName(item, pattern, conceptLabel, idx);
if (usedNames.has(fname)) {
fname = fname.replace(/\.tgs$/i, `_${idx + 1}.tgs`);
}
usedNames.add(fname);
return { name: fname, data: item.outputGzip };
});
const zipBlob = NS.ZipBuilder.build(entries);
NS.Utils.downloadBlob(zipBlob, `TGS_Batch_Pack_${Date.now()}.zip`);
NS.UI.toast(`بسته ZIP شامل ${entries.length} فایل .tgs دانلود شد`, "success");
}
buildStickersChecklist(pattern, conceptLabel) {
const ready = NS.Store.state.batchItems.filter((b) => b.status === "done");
if (!ready.length) return null;
const lines = [
`TGS Color Studio — آماده ارسال به @Stickers`,
`دستور شروع در تلگرام: /newanimated`,
`تعداد استیکر آماده: ${ready.length}`,
`----------------------------------------`,
];
ready.forEach((item, idx) => {
const fname = this.buildOutputFileName(item, pattern, conceptLabel, idx);
const ok = item.outputBytes <= 64 * 1024 ? "OK" : "OVER 64KB!";
lines.push(`${String(idx + 1).padStart(2, "0")}. ${fname}  [${NS.Utils.formatBytes(item.outputBytes)} — ${ok}]`);
});
return lines.join("\n");
}
}
NS.Batch = new BatchEngine();
})(NS);

(function (NS) {
"use strict";
const CM = NS.ColorMath;
function cArr(hex) {
const rgb = CM.hexToLottieRgb(hex);
return [rgb[0], rgb[1], rgb[2], 1];
}
function gradStops(stops) {
const out = [];
for (const [off, hex] of stops) {
const rgb = CM.hexToLottieRgb(hex);
out.push(off, rgb[0], rgb[1], rgb[2]);
}
return out;
}
function easeKf(t, s, e) {
return {
t,
s,
e,
o: { x: [0.42], y: [0] },
i: { x: [0.58], y: [1] },
};
}
function baseTransform(p = [256, 256], s = [100, 100], r = 0, o = 100, a = [0, 0]) {
return {
o: typeof o === "object" ? o : { a: 0, k: o },
r: typeof r === "object" ? r : { a: 0, k: r },
p: Array.isArray(p) ? { a: 0, k: [...p, 0] } : p,
a: Array.isArray(a) ? { a: 0, k: [...a, 0] } : a,
s: Array.isArray(s) ? { a: 0, k: [...s, 100] } : s,
};
}
function createPrismCore() {
return {
v: "5.12.2",
tgs: 1,
fr: 60,
ip: 0,
op: 120,
w: 512,
h: 512,
nm: "Prism Core Demo",
ddd: 0,
assets: [],
layers: [
{
ddd: 0,
ind: 1,
ty: 4,
nm: "Orbital Satellites",
ip: 0,
op: 120,
st: 0,
ks: baseTransform([256, 256], [100, 100], {
a: 1,
k: [
{ t: 0, s: [0], e: [360], o: { x: [0], y: [0] }, i: { x: [1], y: [1] } },
{ t: 120, s: [360] },
],
}),
shapes: [
{
ty: "gr",
nm: "Satellite 1",
it: [
{ ty: "el", nm: "Dot", p: { a: 0, k: [0, -172] }, s: { a: 0, k: [28, 28] } },
{ ty: "fl", nm: "Gold Fill", c: { a: 0, k: cArr("#FFD166") }, o: { a: 0, k: 100 } },
{ ty: "st", nm: "White Ring", c: { a: 0, k: cArr("#FFFFFF") }, o: { a: 0, k: 100 }, w: { a: 0, k: 4 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
{
ty: "gr",
nm: "Satellite 2",
it: [
{ ty: "el", nm: "Dot 2", p: { a: 0, k: [0, 172] }, s: { a: 0, k: [22, 22] } },
{ ty: "fl", nm: "Coral Fill", c: { a: 0, k: cArr("#FF4D6D") }, o: { a: 0, k: 100 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
{
ddd: 0,
ind: 2,
ty: 4,
nm: "Crystal Highlight",
ip: 0,
op: 120,
st: 0,
ks: baseTransform(
[256, 256],
{
a: 1,
k: [
easeKf(0, [94, 94, 100], [108, 108, 100]),
easeKf(60, [108, 108, 100], [94, 94, 100]),
{ t: 120, s: [94, 94, 100] },
],
}
),
shapes: [
{
ty: "gr",
nm: "Inner Diamond",
it: [
{
ty: "sh",
nm: "Facet Path",
ks: {
a: 0,
k: {
c: true,
v: [[0, -82], [58, 0], [0, 82], [-58, 0]],
i: [[0, 0], [0, 0], [0, 0], [0, 0]],
o: [[0, 0], [0, 0], [0, 0], [0, 0]],
},
},
},
{ ty: "fl", nm: "Ice Highlight", c: { a: 0, k: cArr("#E0FBFC") }, o: { a: 0, k: 82 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
{
ddd: 0,
ind: 3,
ty: 4,
nm: "Main Gradient Prism",
ip: 0,
op: 120,
st: 0,
ks: baseTransform(
[256, 256],
{
a: 1,
k: [
easeKf(0, [96, 96, 100], [106, 106, 100]),
easeKf(60, [106, 106, 100], [96, 96, 100]),
{ t: 120, s: [96, 96, 100] },
],
}
),
shapes: [
{
ty: "gr",
nm: "Outer Prism",
it: [
{
ty: "sh",
nm: "Prism Path",
ks: {
a: 0,
k: {
c: true,
v: [[0, -135], [102, 0], [0, 135], [-102, 0]],
i: [[0, 0], [0, 0], [0, 0], [0, 0]],
o: [[0, 0], [0, 0], [0, 0], [0, 0]],
},
},
},
{
ty: "gf",
nm: "Prism Gradient",
t: 1,
s: { a: 0, k: [-95, -120] },
e: { a: 0, k: [95, 120] },
o: { a: 0, k: 100 },
g: {
p: 3,
k: {
a: 0,
k: gradStops([
[0, "#FF4D6D"],
[0.5, "#7B2CBF"],
[1, "#3A86FF"],
]),
},
},
},
{ ty: "st", nm: "Prism Edge", c: { a: 0, k: cArr("#FFFFFF") }, o: { a: 0, k: 90 }, w: { a: 0, k: 6 }, lc: 2, lj: 2 },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
{
ddd: 0,
ind: 4,
ty: 4,
nm: "Dashed Orbit Ring",
ip: 0,
op: 120,
st: 0,
ks: baseTransform([256, 256], [100, 100], {
a: 1,
k: [
{ t: 0, s: [0], e: [-180], o: { x: [0], y: [0] }, i: { x: [1], y: [1] } },
{ t: 120, s: [-180] },
],
}),
shapes: [
{
ty: "gr",
nm: "Orbit",
it: [
{ ty: "el", nm: "Circle", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [344, 344] } },
{
ty: "st",
nm: "Orbit Stroke",
c: { a: 0, k: cArr("#00F5D4") },
o: { a: 0, k: 85 },
w: { a: 0, k: 7 },
lc: 2,
d: [
{ n: "d", v: { a: 0, k: 24 } },
{ n: "g", v: { a: 0, k: 18 } },
],
},
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
{
ddd: 0,
ind: 5,
ty: 4,
nm: "Base Badge Plate",
ip: 0,
op: 120,
st: 0,
ks: baseTransform([256, 256]),
shapes: [
{
ty: "gr",
nm: "Plate",
it: [
{ ty: "el", nm: "Disc", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [426, 426] } },
{ ty: "fl", nm: "Deep Navy", c: { a: 0, k: cArr("#141B2D") }, o: { a: 0, k: 100 } },
{ ty: "st", nm: "Outer Border", c: { a: 0, k: cArr("#3A86FF") }, o: { a: 0, k: 75 }, w: { a: 0, k: 10 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
],
};
}
function createKawaiiGhost() {
const floatPos = {
a: 1,
k: [
easeKf(0, [256, 266, 0], [256, 224, 0]),
easeKf(60, [256, 224, 0], [256, 266, 0]),
{ t: 120, s: [256, 266, 0] },
],
};
return {
v: "5.12.2",
tgs: 1,
fr: 60,
ip: 0,
op: 120,
w: 512,
h: 512,
nm: "Kawaii Ghost Demo",
ddd: 0,
assets: [],
layers: [
{
ddd: 0,
ind: 1,
ty: 4,
nm: "Magic Sparkles",
ip: 0,
op: 120,
st: 0,
ks: baseTransform([256, 256]),
shapes: [
{
ty: "gr",
nm: "Star Left",
it: [
{ ty: "sr", sy: 1, pt: { a: 0, k: 4 }, p: { a: 0, k: [-148, -110] }, or: { a: 0, k: 34 }, ir: { a: 0, k: 12 }, r: { a: 1, k: [{ t: 0, s: [0], e: [90] }, { t: 120, s: [90] }] } },
{
ty: "fl",
nm: "Animated Star Color",
c: {
a: 1,
k: [
easeKf(0, cArr("#FFD166"), cArr("#FF4D6D")),
easeKf(60, cArr("#FF4D6D"), cArr("#FFD166")),
{ t: 120, s: cArr("#FFD166") },
],
},
o: { a: 0, k: 100 },
},
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
{
ty: "gr",
nm: "Star Right",
it: [
{ ty: "sr", sy: 1, pt: { a: 0, k: 4 }, p: { a: 0, k: [152, -88] }, or: { a: 0, k: 26 }, ir: { a: 0, k: 9 }, r: { a: 1, k: [{ t: 0, s: [45], e: [-45] }, { t: 120, s: [-45] }] } },
{ ty: "fl", nm: "Cyan Star", c: { a: 0, k: cArr("#4CC9F0") }, o: { a: 0, k: 100 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
{
ddd: 0,
ind: 2,
ty: 4,
nm: "Ghost Face",
parent: 3,
ip: 0,
op: 120,
st: 0,
ks: baseTransform([0, -10]),
shapes: [
{
ty: "gr",
nm: "Eyes",
it: [
{ ty: "el", nm: "Left Eye", p: { a: 0, k: [-46, -12] }, s: { a: 0, k: [32, 38] } },
{ ty: "el", nm: "Right Eye", p: { a: 0, k: [46, -12] }, s: { a: 0, k: [32, 38] } },
{ ty: "fl", nm: "Eye Ink", c: { a: 0, k: cArr("#1D1E2C") }, o: { a: 0, k: 100 } },
{
ty: "tr",
p: { a: 0, k: [0, 0] },
a: { a: 0, k: [0, -12] },
s: {
a: 1,
k: [
{ t: 0, s: [100, 100], e: [100, 100] },
{ t: 48, s: [100, 100], e: [100, 12] },
{ t: 54, s: [100, 12], e: [100, 100] },
{ t: 60, s: [100, 100] },
],
},
r: { a: 0, k: 0 },
o: { a: 0, k: 100 },
},
],
},
{
ty: "gr",
nm: "Eye Sparkles",
it: [
{ ty: "el", nm: "Spark L", p: { a: 0, k: [-52, -20] }, s: { a: 0, k: [10, 10] } },
{ ty: "el", nm: "Spark R", p: { a: 0, k: [40, -20] }, s: { a: 0, k: [10, 10] } },
{ ty: "fl", nm: "White Shine", c: { a: 0, k: cArr("#FFFFFF") }, o: { a: 0, k: 100 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
{
ty: "gr",
nm: "Rosy Cheeks",
it: [
{ ty: "el", nm: "Cheek L", p: { a: 0, k: [-76, 18] }, s: { a: 0, k: [36, 22] } },
{ ty: "el", nm: "Cheek R", p: { a: 0, k: [76, 18] }, s: { a: 0, k: [36, 22] } },
{ ty: "fl", nm: "Blush Pink", c: { a: 0, k: cArr("#FF758F") }, o: { a: 0, k: 85 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
{
ty: "gr",
nm: "Cute Mouth",
it: [
{
ty: "sh",
nm: "Smile Path",
ks: {
a: 0,
k: {
c: false,
v: [[-18, 16], [0, 30], [18, 16]],
i: [[0, 0], [-10, 0], [0, 0]],
o: [[0, 10], [10, 0], [0, 0]],
},
},
},
{ ty: "st", nm: "Smile Stroke", c: { a: 0, k: cArr("#1D1E2C") }, o: { a: 0, k: 100 }, w: { a: 0, k: 8 }, lc: 2, lj: 2 },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
{
ddd: 0,
ind: 3,
ty: 4,
nm: "Ghost Body",
ip: 0,
op: 120,
st: 0,
ks: baseTransform(floatPos),
shapes: [
{
ty: "gr",
nm: "Body Shape",
it: [
{
ty: "sh",
nm: "Ghost Outline",
ks: {
a: 0,
k: {
c: true,
v: [
[0, -148],
[124, -18],
[124, 128],
[62, 98],
[0, 134],
[-62, 98],
[-124, 128],
[-124, -18],
],
i: [
[-72, 0],
[0, -76],
[0, 0],
[22, 0],
[24, 0],
[22, 0],
[0, 0],
[0, 76],
],
o: [
[72, 0],
[0, 40],
[-18, 16],
[-22, 0],
[-24, 0],
[-22, 0],
[18, 16],
[0, -76],
],
},
},
},
{ ty: "fl", nm: "Body Lavender", c: { a: 0, k: cArr("#F4F1FF") }, o: { a: 0, k: 100 } },
{ ty: "st", nm: "Body Border", c: { a: 0, k: cArr("#7209B7") }, o: { a: 0, k: 100 }, w: { a: 0, k: 12 }, lc: 2, lj: 2 },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
{
ddd: 0,
ind: 4,
ty: 4,
nm: "Floor Shadow",
ip: 0,
op: 120,
st: 0,
ks: baseTransform([256, 436], {
a: 1,
k: [
easeKf(0, [105, 105, 100], [72, 72, 100]),
easeKf(60, [72, 72, 100], [105, 105, 100]),
{ t: 120, s: [105, 105, 100] },
],
}),
shapes: [
{
ty: "gr",
nm: "Shadow",
it: [
{ ty: "el", nm: "Oval", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [190, 34] } },
{ ty: "fl", nm: "Shadow Purple", c: { a: 0, k: cArr("#3A0CA3") }, o: { a: 0, k: 38 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
],
};
}
function createKineticEmblem() {
return {
v: "5.12.2",
tgs: 1,
fr: 60,
ip: 0,
op: 120,
w: 512,
h: 512,
nm: "Kinetic Emblem Demo",
ddd: 0,
assets: [],
layers: [
{
ddd: 0,
ind: 1,
ty: 4,
nm: "Core Pulse Ring",
ip: 0,
op: 120,
st: 0,
ks: baseTransform([256, 256], {
a: 1,
k: [
easeKf(0, [85, 85, 100], [115, 115, 100]),
easeKf(60, [115, 115, 100], [85, 85, 100]),
{ t: 120, s: [85, 85, 100] },
],
}),
shapes: [
{
ty: "gr",
nm: "Center Circle",
it: [
{ ty: "el", nm: "Core", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [110, 110] } },
{ ty: "fl", nm: "Signal Red", c: { a: 0, k: cArr("#EF233C") }, o: { a: 0, k: 100 } },
{ ty: "st", nm: "Paper Ring", c: { a: 0, k: cArr("#EDF2F4") }, o: { a: 0, k: 100 }, w: { a: 0, k: 12 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
{
ddd: 0,
ind: 2,
ty: 4,
nm: "Kinetic Bars",
ip: 0,
op: 120,
st: 0,
ks: baseTransform([256, 256], [100, 100], {
a: 1,
k: [
easeKf(0, [0], [90]),
easeKf(60, [90], [180]),
{ t: 120, s: [180] },
],
}),
shapes: [
{
ty: "gr",
nm: "Horizontal Bar",
it: [
{ ty: "rc", nm: "Rect H", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [310, 44] }, r: { a: 0, k: 22 } },
{ ty: "fl", nm: "Slate Steel", c: { a: 0, k: cArr("#8D99AE") }, o: { a: 0, k: 100 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
{
ty: "gr",
nm: "Vertical Bar",
it: [
{ ty: "rc", nm: "Rect V", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [44, 310] }, r: { a: 0, k: 22 } },
{ ty: "fl", nm: "Crisp White", c: { a: 0, k: cArr("#EDF2F4") }, o: { a: 0, k: 100 } },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
{
ddd: 0,
ind: 3,
ty: 4,
nm: "Hex Frame",
ip: 0,
op: 120,
st: 0,
ks: baseTransform([256, 256], [100, 100], {
a: 1,
k: [
{ t: 0, s: [0], e: [-60], o: { x: [0.4], y: [0] }, i: { x: [0.6], y: [1] } },
{ t: 120, s: [-60] },
],
}),
shapes: [
{
ty: "gr",
nm: "Hexagon",
it: [
{ ty: "sr", sy: 2, pt: { a: 0, k: 6 }, p: { a: 0, k: [0, 0] }, or: { a: 0, k: 205 }, ir: { a: 0, k: 100 }, r: { a: 0, k: 0 } },
{ ty: "fl", nm: "Obsidian Base", c: { a: 0, k: cArr("#2B2D42") }, o: { a: 0, k: 100 } },
{ ty: "st", nm: "Amber Frame", c: { a: 0, k: cArr("#FFB703") }, o: { a: 0, k: 100 }, w: { a: 0, k: 14 }, lj: 2 },
{ ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
],
},
],
},
],
};
}
NS.Demos = {
createPrismCore,
createKawaiiGhost,
createKineticEmblem,
loadByKey(key) {
if (key === "prism") return { name: "prism_core_demo.tgs", lottie: createPrismCore() };
if (key === "mascot") return { name: "kawaii_ghost_demo.tgs", lottie: createKawaiiGhost() };
if (key === "emblem") return { name: "kinetic_emblem_demo.tgs", lottie: createKineticEmblem() };
return null;
},
};
})(NS);

// Enhance BatchEngine.processAll to emit live per-item React progress callbacks
const _origProcessAll = NS.Batch.processAll.bind(NS.Batch);
NS.Batch.processAll = async function (conceptSelectorValue, optimize = true) {
  const total = NS.Store.state.batchItems.length;
  if (_batchProgressHandler) _batchProgressHandler(0, total, "شروع پردازش...");
  const unsub = NS.Bus.on("batch:changed", () => {
    if (!_batchProgressHandler) return;
    const items = NS.Store.state.batchItems || [];
    const done = items.filter((it) => it.status === "done" || it.status === "error").length;
    _batchProgressHandler(done, items.length, `${done} از ${items.length}`);
  });
  try {
    return await _origProcessAll(conceptSelectorValue, optimize);
  } finally {
    unsub();
    const items = NS.Store.state.batchItems || [];
    const done = items.filter((it) => it.status === "done" || it.status === "error").length;
    if (_batchProgressHandler) _batchProgressHandler(done, items.length, "تکمیل شد");
  }
};

// Shared Native Canvas2D Renderer + O(1) WeakMap Bitmap Thumbnail Cache
export const nativeRenderer = new NS.NativeLottieRenderer();
const _thumbCache = new WeakMap();

export function renderStaticThumbnail(canvasEl, lottieObj, frameRatio = 0.25) {
  if (!canvasEl || !lottieObj) return;
  const ctx = canvasEl.getContext("2d");
  if (!ctx) return;
  const w = canvasEl.width || 144;
  const h = canvasEl.height || 144;

  const cached = _thumbCache.get(lottieObj);
  if (cached && cached.width >= w && cached.height >= h) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(cached, 0, 0, w, h);
    return;
  }

  const off = document.createElement("canvas");
  off.width = Math.max(144, w);
  off.height = Math.max(144, h);
  const octx = off.getContext("2d");
  if (!octx) return;
  const ip = Number(lottieObj.ip) || 0;
  const op = Number(lottieObj.op) || 60;
  const relFrame = (op - ip) * frameRatio;

  nativeRenderer.renderFrame(octx, lottieObj, ip + relFrame, off.width, off.height);
  _thumbCache.set(lottieObj, off);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(off, 0, 0, w, h);
}

export function getConceptPreviewPalette(c) {
  if (c?.palette && c.palette.length >= 2) {
    const p = c.palette;
    return [
      p[0],
      p[Math.min(1, p.length - 1)],
      p[Math.floor(p.length / 2)],
      p[Math.max(0, p.length - 2)],
      p[p.length - 1],
    ];
  }
  const targets = (c?.mappings || []).filter((m) => m.enabled !== false).map((m) => m.target);
  if (targets.length) {
    const sorted = [...targets].sort((a, b) => NS.ColorMath.luminance(a) - NS.ColorMath.luminance(b));
    return [
      sorted[0],
      sorted[Math.min(1, sorted.length - 1)],
      sorted[Math.floor(sorted.length / 2)],
      sorted[Math.max(0, sorted.length - 2)],
      sorted[sorted.length - 1],
    ];
  }
  return ["#141B2D", "#3A86FF", "#7B2CBF", "#FF4D6D", "#E0FBFC"];
}

export function renderThemeSampleSvg(c, shape = "prism") {
  if (c && c.previewType === "utya_duck" && c.previewColors) {
    const p = c.previewColors;
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#171B22"/>
      <path d="M18 48 C15 41 18 35 23 33 C19 29 19 20 25 15 C27 11 31 10 33 13 C36 10 40 12 39 16 C45 19 46 28 42 33 C47 36 49 43 45 49 C40 54 23 54 18 48 Z" fill="${p.body}" stroke="${p.stroke}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M24 21 C26 17 31 16 35 17" fill="none" stroke="${p.highlight}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M22 42 C23 46 27 48 31 48" fill="none" stroke="${p.highlight}" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
      <ellipse cx="26.5" cy="27" rx="4.2" ry="4.8" fill="#FFFFFF" stroke="#000000" stroke-width="1.4"/>
      <ellipse cx="38.5" cy="27" rx="4.2" ry="4.8" fill="#FFFFFF" stroke="#000000" stroke-width="1.4"/>
      <circle cx="27.2" cy="27.2" r="2.1" fill="#000000"/>
      <circle cx="37.8" cy="27.2" r="2.1" fill="#000000"/>
      <circle cx="26.4" cy="26.1" r="0.85" fill="#FFFFFF"/>
      <circle cx="37.0" cy="26.1" r="0.85" fill="#FFFFFF"/>
      <path d="M25.5 34.5 C25.5 31.2 39.5 31.2 39.5 34.5 C39.5 38.6 35.8 40.8 32.5 40.8 C29.2 40.8 25.5 38.6 25.5 34.5 Z" fill="${p.beak}" stroke="${p.beakStroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M28.5 33.8 C30.5 32.8 34.5 32.8 36.5 33.8" fill="none" stroke="${p.beakHighlight}" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M29 37.2 Q32.5 39 36 37.2" fill="none" stroke="${p.mouth}" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`;
  }
  const [c0, c1, c2, c3, c4] = getConceptPreviewPalette(c);
  const gid = `g_${String(c?.id || "t").replace(/[^a-zA-Z0-9_]/g, "")}`;

  if (shape === "ghost") {
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="${c0}"/>
      <ellipse cx="32" cy="54" rx="14" ry="3.5" fill="${c1}" opacity="0.65"/>
      <path d="M32 11 C43 11 49 19 49 30 L49 47 L42 43 L32 48 L22 43 L15 47 L15 30 C15 19 21 11 32 11 Z" fill="${c4}" stroke="${c2}" stroke-width="2.6" stroke-linejoin="round"/>
      <circle cx="26" cy="29" r="3" fill="${c0}"/>
      <circle cx="38" cy="29" r="3" fill="${c0}"/>
      <circle cx="25" cy="28" r="1" fill="${c4}"/>
      <circle cx="37" cy="28" r="1" fill="${c4}"/>
      <ellipse cx="21" cy="34" rx="3.4" ry="2" fill="${c3}" opacity="0.85"/>
      <ellipse cx="43" cy="34" rx="3.4" ry="2" fill="${c3}" opacity="0.85"/>
      <path d="M28 34 Q32 38 36 34" fill="none" stroke="${c0}" stroke-width="2" stroke-linecap="round"/>
      <polygon points="12,13 13.4,16.5 17,18 13.4,19.5 12,23 10.6,19.5 7,18 10.6,16.5" fill="${c3}"/>
    </svg>`;
  }
  if (shape === "emblem") {
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="${c0}"/>
      <polygon points="32,7 53,19.5 53,44.5 32,57 11,44.5 11,19.5" fill="${c1}" stroke="${c3}" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="16" y="28.5" width="32" height="7" rx="3.5" fill="${c2}"/>
      <rect x="28.5" y="16" width="7" height="32" rx="3.5" fill="${c4}"/>
      <circle cx="32" cy="32" r="8.5" fill="${c3}" stroke="${c4}" stroke-width="2.2"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="55%" stop-color="${c2}"/>
        <stop offset="100%" stop-color="${c3}"/>
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="16" fill="${c0}"/>
    <circle cx="32" cy="32" r="22" fill="none" stroke="${c3}" stroke-width="1.5" stroke-dasharray="6 5" opacity="0.72"/>
    <polygon points="32,10 50,32 32,54 14,32" fill="url(#${gid})" stroke="${c4}" stroke-width="2.2" stroke-linejoin="round"/>
    <polygon points="32,20 41,32 32,44 23,32" fill="${c4}" opacity="0.28"/>
    <circle cx="50" cy="18" r="3.6" fill="${c4}"/>
  </svg>`;
}

export const Config = NS.Config;
export const Utils = NS.Utils;
export const Bus = NS.Bus;
export const Storage = NS.Storage;
export const Store = NS.Store;
export const defaultAdjustments = NS.defaultAdjustments;
export const ColorMath = NS.ColorMath;
export const TgsCodec = NS.TgsCodec;
export const ZipBuilder = NS.ZipBuilder;
export const LottieAST = NS.LottieAST;
export const NativeLottieRenderer = NS.NativeLottieRenderer;
export const Concepts = NS.Concepts;
export const Batch = NS.Batch;
export const Demos = NS.Demos;
export default NS;
