// Vector karts and roadside sprites. Everything is drawn with paths —
// no images — so the whole game ships as code.

import { shade, mix, clamp, rr } from './config.js';

const TAU = Math.PI * 2;

// Draw a kart from behind, centred at (x, y) where y is the ground contact
// and w is the kart width in pixels. opts: {steer, driftDir, boost, shield,
// surge, spinAngle, name, alpha, ghost, time, player}
export function drawKart(ctx, x, y, w, kart, opts = {}) {
  const h = w * 0.78;
  const steer = opts.steer || 0;
  const driftDir = opts.driftDir || 0;
  const lean = steer * 0.05 + driftDir * 0.16;
  ctx.save();
  ctx.translate(x, y);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.spinAngle) ctx.rotate(Math.sin(opts.spinAngle) * 0.5);
  else ctx.rotate(lean);
  const s = w / 200; // design units: kart is 200 wide, ~156 tall

  // Ground shadow
  ctx.fillStyle = 'rgba(30,10,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -4 * s, 96 * s, 15 * s, 0, 0, TAU);
  ctx.fill();

  // Solar Surge aura
  if (opts.surge) {
    const pulse = 1 + Math.sin((opts.time || 0) * 14) * 0.06;
    const aura = ctx.createRadialGradient(0, -70 * s, 10, 0, -70 * s, 150 * s * pulse);
    aura.addColorStop(0, 'rgba(255,210,62,0.55)');
    aura.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -70 * s, 150 * s * pulse, 0, TAU);
    ctx.fill();
  }

  // Exhaust flames when boosting
  if (opts.boost) {
    for (const ex of [-34, 34]) {
      const flick = 0.75 + Math.random() * 0.55;
      const flame = ctx.createLinearGradient(0, -26 * s, 0, (6 + 24 * flick) * s);
      flame.addColorStop(0, 'rgba(190,240,255,0.95)');
      flame.addColorStop(0.35, 'rgba(80,180,255,0.85)');
      flame.addColorStop(0.7, 'rgba(255,150,50,0.75)');
      flame.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo((ex - 16) * s, -24 * s);
      ctx.lineTo((ex + 16) * s, -24 * s);
      ctx.lineTo(ex * s, (8 + 26 * flick) * s);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Rear tires (big, chunky) + front tires peeking out
  drawTire(ctx, -78 * s, -34 * s, 40 * s, 68 * s, kart.wheelSpin || 0);
  drawTire(ctx, 78 * s, -34 * s, 40 * s, 68 * s, kart.wheelSpin || 0);
  drawTire(ctx, -66 * s, -62 * s, 26 * s, 42 * s, kart.wheelSpin || 0);
  drawTire(ctx, 66 * s, -62 * s, 26 * s, 42 * s, kart.wheelSpin || 0);

  // Chassis / body with sunset sheen
  const bodyGrad = ctx.createLinearGradient(0, -118 * s, 0, -18 * s);
  bodyGrad.addColorStop(0, mix(kart.body, '#ffffff', 0.35));
  bodyGrad.addColorStop(0.45, kart.body);
  bodyGrad.addColorStop(1, shade(kart.body, 0.62));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-72 * s, -22 * s);
  ctx.quadraticCurveTo(-80 * s, -62 * s, -56 * s, -76 * s);
  ctx.lineTo(-34 * s, -92 * s);
  ctx.lineTo(34 * s, -92 * s);
  ctx.lineTo(56 * s, -76 * s);
  ctx.quadraticCurveTo(80 * s, -62 * s, 72 * s, -22 * s);
  ctx.quadraticCurveTo(0, -10 * s, -72 * s, -22 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,10,40,0.45)';
  ctx.lineWidth = 2.4 * s;
  ctx.stroke();

  // Side pods in accent color
  ctx.fillStyle = kart.accent;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 60 * s, -44 * s, 17 * s, 12 * s, dir * 0.25, 0, TAU);
    ctx.fill();
  }
  // Racing stripe
  ctx.fillStyle = kart.accent;
  ctx.beginPath();
  ctx.moveTo(-11 * s, -92 * s);
  ctx.lineTo(11 * s, -92 * s);
  ctx.lineTo(16 * s, -20 * s);
  ctx.lineTo(-16 * s, -20 * s);
  ctx.closePath();
  ctx.fill();

  // Number plate
  ctx.fillStyle = '#fff8ea';
  rr(ctx, -21 * s, -58 * s, 42 * s, 30 * s, 6 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,10,40,0.5)';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.fillStyle = '#2b1a3a';
  ctx.font = `900 ${24 * s}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String((kart.place || 1)), 0, -42 * s);

  // Exhaust pipes
  ctx.fillStyle = '#3a3a46';
  for (const ex of [-34, 34]) {
    rr(ctx, (ex - 9) * s, -34 * s, 18 * s, 16 * s, 5 * s);
    ctx.fill();
    ctx.fillStyle = '#14141c';
    ctx.beginPath();
    ctx.ellipse(ex * s, -20 * s, 6.5 * s, 4 * s, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3a3a46';
  }

  // Seat + driver torso leaning with steering
  const leanX = steer * 9 * s + driftDir * 7 * s;
  ctx.fillStyle = shade(kart.body, 0.5);
  rr(ctx, -30 * s, -112 * s, 60 * s, 34 * s, 10 * s);
  ctx.fill();
  ctx.fillStyle = mix(kart.body, '#20203a', 0.35);
  ctx.beginPath();
  ctx.ellipse(leanX, -104 * s, 27 * s, 24 * s, 0, 0, TAU);
  ctx.fill();
  // Arms to the wheel
  ctx.strokeStyle = kart.skin;
  ctx.lineWidth = 11 * s;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(leanX + dir * 20 * s, -106 * s);
    ctx.quadraticCurveTo(leanX + dir * 34 * s, -96 * s, dir * 26 * s, -88 * s);
    ctx.stroke();
  }
  // Steering wheel
  ctx.strokeStyle = '#22222e';
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.ellipse(steer * 4 * s, -90 * s, 27 * s, 10 * s, steer * 0.3, 0, TAU);
  ctx.stroke();

  // Helmet with visor stripe + accent mohawk fin
  const hx = leanX, hy = -136 * s;
  const helmGrad = ctx.createRadialGradient(hx - 10 * s, hy - 14 * s, 6, hx, hy, 34 * s);
  helmGrad.addColorStop(0, mix(kart.helmet, '#ffffff', 0.55));
  helmGrad.addColorStop(1, shade(kart.helmet, 0.78));
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.arc(hx, hy, 30 * s, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,10,40,0.4)';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.fillStyle = kart.accent;
  ctx.beginPath();
  ctx.moveTo(hx - 6 * s, hy - 29 * s);
  ctx.quadraticCurveTo(hx + 2 * s, hy - 46 * s, hx + 12 * s, hy - 27 * s);
  ctx.quadraticCurveTo(hx + 2 * s, hy - 20 * s, hx - 6 * s, hy - 29 * s);
  ctx.fill();
  // Visor band (seen from behind as a wrap stripe)
  ctx.fillStyle = 'rgba(20,24,48,0.85)';
  ctx.beginPath();
  ctx.ellipse(hx, hy + 4 * s, 29 * s, 9 * s, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = kart.accent;
  ctx.fillRect(hx - 29 * s, hy - 8 * s, 58 * s, 5 * s);

  // Spoiler on struts, accent-tipped
  ctx.strokeStyle = '#2b2b38';
  ctx.lineWidth = 7 * s;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 44 * s, -70 * s);
    ctx.lineTo(dir * 52 * s, -104 * s);
    ctx.stroke();
  }
  const wingGrad = ctx.createLinearGradient(0, -122 * s, 0, -100 * s);
  wingGrad.addColorStop(0, mix(kart.body, '#ffffff', 0.3));
  wingGrad.addColorStop(1, shade(kart.body, 0.7));
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-84 * s, -104 * s);
  ctx.quadraticCurveTo(0, -126 * s, 84 * s, -104 * s);
  ctx.lineTo(80 * s, -92 * s);
  ctx.quadraticCurveTo(0, -110 * s, -80 * s, -92 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,10,40,0.45)';
  ctx.lineWidth = 2.2 * s;
  ctx.stroke();
  ctx.fillStyle = kart.accent;
  for (const dir of [-1, 1]) {
    rr(ctx, dir * 84 * s - 5 * s, -116 * s, 10 * s, 26 * s, 3 * s);
    ctx.fill();
  }

  // Bubble Shield
  if (opts.shield) {
    const bubble = ctx.createRadialGradient(-30 * s, -150 * s, 10, 0, -82 * s, 128 * s);
    bubble.addColorStop(0, 'rgba(220,250,255,0.10)');
    bubble.addColorStop(0.75, 'rgba(94,231,255,0.16)');
    bubble.addColorStop(1, 'rgba(94,231,255,0.5)');
    ctx.fillStyle = bubble;
    ctx.beginPath();
    ctx.arc(0, -82 * s, 124 * s, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,240,255,0.85)';
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.arc(0, -82 * s, 108 * s, Math.PI * 1.05, Math.PI * 1.45);
    ctx.stroke();
  }

  ctx.restore();

  // Name plate above rivals (screen-space, not rotated)
  if (opts.name && w > 46) {
    ctx.save();
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    const label = `${kart.place}. ${kart.name}`;
    ctx.font = `700 ${clamp(w * 0.115, 11, 21)}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    const px = x - tw / 2 - 9;
    const py = y - h - clamp(w * 0.16, 16, 34);
    ctx.fillStyle = 'rgba(26,14,44,0.68)';
    rr(ctx, px, py, tw + 18, clamp(w * 0.17, 18, 30), 9);
    ctx.fill();
    ctx.fillStyle = kart.body;
    ctx.beginPath();
    ctx.arc(px + 11, py + clamp(w * 0.085, 9, 15), 5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff6e8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + 21, py + clamp(w * 0.085, 9, 15) + 1);
    ctx.restore();
  }
}

