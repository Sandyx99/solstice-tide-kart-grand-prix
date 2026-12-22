// In-race HUD: position, lap, times, speedometer, item slot, minimap,
// live standings, drift meter, banners, countdown lights and warnings.

import { VIEW_W, VIEW_H, MAX_SPEED, fmtTime, fmtDelta, ordinal, clamp, rr } from './config.js';
import { ITEMS } from './items.js';
import { sortedKarts } from './race.js';

const TAU = Math.PI * 2;

function panel(ctx, x, y, w, h, alpha = 0.55) {
  ctx.fillStyle = `rgba(24,12,42,${alpha})`;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,176,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function drawHud(ctx, G) {
  const player = G.player;
  const lapsTotal = G.track.def.laps || 3;
  ctx.save();
  ctx.textBaseline = 'middle';

  // --- Position + lap (top-left, huge and readable) ---
  panel(ctx, 18, 16, 252, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 58px system-ui, sans-serif';
  const posText = G.mode === 'timetrial' ? 'TT' : ordinal(player.place);
  ctx.fillText(posText, 34, 56);
  ctx.fillStyle = '#fff6e8';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(G.mode === 'timetrial' ? 'TIME TRIAL' : `of ${G.karts.length} racers`, 38, 98);
  ctx.fillStyle = '#5ee7ff';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`LAP ${Math.min(player.lap, lapsTotal)}/${lapsTotal}`, 256, 42);

  // --- Times (top-centre) ---
  panel(ctx, VIEW_W / 2 - 168, 16, 336, 74);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e8';
  ctx.font = '900 34px ui-monospace, monospace';
  ctx.fillText(fmtTime(G.raceTime), VIEW_W / 2, 44);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  const best = G.bestLapSession === Infinity
    ? (G.slot.bestLaps[G.track.def.id] ? `BEST ${fmtTime(G.slot.bestLaps[G.track.def.id])}` : 'BEST --:--.---')
    : `BEST ${fmtTime(G.bestLapSession)}`;
  let line = best;
  if (G.lastLapTime) line += `   LAST ${fmtTime(G.lastLapTime)}`;
  if (G.splitDelta !== null && G.splitDelta !== undefined) {
    line += `   ${fmtDelta(G.splitDelta)}`;
  }
  ctx.fillText(line, VIEW_W / 2, 74);

  // --- Coins + track name (top-right) ---
  panel(ctx, VIEW_W - 250, 16, 232, 64);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText(`☀ ${G.slot.coins + G.coinsEarned}`, VIEW_W - 36, 40);
  ctx.fillStyle = '#fff6e8';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(G.track.def.name.toUpperCase(), VIEW_W - 36, 66);

  drawStandings(ctx, G);
  drawMinimap(ctx, G);
  drawSpeedometer(ctx, G);
  drawItemSlot(ctx, G);
  drawDriftMeter(ctx, G);

  // --- Warnings ---
  if (G.incomingT > 0 && Math.sin(G.time * 16) > -0.2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff4d4d';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('⚠ COMET INCOMING!', VIEW_W / 2, 128);
  }
  if (player.speed < -MAX_SPEED * 0.03) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff4d4d';
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText('⟲ WRONG WAY!', VIEW_W / 2, 168);
  }
  if (player.offroad && player.speed > MAX_SPEED * 0.25) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,233,176,0.9)';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText('OFF-ROAD — SLOW!', VIEW_W / 2, VIEW_H - 196);
  }

  drawBanner(ctx, G);
  if (G.screen === 'countdown') drawCountdown(ctx, G);
  drawTouchHints(ctx);
  ctx.restore();
}

