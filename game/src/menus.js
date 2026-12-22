// All menu screens. Buttons register {x,y,w,h,action} rects each frame;
// main.js interprets clicks. Action strings keep menus decoupled from flow.

import {
  VIEW_W, VIEW_H, PAINTS, UPGRADES, upgradeCost, DIFFICULTIES,
  fmtTime, ordinal, rr, clamp,
} from './config.js';
import { TRACKS } from './tracks.js';
import { PLAYER_RACERS, RIVALS, statRows } from './racers.js';
import { ITEMS } from './items.js';
import { slotSummary } from './save.js';
import { G, cupStandings } from './race.js';
import { drawSky } from './render-sky.js';
import { drawKart } from './render-karts.js';
import { drawSprite } from './render-sprites.js';
import { drawConfetti } from './render-hud.js';
import { mouse } from './input.js';

export const buttons = [];
const TAU = Math.PI * 2;

export function resetButtons() {
  buttons.length = 0;
}

export function button(ctx, x, y, w, h, label, action, opts = {}) {
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  buttons.push({ x, y, w, h, action });
  ctx.save();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (opts.primary) {
    grad.addColorStop(0, hover ? '#ffc65c' : '#ffb03a');
    grad.addColorStop(1, hover ? '#ff8a3a' : '#f97316');
  } else if (opts.danger) {
    grad.addColorStop(0, hover ? '#ff7a6a' : '#e6534a');
    grad.addColorStop(1, '#c23a30');
  } else {
    grad.addColorStop(0, hover ? 'rgba(90,60,140,0.95)' : 'rgba(58,38,96,0.92)');
    grad.addColorStop(1, hover ? 'rgba(64,40,110,0.95)' : 'rgba(40,24,72,0.92)');
  }
  ctx.fillStyle = grad;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = hover ? '#fff3b0' : 'rgba(255,233,176,0.5)';
  ctx.lineWidth = hover ? 3 : 1.8;
  ctx.stroke();
  ctx.fillStyle = opts.primary ? '#3a1a05' : '#fff6e8';
  ctx.font = `900 ${opts.fontSize || 24}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (opts.sub) {
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillStyle = opts.primary ? 'rgba(58,26,5,0.75)' : 'rgba(255,233,176,0.85)';
    ctx.fillText(opts.sub, x + w / 2, y + h - 16);
  }
  ctx.restore();
  return hover;
}

function menuBackdrop(ctx, trackIndex = 0) {
  drawSky(ctx, G, TRACKS[trackIndex].palette);
  // Warm ground + road trapezoid sweeping to the horizon
  const ground = ctx.createLinearGradient(0, VIEW_H / 2, 0, VIEW_H);
  ground.addColorStop(0, TRACKS[trackIndex].palette.groundA);
  ground.addColorStop(1, '#8a4a2a');
  ctx.fillStyle = ground;
  ctx.fillRect(0, VIEW_H / 2, VIEW_W, VIEW_H / 2);
  ctx.fillStyle = TRACKS[trackIndex].palette.roadA;
  ctx.beginPath();
  ctx.moveTo(VIEW_W * 0.44, VIEW_H / 2);
  ctx.lineTo(VIEW_W * 0.56, VIEW_H / 2);
  ctx.lineTo(VIEW_W * 0.94, VIEW_H);
  ctx.lineTo(VIEW_W * 0.06, VIEW_H);
  ctx.closePath();
  ctx.fill();
  // Rumble edges + centre dashes
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const t0 = i / 7, t1 = (i + 0.55) / 7;
      const y0 = VIEW_H / 2 + Math.pow(t0, 1.7) * VIEW_H / 2;
      const y1 = VIEW_H / 2 + Math.pow(t1, 1.7) * VIEW_H / 2;
      const xEdge = (t) => VIEW_W / 2 + dir * (VIEW_W * 0.06 + Math.pow(t, 1.7) * VIEW_W * 0.38);
      ctx.fillStyle = i % 2 ? '#e63b2e' : '#fff6e8';
      ctx.beginPath();
      ctx.moveTo(xEdge(t0), y0);
      ctx.lineTo(xEdge(t0) + dir * (6 + t0 * 30), y0);
      ctx.lineTo(xEdge(t1) + dir * (6 + t1 * 30), y1);
      ctx.lineTo(xEdge(t1), y1);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255,233,176,0.9)';
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const y = VIEW_H / 2 + Math.pow(t, 1.7) * VIEW_H / 2;
    const wDash = 3 + t * 16;
    ctx.fillRect(VIEW_W / 2 - wDash / 2, y, wDash, 4 + t * 30);
  }
  drawSprite(ctx, 'palm', 110, VIEW_H - 30, 230, { time: G.time });
  drawSprite(ctx, 'palm', VIEW_W - 120, VIEW_H - 24, 260, { time: G.time, flip: true });
  drawSprite(ctx, 'lighthouse', VIEW_W - 250, VIEW_H / 2 + 66, 92, { time: G.time });
}

function screenTitle(ctx, text, sub) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(40,14,60,0.85)';
  ctx.strokeText(text, VIEW_W / 2, 74);
  const grad = ctx.createLinearGradient(0, 40, 0, 110);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.6, '#ffb03a');
  grad.addColorStop(1, '#ff6a4a');
  ctx.fillStyle = grad;
  ctx.fillText(text, VIEW_W / 2, 74);
  if (sub) {
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillStyle = '#fff6e8';
    ctx.lineWidth = 5;
    ctx.strokeText(sub, VIEW_W / 2, 118);
    ctx.fillText(sub, VIEW_W / 2, 118);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(24,12,42,${alpha})`;
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,176,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// ---------------- title ----------------
export function drawTitle(ctx) {
  menuBackdrop(ctx, 0);
  // Hero karts racing toward the viewer on the menu road
  const bob = Math.sin(G.time * 7) * 4;
  const hero = { ...PLAYER_RACERS[0], place: 1, wheelSpin: G.time * 9 };
  const rivalA = { ...RIVALS[0], place: 2, wheelSpin: G.time * 9 };
  const rivalB = { ...RIVALS[1], place: 3, wheelSpin: G.time * 9 };
  drawKart(ctx, VIEW_W / 2 - 300, VIEW_H - 120 + bob, 240, rivalA, { time: G.time, boost: true });
  drawKart(ctx, VIEW_W / 2 + 300, VIEW_H - 108 - bob, 252, rivalB, { time: G.time, shield: true });
  drawKart(ctx, VIEW_W / 2, VIEW_H - 66 + bob * 0.6, 330, hero, { time: G.time, boost: true, surge: false });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(40,14,60,0.9)';
  ctx.strokeText('SOLSTICE TIDE', VIEW_W / 2, 108);
  const grad = ctx.createLinearGradient(0, 56, 0, 160);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.5, '#ffb03a');
  grad.addColorStop(1, '#ff4d6d');
  ctx.fillStyle = grad;
  ctx.fillText('SOLSTICE TIDE', VIEW_W / 2, 108);
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.lineWidth = 11;
  ctx.strokeText('GRAND PRIX', VIEW_W / 2, 182);
  ctx.fillStyle = '#5ee7ff';
  ctx.fillText('GRAND PRIX', VIEW_W / 2, 182);
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = '#fff6e8';
  ctx.lineWidth = 5;
  const tag = '3 golden-hour tracks · 8 racers · drift boost · item chaos';
  ctx.strokeText(tag, VIEW_W / 2, 228);
  ctx.fillText(tag, VIEW_W / 2, 228);
  ctx.restore();

  const bx = VIEW_W / 2 - 190;
  button(ctx, bx, 268, 380, 66, '▶  RACE', 'goto:mode', { primary: true, fontSize: 32 });
  button(ctx, bx, 348, 182, 54, '🔧 GARAGE', 'goto:garage', { fontSize: 21 });
  button(ctx, bx + 198, 348, 182, 54, '💾 SAVE SLOT', 'goto:slots', { fontSize: 21 });
  button(ctx, bx, 414, 182, 54, '❓ HOW TO PLAY', 'goto:howto', { fontSize: 19 });
  button(ctx, bx + 198, 414, 182, 54, '⚙ SETTINGS', 'goto:settings', { fontSize: 21 });
  panel(ctx, VIEW_W / 2 - 300, 480, 600, 34, 0.78);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,246,232,0.95)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`Slot ${G.slotIndex + 1} · ${slotSummary(G.slot)}`, VIEW_W / 2, 498);
  ctx.restore();
}

