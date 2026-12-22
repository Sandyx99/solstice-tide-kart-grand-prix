// Roadside decorations, drawn as vector sprites anchored at ground centre.
// w = sprite width in pixels; each type has its own aspect ratio.

import { shade, mix, rr } from './config.js';

const TAU = Math.PI * 2;
const FLAG_COLORS = ['#ff4d6d', '#ffd23e', '#12b5a5', '#7b4dff', '#ff8a2a', '#5ee7ff'];

export const SPRITE_SIZE = {
  palm: { w: 950, aspect: 1.55 },
  umbrella: { w: 760, aspect: 0.95 },
  rock: { w: 700, aspect: 0.62 },
  sign: { w: 520, aspect: 1.15 },
  flag: { w: 340, aspect: 2.1 },
  grandstand: { w: 3000, aspect: 0.52 },
  gantry: { w: 5600, aspect: 0.23 },
  banner: { w: 5200, aspect: 0.17 },
  lighthouse: { w: 1150, aspect: 2.5 },
  crane: { w: 2400, aspect: 1.15 },
  lantern: { w: 460, aspect: 1.9 },
  barrel: { w: 480, aspect: 0.95 },
  crate: { w: 560, aspect: 0.9 },
  cactus: { w: 620, aspect: 1.5 },
  'arch-rock': { w: 1500, aspect: 0.95 },
  mesa: { w: 3400, aspect: 0.62 },
  'shortcut-sign': { w: 700, aspect: 1.25 },
};

export function drawSprite(ctx, type, x, y, w, opts = {}) {
  const h = w * (SPRITE_SIZE[type]?.aspect || 1);
  const time = opts.time || 0;
  const hue = opts.hue || 0;
  ctx.save();
  ctx.translate(x, y);
  if (opts.flip) ctx.scale(-1, 1);
  switch (type) {
    case 'palm': drawPalm(ctx, w, h, time); break;
    case 'umbrella': drawUmbrella(ctx, w, h, hue); break;
    case 'rock': drawRock(ctx, w, h, hue); break;
    case 'sign': drawSign(ctx, w, h, hue); break;
    case 'flag': drawFlag(ctx, w, h, hue, time); break;
    case 'grandstand': drawGrandstand(ctx, w, h, time); break;
    case 'gantry': drawGantry(ctx, w, h, time); break;
    case 'banner': drawBanner(ctx, w, h, hue); break;
    case 'lighthouse': drawLighthouse(ctx, w, h, time); break;
    case 'crane': drawCrane(ctx, w, h); break;
    case 'lantern': drawLanternPost(ctx, w, h, time); break;
    case 'barrel': drawBarrel(ctx, w, h, hue); break;
    case 'crate': drawCrate(ctx, w, h); break;
    case 'cactus': drawCactus(ctx, w, h); break;
    case 'arch-rock': drawArchRock(ctx, w, h); break;
    case 'mesa': drawMesa(ctx, w, h); break;
    case 'shortcut-sign': drawShortcutSign(ctx, w, h, time); break;
    default: drawRock(ctx, w, h, hue);
  }
  ctx.restore();
}

function shadow(ctx, w) {
  ctx.fillStyle = 'rgba(30,10,40,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.42, w * 0.09, 0, 0, TAU);
  ctx.fill();
}

function drawPalm(ctx, w, h, time) {
  shadow(ctx, w);
  const sway = Math.sin(time * 1.3 + w) * w * 0.02;
  ctx.strokeStyle = '#8a5a34';
  ctx.lineCap = 'round';
  ctx.lineWidth = w * 0.075;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(w * 0.06, -h * 0.55, w * 0.2 + sway, -h * 0.92);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,50,20,0.55)';
  ctx.lineWidth = w * 0.03;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.14 * t - w * 0.03, -h * 0.92 * t);
    ctx.lineTo(w * 0.14 * t + w * 0.05, -h * 0.92 * t - h * 0.02);
    ctx.stroke();
  }
  const tx = w * 0.2 + sway, ty = -h * 0.92;
  for (let i = 0; i < 7; i++) {
    const ang = -Math.PI * 0.95 + (i / 6) * Math.PI * 1.15;
    const len = w * (0.52 + (i % 3) * 0.08);
    ctx.strokeStyle = i % 2 ? '#1e9e6a' : '#27b57e';
    ctx.lineWidth = w * 0.055;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(
      tx + Math.cos(ang) * len * 0.6, ty + Math.sin(ang) * len * 0.55 - h * 0.06,
      tx + Math.cos(ang) * len, ty + Math.sin(ang) * len * 0.5 + h * 0.14,
    );
    ctx.stroke();
  }
  ctx.fillStyle = '#6e4520';
  for (const [dx, dy] of [[-0.05, 0.02], [0.07, 0.05], [0.01, 0.09]]) {
    ctx.beginPath();
    ctx.arc(tx + dx * w, ty + dy * h, w * 0.055, 0, TAU);
    ctx.fill();
  }
}

