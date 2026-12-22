// Race state and simulation: grid, countdown, laps, positions, item
// effects, projectiles, traps, collisions, cup points and finish logic.

import {
  MAX_SPEED, SEG_LEN, TOTAL_LAPS, CUP_POINTS, DIFFICULTIES, PAINTS,
  clamp, makeRng,
} from './config.js';
import { TRACKS, buildTrack, findSegment } from './tracks.js';
import { PLAYER_RACERS, RIVALS } from './racers.js';
import { rollItem } from './items.js';
import { stepKart, startSpin, applyBoost } from './physics.js';
import { decideAi } from './ai.js';
import { audio } from './audio.js';

export const G = {
  screen: 'title',        // title|slots|mode|track|racer|garage|howto|settings|countdown|race|pause|finish|standings|podium
  mode: 'single',         // single|cup|timetrial
  settings: null,
  slotIndex: 0,
  slot: null,
  difficulty: DIFFICULTIES[1],
  trackIndex: 0,
  track: null,
  karts: [],
  player: null,
  projectiles: [],
  traps: [],
  particles: [],
  confetti: [],
  raceTime: 0,
  countdownT: 0,
  countdownStep: 4,
  banner: null,
  coinsEarned: 0,
  incomingT: 0,
  shake: 0,
  skyOffset: 0,
  hillOffset: 0,
  time: 0,                // global animation clock
  rng: makeRng(1),
  silent: false,
  cup: null,
  results: null,
  finishTimer: 0,
  ghost: { samples: [], recording: [], recordT: 0, lapStartZ: 0 },
  lapStartTime: 0,
  bestLapSession: Infinity,
  lastLapTime: null,
  splitDelta: null,
  message: '',
};

export function initGame(settings, slotIndex, slot) {
  G.settings = settings;
  G.slotIndex = slotIndex;
  G.slot = slot;
  G.difficulty = DIFFICULTIES.find((d) => d.id === settings.difficulty) || DIFFICULTIES[1];
}

function makeKart(def, isPlayer, gridSlot) {
  const paint = isPlayer ? PAINTS[G.slot.paint % PAINTS.length] : null;
  const up = isPlayer ? G.slot.upgrades : { engine: 0, tires: 0, turbo: 0 };
  return {
    id: def.id,
    name: def.name,
    isPlayer,
    body: paint ? paint.body : def.body,
    accent: paint ? paint.accent : def.accent,
    helmet: def.helmet,
    skin: def.skin,
    personality: def.personality || { aggression: 0.5, line: 0.8, itemLove: 0.7, skill: 1, wobble: 0.05 },
    stats: {
      speed: def.speed + up.engine * 0.014,
      accel: def.accel + up.engine * 0.022,
      handling: def.handling + up.tires * 0.03,
      drift: def.drift + up.turbo * 0.03,
    },
    x: gridSlot % 2 === 0 ? -0.34 : 0.34,
    z: -500 - Math.floor(gridSlot / 2) * 620,
    speed: 0,
    steer: 0,
    lap: 1,
    place: gridSlot + 1,
    item: null,
    itemTimer: 1 + G.rng() * 2,
    shield: false,
    boostT: 0, boostPower: 0,
    surgeT: 0, magnetT: 0,
    spinT: 0, spinAngle: 0,
    drift: { active: false, dir: 0, time: 0, tier: 0 },
    offroad: false, rumble: 0, bumpT: 0, padT: 0,
    finished: false, finishTime: null,
    phase: G.rng() * Math.PI * 2,
    lineOffset: (G.rng() - 0.5) * 0.7,
    aiPace: 1,
    wheelSpin: 0,
    lapTimes: [],
  };
}