function drawStandings(ctx, G) {
  if (G.mode === 'timetrial') return;
  const rows = sortedKarts();
  const x = VIEW_W - 250, y = 92, w = 232, rowH = 27;
  panel(ctx, x, y, w, rows.length * rowH + 14, 0.45);
  ctx.textAlign = 'left';
  rows.forEach((kart, i) => {
    const ry = y + 20 + i * rowH;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,62,0.28)';
      rr(ctx, x + 6, ry - 12, w - 12, 24, 7);
      ctx.fill();
    }
    ctx.fillStyle = kart.body;
    ctx.beginPath();
    ctx.arc(x + 22, ry, 8, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,232,0.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = kart.isPlayer ? '#ffd23e' : '#fff6e8';
    ctx.font = `${kart.isPlayer ? '900' : '700'} 17px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}. ${kart.name}`, x + 38, ry + 1);
    if (kart.item) {
      ctx.fillStyle = ITEMS[kart.item].color;
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(ITEMS[kart.item].icon, x + w - 14, ry + 1);
      ctx.textAlign = 'left';
    }
  });
}

function drawMinimap(ctx, G) {
  const outline = G.track.outline;
  const boxW = 196, boxH = 168;
  const x = 18, y = VIEW_H - boxH - 18;
  panel(ctx, x, y, boxW, boxH, 0.5);
  const pad = 16;
  const scale = Math.min(
    (boxW - pad * 2) / Math.max(1, outline.maxX - outline.minX),
    (boxH - pad * 2) / Math.max(1, outline.maxY - outline.minY),
  );
  const ox = x + boxW / 2 - ((outline.minX + outline.maxX) / 2) * scale;
  const oy = y + boxH / 2 - ((outline.minY + outline.maxY) / 2) * scale;
  ctx.strokeStyle = 'rgba(255,246,232,0.9)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  outline.pts.forEach((p, i) => {
    const px = ox + p.x * scale, py = oy + p.y * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,138,42,0.85)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  // Start tick
  const start = outline.pts[0];
  ctx.fillStyle = '#fff6e8';
  ctx.fillRect(ox + start.x * scale - 5, oy + start.y * scale - 2, 10, 4);
  // Kart dots
  const total = G.track.total;
  for (const kart of G.karts) {
    const idx = ((Math.floor(kart.z / 200) % total) + total) % total;
    const p = outline.pts[idx];
    const px = ox + p.x * scale, py = oy + p.y * scale;
    ctx.fillStyle = kart.body;
    ctx.beginPath();
    ctx.arc(px, py, kart.isPlayer ? 7 : 5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = kart.isPlayer ? '#ffd23e' : 'rgba(255,246,232,0.85)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.6;
    ctx.stroke();
  }
}

function drawSpeedometer(ctx, G) {
  const cx = VIEW_W - 128, cy = VIEW_H - 118, r = 86;
  panel(ctx, cx - r - 14, cy - r - 6, (r + 14) * 2, r + 78, 0.45);
  const speedPct = clamp(G.player.speed / (MAX_SPEED * 1.35), 0, 1);
  const a0 = Math.PI * 0.78, a1 = Math.PI * 2.22;
  ctx.strokeStyle = 'rgba(255,246,232,0.25)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 16, a0, a1);
  ctx.stroke();
  const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  grad.addColorStop(0, '#12b5a5');
  grad.addColorStop(0.55, '#ffd23e');
  grad.addColorStop(1, '#ff4d4d');
  ctx.strokeStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 16, a0, a0 + (a1 - a0) * speedPct);
  ctx.stroke();
  const kmh = Math.round(Math.abs(G.player.speed) / MAX_SPEED * 148);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e8';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(String(kmh), cx, cy + 8);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('km/h', cx, cy + 38);
  if (G.player.boostT > 0 || G.player.surgeT > 0) {
    ctx.fillStyle = '#5ee7ff';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText(G.player.surgeT > 0 ? '☀ SOLAR SURGE' : '★ BOOST!', cx, cy - 44);
  }
}