function drawUmbrella(ctx, w, h, hue) {
  shadow(ctx, w);
  const colors = [['#ff4d6d', '#fff6e8'], ['#12b5a5', '#fff6e8'], ['#ffd23e', '#ff8a2a']];
  const [a, b] = colors[Math.floor(hue * 3) % 3];
  ctx.strokeStyle = '#e8e2d4';
  ctx.lineWidth = w * 0.035;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.08, -h * 0.78);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const x0 = -w * 0.5 + (i / 6) * w;
    const x1 = -w * 0.5 + ((i + 1) / 6) * w;
    ctx.fillStyle = i % 2 ? a : b;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, -h * 0.98);
    ctx.quadraticCurveTo((x0 + x1) / 2 + w * 0.08, -h * 0.72, x1 + w * 0.08, -h * 0.6);
    ctx.lineTo(x0 + w * 0.08, -h * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = a;
  ctx.beginPath();
  ctx.arc(w * 0.08, -h * 0.99, w * 0.045, 0, TAU);
  ctx.fill();
  // Beach towel + ball
  ctx.fillStyle = b;
  ctx.fillRect(-w * 0.34, -h * 0.05, w * 0.5, h * 0.05);
  ctx.fillStyle = a;
  ctx.beginPath();
  ctx.arc(w * 0.34, -h * 0.09, w * 0.09, 0, TAU);
  ctx.fill();
}