// ---------------- save slots ----------------
export function drawSlots(ctx, slots) {
  menuBackdrop(ctx, 1);
  screenTitle(ctx, 'SAVE SLOTS', 'Coins, upgrades, paint and best laps live here');
  slots.forEach((slot, i) => {
    const x = VIEW_W / 2 - 430 + i * 300;
    const active = i === G.slotIndex;
    panel(ctx, x, 190, 270, 300, active ? 0.85 : 0.66);
    if (active) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3.5;
      rr(ctx, x, 190, 270, 300, 18);
      ctx.stroke();
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText(`SLOT ${i + 1}`, x + 135, 232);
    const racer = PLAYER_RACERS.find((r) => r.id === slot.racerId) || PLAYER_RACERS[0];
    const paint = PAINTS[slot.paint % PAINTS.length];
    drawKart(ctx, x + 135, 392, 168, { ...racer, body: paint.body, accent: paint.accent, place: 1, wheelSpin: 0 }, { time: G.time });
    ctx.fillStyle = '#fff6e8';
    ctx.font = '700 16px system-ui, sans-serif';
    const lines = slot.used
      ? [`☀ ${slot.coins} coins`, `${slot.wins} wins · ${slot.cupWins} cups`, `${slot.races} races`]
      : ['Empty slot', 'Start a new career', '120 coins to begin'];
    lines.forEach((line, li) => ctx.fillText(line, x + 135, 424 + li * 22));
    ctx.restore();
    button(ctx, x + 35, 512, 200, 52, active ? '✓ ACTIVE' : 'USE SLOT', `slot:${i}`, { primary: active, fontSize: 21 });
  });
  button(ctx, VIEW_W / 2 - 130, 612, 260, 56, '← BACK', 'goto:title');
}