export function startRace(mode, trackIndex, seed = null) {
  G.mode = mode;
  G.trackIndex = trackIndex;
  if (seed !== null) G.rng = makeRng(seed);
  G.track = buildTrack(TRACKS[trackIndex], 7 + trackIndex);
  G.projectiles = [];
  G.traps = [];
  G.particles = [];
  G.confetti = [];
  G.raceTime = 0;
  G.coinsEarned = 0;
  G.incomingT = 0;
  G.shake = 0;
  G.banner = null;
  G.results = null;
  G.hidePlayerKart = false;
  G.finishTimer = 0;
  G.lapStartTime = 0;
  G.bestLapSession = Infinity;
  G.lastLapTime = null;
  G.splitDelta = null;
  G.ghost = { samples: G.ghost.samples, recording: [], recordT: 0, lapStartZ: 0 };
  if (mode !== 'timetrial') G.ghost.samples = [];

  const racerDef = PLAYER_RACERS.find((r) => r.id === G.slot.racerId) || PLAYER_RACERS[0];
  G.karts = [];
  if (mode === 'timetrial') {
    G.player = makeKart(racerDef, true, 0);
    G.player.x = 0;
    G.player.z = -500;
    G.karts = [G.player];
  } else {
    // Player starts 5th: close enough to fight, far enough to earn it.
    const order = [...RIVALS];
    G.player = makeKart(racerDef, true, 4);
    let rivalIdx = 0;
    for (let slot = 0; slot < 8; slot++) {
      if (slot === 4) G.karts.push(G.player);
      else G.karts.push(makeKart(order[rivalIdx++], false, slot));
    }
  }
  updatePlaces();
  G.countdownT = 3.6;
  G.countdownStep = 4;
  G.screen = 'countdown';
}

export function startCup(seed = null) {
  G.cup = { raceIndex: 0, points: {}, wins: {} };
  for (const r of RIVALS) { G.cup.points[r.id] = 0; G.cup.wins[r.id] = 0; }
  const racerDef = PLAYER_RACERS.find((r) => r.id === G.slot.racerId) || PLAYER_RACERS[0];
  G.cup.points[racerDef.id] = 0;
  G.cup.wins[racerDef.id] = 0;
  startRace('cup', 0, seed);
}

export function cupStandings() {
  if (!G.cup) return [];
  const names = {};
  for (const r of [...PLAYER_RACERS, ...RIVALS]) names[r.id] = r.name;
  const colors = {};
  for (const r of [...PLAYER_RACERS, ...RIVALS]) colors[r.id] = r.body;
  return Object.keys(G.cup.points)
    .map((id) => ({ id, name: names[id] || id, body: colors[id], points: G.cup.points[id], wins: G.cup.wins[id] || 0 }))
    .sort((a, b) => b.points - a.points || b.wins - a.wins);
}

function updatePlaces() {
  const sorted = [...G.karts].sort((a, b) => b.z - a.z);
  sorted.forEach((kart, i) => { kart.place = i + 1; });
  return sorted;
}

export function sortedKarts() {
  return [...G.karts].sort((a, b) => b.z - a.z);
}

function showBanner(text, sub = '', seconds = 2.4) {
  G.banner = { text, sub, t: seconds, max: seconds };
}

function sfx(fn) {
  if (!G.silent) fn();
}

// ---------------- item effects ----------------
export function useItem(kart) {
  if (!kart.item || kart.spinT > 0) return false;
  const item = kart.item;
  kart.item = null;
  const turboBonus = kart.isPlayer ? 1 + G.slot.upgrades.turbo * 0.08 : 1;
  switch (item) {
    case 'starfruit':
      applyBoost(kart, 1.5 * turboBonus, 1.4);
      spawnBurst(kart, '#ffd23e', 14);
      if (kart.isPlayer) sfx(() => audio.boost());
      break;
    case 'shield':
      kart.shield = true;
      if (kart.isPlayer) sfx(() => audio.useItem());
      break;
    case 'kelp':
      G.traps.push({ z: kart.z - 420, x: kart.x, owner: kart.id, age: 0 });
      if (kart.isPlayer) sfx(() => audio.useItem());
      break;
    case 'comet': {
      const ahead = G.karts
        .filter((k) => k !== kart && k.z > kart.z && !k.finished)
        .sort((a, b) => a.z - b.z)[0];
      G.projectiles.push({
        z: kart.z + 420, x: kart.x, owner: kart.id,
        target: ahead || null, life: 6,
      });
      if (kart.isPlayer) sfx(() => audio.useItem());
      if (ahead && ahead.isPlayer) { G.incomingT = 1.6; sfx(() => audio.warning()); }
      break;
    }
    case 'surge':
      kart.surgeT = 5.5 * turboBonus;
      spawnBurst(kart, '#ffb03a', 22);
      if (kart.isPlayer) sfx(() => audio.boost());
      break;
    case 'magnet':
      kart.magnetT = 6;
      if (kart.isPlayer) sfx(() => audio.useItem());
      break;
    default:
      break;
  }
  return true;
}