function drawRock(ctx, w, h, hue) {
  shadow(ctx, w);
  const base = hue < 0.5 ? '#8a6a72' : '#7a5c50';
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(-w * 0.34, -h * 0.62);
  ctx.lineTo(-w * 0.05, -h);
  ctx.lineTo(w * 0.3, -h * 0.78);
  ctx.lineTo(w * 0.5, -h * 0.3);
  ctx.lineTo(w * 0.44, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix(base, '#ffd9b0', 0.38);
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -h * 0.62);
  ctx.lineTo(-w * 0.05, -h);
  ctx.lineTo(w * 0.12, -h * 0.55);
  ctx.lineTo(-w * 0.1, -h * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade(base, 0.7);
  ctx.beginPath();
  ctx.moveTo(w * 0.3, -h * 0.78);
  ctx.lineTo(w * 0.5, -h * 0.3);
  ctx.lineTo(w * 0.44, 0);
  ctx.lineTo(w * 0.16, -h * 0.2);
  ctx.closePath();
  ctx.fill();
}

function drawSign(ctx, w, h, hue) {
  shadow(ctx, w);
  ctx.fillStyle = '#5c4030';
  ctx.fillRect(-w * 0.045, -h * 0.72, w * 0.09, h * 0.72);
  const boards = [
    ['#ff8a2a', '☀'], ['#12b5a5', '≈'], ['#ff4d6d', '★'], ['#7b4dff', '☾'],
  ];
  const [color, glyph] = boards[Math.floor(hue * 4) % 4];
  ctx.fillStyle = color;
  rr(ctx, -w * 0.42, -h, w * 0.84, h * 0.42, w * 0.09);
  ctx.fill();
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = w * 0.045;
  ctx.stroke();
  ctx.fillStyle = '#fff6e8';
  ctx.font = `900 ${h * 0.3}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 0, -h * 0.78);
}

function drawFlag(ctx, w, h, hue, time) {
  const color = FLAG_COLORS[Math.floor(hue * FLAG_COLORS.length) % FLAG_COLORS.length];
  ctx.strokeStyle = '#e8e2d4';
  ctx.lineWidth = Math.max(2, w * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -h);
  ctx.stroke();
  const wave = Math.sin(time * 6 + hue * 20) * w * 0.12;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.quadraticCurveTo(w * 0.55, -h * 0.94 + wave, w * 1.05, -h * 0.86 + wave);
  ctx.quadraticCurveTo(w * 0.55, -h * 0.78 + wave * 0.6, 0, -h * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(0, -h, w * 0.09, 0, TAU);
  ctx.fill();
}

function drawGrandstand(ctx, w, h, time) {
  shadow(ctx, w * 1.05);
  // Roof
  ctx.fillStyle = '#ff6a4a';
  ctx.beginPath();
  ctx.moveTo(-w * 0.54, -h * 0.86);
  ctx.lineTo(w * 0.54, -h * 0.86);
  ctx.lineTo(w * 0.46, -h * 1.02);
  ctx.lineTo(-w * 0.46, -h * 1.02);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6e8';
  ctx.font = `900 ${h * 0.13}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOLSTICE TIDE GP', 0, -h * 0.94);
  // Tiered crowd
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const y = -h * (0.78 - r * 0.15);
    ctx.fillStyle = r % 2 ? '#4a3566' : '#5a4378';
    ctx.fillRect(-w * 0.5, y - h * 0.13, w, h * 0.15);
    const heads = 26;
    for (let i = 0; i < heads; i++) {
      const hx = -w * 0.47 + (i / (heads - 1)) * w * 0.94;
      const bounce = Math.abs(Math.sin(time * 5 + i * 1.3 + r)) * h * 0.025;
      ctx.fillStyle = FLAG_COLORS[(i + r * 3) % FLAG_COLORS.length];
      ctx.beginPath();
      ctx.arc(hx, y - h * 0.055 - bounce, w * 0.013, 0, TAU);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#3a2a52';
  ctx.fillRect(-w * 0.52, -h * 0.1, w * 1.04, h * 0.1);
}

function drawGantry(ctx, w, h, time) {
  // Two truss towers + banner spanning the road. Drawn wide; the road
  // passes underneath between the towers.
  const towerW = w * 0.045;
  for (const dir of [-1, 1]) {
    const tx = dir * w * 0.44;
    ctx.fillStyle = '#2b3550';
    ctx.fillRect(tx - towerW / 2, -h, towerW, h);
    ctx.strokeStyle = '#5ee7ff';
    ctx.lineWidth = Math.max(2, w * 0.006);
    for (let i = 0; i < 4; i++) {
      const y0 = -h + (i / 4) * h;
      ctx.beginPath();
      ctx.moveTo(tx - towerW / 2, y0);
      ctx.lineTo(tx + towerW / 2, y0 + h / 4);
      ctx.moveTo(tx + towerW / 2, y0);
      ctx.lineTo(tx - towerW / 2, y0 + h / 4);
      ctx.stroke();
    }
  }
  const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  grad.addColorStop(0, '#ff8a2a');
  grad.addColorStop(0.5, '#ff4d6d');
  grad.addColorStop(1, '#7b4dff');
  ctx.fillStyle = grad;
  rr(ctx, -w * 0.47, -h * 1.04, w * 0.94, h * 0.34, h * 0.06);
  ctx.fill();
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = Math.max(2, h * 0.03);
  ctx.stroke();
  ctx.fillStyle = '#fff6e8';
  ctx.font = `900 ${h * 0.21}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☀ SOLSTICE TIDE GRAND PRIX ☀', 0, -h * 0.865);
  // Checkered valance + blinking bulbs
  const sq = w * 0.94 / 28;
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = i % 2 ? '#1c1c26' : '#fff6e8';
    ctx.fillRect(-w * 0.47 + i * sq, -h * 0.7, sq, h * 0.07);
  }
  for (let i = 0; i < 14; i++) {
    const on = Math.sin(time * 6 + i * 1.7) > 0;
    ctx.fillStyle = on ? '#ffd23e' : '#8a6a2a';
    ctx.beginPath();
    ctx.arc(-w * 0.43 + i * (w * 0.86 / 13), -h * 1.09, Math.max(2, h * 0.035), 0, TAU);
    ctx.fill();
  }
}

function drawBanner(ctx, w, h, hue) {
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#3a2a52';
    ctx.fillRect(dir * w * 0.44 - w * 0.012, -h, w * 0.024, h);
  }
  const colors = ['#12b5a5', '#ff8a2a', '#7b4dff'];
  ctx.fillStyle = colors[Math.floor(hue * 3) % 3];
  rr(ctx, -w * 0.44, -h, w * 0.88, h * 0.34, h * 0.05);
  ctx.fill();
  ctx.fillStyle = '#fff6e8';
  ctx.font = `900 ${h * 0.2}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = ['TURBO STARFRUIT ★', 'DRIFT FOR BOOST!', 'MIND THE KELP ♣'];
  ctx.fillText(words[Math.floor(hue * 3) % 3], 0, -h * 0.83);
  // Pennant string
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const px = -w * 0.44 + t * w * 0.88;
    const py = -h * 0.62 + Math.sin(t * Math.PI) * h * 0.1;
    ctx.fillStyle = FLAG_COLORS[i % FLAG_COLORS.length];
    ctx.beginPath();
    ctx.moveTo(px - w * 0.016, py);
    ctx.lineTo(px + w * 0.016, py);
    ctx.lineTo(px, py + h * 0.14);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLighthouse(ctx, w, h, time) {
  shadow(ctx, w);
  // Rocky base
  ctx.fillStyle = '#6a5560';
  ctx.beginPath();
  ctx.moveTo(-w * 0.55, 0);
  ctx.lineTo(-w * 0.3, -h * 0.1);
  ctx.lineTo(w * 0.3, -h * 0.1);
  ctx.lineTo(w * 0.55, 0);
  ctx.closePath();
  ctx.fill();
  // Striped tower
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands, t1 = (i + 1) / bands;
    const w0 = w * (0.34 - t0 * 0.13), w1 = w * (0.34 - t1 * 0.13);
    const y0 = -h * 0.08 - t0 * h * 0.72;
    const y1 = -h * 0.08 - t1 * h * 0.72;
    ctx.fillStyle = i % 2 ? '#e63b2e' : '#fff6e8';
    ctx.beginPath();
    ctx.moveTo(-w0, y0);
    ctx.lineTo(w0, y0);
    ctx.lineTo(w1, y1);
    ctx.lineTo(-w1, y1);
    ctx.closePath();
    ctx.fill();
  }
  // Lamp room + rotating beam
  const lampY = -h * 0.86;
  ctx.fillStyle = '#2b3550';
  ctx.fillRect(-w * 0.24, lampY - h * 0.02, w * 0.48, h * 0.045);
  ctx.fillStyle = '#ffd23e';
  rr(ctx, -w * 0.15, lampY - h * 0.11, w * 0.3, h * 0.09, w * 0.04);
  ctx.fill();
  ctx.fillStyle = '#e63b2e';
  ctx.beginPath();
  ctx.moveTo(-w * 0.22, lampY - h * 0.11);
  ctx.lineTo(0, lampY - h * 0.19);
  ctx.lineTo(w * 0.22, lampY - h * 0.11);
  ctx.closePath();
  ctx.fill();
  const beamAng = Math.sin(time * 0.7) * 0.5;
  ctx.save();
  ctx.translate(0, lampY - h * 0.065);
  ctx.rotate(beamAng);
  const beam = ctx.createLinearGradient(0, 0, w * 2.6, 0);
  beam.addColorStop(0, 'rgba(255,230,150,0.5)');
  beam.addColorStop(1, 'rgba(255,230,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 2.6, -h * 0.09);
  ctx.lineTo(w * 2.6, h * 0.09);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCrane(ctx, w, h) {
  shadow(ctx, w * 0.8);
  ctx.strokeStyle = '#ffb03a';
  ctx.lineWidth = w * 0.028;
  ctx.lineCap = 'round';
  // Legs + tower
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * w * 0.3, 0);
    ctx.lineTo(dir * w * 0.1, -h * 0.92);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    const spread = w * (0.3 - t * 0.2);
    ctx.beginPath();
    ctx.moveTo(-spread, -h * 0.92 * t);
    ctx.lineTo(spread, -h * 0.92 * t);
    ctx.stroke();
  }
  // Jib + counter-jib + hanging container
  ctx.lineWidth = w * 0.035;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.98);
  ctx.lineTo(w * 0.62, -h * 0.98);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -h * 1.08);
  ctx.lineTo(w * 0.6, -h * 0.98);
  ctx.moveTo(0, -h * 1.08);
  ctx.lineTo(-w * 0.4, -h * 0.98);
  ctx.stroke();
  ctx.strokeStyle = '#2b3550';
  ctx.lineWidth = w * 0.012;
  ctx.beginPath();
  ctx.moveTo(w * 0.44, -h * 0.98);
  ctx.lineTo(w * 0.44, -h * 0.62);
  ctx.stroke();
  ctx.fillStyle = '#12b5a5';
  rr(ctx, w * 0.3, -h * 0.62, w * 0.28, h * 0.16, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.5)';
  ctx.lineWidth = w * 0.008;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.3 + i * w * 0.056, -h * 0.62);
    ctx.lineTo(w * 0.3 + i * w * 0.056, -h * 0.46);
    ctx.stroke();
  }
  ctx.fillStyle = '#e63b2e';
  ctx.beginPath();
  ctx.arc(0, -h * 1.1, w * 0.025, 0, TAU);
  ctx.fill();
}