// ---------------- mode select ----------------
export function drawModeSelect(ctx) {
  menuBackdrop(ctx, 0);
  screenTitle(ctx, 'CHOOSE YOUR RACE', `Difficulty: ${G.difficulty.label} · Slot ${G.slotIndex + 1}`);
  const cards = [
    { mode: 'cup', icon: '🏆', title: 'GRAND CUP', sub: 'All 3 tracks · points 15→1 · trophy podium' },
    { mode: 'single', icon: '🏁', title: 'SINGLE RACE', sub: 'Pick a track · 8 racers · 3 laps' },
    { mode: 'timetrial', icon: '⏱', title: 'TIME TRIAL', sub: 'Solo vs your best-lap ghost' },
  ];
  cards.forEach((card, i) => {
    const x = VIEW_W / 2 - 500 + i * 350;
    panel(ctx, x, 196, 320, 330, 0.74);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '84px system-ui, sans-serif';
    ctx.fillText(card.icon, x + 160, 292);
    ctx.fillStyle = '#ffd23e';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText(card.title, x + 160, 368);
    ctx.fillStyle = '#fff6e8';
    ctx.font = '700 17px system-ui, sans-serif';
    wrapText(ctx, card.sub, x + 160, 404, 280, 23);
    ctx.restore();
    button(ctx, x + 45, 456, 230, 56, 'SELECT', `mode:${card.mode}`, { primary: i === 0, fontSize: 24 });
  });
  button(ctx, VIEW_W / 2 - 290, 572, 270, 56, '🔧 GARAGE', 'goto:garage');
  button(ctx, VIEW_W / 2 + 20, 572, 270, 56, '← BACK', 'goto:title');
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, cx, yy);
}