function hitKart(kart, source) {
  if (kart.finished) return;
  if (kart.surgeT > 0) return; // Solar Surge shrugs everything off
  if (kart.shield) {
    kart.shield = false;
    spawnBurst(kart, '#5ee7ff', 16);
    if (kart.isPlayer) { sfx(() => audio.shieldPop()); showBanner('SHIELD POPPED!', 'Bubble Shield saved you', 1.4); }
    return;
  }
  if (startSpin(kart)) {
    spawnBurst(kart, '#ffffff', 12);
    if (kart.isPlayer) {
      sfx(() => audio.hit());
      G.shake = Math.max(G.shake, 0.55);
      showBanner(source === 'kelp' ? 'SLIPPED ON KELP!' : 'SPUN OUT!', '', 1.3);
    }
  }
}

export function spawnBurst(kart, color, count) {
  for (let i = 0; i < count; i++) {
    G.particles.push({
      z: kart.z + (G.rng() - 0.5) * 300,
      x: kart.x + (G.rng() - 0.5) * 0.5,
      y: 60 + G.rng() * 160,
      vx: (G.rng() - 0.5) * 0.9,
      vy: 140 + G.rng() * 260,
      vz: (G.rng() - 0.5) * 500,
      life: 0.55 + G.rng() * 0.4,
      maxLife: 0.95,
      color,
      size: 5 + G.rng() * 8,
      type: 'spark',
    });
  }
}

function spawnDriftParticles(kart) {
  const tierColors = ['#ffffff', '#5ee7ff', '#ffb03a', '#ff6fd8'];
  for (let i = 0; i < 2; i++) {
    G.particles.push({
      // Player sparks spawn beside/ahead of the kart so the camera sees them.
      z: kart.z + (kart.isPlayer ? 320 : -160) + (G.rng() - 0.5) * 260,
      x: kart.x - kart.drift.dir * 0.22 + (G.rng() - 0.5) * 0.2,
      y: 12 + G.rng() * 40,
      vx: -kart.drift.dir * (0.4 + G.rng() * 0.7),
      vy: 40 + G.rng() * 110,
      vz: -300 - G.rng() * 400,
      life: 0.4 + G.rng() * 0.35,
      maxLife: 0.75,
      color: G.rng() < 0.45 ? 'rgba(255,244,230,0.85)' : tierColors[kart.drift.tier],
      size: 6 + G.rng() * 11,
      type: 'smoke',
    });
  }
}

export function spawnConfetti(count = 130) {
  const colors = ['#ffb03a', '#ff4d6d', '#12b5a5', '#ffd23e', '#7b4dff', '#5ee7ff'];
  for (let i = 0; i < count; i++) {
    G.confetti.push({
      x: G.rng() * 1280,
      y: -30 - G.rng() * 320,
      vx: (G.rng() - 0.5) * 90,
      vy: 130 + G.rng() * 190,
      rot: G.rng() * Math.PI * 2,
      vr: (G.rng() - 0.5) * 9,
      w: 7 + G.rng() * 8,
      h: 4 + G.rng() * 6,
      color: colors[Math.floor(G.rng() * colors.length)],
    });
  }
}

