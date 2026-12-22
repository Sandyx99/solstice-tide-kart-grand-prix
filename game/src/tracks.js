// Track definitions and the segment builder.
// A track is a loop of segments; each segment carries curve, height,
// decorations, item boxes, coins and boost pads for the renderer/physics.

import { SEG_LEN, RUMBLE, easeIn, easeInOut, makeRng } from './config.js';

const LENGTH = { none: 0, short: 25, medium: 50, long: 80 };
const CURVE = { none: 0, easy: 2, medium: 4, hard: 6 };
const HILL = { none: 0, low: 20, medium: 40, high: 60 };

export const TRACKS = [
  {
    id: 'amber-coast',
    name: 'Amber Coast',
    tagline: 'Sunset beach sprint past the lighthouse',
    laps: 3,
    palette: {
      skyTop: '#3a4a8f', skyMid: '#e86a92', skyLow: '#ffb03a', sun: '#fff3b0',
      sea: '#1b7f8e', seaGlitter: '#ffd98a',
      mountainFar: '#6a4a8f', mountainNear: '#4a3566',
      groundA: '#e8b06a', groundB: '#dfa254', // warm sand
      roadA: '#5a5566', roadB: '#524d5e',
      rumbleA: '#e63b2e', rumbleB: '#fff6e8',
      lane: '#ffe9b0', fog: '#f7a56b',
      decor: ['palm', 'palm', 'umbrella', 'rock', 'sign', 'flag'],
      landmark: 'lighthouse',
    },
    sections: [
      // [enter, hold, leave, curve, hill]
      ['medium', 'medium', 'medium', 'easy', 'low'],
      ['medium', 'long', 'medium', 'medium', 'medium'],
      ['short', 'short', 'short', 'none', 'none'],
      ['long', 'medium', 'long', 'hard', 'low'],
      ['medium', 'medium', 'medium', 'none', 'high'],
      ['medium', 'long', 'medium', -4, 'medium'],
      ['short', 'medium', 'short', 'easy', 'none'],
      ['long', 'long', 'medium', -6, 'low'],
      ['medium', 'medium', 'medium', 'medium', 'high'],
      ['short', 'short', 'short', 'none', 'low'],
      ['medium', 'medium', 'long', -2, 'none'],
      ['medium', 'short', 'medium', 'hard', 'medium'],
    ],
    shortcutAt: 0.42,
  },
  {
    id: 'lantern-harbor',
    name: 'Lantern Harbor',
    tagline: 'Dusk docks, cranes and bobbing lantern boats',
    laps: 3,
    palette: {
      skyTop: '#1e2a5a', skyMid: '#7a4a8f', skyLow: '#ff8a5c', sun: '#ffd98a',
      sea: '#14506e', seaGlitter: '#ffb03a',
      mountainFar: '#3d3466', mountainNear: '#2a2347',
      groundA: '#3f6b5e', groundB: '#386154',
      roadA: '#4a4a5e', roadB: '#434355',
      rumbleA: '#ffd23e', rumbleB: '#2b3550',
      lane: '#d2fff6', fog: '#8a5a7a',
      decor: ['lantern', 'barrel', 'crate', 'lantern', 'sign', 'flag'],
      landmark: 'crane',
    },
    sections: [
      ['medium', 'medium', 'medium', -2, 'low'],
      ['short', 'short', 'short', 'none', 'none'],
      ['medium', 'long', 'medium', 'hard', 'none'],
      ['long', 'medium', 'long', -4, 'medium'],
      ['short', 'medium', 'short', 'easy', 'low'],
      ['medium', 'medium', 'medium', 'none', 'medium'],
      ['long', 'long', 'medium', 6, 'low'],
      ['medium', 'short', 'medium', -6, 'none'],
      ['medium', 'medium', 'medium', 'medium', 'high'],
      ['short', 'short', 'short', 'none', 'none'],
      ['long', 'medium', 'long', -2, 'low'],
      ['medium', 'medium', 'medium', 'easy', 'medium'],
    ],
    shortcutAt: 0.66,
  },
  {
    id: 'ember-dunes',
    name: 'Ember Dunes',
    tagline: 'Desert canyon rollers under a molten sky',
    laps: 3,
    palette: {
      skyTop: '#5a2a6e', skyMid: '#e6534a', skyLow: '#ffb03a', sun: '#fff0b0',
      sea: '#c46a3a', seaGlitter: '#ffe9b0',
      mountainFar: '#8f4a4a', mountainNear: '#6e3535',
      groundA: '#d98a4a', groundB: '#cc7d40',
      roadA: '#5e4a44', roadB: '#55423d',
      rumbleA: '#fff6e8', rumbleB: '#e63b2e',
      lane: '#ffd98a', fog: '#e88a5c',
      decor: ['cactus', 'rock', 'cactus', 'arch-rock', 'sign', 'flag'],
      landmark: 'mesa',
    },
    sections: [
      ['long', 'medium', 'long', 'medium', 'high'],
      ['medium', 'medium', 'medium', -6, 'medium'],
      ['short', 'short', 'short', 'none', 'low'],
      ['medium', 'long', 'medium', 'hard', 'high'],
      ['long', 'long', 'medium', -2, 'none'],
      ['medium', 'short', 'medium', 6, 'medium'],
      ['medium', 'medium', 'medium', 'none', 'high'],
      ['long', 'medium', 'long', -4, 'low'],
      ['short', 'medium', 'short', 'easy', 'none'],
      ['medium', 'long', 'medium', -6, 'high'],
      ['medium', 'medium', 'medium', 'medium', 'low'],
      ['short', 'short', 'medium', 'none', 'none'],
    ],
    shortcutAt: 0.28,
  },
];

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { y: lastY(segments), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    boxes: [],
    coins: [],
    pad: null,        // {x} boost pad centre, or null
    shortcut: false,  // shoulder lane counts as road here
    fog: 0,
    clip: 0,
    looped: false,
    alt: Math.floor(n / RUMBLE) % 2 === 0,
  });
}

