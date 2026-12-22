// AI rivals: racing lines, curve braking, drifting, obstacle avoidance,
// rubber-banding and personality-driven item use.

import { MAX_SPEED, clamp } from './config.js';
import { curveAhead } from './physics.js';

// Returns { input, useItem } for one AI kart this tick.
export function decideAi(G, kart, dt) {
  const p = kart.personality;
  const input = { up: true, down: false, left: false, right: false, drift: false };
  let useItem = false;
  if (kart.spinT > 0 || kart.finished) {
    input.up = kart.finished;
    return { input, useItem };
  }

  const difficulty = G.difficulty;
  const gap = kart.z - G.player.z; // positive = ahead of player

  // Rubber-banding keeps the pack honest but beatable: leaders ease off a
  // touch, trailers find a little extra pace. Never enough to feel rigged.
  let rubber = 1;
  if (gap > 2600) rubber = 1 - difficulty.rubber;
  else if (gap < -2600) rubber = 1 + difficulty.rubber;
  kart.aiPace = p.skill * difficulty.aiSpeed * rubber;

  // Racing line: apex toward the inside of the coming curve.
  const curve = curveAhead(G, kart.z, 16);
  const curveFar = curveAhead(G, kart.z, 30);
  let targetX = clamp(-curve * 0.13, -0.72, 0.72);
  targetX += Math.sin(G.raceTime * 0.7 + kart.phase) * p.wobble;
  targetX += kart.lineOffset * (1 - p.line * 0.6);

  // Avoid kelp peels and slower karts directly ahead.
  for (const trap of G.traps) {
    const dz = trap.z - kart.z;
    if (dz > 0 && dz < 1100 && Math.abs(trap.x - kart.x) < 0.55) {
      targetX = clamp(trap.x + (kart.x >= trap.x ? 0.85 : -0.85), -0.9, 0.9);
    }
  }
  for (const other of G.karts) {
    if (other === kart) continue;
    const dz = other.z - kart.z;
    if (dz > 0 && dz < 700 && Math.abs(other.x - kart.x) < 0.5) {
      if (p.aggression > 0.7 && Math.abs(other.x - kart.x) < 0.28) {
        targetX = other.x; // aggressive rivals lean on you
      } else {
        targetX = clamp(other.x + (kart.x >= other.x ? 0.8 : -0.8), -0.92, 0.92);
      }
    }
  }
  // Aim for item boxes when empty-handed and item-happy.
  if (!kart.item && p.itemLove > 0.5) {
    const boxX = nearestBoxX(G, kart);
    if (boxX !== null) targetX = boxX;
  }

  const err = targetX - kart.x;
  if (err < -0.06) input.left = true;
  else if (err > 0.06) input.right = true;

  // Brake (or lift) for sharp curves unless aggressive / drifting well.
  const sharpness = Math.max(Math.abs(curve), Math.abs(curveFar) * 0.85);
  const speedPct = kart.speed / MAX_SPEED;
  const comfort = 0.62 + kart.stats.handling * 0.3 + p.aggression * 0.12;
  if (sharpness > 4.4 && speedPct > comfort && !kart.drift.active) {
    input.up = false;
    if (speedPct > comfort + 0.16) input.down = true;
  }
  // Drift the big sweepers if the kart is set up for it.
  if (Math.abs(curve) > 3.4 && speedPct > 0.55 && kart.stats.drift > 0.65) {
    input.drift = true;
    input.left = curve < 0;
    input.right = curve > 0;
  }

  // Cap pace by personality: scale throttle by easing off near target speed.
  const targetSpeed = MAX_SPEED * kart.stats.speed * kart.aiPace *
    (kart.boostT > 0 || kart.surgeT > 0 ? 1.3 : 1);
  if (kart.speed > targetSpeed && kart.boostT <= 0 && kart.surgeT <= 0) {
    input.up = false;
    kart.speed = Math.max(targetSpeed, kart.speed - MAX_SPEED * 0.25 * dt);
  }

  // --- item use ---
  kart.itemTimer -= dt;
  if (kart.item && kart.itemTimer <= 0) {
    const ahead = nearestAhead(G, kart);
    const behind = nearestBehind(G, kart);
    switch (kart.item) {
      case 'shield': useItem = true; break;
      case 'magnet': useItem = true; break;
      case 'starfruit': useItem = Math.abs(curve) < 3; break;
      case 'surge': useItem = kart.place >= 4 || Math.abs(curve) < 2.5; break;
      case 'comet': useItem = !!ahead && ahead.dz < 5200; break;
      case 'kelp': useItem = (!!behind && behind.dz < 1600) || G.rng() < 0.3; break;
      default: useItem = true;
    }
    if (useItem) {
      kart.itemTimer = (2.2 + G.rng() * 3.5) / (p.itemLove * difficulty.aiItems);
    } else {
      kart.itemTimer = 0.35;
    }
  }

  return { input, useItem };
}

function nearestBoxX(G, kart) {
  const total = G.track.total;
  const startIdx = Math.floor(kart.z / 200);
  for (let k = 4; k < 60; k++) {
    const seg = G.track.segments[((startIdx + k) % total + total) % total];
    const live = seg.boxes.filter((b) => !b.taken);
    if (live.length) {
      live.sort((a, b) => Math.abs(a.x - kart.x) - Math.abs(b.x - kart.x));
      return live[0].x;
    }
  }
  return null;
}

function nearestAhead(G, kart) {
  let best = null;
  for (const other of G.karts) {
    if (other === kart) continue;
    const dz = other.z - kart.z;
    if (dz > 0 && (!best || dz < best.dz)) best = { kart: other, dz };
  }
  return best;
}

function nearestBehind(G, kart) {
  let best = null;
  for (const other of G.karts) {
    if (other === kart) continue;
    const dz = kart.z - other.z;
    if (dz > 0 && (!best || dz < best.dz)) best = { kart: other, dz };
  }
  return best;
}
