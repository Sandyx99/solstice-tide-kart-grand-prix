// Boot, fixed-timestep loop, screen dispatch, menu actions,
// deterministic screenshot staging (?shot=...) and the ?autotest=1 hook.

import { VIEW_W, VIEW_H, MAX_SPEED, DIFFICULTIES, UPGRADES, upgradeCost, makeRng } from './config.js';
import {
  G, initGame, startRace, startCup, advanceCup, updateRace, useItem,
  finishRace, spawnBurst, spawnConfetti,
} from './race.js';
import { loadSlot, saveSlot, loadSettings, saveSettings, freshSlot, freshSettings } from './save.js';
import { initInput, driveInput, wasPressed, endFrameInput, mouse } from './input.js';
import { renderRaceScene } from './render-road.js';
import { drawHud } from './render-hud.js';
import {
  buttons, resetButtons, drawTitle, drawSlots, drawModeSelect, drawTrackSelect,
  drawRacerSelect, drawGarage, drawHowTo, drawSettings, drawPause, drawFinish,
  drawStandings, drawPodium,
} from './menus.js';
import { decideAi } from './ai.js';
import { audio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const autotest = params.get('autotest') === '1';
const seed = parseInt(params.get('seed') || '1', 10) || 1;

let settings = loadSettings();
let slotIndex = 0;
try {
  slotIndex = Math.min(2, Math.max(0, parseInt(window.localStorage.getItem('solstice-tide-active-slot') || '0', 10) || 0));
} catch (e) { slotIndex = 0; }
let slot = loadSlot(slotIndex);
initGame(settings, slotIndex, slot);
audio.configure(settings);
if (shotMode || autotest) audio.enabled = false;

initInput(canvas, VIEW_W, VIEW_H, () => audio.unlock());

function persist() {
  if (G.silent) return;
  saveSlot(G.slotIndex, G.slot);
  saveSettings(G.settings);
  try { window.localStorage.setItem('solstice-tide-active-slot', String(G.slotIndex)); } catch (e) { /* private mode */ }
}

// ---------------- menu actions ----------------
function handleAction(action) {
  if (!action || action === 'noop') return;
  audio.unlock();
  audio.click();
  const [kind, arg] = action.split(':');
  if (kind === 'goto') {
    if (arg === 'settings') G.returnTo = G.screen;
    if (arg === 'title') { audio.stopEngine(); G.cup = null; }
    G.screen = arg;
    G.message = '';
  } else if (kind === 'slot') {
    persist();
    G.slotIndex = parseInt(arg, 10);
    G.slot = loadSlot(G.slotIndex);
    initGame(G.settings, G.slotIndex, G.slot);
    persist();
  } else if (kind === 'mode') {
    G.mode = arg;
    G.screen = arg === 'cup' ? 'racer' : 'track';
  } else if (kind === 'track') {
    G.trackIndex = parseInt(arg, 10);
  } else if (kind === 'racer') {
    G.slot.racerId = arg;
    persist();
  } else if (kind === 'paint') {
    G.slot.paint = parseInt(arg, 10);
    persist();
  } else if (kind === 'upgrade') {
    const def = UPGRADES.find((u) => u.id === arg);
    const level = G.slot.upgrades[arg];
    const cost = upgradeCost(def, level);
    if (level < def.max && G.slot.coins >= cost) {
      G.slot.coins -= cost;
      G.slot.upgrades[arg]++;
      G.message = `${def.name} upgraded to Lv${level + 1}!`;
      persist();
    } else {
      G.message = `Need ☀${cost} — win races and grab coins!`;
    }
  } else if (kind === 'setting') {
    const s = G.settings;
    if (arg === 'music') s.music = !s.music;
    else if (arg === 'sfx') s.sfx = !s.sfx;
    else if (arg === 'volume') s.volume = s.volume >= 0.99 ? 0.2 : Math.round((s.volume + 0.2) * 10) / 10;
    else if (arg === 'difficulty') {
      const idx = DIFFICULTIES.findIndex((d) => d.id === s.difficulty);
      s.difficulty = DIFFICULTIES[(idx + 1) % DIFFICULTIES.length].id;
    } else if (arg === 'camera') s.camera = s.camera === 'far' ? 'near' : 'far';
    else if (arg === 'dusk') s.dusk = !s.dusk;
    initGame(s, G.slotIndex, G.slot);
    audio.configure(s);
    persist();
  } else if (action === 'start') {
    if (G.mode === 'cup') startCup();
    else startRace(G.mode, G.trackIndex);
  } else if (action === 'restart') {
    if (G.mode === 'cup' && G.cup) startRace('cup', G.cup.raceIndex);
    else startRace(G.mode, G.trackIndex);
  } else if (action === 'resume') {
    G.screen = 'race';
  } else if (action === 'cup:next') {
    advanceCup();
    persist();
  } else if (action === 'cup:restart') {
    startCup();
  }
}

function handleKeyboard() {
  if (wasPressed('KeyM')) {
    G.settings.sfx = !G.settings.sfx;
    G.settings.music = G.settings.sfx;
    audio.configure(G.settings);
    persist();
  }
  if (G.screen === 'race' && (wasPressed('Escape') || wasPressed('KeyP'))) {
    G.screen = 'pause';
    audio.stopEngine();
  } else if (G.screen === 'pause' && (wasPressed('Escape') || wasPressed('KeyP'))) {
    G.screen = 'race';
  } else if (G.screen === 'settings' && wasPressed('Escape')) {
    G.screen = G.returnTo || 'title';
  }
}

function handleClicks() {
  if (!mouse.clicked) return;
  for (const b of buttons) {
    if (mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) {
      handleAction(b.action);
      return;
    }
  }
}

// ---------------- render dispatch ----------------
function render() {
  resetButtons();
  switch (G.screen) {
    case 'title': drawTitle(ctx); break;
    case 'slots': drawSlots(ctx, [0, 1, 2].map((i) => (i === G.slotIndex ? G.slot : loadSlot(i)))); break;
    case 'mode': drawModeSelect(ctx); break;
    case 'track': drawTrackSelect(ctx); break;
    case 'racer': drawRacerSelect(ctx); break;
    case 'garage': drawGarage(ctx); break;
    case 'howto': drawHowTo(ctx); break;
    case 'settings': drawSettings(ctx); break;
    case 'countdown':
    case 'race':
      renderRaceScene(ctx, G);
      drawHud(ctx, G);
      break;
    case 'pause':
      renderRaceScene(ctx, G);
      drawHud(ctx, G);
      drawPause(ctx);
      break;
    case 'finish':
      renderRaceScene(ctx, G);
      drawFinish(ctx);
      break;
    case 'standings': drawStandings(ctx); break;
    case 'podium': drawPodium(ctx); break;
    default: drawTitle(ctx);
  }
}

// ---------------- main loop ----------------
let lastTs = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(ts) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (ts - lastTs) / 1000);
  lastTs = ts;
  if (shotMode) {
    render();
    window.__shotReady = true;
    endFrameInput();
    return;
  }
  handleKeyboard();
  handleClicks();

  if (G.screen === 'countdown' || G.screen === 'race') {
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard < 6) {
      updateRace(STEP, driveInput());
      accumulator -= STEP;
      guard++;
      if (G.screen === 'finish') { persist(); break; }
    }
    if (guard >= 6) accumulator = 0;
  } else if (G.screen === 'finish' || G.screen === 'podium' || G.screen === 'standings') {
    updateRace(dt, driveInput()); // confetti/particles keep moving
  } else {
    G.time += dt;
  }
  if (!G.silent) audio.updateMusic(dt, G.screen === 'race');
  render();
  endFrameInput();
}

