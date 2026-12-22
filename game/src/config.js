// Solstice Tide Grand Prix — shared constants, palette helpers and math.
// Everything in the game is vanilla canvas + WebAudio; no external assets.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SEG_LEN = 200;          // world units per road segment
export const RUMBLE = 3;             // segments per rumble-strip alternation
export const ROAD_W = 2000;          // half-width of the road in world units
export const CAM_H = 1080;           // camera height above the road
export const CAM_DEPTH = 0.84;       // 1 / tan(fov/2)
export const PLAYER_Z = CAM_H * CAM_DEPTH; // camera-to-player distance
export const DRAW_DIST = 170;        // segments drawn ahead
export const FOG_DENSITY = 4.2;
export const MAX_SPEED = SEG_LEN * 62;     // 12400 units/s at full tilt
export const CENTRIFUGAL = 0.31;
export const TOTAL_LAPS = 3;
export const KART_COUNT = 8;

export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];

export const DIFFICULTIES = [
  { id: 'casual', label: 'Casual', aiSpeed: 0.90, aiItems: 0.55, rubber: 0.05 },
  { id: 'pro', label: 'Pro', aiSpeed: 0.965, aiItems: 0.85, rubber: 0.035 },
  { id: 'legend', label: 'Legend', aiSpeed: 1.005, aiItems: 1.15, rubber: 0.02 },
];

export const PAINTS = [
  { name: 'Solstice Amber', body: '#ff8a2a', accent: '#ffe9b0' },
  { name: 'Coral Reef', body: '#ff4d6d', accent: '#ffd6de' },
  { name: 'Lagoon Teal', body: '#12b5a5', accent: '#d2fff6' },
  { name: 'Ultra Violet', body: '#7b4dff', accent: '#e3d7ff' },
  { name: 'Lime Punch', body: '#8fd41f', accent: '#f2ffd2' },
  { name: 'Sky Soda', body: '#2aa7ff', accent: '#d9f1ff' },
  { name: 'Bubblegum', body: '#ff6fd8', accent: '#ffe0f4' },
  { name: 'Midnight Ink', body: '#2b3550', accent: '#ffb03a' },
  { name: 'Pearl White', body: '#f4f1e8', accent: '#ff8a2a' },
  { name: 'Ember Red', body: '#e63b2e', accent: '#ffe3b0' },
];

export const UPGRADES = [
  { id: 'engine', name: 'Engine', icon: '⚙', blurb: '+top speed & acceleration', max: 5, baseCost: 60 },
  { id: 'tires', name: 'Tires', icon: '◎', blurb: '+grip, steering & off-road pace', max: 5, baseCost: 50 },
  { id: 'turbo', name: 'Turbo', icon: '✦', blurb: '+drift boost & item boost power', max: 5, baseCost: 70 },
];

export function upgradeCost(def, level) {
  return Math.round(def.baseCost * Math.pow(1.75, level));
}

// ---------- small math helpers ----------
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeIn = (a, b, t) => a + (b - a) * t * t;
export const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
export const overlap = (x1, w1, x2, w2, pct = 1) => {
  const half = pct / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
};
export const increase = (start, inc, max) => {
  let r = start + inc;
  while (r >= max) r -= max;
  while (r < 0) r += max;
  return r;
};
export const exponentialFog = (distance, density) => {
  const d = distance / DRAW_DIST;
  return 1 / Math.pow(Math.E, d * d * density);
};
export const fmtTime = (t) => {
  if (!isFinite(t) || t == null) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
};
export const fmtDelta = (t) => {
  if (!isFinite(t) || t == null) return '';
  const sign = t <= 0 ? '−' : '+';
  return `${sign}${Math.abs(t).toFixed(2)}`;
};
export const ordinal = (n) => ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;

// Deterministic RNG (mulberry32) so screenshot staging and autotest are stable.
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- color helpers (cached hex mixing for fog) ----------
const rgbCache = new Map();
export function hexRgb(hex) {
  let c = rgbCache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache.set(hex, c);
  }
  return c;
}
export function mix(hexA, hexB, t) {
  const a = hexRgb(hexA), b = hexRgb(hexB);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `rgb(${r},${g},${bl})`;
}
export function shade(hex, f) {
  const a = hexRgb(hex);
  return `rgb(${clamp(Math.round(a[0] * f), 0, 255)},${clamp(Math.round(a[1] * f), 0, 255)},${clamp(Math.round(a[2] * f), 0, 255)})`;
}

// Rounded-rect path helper used by HUD and menus.
export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