// ---------------- per-tick update ----------------
export function updateRace(dt, playerInput) {
  G.time += dt;
  if (G.banner) {
    G.banner.t -= dt;
    if (G.banner.t <= 0) G.banner = null;
  }
  G.incomingT = Math.max(0, G.incomingT - dt);
  G.shake = Math.max(0, G.shake - dt * 1.6);
  updateParticles(dt);
  updateConfetti(dt);

  if (G.screen === 'countdown') {
    G.countdownT -= dt;
    const step = Math.ceil(G.countdownT);
    if (step !== G.countdownStep && step >= 0 && step <= 3) {
      G.countdownStep = step;
      sfx(() => audio.countBeep(step === 0));
    }
    if (G.countdownT <= 0) {
      G.screen = 'race';
      showBanner('GO!', G.track.def.name, 1.1);
      G.lapStartTime = 0;
    }
    return;
  }
  if (G.screen !== 'race') return;

  G.raceTime += dt;
  const trackLength = G.track.trackLength;
  const lapsTotal = G.track.def.laps || TOTAL_LAPS;

  for (const kart of G.karts) {
    let input;
    if (kart.isPlayer) {
      input = playerInput;
      if (playerInput.item) useItem(kart);
    } else {
      const decision = decideAi(G, kart, dt);
      input = decision.input;
      if (decision.useItem) useItem(kart);
    }
    if (kart.finished) input = { up: true, down: false, left: false, right: false, drift: false };

    const events = stepKart(G, kart, input, dt);
    if (kart.isPlayer) {
      for (const ev of events) {
        if (ev.startsWith('driftBoost')) { sfx(() => audio.driftBoost(kart.drift.tier || 1)); }
        if (ev === 'barrier') { sfx(() => audio.bump()); G.shake = Math.max(G.shake, 0.3); }
      }
    }
    if (kart.drift.active && kart.speed > MAX_SPEED * 0.3) spawnDriftParticles(kart);
    kart.padT = Math.max(0, kart.padT - dt);

    collectPickups(kart, dt);
    checkLap(kart, lapsTotal, trackLength);
  }

  updateProjectiles(dt);
  updateTraps(dt);
  kartCollisions(dt);
  updatePlaces();
  recordGhost(dt);

  // Parallax offsets follow the player's curve.
  const playerSeg = findSegment(G.track.segments, G.player.z);
  const speedPct = clamp(G.player.speed / MAX_SPEED, 0, 1.3);
  G.skyOffset += playerSeg.curve * speedPct * dt * 0.55;
  G.hillOffset += playerSeg.curve * speedPct * dt * 1.5;

  if (!G.silent) {
    audio.updateEngine(speedPct, G.player.drift.active, G.player.boostT > 0 || G.player.surgeT > 0);
  }

  // Player finished: celebrate briefly, then show results.
  if (G.player.finished) {
    G.finishTimer += dt;
    if (G.finishTimer > 1.6 && G.screen === 'race') finishRace();
  }
}

function collectPickups(kart, dt) {
  const seg = findSegment(G.track.segments, kart.z);
  // Item boxes
  if (!kart.item && kart.speed > MAX_SPEED * 0.12) {
    for (const box of seg.boxes) {
      if (!box.taken && Math.abs(box.x - kart.x) < 0.42) {
        box.taken = true;
        box.respawnT = 6;
        kart.item = rollItem(kart.place, G.rng);
        kart.itemTimer = (1.6 + G.rng() * 3) /
          (kart.personality.itemLove * G.difficulty.aiItems);
        spawnBurst(kart, '#ffd23e', 10);
        if (kart.isPlayer) sfx(() => audio.pickup());
        break;
      }
    }
  }
  // Boost pads (centre pads + shortcut shoulder lane)
  if (seg.pad && kart.padT === 0 && Math.abs(seg.pad.x - kart.x) < 0.48 && kart.speed > MAX_SPEED * 0.2) {
    applyBoost(kart, 1.05, 1.6);
    kart.padT = 1.2;
    spawnBurst(kart, '#5ee7ff', 10);
    if (kart.isPlayer) sfx(() => audio.boost());
  }
  // Coins (player economy; magnet widens the grab)
  if (kart.isPlayer) {
    const grab = kart.magnetT > 0 ? 1.6 : 0.42;
    for (const coin of seg.coins) {
      if (!coin.taken && Math.abs(coin.x - kart.x) < grab) {
        coin.taken = true;
        G.coinsEarned++;
        spawnBurst(kart, '#ffd23e', 4);
        sfx(() => audio.coin());
      }
    }
    if (kart.magnetT > 0) magnetPull(kart);
  }
  // Box respawns tick on the segments near the player (cheap + fair).
  for (const box of seg.boxes) {
    if (box.taken) {
      box.respawnT -= dt;
      if (box.respawnT <= 0) box.taken = false;
    }
  }
}

function magnetPull(kart) {
  const total = G.track.total;
  const startIdx = Math.floor(kart.z / SEG_LEN);
  for (let k = 1; k < 6; k++) {
    const seg = G.track.segments[((startIdx + k) % total + total) % total];
    for (const coin of seg.coins) {
      if (!coin.taken) {
        coin.taken = true;
        G.coinsEarned++;
      }
    }
  }
}