function drawTire(ctx, x, y, w, h, spin) {
  ctx.fillStyle = '#1c1c26';
  rr(ctx, x - w / 2, y - h / 2, w, h, w * 0.32);
  ctx.fill();
  ctx.fillStyle = '#2e2e3c';
  rr(ctx, x - w * 0.36, y - h / 2 + 3, w * 0.72, h - 6, w * 0.24);
  ctx.fill();
  // Tread ticks scrolling with wheel spin
  ctx.fillStyle = 'rgba(255,240,220,0.20)';
  const tickH = h / 5;
  const off = ((spin * 14) % tickH + tickH) % tickH;
  for (let i = -1; i < 6; i++) {
    ctx.fillRect(x - w * 0.36, y - h / 2 + i * tickH + off, w * 0.72, 3);
  }
  // Hub
  ctx.fillStyle = '#c8ccd8';
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.2, h * 0.16, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#6a6e7e';
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.09, h * 0.07, 0, 0, TAU);
  ctx.fill();
}

// ---------------- pickups & hazards ----------------
export function drawItemBox(ctx, x, y, w, time, phase) {
  const bob = Math.sin(time * 3.2 + phase) * w * 0.08;
  const squash = 0.72 + Math.abs(Math.sin(time * 2.4 + phase)) * 0.28;
  const cy = y - w * 0.62 + bob;
  ctx.save();
  ctx.translate(x, cy);
  // Glow + ground shadow
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, w * 1.15);
  glow.addColorStop(0, 'rgba(255,210,62,0.5)');
  glow.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, w * 1.15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(30,10,40,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, w * 0.62 - bob, w * 0.42, w * 0.1, 0, 0, TAU);
  ctx.fill();
  ctx.scale(squash, 1);
  const grad = ctx.createLinearGradient(-w / 2, -w / 2, w / 2, w / 2);
  grad.addColorStop(0, '#ffe9b0');
  grad.addColorStop(0.5, '#ffb03a');
  grad.addColorStop(1, '#ff7a45');
  ctx.fillStyle = grad;
  rr(ctx, -w / 2, -w / 2, w, w, w * 0.18);
  ctx.fill();
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = Math.max(2, w * 0.06);
  ctx.stroke();
  ctx.fillStyle = '#7a2a10';
  ctx.font = `900 ${w * 0.72}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, w * 0.04);
  ctx.restore();
}

export function drawCoin(ctx, x, y, w, time, phase) {
  const spin = Math.abs(Math.cos(time * 4 + phase));
  const cy = y - w * 0.55 + Math.sin(time * 3 + phase) * w * 0.06;
  ctx.save();
  ctx.translate(x, cy);
  ctx.scale(Math.max(0.18, spin), 1);
  const grad = ctx.createRadialGradient(-w * 0.15, -w * 0.15, 2, 0, 0, w / 2);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.6, '#ffd23e');
  grad.addColorStop(1, '#e8960c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, w / 2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#b56a00';
  ctx.lineWidth = Math.max(1.5, w * 0.07);
  ctx.stroke();
  ctx.fillStyle = '#b56a00';
  ctx.font = `900 ${w * 0.58}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☀', 0, w * 0.03);
  ctx.restore();
}

