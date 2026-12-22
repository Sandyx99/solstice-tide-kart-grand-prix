// Pseudo-3D road renderer: project segments, paint ground/rumble/road/lanes,
// then draw sprites, pickups, hazards and karts back-to-front with clipping.

import {
  VIEW_W, VIEW_H, SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, PLAYER_Z, DRAW_DIST,
  FOG_DENSITY, exponentialFog, increase, clamp, mix,
} from './config.js';
import { drawSky, drawVignette } from './render-sky.js';
import { drawKart, drawItemBox, drawCoin, drawKelpPeel, drawCometConch } from './render-karts.js';
import { drawSprite, SPRITE_SIZE } from './render-sprites.js';
import { ghostPosition } from './race.js';

const KART_WORLD_W = 600;

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(VIEW_W / 2 + (p.screen.scale * p.camera.x * VIEW_W) / 2);
  p.screen.y = Math.round(VIEW_H / 2 - (p.screen.scale * p.camera.y * VIEW_H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * VIEW_W) / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

// A quad on the road surface between lateral offsets a..b (road half-widths).
function roadQuad(ctx, seg, a, b, color) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  polygon(
    ctx,
    p1.x + a * p1.w, p1.y,
    p1.x + b * p1.w, p1.y,
    p2.x + b * p2.w, p2.y,
    p2.x + a * p2.w, p2.y,
    color,
  );
}

export function renderRaceScene(ctx, G) {
  const palette = G.track.def.palette;
  const shakeX = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 22 : 0;
  const shakeY = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 14 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  drawSky(ctx, G, palette);

  const segments = G.track.segments;
  const total = G.track.total;
  const trackLength = G.track.trackLength;
  const cameraBack = G.settings && G.settings.camera === 'far' ? PLAYER_Z * 1.45 : PLAYER_Z;
  // Wrap camera position into [0, trackLength): kart z runs negative on the
  // grid and past 3 laps at the finish, segments live on the loop.
  const rawPosition = G.player.z - cameraBack;
  const position = ((rawPosition % trackLength) + trackLength) % trackLength;
  const baseSegment = segments[((Math.floor(position / SEG_LEN) % total) + total) % total];
  const basePercent = ((position % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
  const playerSegment = segments[((Math.floor(G.player.z / SEG_LEN) % total) + total) % total];
  const playerPercent = (((G.player.z % SEG_LEN) + SEG_LEN) % SEG_LEN) / SEG_LEN;
  const playerY = playerSegment.p1.world.y +
    (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;
  const maxY = VIEW_H;

  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  let clipY = maxY;

  const visible = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segments[(baseSegment.index + n) % total];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = exponentialFog(n, FOG_DENSITY);
    seg.clip = clipY;
    const camZ = position - (seg.looped ? trackLength : 0);
    project(seg.p1, G.player.x * ROAD_W - x, playerY + CAM_H, camZ);
    project(seg.p2, G.player.x * ROAD_W - x - dx, playerY + CAM_H, camZ);
    x += dx;
    dx += seg.curve;
    seg.p1.world.x = 0;
    seg.p2.world.x = 0;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= clipY) {
      seg.hidden = true;
      continue;
    }
    seg.hidden = false;
    visible.push(seg);
    renderSegment(ctx, G, seg, palette);
    clipY = seg.p1.screen.y;
  }

  // Entities grouped by segment for correct painter's order.
  const bySegment = new Map();
  const bucket = (z) => {
    const idx = ((Math.floor(z / SEG_LEN) % total) + total) % total;
    if (!bySegment.has(idx)) bySegment.set(idx, { karts: [], traps: [], projs: [], particles: [] });
    return bySegment.get(idx);
  };
  for (const kart of G.karts) {
    if (!kart.isPlayer) bucket(kart.z).karts.push(kart);
  }
  for (const trap of G.traps) bucket(trap.z).traps.push(trap);
  for (const proj of G.projectiles) bucket(proj.z).projs.push(proj);
  for (const p of G.particles) bucket(p.z).particles.push(p);

  for (let n = visible.length - 1; n >= 0; n--) {
    const seg = visible[n];
    renderSegmentEntities(ctx, G, seg, bySegment.get(seg.index));
  }

  // Time-trial ghost of your best lap.
  const ghost = ghostPosition();
  if (ghost) {
    const ghostZ = (G.player.lap - 1) * trackLength + ghost.z;
    if (ghostZ > G.player.z - 400 && ghostZ < G.player.z + DRAW_DIST * SEG_LEN) {
      const pos = screenPosFor(G, ghostZ, ghost.x, position, playerY);
      if (pos) {
        drawKart(ctx, pos.x, pos.y, pos.w, G.player, { alpha: 0.38, ghost: true, time: G.time });
      }
    }
  }

  renderPlayerKart(ctx, G);
  ctx.restore();
  drawVignette(ctx, G.shake);
  if (G.player.boostT > 0 || G.player.surgeT > 0) drawSpeedLines(ctx, G);
}

function renderSegment(ctx, G, seg, palette) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const fogT = 1 - seg.fog;
  const alt = seg.alt;
  const ground = mix(alt ? palette.groundA : palette.groundB, palette.fog, fogT);
  const road = mix(alt ? palette.roadA : palette.roadB, palette.fog, fogT);
  const rumble = mix(alt ? palette.rumbleA : palette.rumbleB, palette.fog, fogT);

  // Ground band
  ctx.fillStyle = ground;
  ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  // Rumble strips + road
  const r1 = p1.w * 0.14, r2 = p2.w * 0.14;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rumble);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, road);

  // Shortcut shoulder lane: teal strip with chevrons.
  if (seg.shortcut) {
    roadQuad(ctx, seg, 0.98, 1.86, mix('#0e7a72', palette.fog, fogT));
    if (seg.index % 3 === 0) {
      roadQuad(ctx, seg, 1.28, 1.58, mix('#5ee7ff', palette.fog, fogT));
    }
  }

  // Lane markings
  if (alt) {
    const lane = mix(palette.lane, palette.fog, fogT);
    roadQuad(ctx, seg, -0.36, -0.325, lane);
    roadQuad(ctx, seg, 0.325, 0.36, lane);
    roadQuad(ctx, seg, -0.018, 0.018, lane);
  }

  // Boost pad chevrons
  if (seg.pad) {
    const pulse = 0.75 + Math.sin(G.time * 8 + seg.index) * 0.25;
    const padColor = mix('#19c2e6', palette.fog, fogT * 0.7);
    roadQuad(ctx, seg, seg.pad.x - 0.42, seg.pad.x + 0.42, padColor);
    if (pulse > 0.6) roadQuad(ctx, seg, seg.pad.x - 0.26, seg.pad.x + 0.26, mix('#d9fbff', palette.fog, fogT));
  }

  // Checkered start/finish line
  const total = G.track.total;
  if (seg.index === 0 || seg.index === total - 1) {
    const cols = 10;
    for (let c = 0; c < cols; c++) {
      const a = -1 + (c / cols) * 2;
      const b = -1 + ((c + 1) / cols) * 2;
      const dark = (c + seg.index) % 2 === 0;
      roadQuad(ctx, seg, a, b, mix(dark ? '#1c1c26' : '#fff6e8', palette.fog, fogT));
    }
  }
}