// ---------------- track select ----------------
export function drawTrackSelect(ctx) {
  menuBackdrop(ctx, G.trackIndex);
  screenTitle(ctx, 'PICK A TRACK', G.mode === 'timetrial' ? 'Time Trial — beat your ghost' : 'Single Race — 3 laps, 8 racers');
  TRACKS.forEach((track, i) => {
    const x = VIEW_W / 2 - 520 + i * 360;
    const selected = i === G.trackIndex;
    panel(ctx, x, 186, 330, 372, selected ? 0.88 : 0.7);
    if (selected) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3.5;
      rr(ctx, x, 186, 330, 372, 18);
      ctx.stroke();
    }
    // Sunset thumbnail strip in the track palette
    const p = track.palette;
    const grad = ctx.createLinearGradient(0, 206, 0, 330);
    grad.addColorStop(0, p.skyTop);
    grad.addColorStop(0.55, p.skyMid);
    grad.addColorStop(1, p.skyLow);
    ctx.fillStyle = grad;
    rr(ctx, x + 18, 206, 294, 124, 12);
    ctx.fill();
    ctx.fillStyle = p.sun;
    ctx.beginPath();
    ctx.arc(x + 165, 306, 30, 0, TAU);
    ctx.fill();
    ctx.fillStyle = p.sea;
    ctx.fillRect(x + 18, 306, 294, 24);
    ctx.fillStyle = p.groundA;
    ctx.beginPath();
    ctx.moveTo(x + 18, 330);
    ctx.lineTo(x + 130, 306);
    ctx.lineTo(x + 200, 306);
    ctx.lineTo(x + 312, 330);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.roadA;
    ctx.beginPath();
    ctx.moveTo(x + 148, 330);
    ctx.lineTo(x + 158, 306);
    ctx.lineTo(x + 172, 306);
    ctx.lineTo(x + 182, 330);
    ctx.closePath();
    ctx.fill();
    drawSprite(ctx, p.landmark === 'mesa' ? 'cactus' : 'palm', x + 56, 330, 52, { time: G.time });
    drawSprite(ctx, p.landmark === 'crane' ? 'lantern' : 'flag', x + 278, 330, 40, { time: G.time, hue: 0.3 });

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = '900 31px system-ui, sans-serif';
    ctx.fillText(track.name.toUpperCase(), x + 165, 372);
    ctx.fillStyle = '#fff6e8';
    ctx.font = '700 16px system-ui, sans-serif';
    wrapText(ctx, track.tagline, x + 165, 402, 292, 21);
    const best = G.slot.bestLaps[track.id];
    ctx.fillStyle = '#5ee7ff';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(best ? `Best lap ${fmtTime(best)}` : 'No best lap yet', x + 165, 456);
    ctx.fillStyle = 'rgba(255,233,176,0.9)';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('Boost-pad shortcut on the shoulder!', x + 165, 482);
    ctx.restore();
    button(ctx, x + 55, 500, 220, 48, selected ? '✓ SELECTED' : 'SELECT', `track:${i}`, { primary: selected, fontSize: 21 });
  });
  button(ctx, VIEW_W / 2 - 300, 596, 280, 58, '← BACK', 'goto:mode');
  button(ctx, VIEW_W / 2 + 20, 596, 280, 58, 'CHOOSE RACER →', 'goto:racer', { primary: true });
}

// ---------------- racer select ----------------
export function drawRacerSelect(ctx) {
  menuBackdrop(ctx, G.trackIndex);
  const modeLabel = G.mode === 'cup' ? 'Grand Cup — all 3 tracks' : `${TRACKS[G.trackIndex].name}`;
  screenTitle(ctx, 'CHOOSE YOUR RACER', modeLabel);
  PLAYER_RACERS.forEach((racer, i) => {
    const x = 56 + i * 300;
    const selected = racer.id === G.slot.racerId;
    panel(ctx, x, 170, 278, 404, selected ? 0.9 : 0.7);
    if (selected) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3.5;
      rr(ctx, x, 170, 278, 404, 18);
      ctx.stroke();
    }
    const paint = PAINTS[G.slot.paint % PAINTS.length];
    drawKart(ctx, x + 139, 348, 196, {
      ...racer, body: selected ? paint.body : racer.body,
      accent: selected ? paint.accent : racer.accent, place: i + 1, wheelSpin: G.time * 4,
    }, { time: G.time, boost: selected });
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = '900 27px system-ui, sans-serif';
    ctx.fillText(racer.name, x + 139, 386);
    ctx.fillStyle = '#5ee7ff';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(racer.title, x + 139, 410);
    ctx.restore();
    // Stat bars
    statRows(racer).forEach(([label, value], si) => {
      const y = 438 + si * 30;
      ctx.save();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff6e8';
      ctx.font = '800 14px system-ui, sans-serif';
      ctx.fillText(label, x + 22, y);
      ctx.fillStyle = 'rgba(255,246,232,0.2)';
      rr(ctx, x + 112, y - 7, 140, 13, 6);
      ctx.fill();
      const grad = ctx.createLinearGradient(x + 112, 0, x + 252, 0);
      grad.addColorStop(0, '#12b5a5');
      grad.addColorStop(0.6, '#ffd23e');
      grad.addColorStop(1, '#ff6a4a');
      ctx.fillStyle = grad;
      rr(ctx, x + 112, y - 7, 140 * clamp(value, 0, 1), 13, 6);
      ctx.fill();
      ctx.restore();
    });
    button(ctx, x + 39, 578, 200, 0.1, '', `racer:${racer.id}`); // invisible hit area replaced below
    buttons.pop();
    buttons.push({ x, y: 170, w: 278, h: 404, action: `racer:${racer.id}` });
  });
  button(ctx, VIEW_W / 2 - 310, 614, 280, 58, '← BACK', G.mode === 'cup' ? 'goto:mode' : 'goto:track');
  button(ctx, VIEW_W / 2 + 30, 614, 280, 58, '🏁 START RACE', 'start', { primary: true, fontSize: 27 });
}