// ---------------- screenshot staging ----------------
function stageShot(name) {
  G.silent = true;
  const demoSlot = freshSlot();
  demoSlot.used = true;
  demoSlot.coins = 340;
  demoSlot.upgrades = { engine: 1, tires: 1, turbo: 1 };
  demoSlot.bestLaps = { 'amber-coast': 28.48, 'lantern-harbor': 29.12 };
  initGame(freshSettings(), 0, demoSlot);
  G.rng = makeRng(seed);
  G.time = 12.4;

  const assignPlaces = () => {
    [...G.karts].sort((a, b) => b.z - a.z).forEach((k, i) => { k.place = i + 1; });
  };
  const addBoxRow = (aheadZ) => {
    const total = G.track.total;
    const idx = ((Math.floor(aheadZ / 200) % total) + total) % total;
    const seg = G.track.segments[idx];
    seg.boxes = [-0.62, 0, 0.62].map((x, i) => ({ x, taken: false, respawnT: 0, phase: i * 2.1 }));
  };

  if (name === 'grid') {
    startRace('single', 0, seed);
    G.countdownT = 2.2;
    G.countdownStep = 3;
    addBoxRow(G.player.z + 3000);
    assignPlaces();
  } else if (name === 'drift') {
    startRace('single', 0, seed);
    G.screen = 'race';
    const segs = G.track.segments;
    let idx = Math.floor(segs.length * 0.36);
    while (Math.abs(segs[idx].curve) < 3.4 && idx < segs.length - 40) idx++;
    const baseZ = idx * 200;
    G.player.z = baseZ;
    G.player.x = 0.18;
    G.player.speed = MAX_SPEED * 0.94;
    G.player.steer = 1;
    G.player.drift = { active: true, dir: 1, time: 1.62, tier: 2 };
    G.player.boostT = 0.9;
    G.player.boostPower = 2;
    G.player.item = 'starfruit';
    G.player.lap = 2;
    const offsets = [950, 1950, 3400, -750, -1600, -2600, -3800];
    const xs = [-0.52, 0.58, -0.2, 0.62, -0.6, 0.4, 0.1];
    let ri = 0;
    for (const kart of G.karts) {
      if (kart.isPlayer) continue;
      kart.z = baseZ + offsets[ri];
      kart.x = xs[ri];
      kart.speed = MAX_SPEED * 0.9;
      kart.lap = 2;
      if (ri === 1) kart.drift = { active: true, dir: 1, time: 1.1, tier: 1 };
      if (ri === 0) kart.shield = true;
      ri++;
    }
    G.raceTime = 41.42;
    G.bestLapSession = 28.48;
    G.lastLapTime = 29.31;
    G.coinsEarned = 9;
    for (let i = 0; i < 46; i++) {
      G.particles.push({
        z: G.player.z + 180 + G.rng() * 850,
        x: G.player.x - 0.3 + (G.rng() - 0.5) * 0.7,
        y: 10 + G.rng() * 90,
        vx: -0.6, vy: 60, vz: -500,
        life: 0.3 + G.rng() * 0.5, maxLife: 0.8,
        color: i % 3 ? '#ffb03a' : 'rgba(255,244,230,0.9)',
        size: 7 + G.rng() * 11, type: i % 3 ? 'spark' : 'smoke',
      });
    }
    assignPlaces();
  } else if (name === 'items') {
    startRace('single', 1, seed);
    G.screen = 'race';
    const segs = G.track.segments;
    let idx = Math.floor(segs.length * 0.3);
    const bannerNear = (i) => segs.slice(i, i + 20).some((s) => s.sprites.some((sp) => sp.type === 'banner'));
    while ((Math.abs(segs[idx].curve) > 2.6 || bannerNear(idx)) && idx < segs.length - 60) idx++;
    const baseZ = idx * 200;
    G.player.z = baseZ;
    G.player.x = -0.12;
    G.player.speed = MAX_SPEED * 0.9;
    G.player.shield = true;
    G.player.item = 'surge';
    G.player.lap = 2;
    const offsets = [1750, 680, -750, 3400, -1700, -2800, -4100];
    const xs = [0.34, 0.56, 0.55, -0.42, -0.35, -0.6, 0.5];
    let ri = 0;
    let cometTarget = null;
    for (const kart of G.karts) {
      if (kart.isPlayer) continue;
      kart.z = baseZ + offsets[ri];
      kart.x = xs[ri];
      kart.speed = MAX_SPEED * 0.89;
      kart.lap = 2;
      if (ri === 0) cometTarget = kart;
      if (ri === 3) kart.item = 'kelp';
      ri++;
    }
    G.projectiles.push({ z: baseZ + 1380, x: -0.3, owner: G.player.id, target: cometTarget, life: 5 });
    G.traps.push({ z: baseZ + 2350, x: -0.34, owner: 'gumbo', age: 3 });
    G.traps.push({ z: baseZ + 3900, x: 0.42, owner: 'noodle', age: 3 });
    addBoxRow(baseZ + 5000);
    G.raceTime = 44.71;
    G.bestLapSession = 29.12;
    G.lastLapTime = 30.04;
    G.coinsEarned = 14;
    spawnBurst(G.player, '#5ee7ff', 8);
    assignPlaces();
  } else if (name === 'finish') {
    startRace('single', 0, seed);
    G.screen = 'race';
    const finishZ = 3 * G.track.trackLength;
    G.player.z = finishZ + 260;
    G.player.x = 0.05;
    G.player.speed = MAX_SPEED * 0.82;
    G.player.lap = 3;
    G.player.finished = true;
    G.player.finishTime = 92.42;
    G.player.boostT = 0.7;
    const gaps = [2400, 5100, 8600, 12400, 16800, 22000, 28500];
    let ri = 0;
    for (const kart of G.karts) {
      if (kart.isPlayer) continue;
      kart.z = finishZ - gaps[ri];
      kart.x = [-0.5, 0.45, -0.15, 0.6, -0.62, 0.2, -0.35][ri];
      kart.speed = MAX_SPEED * (0.88 - ri * 0.02);
      kart.lap = 3;
      ri++;
    }
    G.raceTime = 92.42;
    G.bestLapSession = 28.48;
    G.coinsEarned = 23;
    assignPlaces();
    finishRace();
    G.results.rows.forEach((row) => { row.kart.place = row.place; });
    spawnConfetti(60);
    // Settle confetti into the frame for the still shot.
    for (const c of G.confetti) c.y = G.rng() * 640;
  }
  window.__game = G;
}