function checkLap(kart, lapsTotal, trackLength) {
  const lapNow = Math.floor(kart.z / trackLength) + 1;
  if (lapNow > kart.lap) {
    kart.lap = lapNow;
    if (kart.isPlayer && !kart.finished) {
      const lapTime = G.raceTime - G.lapStartTime;
      kart.lapTimes.push(lapTime);
      G.lastLapTime = lapTime;
      if (lapTime < G.bestLapSession) {
        G.splitDelta = G.bestLapSession === Infinity ? null : lapTime - G.bestLapSession;
        G.bestLapSession = lapTime;
        G.ghost.samples = G.ghost.recording;
      } else {
        G.splitDelta = lapTime - G.bestLapSession;
      }
      G.ghost.recording = [];
      G.lapStartTime = G.raceTime;
      sfx(() => audio.lap());
      if (lapNow === lapsTotal) showBanner('FINAL LAP!', `Last lap ${lapTime.toFixed(2)}s`, 2.2);
      else if (lapNow <= lapsTotal) showBanner(`LAP ${lapNow}/${lapsTotal}`, `Last lap ${lapTime.toFixed(2)}s`, 1.8);
    }
  }
  if (!kart.finished && kart.z >= lapsTotal * trackLength) {
    kart.finished = true;
    kart.finishTime = G.raceTime;
    if (kart.isPlayer) {
      showBanner('FINISH!', '', 2.6);
      spawnConfetti(150);
      sfx(() => audio.fanfare());
    }
  }
}

function updateProjectiles(dt) {
  for (const proj of G.projectiles) {
    proj.life -= dt;
    proj.z += MAX_SPEED * 1.28 * dt;
    if (proj.target && !proj.target.finished) {
      proj.x += clamp(proj.target.x - proj.x, -dt * 2.6, dt * 2.6);
      if (proj.target.isPlayer) G.incomingT = Math.max(G.incomingT, 0.4);
      if (proj.z >= proj.target.z - 140) {
        hitKart(proj.target, 'comet');
        proj.life = 0;
      }
    }
    if (G.rng() < 0.8) {
      G.particles.push({
        z: proj.z - 120, x: proj.x, y: 90, vx: 0, vy: 30, vz: -600,
        life: 0.35, maxLife: 0.35, color: '#ff9a5c', size: 8, type: 'spark',
      });
    }
  }
  G.projectiles = G.projectiles.filter((p) => p.life > 0);
}

function updateTraps(dt) {
  for (const trap of G.traps) {
    trap.age += dt;
    if (trap.age < 0.9) continue;
    for (const kart of G.karts) {
      if (Math.abs(kart.z - trap.z) < 170 && Math.abs(kart.x - trap.x) < 0.4 && kart.speed > MAX_SPEED * 0.15) {
        hitKart(kart, 'kelp');
        trap.age = 999; // consumed
        break;
      }
    }
  }
  G.traps = G.traps.filter((t) => t.age < 60);
}

function kartCollisions(dt) {
  for (let i = 0; i < G.karts.length; i++) {
    for (let j = i + 1; j < G.karts.length; j++) {
      const a = G.karts[i], b = G.karts[j];
      const dz = Math.abs(a.z - b.z);
      const dx = Math.abs(a.x - b.x);
      if (dz < 400 && dx < 0.46) {
        const push = (0.46 - dx) * 0.5 + 0.02;
        const dir = a.x <= b.x ? -1 : 1;
        a.x += dir * push * dt * 8;
        b.x -= dir * push * dt * 8;
        // Solar Surge knocks rivals spinning on contact.
        if (a.surgeT > 0 && b.surgeT <= 0) hitKart(b, 'surge');
        else if (b.surgeT > 0 && a.surgeT <= 0) hitKart(a, 'surge');
        else {
          const slower = a.speed < b.speed ? a : b;
          const faster = slower === a ? b : a;
          if (faster.speed - slower.speed > MAX_SPEED * 0.12) {
            faster.speed = slower.speed + MAX_SPEED * 0.06;
            if ((a.isPlayer || b.isPlayer) && G.player.bumpT === 0) {
              sfx(() => audio.bump());
              G.shake = Math.max(G.shake, 0.22);
              G.player.bumpT = 0.35;
            }
          }
        }
      }
    }
  }
}