// ---------------- garage ----------------
export function drawGarage(ctx) {
  menuBackdrop(ctx, 2);
  screenTitle(ctx, 'GARAGE', `☀ ${G.slot.coins} coins · upgrades apply to every race`);
  const racer = PLAYER_RACERS.find((r) => r.id === G.slot.racerId) || PLAYER_RACERS[0];
  const paint = PAINTS[G.slot.paint % PAINTS.length];
  panel(ctx, 70, 170, 430, 470, 0.78);
  drawKart(ctx, 285, 452, 330, { ...racer, body: paint.body, accent: paint.accent, place: 1, wheelSpin: G.time * 5 }, { time: G.time, boost: true });
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText(racer.name, 285, 216);
  ctx.fillStyle = '#fff6e8';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(`Paint: ${paint.name}`, 285, 492);
  ctx.restore();
  // Paint swatches
  PAINTS.forEach((p, i) => {
    const x = 105 + (i % 5) * 76;
    const y = 528 + Math.floor(i / 5) * 58;
    const selected = i === G.slot.paint;
    ctx.fillStyle = p.body;
    rr(ctx, x, y, 62, 44, 10);
    ctx.fill();
    ctx.fillStyle = p.accent;
    ctx.fillRect(x + 8, y + 30, 46, 7);
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,246,232,0.5)';
    ctx.lineWidth = selected ? 4 : 1.6;
    rr(ctx, x, y, 62, 44, 10);
    ctx.stroke();
    buttons.push({ x, y, w: 62, h: 44, action: `paint:${i}` });
  });

  // Upgrade rows
  panel(ctx, 540, 170, 670, 470, 0.78);
  UPGRADES.forEach((def, i) => {
    const y = 206 + i * 132;
    const level = G.slot.upgrades[def.id];
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd23e';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(`${def.icon} ${def.name}`, 576, y + 22);
    ctx.fillStyle = '#fff6e8';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(def.blurb, 576, y + 54);
    // Level pips
    for (let p = 0; p < def.max; p++) {
      ctx.fillStyle = p < level ? '#ffd23e' : 'rgba(255,246,232,0.22)';
      rr(ctx, 576 + p * 44, y + 74, 36, 16, 6);
      ctx.fill();
    }
    ctx.restore();
    if (level >= def.max) {
      button(ctx, 980, y + 18, 196, 64, 'MAX ✓', 'noop', { fontSize: 24 });
    } else {
      const cost = upgradeCost(def, level);
      const afford = G.slot.coins >= cost;
      button(ctx, 980, y + 18, 196, 64, `UPGRADE ☀${cost}`, `upgrade:${def.id}`, {
        primary: afford, fontSize: 21,
      });
    }
  });
  if (G.message) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5ee7ff';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(G.message, 875, 612);
    ctx.restore();
  }
  button(ctx, VIEW_W / 2 - 140, 656, 280, 52, '← BACK', 'goto:title');
}

// ---------------- how to play ----------------
export function drawHowTo(ctx) {
  menuBackdrop(ctx, 1);
  screenTitle(ctx, 'HOW TO PLAY', 'Drift the sweepers, grab the boxes, mind the kelp');
  panel(ctx, 90, 166, 520, 486, 0.8);
  const controls = [
    ['↑ / W', 'Accelerate'],
    ['↓ / S', 'Brake · reverse'],
    ['← → / A D', 'Steer'],
    ['SHIFT / SPACE', 'Hold + steer to DRIFT'],
    ['', 'Release drift = mini-turbo!'],
    ['E / ENTER', 'Use item'],
    ['ESC / P', 'Pause'],
    ['M', 'Mute'],
  ];
  ctx.save();
  controls.forEach(([key, desc], i) => {
    const y = 214 + i * 52;
    if (key) {
      ctx.fillStyle = '#ffb03a';
      rr(ctx, 126, y - 20, 168, 40, 9);
      ctx.fill();
      ctx.fillStyle = '#3a1a05';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(key, 210, y + 1);
    }
    ctx.fillStyle = '#fff6e8';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(desc, 318, y + 1);
  });
  ctx.restore();

  panel(ctx, 650, 166, 540, 486, 0.8);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('ITEM BOXES', 686, 206);
  Object.values(ITEMS).forEach((item, i) => {
    const y = 252 + i * 58;
    ctx.fillStyle = item.color;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText(item.icon, 686, y);
    ctx.fillStyle = '#fff6e8';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(item.name, 738, y - 10);
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,246,232,0.85)';
    ctx.fillText(item.blurb, 738, y + 14);
  });
  ctx.fillStyle = '#5ee7ff';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('Trailing racers get stronger items. Leaders get shields & kelp.', 686, 616);
  ctx.restore();
  button(ctx, VIEW_W / 2 - 140, 666, 280, 48, '← BACK', 'goto:title');
}