// ---------------- autotest ----------------
function runAutotest() {
  G.silent = true;
  const demoSlot = freshSlot();
  demoSlot.used = true;
  initGame(freshSettings(), 0, demoSlot);
  startRace('single', 0, 42);
  G.screen = 'race';
  G.countdownT = 0;
  const stats = {
    itemsUsed: 0, itemsPicked: 0, driftBoosts: 0, maxLap: 1,
    finished: false, place: null, raceTime: null, steps: 0,
    coins: 0, bestLap: null, rivalFinished: 0,
  };
  let prevItem = null;
  let prevBoost = 0;
  let itemCooldown = 0;
  const maxSteps = 60 * 260;
  for (let step = 0; step < maxSteps; step++) {
    const decision = decideAi(G, G.player, STEP);
    const input = { ...decision.input, item: false };
    itemCooldown -= STEP;
    if (G.player.item && itemCooldown <= 0) {
      input.item = true;
      itemCooldown = 2.5;
      stats.itemsUsed++;
    }
    if (!prevItem && G.player.item) stats.itemsPicked++;
    prevItem = G.player.item;
    if (prevBoost <= 0 && G.player.boostT > 0) stats.driftBoosts++;
    prevBoost = G.player.boostT;
    updateRace(STEP, input);
    stats.steps++;
    stats.maxLap = Math.max(stats.maxLap, Math.min(G.player.lap, 3));
    if (G.screen === 'finish') break;
  }
  stats.finished = G.player.finished;
  stats.place = G.results ? G.results.playerPlace : G.player.place;
  stats.raceTime = Math.round(G.raceTime * 100) / 100;
  stats.coins = G.coinsEarned;
  stats.bestLap = G.bestLapSession === Infinity ? null : Math.round(G.bestLapSession * 100) / 100;
  stats.rivalFinished = G.karts.filter((k) => !k.isPlayer && k.finished).length;
  stats.screen = G.screen;
  const json = JSON.stringify(stats);
  const div = document.createElement('div');
  div.id = 'autotest-result';
  div.textContent = json;
  document.body.appendChild(div);
  document.title = `AUTOTEST ${json}`;
  console.log(`AUTOTEST ${json}`);
  window.__autotest = stats;
  window.__game = G;
}

if (shotMode) stageShot(shotMode);
else if (autotest) runAutotest();
window.__game = G;
requestAnimationFrame(frame);