function recordGhost(dt) {
  if (G.mode !== 'timetrial' || G.player.finished) return;
  G.ghost.recordT -= dt;
  if (G.ghost.recordT <= 0) {
    G.ghost.recordT = 0.1;
    const lapZ = G.player.z - (G.player.lap - 1) * G.track.trackLength;
    G.ghost.recording.push({ t: G.raceTime - G.lapStartTime, z: lapZ, x: G.player.x });
  }
}

export function ghostPosition() {
  if (G.mode !== 'timetrial' || !G.ghost.samples.length) return null;
  const lapTime = G.raceTime - G.lapStartTime;
  const samples = G.ghost.samples;
  let lo = 0, hi = samples.length - 1;
  if (lapTime <= samples[0].t) return samples[0];
  if (lapTime >= samples[hi].t) return samples[hi];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t < lapTime) lo = mid + 1;
    else hi = mid;
  }
  return samples[lo];
}

function updateParticles(dt) {
  for (const p of G.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.vy -= 520 * dt;
    if (p.y < 4) { p.y = 4; p.vy = 0; }
  }
  G.particles = G.particles.filter((p) => p.life > 0);
}

function updateConfetti(dt) {
  for (const c of G.confetti) {
    c.x += c.vx * dt + Math.sin(G.time * 3 + c.rot) * 24 * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    if (c.y > 760) { c.y = -20; c.x = G.rng() * 1280; }
  }
}

// ---------------- finish / rewards ----------------
const PLACE_COINS = [120, 90, 70, 55, 45, 35, 28, 22];

export function finishRace() {
  const lapsTotal = G.track.def.laps || TOTAL_LAPS;
  const finishZ = lapsTotal * G.track.trackLength;
  const rows = G.karts.map((kart) => {
    let time = kart.finishTime;
    if (time === null || time === undefined) {
      // Project unfinished rivals from remaining distance at current pace.
      const remaining = Math.max(0, finishZ - kart.z);
      const pace = Math.max(kart.speed, MAX_SPEED * 0.55);
      time = G.raceTime + remaining / pace;
    }
    return { kart, time, projected: !kart.finished };
  }).sort((a, b) => a.time - b.time);
  rows.forEach((row, i) => { row.place = i + 1; });

  const playerRow = rows.find((r) => r.kart.isPlayer);
  const placeCoins = G.mode === 'timetrial' ? 40 : (PLACE_COINS[playerRow.place - 1] || 20);
  const totalCoins = placeCoins + G.coinsEarned;

  G.slot.coins += totalCoins;
  G.slot.races++;
  if (playerRow.place === 1 && G.mode !== 'timetrial') G.slot.wins++;
  const trackId = G.track.def.id;
  if (G.bestLapSession !== Infinity) {
    const prev = G.slot.bestLaps[trackId];
    if (!prev || G.bestLapSession < prev) G.slot.bestLaps[trackId] = G.bestLapSession;
  }

  if (G.mode === 'cup' && G.cup) {
    rows.forEach((row) => {
      G.cup.points[row.kart.id] = (G.cup.points[row.kart.id] || 0) + (CUP_POINTS[row.place - 1] || 0);
      if (row.place === 1) G.cup.wins[row.kart.id] = (G.cup.wins[row.kart.id] || 0) + 1;
    });
  }

  G.results = {
    rows,
    playerPlace: playerRow.place,
    placeCoins,
    coinPickups: G.coinsEarned,
    totalCoins,
    bestLap: G.bestLapSession === Infinity ? null : G.bestLapSession,
    trackName: G.track.def.name,
  };
  G.screen = 'finish';
  G.hidePlayerKart = true; // podium overlay replaces the foreground kart
  spawnConfetti(playerRow.place <= 3 ? 170 : 60);
  sfx(() => audio.stopEngine());
}

export function advanceCup() {
  if (!G.cup) return 'title';
  G.cup.raceIndex++;
  if (G.cup.raceIndex >= TRACKS.length) {
    const standings = cupStandings();
    if (standings[0] && standings[0].id === G.player.id) G.slot.cupWins++;
    G.screen = 'podium';
    spawnConfetti(220);
    return 'podium';
  }
  startRace('cup', G.cup.raceIndex);
  return 'countdown';
}