// Screen position for a world (z, x) using its segment's projection.
function screenPosFor(G, z, xOff, cameraPos, playerY) {
  const total = G.track.total;
  const seg = G.track.segments[((Math.floor(z / SEG_LEN) % total) + total) % total];
  if (seg.hidden) return null;
  const percent = (((z % SEG_LEN) + SEG_LEN) % SEG_LEN) / SEG_LEN;
  const scale = seg.p1.screen.scale + (seg.p2.screen.scale - seg.p1.screen.scale) * percent;
  const sx = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * percent +
    scale * xOff * ROAD_W * VIEW_W / 2;
  const sy = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * percent;
  const w = KART_WORLD_W * scale * VIEW_W / 2;
  return { x: sx, y: sy, w, scale, clip: seg.clip };
}

function renderSegmentEntities(ctx, G, seg, bucketData) {
  const p1 = seg.p1.screen;
  const clip = seg.clip;
  const drawClipped = (fn) => {
    if (clip < VIEW_H) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW_W, clip);
      ctx.clip();
      fn();
      ctx.restore();
    } else fn();
  };

  // Roadside sprites
  for (const sprite of seg.sprites) {
    const size = SPRITE_SIZE[sprite.type];
    if (!size) continue;
    const scale = p1.scale;
    const destW = size.w * scale * VIEW_W / 2;
    if (destW < 3) continue;
    // Passing under a banner/gantry: skip once it would swallow the screen.
    if ((sprite.type === 'banner' || sprite.type === 'gantry') && destW > 1650) continue;
    if (sprite.type === 'grandstand' && destW > 1500) continue;
    const destX = p1.x + scale * sprite.offset * ROAD_W * VIEW_W / 2;
    drawClipped(() => drawSprite(ctx, sprite.type, destX, p1.y, destW, {
      time: G.time, hue: sprite.hue || 0, flip: sprite.flip,
    }));
  }

  // Coins and item boxes
  for (const coin of seg.coins) {
    if (coin.taken) continue;
    const scale = p1.scale;
    const destW = Math.min(104, 340 * scale * VIEW_W / 2);
    if (destW < 4) continue;
    const destX = p1.x + scale * coin.x * ROAD_W * VIEW_W / 2;
    drawClipped(() => drawCoin(ctx, destX, p1.y, destW, G.time, coin.phase));
  }
  for (const box of seg.boxes) {
    if (box.taken) continue;
    const scale = p1.scale;
    const destW = Math.min(138, 460 * scale * VIEW_W / 2);
    if (destW < 5) continue;
    const destX = p1.x + scale * box.x * ROAD_W * VIEW_W / 2;
    drawClipped(() => drawItemBox(ctx, destX, p1.y, destW, G.time, box.phase));
  }

  if (!bucketData) return;

  for (const trap of bucketData.traps) {
    const pos = screenPosFor(G, trap.z, trap.x);
    if (pos && pos.w > 6) drawClipped(() => drawKelpPeel(ctx, pos.x, pos.y, pos.w * 0.85, G.time));
  }
  for (const proj of bucketData.projs) {
    const pos = screenPosFor(G, proj.z, proj.x);
    if (pos && pos.w > 6) drawClipped(() => drawCometConch(ctx, pos.x, pos.y, pos.w * 0.62, G.time));
  }
  // Rival karts, farthest first within the segment
  const karts = [...bucketData.karts].sort((a, b) => b.z - a.z);
  for (const kart of karts) {
    const dz = kart.z - G.player.z;
    if (dz < -600 || dz > DRAW_DIST * SEG_LEN) continue;
    const pos = screenPosFor(G, kart.z, kart.x);
    if (!pos || pos.w < 8) continue;
    drawClipped(() => drawKart(ctx, pos.x, pos.y, pos.w, kart, {
      steer: kart.steer,
      driftDir: kart.drift.active ? kart.drift.dir : 0,
      boost: kart.boostT > 0 || kart.surgeT > 0,
      shield: kart.shield,
      surge: kart.surgeT > 0,
      spinAngle: kart.spinT > 0 ? kart.spinAngle : 0,
      name: dz > -200 && dz < 9000,
      time: G.time,
    }));
  }
  // Particles (drift smoke/sparks, bursts)
  for (const p of bucketData.particles) {
    const pos = screenPosFor(G, p.z, p.x);
    if (!pos) continue;
    const size = clamp(p.size * pos.scale * 900, 1.5, 42);
    const alpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha * (p.type === 'smoke' ? 0.55 : 0.95);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - p.y * pos.scale * 260, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderPlayerKart(ctx, G) {
  if (G.hidePlayerKart) return;
  const kart = G.player;
  const far = G.settings && G.settings.camera === 'far';
  const w = far ? 300 : 356;
  const speedPct = clamp(kart.speed / 12400, 0, 1.3);
  const bounce = Math.sin(G.time * (6 + speedPct * 16)) * (1.5 + kart.rumble * 5) * speedPct;
  const x = VIEW_W / 2 + kart.steer * -14 + (kart.drift.active ? kart.drift.dir * -22 : 0);
  const y = VIEW_H - 26 + bounce;
  drawKart(ctx, x, y, w, kart, {
    steer: kart.steer,
    driftDir: kart.drift.active ? kart.drift.dir : 0,
    boost: kart.boostT > 0 || kart.surgeT > 0,
    shield: kart.shield,
    surge: kart.surgeT > 0,
    spinAngle: kart.spinT > 0 ? kart.spinAngle : 0,
    time: G.time,
    player: true,
  });
}

function drawSpeedLines(ctx, G) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,246,232,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + G.time * 2;
    const r0 = 330 + ((i * 97 + G.time * 900) % 160);
    const x0 = VIEW_W / 2 + Math.cos(ang) * r0 * 1.5;
    const y0 = VIEW_H / 2 + Math.sin(ang) * r0 * 0.8;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + Math.cos(ang) * 70, y0 + Math.sin(ang) * 38);
    ctx.stroke();
  }
  ctx.restore();
}

export { increase };