function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments);
  const endY = startY + y * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }
}

function resolve(v, table) {
  return typeof v === 'number' ? v : table[v];
}

// Build a fresh, fully decorated segment loop for a track definition.
// Deterministic per track so screenshots and autotest are stable.
export function buildTrack(def, seed = 7) {
  const segments = [];
  const rng = makeRng(seed * 1000 + def.id.length * 131);
  for (const [enter, hold, leave, curve, hill] of def.sections) {
    addRoad(
      segments,
      resolve(enter, LENGTH), resolve(hold, LENGTH), resolve(leave, LENGTH),
      resolve(curve, CURVE), resolve(hill, HILL),
    );
  }
  // Flatten back to start height so the loop joins cleanly.
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, 0, -lastY(segments) / SEG_LEN);
  const total = segments.length;
  const trackLength = total * SEG_LEN;

  decorate(def, segments, rng);
  placePickups(def, segments, rng);
  placeShortcut(def, segments);

  return { def, segments, total, trackLength, outline: buildOutline(segments) };
}

function decorate(def, segments, rng) {
  const total = segments.length;
  const decor = def.palette.decor;
  for (let n = 0; n < total; n++) {
    const seg = segments[n];
    // Start gantry + grandstands around the line.
    if (n === 2) seg.sprites.push({ type: 'gantry', offset: 0 });
    if (n === 16 || n === total - 18) {
      seg.sprites.push({ type: 'grandstand', offset: -2.6 });
      seg.sprites.push({ type: 'grandstand', offset: 2.6 });
    }
    if (n % 90 === 45) seg.sprites.push({ type: 'banner', offset: 0 });
    if (n % 130 === 70) seg.sprites.push({ type: def.palette.landmark, offset: rng() < 0.5 ? -4.2 : 4.2 });
    // Roadside dressing, denser near straights.
    if (n > 10 && n % 3 === 0) {
      const side = rng() < 0.5 ? -1 : 1;
      seg.sprites.push({
        type: decor[Math.floor(rng() * decor.length)],
        offset: side * (1.7 + rng() * 2.6),
        flip: rng() < 0.5,
        hue: rng(),
      });
      if (rng() < 0.45) {
        seg.sprites.push({
          type: decor[Math.floor(rng() * decor.length)],
          offset: -side * (1.8 + rng() * 3.2),
          flip: rng() < 0.5,
          hue: rng(),
        });
      }
    }
    if (n % 17 === 0 && n > 10) {
      seg.sprites.push({ type: 'flag', offset: -1.45, hue: rng() });
      seg.sprites.push({ type: 'flag', offset: 1.45, hue: rng() });
    }
  }
}

function placePickups(def, segments, rng) {
  const total = segments.length;
  // Item-box rows every ~46 segments: three boxes across the road.
  for (let n = 40; n < total - 10; n += 46) {
    const seg = segments[n];
    for (const x of [-0.62, 0, 0.62]) {
      seg.boxes.push({ x, taken: false, respawnT: 0, phase: rng() * Math.PI * 2 });
    }
  }
  // Coin arcs on the racing line between box rows.
  for (let n = 24; n < total - 10; n += 34) {
    const baseX = Math.sin(n * 0.05) * 0.55;
    for (let k = 0; k < 4; k++) {
      const seg = segments[(n + k * 2) % total];
      seg.coins.push({ x: baseX + Math.sin(k * 0.9) * 0.18, taken: false, phase: k * 0.6 });
    }
  }
  // Centre boost pads on a few straights.
  for (let n = 70; n < total - 10; n += 110) {
    segments[n].pad = { x: 0 };
    segments[n + 1].pad = { x: 0 };
  }
}

function placeShortcut(def, segments) {
  const total = segments.length;
  const start = Math.floor(total * def.shortcutAt);
  // A shoulder lane of boost pads cutting the corner: risky, rewarding.
  for (let k = 0; k < 16; k++) {
    const seg = segments[(start + k) % total];
    seg.shortcut = true;
    if (k % 3 === 0) seg.pad = { x: 1.38 };
  }
  segments[(start - 3 + total) % total].sprites.push({ type: 'shortcut-sign', offset: 1.7 });
}

// 2D outline for minimaps: integrate heading from segment curves.
function buildOutline(segments) {
  const pts = [];
  let heading = -Math.PI / 2;
  let x = 0, y = 0;
  for (const seg of segments) {
    heading += seg.curve * 0.0038;
    x += Math.cos(heading) * 1;
    y += Math.sin(heading) * 1;
    pts.push({ x, y });
  }
  // Close the loop visually by easing the drift out.
  const driftX = pts[pts.length - 1].x - pts[0].x;
  const driftY = pts[pts.length - 1].y - pts[0].y;
  pts.forEach((p, i) => {
    const t = i / pts.length;
    p.x -= driftX * t;
    p.y -= driftY * t;
  });
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  return { pts, minX, maxX, minY, maxY };
}

export function findSegment(segments, z) {
  const total = segments.length;
  const idx = Math.floor(z / SEG_LEN) % total;
  return segments[(idx + total) % total];
}