export function drawKelpPeel(ctx, x, y, w, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(30,10,40,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.5, w * 0.13, 0, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU + Math.sin(time * 2 + i) * 0.08;
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 ? '#2ea85c' : '#3ecf6e';
    ctx.beginPath();
    ctx.ellipse(w * 0.3, 0, w * 0.34, w * 0.13, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#1e7a42';
  ctx.beginPath();
  ctx.arc(0, -w * 0.08, w * 0.16, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawCometConch(ctx, x, y, w, time) {
  ctx.save();
  ctx.translate(x, y - w * 0.5);
  // Flame trail
  const trail = ctx.createLinearGradient(0, 0, 0, w * 1.7);
  trail.addColorStop(0, 'rgba(255,170,70,0.9)');
  trail.addColorStop(1, 'rgba(255,80,40,0)');
  ctx.fillStyle = trail;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, 0);
  ctx.lineTo(w * 0.3, 0);
  ctx.lineTo(0, w * 1.7 + Math.sin(time * 30) * w * 0.15);
  ctx.closePath();
  ctx.fill();
  // Spiral shell
  const grad = ctx.createRadialGradient(-w * 0.15, -w * 0.15, 2, 0, 0, w / 2);
  grad.addColorStop(0, '#ffe9d6');
  grad.addColorStop(0.55, '#ff9a5c');
  grad.addColorStop(1, '#e6532e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, w / 2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,42,16,0.8)';
  ctx.lineWidth = Math.max(1.5, w * 0.06);
  for (const r of [0.36, 0.24, 0.13]) {
    ctx.beginPath();
    ctx.arc(0, 0, w * r, time * 6, time * 6 + Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}