function drawLanternPost(ctx, w, h, time) {
  shadow(ctx, w);
  ctx.strokeStyle = '#2b2b38';
  ctx.lineWidth = w * 0.07;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -h * 0.82);
  ctx.quadraticCurveTo(0, -h * 0.95, w * 0.3, -h * 0.95);
  ctx.stroke();
  const flicker = 0.85 + Math.sin(time * 9 + w) * 0.15;
  const glow = ctx.createRadialGradient(w * 0.3, -h * 0.8, 2, w * 0.3, -h * 0.8, w * 0.85);
  glow.addColorStop(0, `rgba(255,190,90,${0.65 * flicker})`);
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(w * 0.3, -h * 0.8, w * 0.85, 0, TAU);
  ctx.fill();
  // Paper lantern
  ctx.fillStyle = '#ff8a5c';
  ctx.beginPath();
  ctx.ellipse(w * 0.3, -h * 0.8, w * 0.21, h * 0.11, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,60,30,0.7)';
  ctx.lineWidth = w * 0.025;
  for (const t of [-0.6, -0.3, 0, 0.3, 0.6]) {
    ctx.beginPath();
    ctx.ellipse(w * 0.3, -h * 0.8, w * 0.21 * Math.cos(t), h * 0.11, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(w * 0.3, -h * 0.8, w * 0.07, 0, TAU);
  ctx.fill();
}

function drawBarrel(ctx, w, h, hue) {
  shadow(ctx, w);
  const colors = ['#2aa7ff', '#e63b2e', '#8fd41f'];
  const color = colors[Math.floor(hue * 3) % 3];
  ctx.fillStyle = color;
  rr(ctx, -w * 0.32, -h * 0.92, w * 0.64, h * 0.92, w * 0.1);
  ctx.fill();
  ctx.fillStyle = shade(color, 0.72);
  for (const t of [0.22, 0.52, 0.82]) ctx.fillRect(-w * 0.32, -h * t, w * 0.64, h * 0.07);
  ctx.fillStyle = mix(color, '#ffffff', 0.35);
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.92, w * 0.32, h * 0.07, 0, 0, TAU);
  ctx.fill();
  // Second barrel behind
  ctx.fillStyle = shade(color, 0.85);
  rr(ctx, w * 0.18, -h * 0.7, w * 0.5, h * 0.7, w * 0.09);
  ctx.fill();
}