// ---------------- settings ----------------
export function drawSettings(ctx) {
  menuBackdrop(ctx, 2);
  screenTitle(ctx, 'SETTINGS', 'Saved automatically');
  panel(ctx, VIEW_W / 2 - 360, 176, 720, 440, 0.8);
  const s = G.settings;
  const rows = [
    ['Music', s.music ? 'ON ♪' : 'OFF', 'setting:music'],
    ['Sound effects', s.sfx ? 'ON' : 'OFF', 'setting:sfx'],
    ['Volume', `${Math.round(s.volume * 100)}%`, 'setting:volume'],
    ['Difficulty', G.difficulty.label, 'setting:difficulty'],
    ['Camera', s.camera === 'far' ? 'FAR' : 'NEAR', 'setting:camera'],
    ['Sky', s.dusk ? 'DEEP DUSK' : 'GOLDEN HOUR', 'setting:dusk'],
  ];
  rows.forEach(([label, value, action], i) => {
    const y = 212 + i * 66;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff6e8';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(label, VIEW_W / 2 - 310, y + 24);
    ctx.restore();
    button(ctx, VIEW_W / 2 + 60, y, 250, 50, value, action, { fontSize: 21 });
  });
  button(ctx, VIEW_W / 2 - 140, 640, 280, 54, '← BACK', 'goto:title');
}

// ---------------- pause ----------------
export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(16,8,32,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  screenTitle(ctx, 'PAUSED', `${G.track.def.name} · Lap ${Math.min(G.player.lap, 3)}/3 · ${ordinal(G.player.place)}`);
  const bx = VIEW_W / 2 - 190;
  button(ctx, bx, 220, 380, 62, '▶ RESUME', 'resume', { primary: true, fontSize: 28 });
  button(ctx, bx, 298, 380, 56, '↻ RESTART RACE', 'restart');
  button(ctx, bx, 368, 182, 54, '⚙ SETTINGS', 'goto:settings', { fontSize: 20 });
  button(ctx, bx + 198, 368, 182, 54, '🏠 QUIT', 'goto:title', { fontSize: 20 });
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,246,232,0.85)';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('↑ accelerate · ←→ steer · SHIFT drift · E item · ESC resume', VIEW_W / 2, 478);
  ctx.restore();
}

