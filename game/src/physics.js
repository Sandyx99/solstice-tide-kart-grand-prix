// Kart movement: acceleration, steering, centrifugal push, drift with
// tiered mini-turbo, boost, off-road slowdown, barriers and spin-outs.

import { MAX_SPEED, CENTRIFUGAL, SEG_LEN, clamp } from './config.js';
import { findSegment } from './tracks.js';

export const DRIFT_TIERS = [0.65, 1.35, 2.1]; // seconds to reach tier 1/2/3

export function kartMaxSpeed(kart) {
  let max = MAX_SPEED * kart.stats.speed;
  if (kart.boostT > 0) max *= 1.32 + kart.boostPower * 0.12;
  if (kart.surgeT > 0) max *= 1.22;
  return max;
}

export function startSpin(kart, duration = 1.15) {
  if (kart.spinT > 0) return false; // spin exactly once per hit
  kart.spinT = duration;
  kart.drift.active = false;
  kart.drift.time = 0;
  return true;
}

export function applyBoost(kart, seconds, power = 1) {
  kart.boostT = Math.max(kart.boostT, seconds);
  kart.boostPower = Math.max(kart.boostPower, power);
}

// Advance one kart. `input` = {up,down,left,right,drift}.
// Returns events the race layer may want to sonify/celebrate.
export function stepKart(G, kart, input, dt) {
  const events = [];
  const seg = findSegment(G.track.segments, kart.z);
  const speedPct = clamp(Math.abs(kart.speed) / MAX_SPEED, 0, 1.4);
  const maxSpeed = kartMaxSpeed(kart);
  const steerDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  kart.steer = steerDir;

  kart.boostT = Math.max(0, kart.boostT - dt);
  if (kart.boostT === 0) kart.boostPower = 0;
  kart.surgeT = Math.max(0, kart.surgeT - dt);
  kart.magnetT = Math.max(0, kart.magnetT - dt);
  kart.bumpT = Math.max(0, kart.bumpT - dt);

  const onRoad = Math.abs(kart.x) <= 1 || (seg.shortcut && kart.x > 0.9 && kart.x < 1.85);
  kart.offroad = !onRoad && kart.speed > 0;

  if (kart.spinT > 0) {
    kart.spinT -= dt;
    kart.spinAngle += dt * 11;
    kart.speed = Math.max(0, kart.speed - MAX_SPEED * 1.5 * dt);
    if (kart.spinT <= 0) { kart.spinAngle = 0; events.push('spinEnd'); }
  } else {
    // --- longitudinal ---
    const accelRate = MAX_SPEED * (0.32 + kart.stats.accel * 0.30);
    if (input.up) {
      kart.speed += accelRate * dt * (kart.speed < 0 ? 2.2 : 1);
    } else if (input.down) {
      if (kart.speed > MAX_SPEED * 0.04) kart.speed -= MAX_SPEED * 0.85 * dt;
      else kart.speed -= MAX_SPEED * 0.22 * dt; // gentle reverse
    } else {
      kart.speed -= MAX_SPEED * 0.16 * dt; // engine braking / coast
      if (kart.speed < 0) kart.speed = Math.min(0, kart.speed + MAX_SPEED * 0.3 * dt);
    }
    if (kart.boostT > 0 || kart.surgeT > 0) {
      kart.speed += MAX_SPEED * 0.85 * dt; // boost shoves you to the raised cap
    }
    // Off-road (sand / grass / dock edge) drags hard unless tires are great.
    if (!onRoad && kart.speed > 0) {
      const cap = MAX_SPEED * (0.30 + kart.stats.handling * 0.14);
      if (kart.speed > cap) kart.speed = Math.max(cap, kart.speed - MAX_SPEED * 0.9 * dt);
      kart.rumble = Math.min(1, kart.rumble + dt * 6);
    } else {
      kart.rumble = Math.max(0, kart.rumble - dt * 5);
    }
    kart.speed = clamp(kart.speed, -MAX_SPEED * 0.16, maxSpeed);

    // --- drift state machine ---
    const wantDrift = input.drift && steerDir !== 0 && kart.speed > MAX_SPEED * 0.34 && onRoad;
    if (wantDrift && !kart.drift.active) {
      kart.drift.active = true;
      kart.drift.dir = steerDir;
      kart.drift.time = 0;
      kart.drift.tier = 0;
      events.push('driftStart');
    }
    if (kart.drift.active) {
      if (!input.drift || kart.speed < MAX_SPEED * 0.22) {
        // Release: cash in the mini-turbo.
        if (kart.drift.tier > 0) {
          const turbo = 0.85 + kart.stats.drift * 0.35;
          applyBoost(kart, (0.55 + kart.drift.tier * 0.45) * turbo, kart.drift.tier);
          events.push(`driftBoost${kart.drift.tier}`);
        }
        kart.drift.active = false;
        kart.drift.time = 0;
        kart.drift.tier = 0;
      } else {
        kart.drift.time += dt * (0.8 + kart.stats.drift * 0.45);
        const tier = DRIFT_TIERS.filter((t) => kart.drift.time >= t).length;
        if (tier > kart.drift.tier) { kart.drift.tier = tier; events.push(`driftTier${tier}`); }
        kart.speed -= MAX_SPEED * 0.045 * dt; // scrubbing speed sideways
      }
    }

    // --- lateral ---
    const grip = 0.75 + kart.stats.handling * 0.55;
    let dx = dt * 2.05 * grip * clamp(speedPct, 0, 1);
    if (kart.drift.active) {
      // Drifting: kart slides toward drift direction; steering trims the arc.
      const trim = steerDir === kart.drift.dir ? 1.25 : 0.45;
      kart.x += kart.drift.dir * dx * 1.05 * trim;
    } else {
      kart.x += steerDir * dx;
    }
    // Centrifugal push flings you wide in curves.
    kart.x -= dx * speedPct * seg.curve * CENTRIFUGAL * (kart.drift.active ? 0.55 : 1);

    // Barrier bump at the edge of the world.
    if (kart.x < -2.35 || kart.x > 2.35) {
      kart.x = clamp(kart.x, -2.35, 2.35);
      if (kart.speed > MAX_SPEED * 0.3 && kart.bumpT === 0) {
        kart.speed *= 0.72;
        kart.bumpT = 0.4;
        events.push('barrier');
      }
    }
  }

  kart.z += kart.speed * dt;
  kart.wheelSpin += kart.speed * dt * 0.004;
  return events;
}

// Segment-space helpers shared by AI, items and collisions.
export function segmentIndexAt(G, z) {
  const total = G.track.total;
  const idx = Math.floor(z / SEG_LEN) % total;
  return (idx + total) % total;
}

export function curveAhead(G, z, segmentsAhead = 14) {
  const seg = G.track.segments[(segmentIndexAt(G, z) + segmentsAhead) % G.track.total];
  return seg.curve;
}