function drawCrate(ctx, w, h) {
  shadow(ctx, w);
  const box = (x, y, s, tone) => {
    ctx.fillStyle = tone;
    ctx.fillRect(x, y - s, s, s);
    ctx.strokeStyle = 'rgba(70,45,20,0.8)';
    ctx.lineWidth = s * 0.06;
    ctx.strokeRect(x, y - s, s, s);
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s, y);
    ctx.moveTo(x + s, y - s);
    ctx.lineTo(x, y);
    ctx.stroke();
  };
  box(-w * 0.46, 0, w * 0.62, '#c98a4b');
  box(w * 0.02, 0, w * 0.5, '#b57a3e');
  box(-w * 0.3, -w * 0.62, w * 0.46, '#d99a58');
}

function drawCactus(ctx, w, h) {
  shadow(ctx, w);
  ctx.fillStyle = '#2e8f5b';
  const arm = (x, y, aw, ah) => { rr(ctx, x - aw / 2, y - ah, aw, ah, aw / 2); ctx.fill(); };
  arm(0, 0, w * 0.3, h);
  arm(-w * 0.34, -h * 0.42, w * 0.2, h * 0.34);
  arm(w * 0.34, -h * 0.56, w * 0.2, h * 0.4);
  ctx.fillRect(-w * 0.34, -h * 0.5, w * 0.34, w * 0.18);
  ctx.fillRect(0, -h * 0.64, w * 0.34, w * 0.18);
  ctx.strokeStyle = 'rgba(20,90,50,0.6)';
  ctx.lineWidth = w * 0.03;
  for (const dx of [-0.07, 0.07]) {
    ctx.beginPath();
    ctx.moveTo(dx * w, -h * 0.06);
    ctx.lineTo(dx * w, -h * 0.92);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff6fd8';
  ctx.beginPath();
  ctx.arc(0, -h * 1.0, w * 0.09, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(0, -h * 1.0, w * 0.04, 0, TAU);
  ctx.fill();
}

function drawArchRock(ctx, w, h) {
  shadow(ctx, w);
  ctx.fillStyle = '#a85a3e';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(-w * 0.42, -h * 0.75);
  ctx.quadraticCurveTo(0, -h * 1.18, w * 0.42, -h * 0.75);
  ctx.lineTo(w * 0.5, 0);
  ctx.lineTo(w * 0.2, 0);
  ctx.quadraticCurveTo(w * 0.16, -h * 0.55, 0, -h * 0.58);
  ctx.quadraticCurveTo(-w * 0.16, -h * 0.55, -w * 0.2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,200,150,0.45)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.75);
  ctx.quadraticCurveTo(0, -h * 1.18, w * 0.42, -h * 0.75);
  ctx.quadraticCurveTo(0, -h * 0.92, -w * 0.42, -h * 0.75);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,25,0.55)';
  ctx.lineWidth = w * 0.02;
  for (const t of [0.3, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, -h * t);
    ctx.lineTo(-w * 0.24, -h * t);
    ctx.moveTo(w * 0.24, -h * t);
    ctx.lineTo(w * 0.46, -h * t);
    ctx.stroke();
  }
}

