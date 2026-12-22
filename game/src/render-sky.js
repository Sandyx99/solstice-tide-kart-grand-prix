// Golden-hour sky: gradient, low sun with glow, drifting clouds, sea with
// sun glitter, and two parallax mountain layers. Palette comes per-track.

import { VIEW_W, VIEW_H, mix, clamp } from './config.js';

const CLOUDS = [
  { x: 0.08, y: 0.10, s: 1.15 }, { x: 0.30, y: 0.06, s: 0.8 },
  { x: 0.55, y: 0.14, s: 1.3 }, { x: 0.78, y: 0.08, s: 0.95 },
  { x: 0.93, y: 0.18, s: 1.1 }, { x: 0.42, y: 0.22, s: 0.7 },
  { x: 0.16, y: 0.26, s: 0.65 }, { x: 0.68, y: 0.27, s: 0.75 },
];

function ridge(ctx, baseY, amp, offset, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, baseY + 4);
  const step = 46;
  let prevY = baseY - amp * 0.4;
  for (let x = -40; x <= VIEW_W + step; x += step) {
    const i = (x + offset) / step;
    const h1 = 0.45 + Math.sin(i * 0.9 + seed) * 0.28 + Math.sin(i * 0.37 + seed * 2.1) * 0.27;
    const y = baseY - amp * Math.max(0.08, h1);
    ctx.quadraticCurveTo(x - step / 2, prevY, x, y);
    prevY = y;
  }
  ctx.lineTo(VIEW_W + 40, baseY + 4);
  ctx.closePath();
  ctx.fill();
}

export function drawSky(ctx, G, palette) {
  const horizon = VIEW_H / 2;
  const dusk = G.settings && G.settings.dusk;
  const top = dusk ? mix(palette.skyTop, '#101736', 0.55) : palette.skyTop;
  const mid = dusk ? mix(palette.skyMid, '#4a2a5e', 0.45) : palette.skyMid;
  const low = dusk ? mix(palette.skyLow, '#c65a3a', 0.4) : palette.skyLow;

  const grad = ctx.createLinearGradient(0, 0, 0, horizon + 30);
  grad.addColorStop(0, top);
  grad.addColorStop(0.52, mid);
  grad.addColorStop(0.86, low);
  grad.addColorStop(1, palette.sun);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, horizon + 30);

  // Sun: big, low, with a warm halo — the golden-hour signature.
  const sunX = VIEW_W * 0.5 - (G.skyOffset * 26) % (VIEW_W * 1.6);
  const sunY = horizon - 92;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 300);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(0.25, 'rgba(255,190,90,0.55)');
  halo.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 320, sunY - 320, 640, 640);
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,240,0.9)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  // Thin cloud bands slicing the sun.
  ctx.fillStyle = 'rgba(230,106,146,0.35)';
  for (const [dy, w] of [[-18, 190], [6, 240], [30, 160]]) {
    ctx.beginPath();
    ctx.ellipse(sunX, sunY + dy, w, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clouds tinted by the sunset, parallaxing slowly.
  for (const cloud of CLOUDS) {
    const cx = ((cloud.x * VIEW_W - G.skyOffset * 14) % (VIEW_W + 360) + VIEW_W + 360) % (VIEW_W + 360) - 180;
    const cy = cloud.y * VIEW_H;
    const s = cloud.s;
    ctx.fillStyle = 'rgba(255,205,190,0.75)';
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.7, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,90,140,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 16 * s, 62 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Birds heading home.
  ctx.strokeStyle = 'rgba(40,26,60,0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 263 + G.time * 14) % (VIEW_W + 120)) - 60;
    const by = 84 + i * 22 + Math.sin(G.time * 2 + i) * 5;
    const flap = Math.sin(G.time * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }

  // Mountain / island layers.
  ridge(ctx, horizon - 26, 96, G.hillOffset * 22, palette.mountainFar, 3.1);
  ridge(ctx, horizon - 2, 58, G.hillOffset * 46, palette.mountainNear, 7.7);

  // Sea band with a glitter path under the sun.
  const seaGrad = ctx.createLinearGradient(0, horizon - 30, 0, horizon + 8);
  seaGrad.addColorStop(0, mix(palette.sea, palette.skyLow, 0.45));
  seaGrad.addColorStop(1, palette.sea);
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizon - 28, VIEW_W, 36);
  ctx.fillStyle = palette.seaGlitter;
  for (let i = 0; i < 46; i++) {
    const row = i % 4;
    const yy = horizon - 22 + row * 8;
    const spread = 26 + row * 34;
    const xx = sunX + Math.sin(i * 12.9898) * spread + Math.sin(G.time * 2.2 + i * 2.4) * 7;
    const w = 12 + ((i * 37) % 26);
    ctx.globalAlpha = 0.28 + 0.5 * Math.abs(Math.sin(G.time * 1.8 + i));
    ctx.fillRect(xx - w / 2, yy, w, 3);
  }
  ctx.globalAlpha = 1;
}

export function drawVignette(ctx, shake = 0) {
  const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  grad.addColorStop(0, 'rgba(20,8,30,0)');
  grad.addColorStop(1, `rgba(20,8,30,${0.24 + clamp(shake, 0, 1) * 0.12})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