function drawItemSlot(ctx, G) {
  const x = VIEW_W / 2 - 356, y = VIEW_H - 148, s = 104;
  panel(ctx, x - 14, y, s + 28, s + 26, 0.55);
  ctx.textAlign = 'center';
  const item = G.player.item;
  if (item) {
    const def = ITEMS[item];
    const pulse = 1 + Math.sin(G.time * 6) * 0.05;
    ctx.save();
    ctx.translate(x + s / 2, y + s / 2 - 4);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = def.color;
    ctx.font = '900 58px system-ui, sans-serif';
    ctx.fillText(def.icon, 0, 2);
    ctx.restore();
    ctx.fillStyle = '#fff6e8';
    ctx.font = '800 13.5px system-ui, sans-serif';
    ctx.fillText(def.name.toUpperCase(), x + s / 2, y + s + 8);
  } else if (G.player.shield) {
    ctx.fillStyle = '#5ee7ff';
    ctx.font = '900 52px system-ui, sans-serif';
    ctx.fillText('◯', x + s / 2, y + s / 2 - 2);
    ctx.fillStyle = '#fff6e8';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText('SHIELD UP', x + s / 2, y + s + 8);
  } else {
    ctx.fillStyle = 'rgba(255,246,232,0.35)';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText('?', x + s / 2, y + s / 2 - 2);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('ITEM [E]', x + s / 2, y + s + 8);
  }
}

function drawDriftMeter(ctx, G) {
  const drift = G.player.drift;
  if (!drift.active) return;
  const w = 280, x = VIEW_W / 2 - w / 2, y = 118;
  panel(ctx, x - 12, y - 14, w + 24, 56, 0.5);
  const colors = ['#ffffff', '#5ee7ff', '#ffb03a', '#ff6fd8'];
  ctx.textAlign = 'center';
  ctx.fillStyle = colors[drift.tier];
  ctx.font = '900 17px system-ui, sans-serif';
  const label = drift.tier === 0 ? 'DRIFTING…' : `MINI-TURBO Lv${drift.tier} — RELEASE!`;
  ctx.fillText(label, VIEW_W / 2, y + 2);
  ctx.fillStyle = 'rgba(255,246,232,0.22)';
  rr(ctx, x, y + 16, w, 14, 7);
  ctx.fill();
  const fill = clamp(drift.time / 2.1, 0, 1);
  ctx.fillStyle = colors[drift.tier];
  if (fill > 0) {
    rr(ctx, x, y + 16, w * fill, 14, 7);
    ctx.fill();
  }
}

function drawBanner(ctx, G) {
  if (!G.banner) return;
  const t = G.banner.t / G.banner.max;
  const scale = t > 0.85 ? 1 + (t - 0.85) * 2.2 : 1;
  const alpha = clamp(t * 3, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(VIEW_W / 2, 238);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(40,14,60,0.85)';
  ctx.strokeText(G.banner.text, 0, 0);
  const grad = ctx.createLinearGradient(0, -40, 0, 40);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.55, '#ffb03a');
  grad.addColorStop(1, '#ff6a4a');
  ctx.fillStyle = grad;
  ctx.fillText(G.banner.text, 0, 0);
  if (G.banner.sub) {
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeText(G.banner.sub, 0, 52);
    ctx.fillStyle = '#fff6e8';
    ctx.fillText(G.banner.sub, 0, 52);
  }
  ctx.restore();
}

function drawCountdown(ctx, G) {
  const step = Math.ceil(G.countdownT);
  const cx = VIEW_W / 2, cy = 192;
  panel(ctx, cx - 150, cy - 58, 300, 116, 0.6);
  for (let i = 0; i < 3; i++) {
    const lit = step <= 3 - i && step > 0;
    ctx.fillStyle = lit ? '#ff3b30' : 'rgba(255,246,232,0.18)';
    ctx.beginPath();
    ctx.arc(cx - 84 + i * 84, cy - 18, 32, 0, TAU);
    ctx.fill();
    if (lit) {
      ctx.strokeStyle = 'rgba(255,120,100,0.8)';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e8';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(step > 0 ? String(step) : 'GO!', cx, cy + 38);
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`${G.track.def.name} — ${G.track.def.tagline}`, cx, cy + 84);
}

function drawTouchHints(ctx) {
  if (!('ontouchstart' in window)) return;
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#fff6e8';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('◀', 90, VIEW_H - 70);
  ctx.fillText('▶', 270, VIEW_H - 70);
  ctx.fillText('DRIFT', VIEW_W - 330, VIEW_H - 70);
  ctx.fillText('GAS', VIEW_W - 90, VIEW_H - 70);
  ctx.restore();
}

export function drawConfetti(ctx, G) {
  for (const c of G.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }
}