function drawMesa(ctx, w, h) {
  ctx.fillStyle = '#9c4a34';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(-w * 0.36, -h * 0.82);
  ctx.lineTo(-w * 0.3, -h);
  ctx.lineTo(w * 0.28, -h);
  ctx.lineTo(w * 0.38, -h * 0.78);
  ctx.lineTo(w * 0.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,190,130,0.5)';
  ctx.fillRect(-w * 0.3, -h, w * 0.58, h * 0.09);
  ctx.fillStyle = 'rgba(90,35,25,0.45)';
  for (const t of [0.32, 0.52, 0.7]) {
    ctx.fillRect(-w * (0.5 - t * 0.16), -h * t, w * (1 - t * 0.32), h * 0.05);
  }
}

function drawShortcutSign(ctx, w, h, time) {
  shadow(ctx, w);
  ctx.fillStyle = '#3a2a52';
  ctx.fillRect(-w * 0.04, -h * 0.66, w * 0.08, h * 0.66);
  const pulse = 0.85 + Math.sin(time * 5) * 0.15;
  ctx.fillStyle = '#12b5a5';
  rr(ctx, -w * 0.48, -h, w * 0.96, h * 0.44, w * 0.1);
  ctx.fill();
  ctx.strokeStyle = `rgba(255,246,232,${pulse})`;
  ctx.lineWidth = w * 0.05;
  ctx.stroke();
  ctx.fillStyle = '#fff6e8';
  ctx.font = `900 ${h * 0.19}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHORTCUT →', 0, -h * 0.78);
}