// ---------------- finish ----------------
export function drawFinish(ctx) {
  const results = G.results;
  if (!results) return;
  drawConfetti(ctx, G);
  const place = results.playerPlace;
  const headline = G.mode === 'timetrial'
    ? 'TIME TRIAL COMPLETE!'
    : place === 1 ? 'YOU WIN!' : place <= 3 ? `PODIUM — ${ordinal(place)}!` : `FINISHED ${ordinal(place)}`;
  screenTitle(ctx, headline, `${results.trackName} · best lap ${results.bestLap ? fmtTime(results.bestLap) : '--'}`);

  // Podium of the top 3 (or player alone in time trial)
  const top = results.rows.slice(0, 3);
  const podiumX = [700, 514, 890];
  const podiumH = [118, 82, 58];
  const order = [0, 1, 2];
  for (const idx of order) {
    const row = top[idx];
    if (!row) continue;
    const x = podiumX[idx];
    const baseY = 470;
    const hgt = podiumH[idx];
    ctx.fillStyle = idx === 0 ? '#ffb03a' : idx === 1 ? '#c8ccd8' : '#c98a5a';
    rr(ctx, x - 82, baseY - hgt, 164, hgt, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,14,60,0.85)';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(idx + 1), x, baseY - hgt / 2 + 2);
    drawKart(ctx, x, baseY - hgt + 6, idx === 0 ? 196 : 168, row.kart, {
      time: G.time, boost: idx === 0,
    });
    ctx.fillStyle = row.kart.isPlayer ? '#ffd23e' : '#fff6e8';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText(row.kart.name, x, baseY - hgt - (idx === 0 ? 168 : 146));
  }
  if (place === 1 || G.mode === 'timetrial') drawTrophy(ctx, 330, 82, 92);

  // Results table
  const tx = 64, ty = 176, tw = 372;
  panel(ctx, tx, ty, tw, results.rows.length * 38 + 58, 0.82);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('RESULTS', tx + 22, ty + 30);
  results.rows.forEach((row, i) => {
    const y = ty + 66 + i * 38;
    if (row.kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,62,0.3)';
      rr(ctx, tx + 10, y - 16, tw - 20, 32, 8);
      ctx.fill();
    }
    ctx.fillStyle = row.kart.body;
    ctx.beginPath();
    ctx.arc(tx + 32, y, 10, 0, TAU);
    ctx.fill();
    ctx.fillStyle = row.kart.isPlayer ? '#ffd23e' : '#fff6e8';
    ctx.font = `${row.kart.isPlayer ? '900' : '700'} 19px system-ui, sans-serif`;
    ctx.fillText(`${row.place}. ${row.kart.name}`, tx + 52, y + 1);
    ctx.textAlign = 'right';
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.fillText(`${row.projected ? '~' : ''}${fmtTime(row.time)}`, tx + tw - 20, y + 1);
    ctx.textAlign = 'left';
  });
  ctx.restore();

  // Coins earned
  panel(ctx, VIEW_W - 336, 176, 300, 128, 0.82);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`+☀ ${results.totalCoins}`, VIEW_W - 186, 216);
  ctx.fillStyle = '#fff6e8';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`Finish bonus ☀${results.placeCoins}`, VIEW_W - 186, 248);
  ctx.fillText(`Coins picked up ☀${results.coinPickups} · Balance ☀${G.slot.coins}`, VIEW_W - 186, 276);
  ctx.restore();

  const by = 596;
  if (G.mode === 'cup') {
    button(ctx, VIEW_W / 2 - 310, by, 290, 60, 'CUP STANDINGS →', 'goto:standings', { primary: true, fontSize: 23 });
    button(ctx, VIEW_W / 2 + 20, by, 290, 60, '🏠 TITLE', 'goto:title');
  } else {
    button(ctx, VIEW_W / 2 - 460, by, 280, 60, '↻ RACE AGAIN', 'restart', { primary: true, fontSize: 24 });
    button(ctx, VIEW_W / 2 - 140, by, 280, 60, '🔧 GARAGE', 'goto:garage');
    button(ctx, VIEW_W / 2 + 180, by, 280, 60, '🏠 TITLE', 'goto:title');
  }
}

export function drawTrophy(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  const grad = ctx.createLinearGradient(-s / 2, 0, s / 2, 0);
  grad.addColorStop(0, '#e8960c');
  grad.addColorStop(0.45, '#ffd23e');
  grad.addColorStop(0.6, '#fff3b0');
  grad.addColorStop(1, '#e8960c');
  ctx.fillStyle = grad;
  // Cup bowl
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, -s * 0.42);
  ctx.lineTo(s * 0.34, -s * 0.42);
  ctx.quadraticCurveTo(s * 0.32, s * 0.08, 0, s * 0.14);
  ctx.quadraticCurveTo(-s * 0.32, s * 0.08, -s * 0.34, -s * 0.42);
  ctx.fill();
  // Handles
  ctx.strokeStyle = '#e8960c';
  ctx.lineWidth = s * 0.07;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(dir * s * 0.4, -s * 0.22, s * 0.16, dir > 0 ? -Math.PI / 2 : Math.PI / 2, dir > 0 ? Math.PI / 2 : Math.PI * 1.5);
    ctx.stroke();
  }
  // Stem + base
  ctx.fillStyle = grad;
  ctx.fillRect(-s * 0.07, s * 0.14, s * 0.14, s * 0.2);
  rr(ctx, -s * 0.26, s * 0.34, s * 0.52, s * 0.13, s * 0.04);
  ctx.fill();
  ctx.fillStyle = '#7a4a00';
  ctx.font = `900 ${s * 0.34}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☀', 0, -s * 0.16);
  // Sparkles
  ctx.fillStyle = '#fff3b0';
  for (let i = 0; i < 6; i++) {
    const ang = G.time * 2 + i * 1.05;
    const sx = Math.cos(ang) * s * 0.62;
    const sy = -s * 0.15 + Math.sin(ang) * s * 0.42;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------- cup standings / podium ----------------
export function drawStandings(ctx) {
  menuBackdrop(ctx, Math.min(2, G.cup ? G.cup.raceIndex : 0));
  const raceNo = G.cup ? G.cup.raceIndex + 1 : 1;
  screenTitle(ctx, 'CUP STANDINGS', `After race ${raceNo} of 3 · points 15-12-10-8-6-4-2-1`);
  const rows = cupStandings();
  panel(ctx, VIEW_W / 2 - 340, 168, 680, rows.length * 46 + 36, 0.84);
  ctx.save();
  rows.forEach((row, i) => {
    const y = 212 + i * 46;
    const isPlayer = G.player && row.id === G.player.id;
    if (isPlayer) {
      ctx.fillStyle = 'rgba(255,210,62,0.3)';
      rr(ctx, VIEW_W / 2 - 322, y - 19, 644, 38, 9);
      ctx.fill();
    }
    ctx.fillStyle = row.body;
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 - 282, y, 12, 0, TAU);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = isPlayer ? '#ffd23e' : '#fff6e8';
    ctx.font = `${isPlayer ? '900' : '700'} 23px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}. ${row.name}`, VIEW_W / 2 - 256, y + 1);
    if (row.wins > 0) {
      ctx.fillStyle = '#ffb03a';
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.fillText('★'.repeat(row.wins), VIEW_W / 2 + 130, y + 1);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd23e';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.fillText(`${row.points} pts`, VIEW_W / 2 + 300, y + 1);
  });
  ctx.restore();
  const last = G.cup && G.cup.raceIndex >= 2;
  button(ctx, VIEW_W / 2 - 310, 612, 290, 60, last ? '🏆 FINAL PODIUM' : 'NEXT RACE →', 'cup:next', { primary: true, fontSize: 24 });
  button(ctx, VIEW_W / 2 + 20, 612, 290, 60, '🏠 TITLE', 'goto:title');
}

export function drawPodium(ctx) {
  menuBackdrop(ctx, 0);
  drawConfetti(ctx, G);
  const rows = cupStandings();
  const champion = rows[0];
  const playerWon = G.player && champion && champion.id === G.player.id;
  screenTitle(ctx, playerWon ? '🏆 CUP CHAMPION!' : 'CUP PODIUM',
    champion ? `${champion.name} takes the Solstice Tide Cup with ${champion.points} points` : '');
  drawTrophy(ctx, VIEW_W / 2, 252, 150);
  const top = rows.slice(0, 3);
  const podiumX = [VIEW_W / 2, VIEW_W / 2 - 250, VIEW_W / 2 + 250];
  const podiumH = [150, 108, 76];
  const defs = {};
  for (const r of [...PLAYER_RACERS, ...RIVALS]) defs[r.id] = r;
  [1, 2, 0].forEach((idx) => {
    const row = top[idx];
    if (!row) return;
    const x = podiumX[idx];
    const baseY = 620;
    const hgt = podiumH[idx];
    ctx.fillStyle = idx === 0 ? '#ffb03a' : idx === 1 ? '#c8ccd8' : '#c98a5a';
    rr(ctx, x - 100, baseY - hgt, 200, hgt, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,14,60,0.85)';
    ctx.font = '900 56px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(idx + 1), x, baseY - hgt / 2 + 4);
    const def = defs[row.id] || PLAYER_RACERS[0];
    drawKart(ctx, x, baseY - hgt + 8, idx === 0 ? 230 : 196, { ...def, place: idx + 1, wheelSpin: 0 }, {
      time: G.time, boost: idx === 0, shield: idx === 2,
    });
    ctx.fillStyle = '#fff6e8';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText(row.name, x, baseY - hgt - (idx === 0 ? 196 : 170));
    ctx.fillStyle = '#ffd23e';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(`${row.points} pts`, x, baseY - hgt - (idx === 0 ? 168 : 144));
  });
  button(ctx, VIEW_W / 2 - 310, 646, 290, 54, '↻ NEW CUP', 'cup:restart', { primary: true, fontSize: 23 });
  button(ctx, VIEW_W / 2 + 20, 646, 290, 54, '🏠 TITLE', 'goto:title', { fontSize: 23 });
}
