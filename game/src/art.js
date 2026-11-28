// Hand-drawn 2.5D canvas art for Gobble Past Moonrise. Golden hour by day,
// dusk purple, then moonrise night. Every character is drawn mid-action:
// sprinting, lunging, leaping, flying, stirring, rolling — never standing still.
import { W, H, GROUND_Y, LEGS } from './config.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function pill(ctx, text, cx, y, font, fg, bg, pad) {
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const p = pad == null ? 10 : pad;
  const w = tw + p * 2;
  const h = 30;
  ctx.fillStyle = bg || 'rgba(20,12,6,0.88)';
  rr(ctx, cx - w / 2, y, w, h, 15);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = fg || '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + h / 2 + 1);
  return { x: cx - w / 2, y, w, h };
}

export function label(ctx, text, x, y, font, fg, bg) {
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = bg || 'rgba(20,12,6,0.85)';
  rr(ctx, x - 8, y - 15, tw + 16, 30, 14);
  ctx.fill();
  ctx.fillStyle = fg || '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

export function speech(ctx, text, x, y, tailDown) {
  ctx.font = 'bold 15px Georgia, serif';
  const tw = ctx.measureText(text).width;
  const w = tw + 24;
  const h = 34;
  const bx = Math.max(8, Math.min(W - w - 8, x - w / 2));
  ctx.fillStyle = 'rgba(255,248,230,0.96)';
  rr(ctx, bx, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx + w / 2 - 8, y + h - 1);
  ctx.lineTo(bx + w / 2, y + h + (tailDown ? 12 : -12));
  ctx.lineTo(bx + w / 2 + 8, y + h - 1);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,248,230,0.96)';
  ctx.fill();
  ctx.fillStyle = '#4a2c12';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2, y + h / 2 + 1);
  return { x: bx, y, w, h };
}

// ---- sky, sun/moon, far layers ------------------------------------------
export function drawSky(ctx, leg, t, rng) {
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, leg.sky[0]);
  g.addColorStop(0.55, leg.sky[1]);
  g.addColorStop(1, leg.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 430);
  if (leg.time === 'night') {
    // stars
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173.3) % W;
      const sy = (i * 97.7) % 200 + 8;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i));
      ctx.globalAlpha = tw * 0.9;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun or moon
  if (leg.time === 'golden') {
    const sx = 1050, sy = 92;
    const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 90);
    sg.addColorStop(0, 'rgba(255,236,170,0.95)');
    sg.addColorStop(0.35, 'rgba(255,200,90,0.55)');
    sg.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - 95, sy - 95, 190, 190);
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath(); ctx.arc(sx, sy, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  } else {
    const mx = 1050, my = leg.time === 'dusk' ? 150 : 96;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
    mg.addColorStop(0, 'rgba(235,240,255,0.75)');
    mg.addColorStop(0.4, 'rgba(200,215,255,0.28)');
    mg.addColorStop(1, 'rgba(200,215,255,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(mx - 135, my - 135, 270, 270);
    ctx.fillStyle = '#eef1ff';
    ctx.beginPath(); ctx.arc(mx, my, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d5dcf2';
    ctx.beginPath(); ctx.arc(mx - 14, my - 8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 12, my + 14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 18, my - 16, 5, 0, Math.PI * 2); ctx.fill();
  }
  // clouds / birds in the sky band (sky is filled, never empty)
  ctx.fillStyle = leg.time === 'night' ? 'rgba(120,130,180,0.5)' : 'rgba(255,220,160,0.75)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * (6 + i * 3)) % (W + 260)) - 130;
    const cy = 46 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = leg.time === 'night' ? '#cfd6f2' : '#5a3a1a';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 260 + t * 22) % (W + 120)) - 60;
    const by = 120 + (i % 3) * 34;
    const flap = Math.sin(t * 6 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by + flap);
    ctx.quadraticCurveTo(bx, by - 6, bx, by);
    ctx.quadraticCurveTo(bx, by - 6, bx + 12, by + flap);
    ctx.stroke();
  }
}

export function drawFarLayer(ctx, leg, scroll, t) {
  // distant fence line + barn silhouette + hills, parallax 0.25
  const off = (scroll * 0.25) % 160;
  ctx.fillStyle = leg.far;
  ctx.beginPath();
  ctx.moveTo(0, 400);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 396 + Math.sin(x * 0.01 + 1) * 8);
  ctx.lineTo(W, 470); ctx.lineTo(0, 470); ctx.closePath();
  ctx.fill();
  // barn silhouette
  const bx = 880 - off * 0.4;
  ctx.fillStyle = 'rgba(60,32,16,0.85)';
  ctx.fillRect(bx, 300, 150, 104);
  ctx.beginPath();
  ctx.moveTo(bx - 10, 302); ctx.lineTo(bx + 75, 252); ctx.lineTo(bx + 160, 302);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = leg.time === 'night' ? 'rgba(255,214,120,0.9)' : 'rgba(255,240,190,0.85)';
  ctx.fillRect(bx + 60, 340, 28, 34);
  // fence line
  ctx.strokeStyle = '#4a2c12';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 428); ctx.lineTo(W, 428); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 448); ctx.lineTo(W, 448); ctx.stroke();
  ctx.lineWidth = 6;
  for (let x = -off; x < W + 160; x += 160) {
    ctx.beginPath(); ctx.moveTo(x, 412); ctx.lineTo(x, 462); ctx.stroke();
  }
  // corn rows converging toward the horizon (depth)
  ctx.strokeStyle = leg.time === 'night' ? 'rgba(90,110,60,0.8)' : 'rgba(120,140,50,0.9)';
  ctx.lineWidth = 3;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 60, 470);
    ctx.lineTo(W / 2 + i * 190, 600);
    ctx.stroke();
  }
}

export function drawGround(ctx, leg, scroll, t, night) {
  const g = ctx.createLinearGradient(0, 470, 0, H);
  g.addColorStop(0, leg.ground);
  g.addColorStop(1, night ? '#241a10' : '#5f3a18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 470, W, H - 470);
  // ground texture: straw, kernels, pebbles, skid marks
  ctx.fillStyle = 'rgba(255,220,140,0.35)';
  const off = scroll % 90;
  for (let i = 0; i < 40; i++) {
    const x = ((i * 97 + 31) % (W + 90)) - off;
    const y = 490 + ((i * 53) % 200);
    ctx.fillRect(x, y, 14, 2);
    ctx.fillRect(x + 4, y + 8, 9, 2);
  }
  ctx.fillStyle = 'rgba(40,22,8,0.5)';
  for (let i = 0; i < 24; i++) {
    const x = ((i * 151 + 77) % (W + 90)) - off;
    const y = 500 + ((i * 71) % 190);
    ctx.beginPath(); ctx.ellipse(x, y, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // long soft shadows
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(300, GROUND_Y + 26, 120, 10, 0, 0, Math.PI * 2); ctx.fill();
}

// Creek with moon reflections (leg 6)
export function drawCreek(ctx, scroll, t, moonX) {
  const g = ctx.createLinearGradient(0, 500, 0, 660);
  g.addColorStop(0, '#16264e');
  g.addColorStop(1, '#0a1230');
  ctx.fillStyle = g;
  ctx.fillRect(0, 500, W, 160);
  ctx.fillStyle = 'rgba(220,230,255,0.75)';
  for (let i = 0; i < 14; i++) {
    const x = ((i * 197 + 40) % (W + 120)) - ((scroll * 0.6) % 120);
    const y = 516 + (i % 5) * 26;
    const w = 60 - (i % 5) * 8;
    ctx.globalAlpha = 0.35 + 0.3 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillRect(x, y, w, 3);
  }
  ctx.globalAlpha = 1;
  // moon reflection column
  ctx.fillStyle = 'rgba(238,241,255,0.5)';
  for (let i = 0; i < 8; i++) {
    const w = 90 - i * 8;
    ctx.fillRect(moonX - w / 2 + Math.sin(t + i) * 6, 505 + i * 18, w, 4);
  }
  // plank bridge planks
  ctx.fillStyle = '#7a5230';
  for (let i = 0; i < 9; i++) {
    const x = 180 + i * 105 - ((scroll * 0.9) % 105);
    ctx.fillRect(x, 500, 92, 14);
    ctx.fillStyle = '#5d3c20';
    ctx.fillRect(x, 500, 92, 3);
    ctx.fillStyle = '#7a5230';
  }
}

// Fireflies (night legs)
export function drawFireflies(ctx, t, count) {
  for (let i = 0; i < count; i++) {
    const x = (i * 211 + Math.sin(t * 0.7 + i * 2.1) * 40 + 1200) % W;
    const y = 180 + ((i * 137) % 300) + Math.sin(t * 1.1 + i) * 22;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i * 1.7));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a * 0.25;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- characters: all drawn mid-action ------------------------------------
export function drawTurkey(ctx, x, y, s, t, opts) {
  // Gobble sprinting: lean forward, stride legs, tucked wings, streaming
  // tail, flying feathers, dust puffs. y is ground line.
  opts = opts || {};
  const run = opts.runPhase == null ? t * 14 : opts.runPhase;
  const lean = opts.sliding ? 0.5 : 0.28;
  const bodyY = y - 46 * s - (opts.sliding ? -14 * s : Math.abs(Math.sin(run)) * 4 * s);
  ctx.save();
  ctx.translate(x, bodyY);
  ctx.rotate(lean);
  ctx.scale(s, s);
  // streaming tail feathers
  ctx.strokeStyle = '#7a3b12';
  ctx.lineWidth = 7;
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.22;
    ctx.beginPath();
    ctx.moveTo(-34, -6);
    ctx.lineTo(-34 - 34 * Math.cos(a), -6 - 30 * Math.sin(a) - 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a4a1a';
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.22;
    ctx.beginPath();
    ctx.ellipse(-52 - 6 * Math.cos(a), -16 - 10 * Math.sin(a), 9, 5, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // body
  const bg = ctx.createLinearGradient(-30, -30, 30, 30);
  bg.addColorStop(0, '#a8622a');
  bg.addColorStop(1, '#6e3a14');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 26, -0.15, 0, Math.PI * 2); ctx.fill();
  // wing tucked, mid-flap
  const flap = Math.sin(run * 1.6) * 10;
  ctx.fillStyle = '#7a4416';
  ctx.beginPath();
  ctx.ellipse(-4, -4 + flap * 0.4, 22, 12, -0.5 + flap * 0.02, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98a3a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-18, -2); ctx.lineTo(8, -10 + flap * 0.4); ctx.stroke();
  // neck + head
  ctx.strokeStyle = '#a8622a';
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(24, -14); ctx.quadraticCurveTo(34, -34, 30, -44); ctx.stroke();
  ctx.fillStyle = '#b06a2e';
  ctx.beginPath(); ctx.arc(30, -48, 13, 0, Math.PI * 2); ctx.fill();
  // beak + wattle + snood
  ctx.fillStyle = '#e8a020';
  ctx.beginPath(); ctx.moveTo(40, -50); ctx.lineTo(56, -45); ctx.lineTo(40, -41); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath(); ctx.ellipse(34, -38, 4, 8, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(28, -60, 3, 6, 0.4, 0, Math.PI * 2); ctx.fill();
  // eye, wide and determined
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(34, -52, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.arc(36, -52, 2.4, 0, Math.PI * 2); ctx.fill();
  // stride legs
  const l1 = Math.sin(run) * 16;
  const l2 = Math.sin(run + Math.PI) * 16;
  ctx.strokeStyle = '#e8a020';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-6, 22); ctx.lineTo(-6 + l1, 46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 22); ctx.lineTo(6 + l2, 46); ctx.stroke();
  ctx.fillStyle = '#e8a020';
  ctx.beginPath(); ctx.ellipse(-6 + l1, 46, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6 + l2, 46, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // flying feathers + dust puffs (outside the rotated frame)
  ctx.fillStyle = 'rgba(200,140,70,0.9)';
  for (let i = 0; i < 3; i++) {
    const fx = x - 60 - ((t * 120 + i * 47) % 90);
    const fy = y - 30 - i * 18 + Math.sin(t * 5 + i * 2) * 6;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(t * 2 + i);
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(214,178,120,0.5)';
  for (let i = 0; i < 3; i++) {
    const dx = x - 26 - i * 22 + Math.sin(t * 3 + i) * 4;
    ctx.beginPath(); ctx.arc(dx, y + 2 - i * 3, 7 - i * 1.5, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawHank(ctx, x, y, s, t, opts) {
  // Farmer Hank Bramble LUNGING: reaching arm, hat sliding off, sweat drop,
  // motion lines. y is ground line.
  opts = opts || {};
  const lunge = opts.lunge == null ? Math.sin(t * 3) * 0.15 : opts.lunge;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(0.12 + lunge);
  // motion lines behind
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-70 - i * 12, -60 + i * 26);
    ctx.lineTo(-44 - i * 12, -60 + i * 26);
    ctx.stroke();
  }
  // legs mid-stride
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-4, -46); ctx.lineTo(-22, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -46); ctx.lineTo(20, -2); ctx.stroke();
  // body: overalls + shirt
  ctx.fillStyle = '#4a6a9e';
  ctx.beginPath(); ctx.ellipse(0, -66, 22, 26, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.ellipse(0, -84, 24, 16, 0.1, 0, Math.PI * 2); ctx.fill();
  // reaching arm forward
  ctx.strokeStyle = '#c94f38';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(14, -86); ctx.lineTo(52, -96); ctx.stroke();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(55, -97, 7, 0, Math.PI * 2); ctx.fill();
  // back arm pumping
  ctx.beginPath(); ctx.moveTo(-16, -84); ctx.lineTo(-38, -62); ctx.stroke();
  // head
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(6, -108, 15, 0, Math.PI * 2); ctx.fill();
  // beard
  ctx.fillStyle = '#8a6a3a';
  ctx.beginPath(); ctx.ellipse(10, -96, 10, 8, 0.3, 0, Math.PI * 2); ctx.fill();
  // hat sliding off, tilted
  ctx.save();
  ctx.translate(2, -122);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#6e4a1c';
  ctx.beginPath(); ctx.ellipse(0, 0, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-13, -12, 26, 12);
  ctx.restore();
  // sweat drop flying off
  ctx.fillStyle = '#bfe3ff';
  ctx.beginPath(); ctx.ellipse(26, -128, 4, 6, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBiscuit(ctx, x, y, s, t) {
  // Biscuit the dog LEAPING mid-air, ears back, tongue out.
  ctx.save();
  ctx.translate(x, y - 30 * s);
  ctx.scale(s, s);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#c98a4a';
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(30, -12, 12, 10, 0.4, 0, Math.PI * 2); ctx.fill();
  // ears streaming back
  ctx.fillStyle = '#8a5a2a';
  ctx.beginPath(); ctx.ellipse(24, -22, 10, 5, -0.7, 0, Math.PI * 2); ctx.fill();
  // legs tucked / stretched in leap
  ctx.strokeStyle = '#c98a4a';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-20, 8); ctx.lineTo(-38, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, 8); ctx.lineTo(34, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-30, -14); ctx.stroke();
  // tail wagging
  ctx.beginPath(); ctx.moveTo(-28, -4); ctx.quadraticCurveTo(-44, -18 + Math.sin(t * 12) * 6, -48, -26); ctx.stroke();
  // tongue
  ctx.fillStyle = '#e86a7a';
  ctx.beginPath(); ctx.ellipse(42, -8, 8, 3.5, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.arc(34, -14, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawDaffodil(ctx, x, y, s, t) {
  // Daffodil the duckling scout FLYING, wings spread, never still.
  const flap = Math.sin(t * 16) * 0.9;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // wings spread
  ctx.fillStyle = '#f7e9a0';
  ctx.save(); ctx.rotate(-0.5 - flap * 0.4); ctx.beginPath(); ctx.ellipse(-14, -6, 20, 8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.rotate(0.5 + flap * 0.4); ctx.beginPath(); ctx.ellipse(-10, -14, 20, 8, -1.1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // body
  ctx.fillStyle = '#f2d95c';
  ctx.beginPath(); ctx.ellipse(0, 0, 18, 12, -0.2, 0, Math.PI * 2); ctx.fill();
  // head
  ctx.beginPath(); ctx.arc(16, -8, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8912a';
  ctx.beginPath(); ctx.moveTo(23, -10); ctx.lineTo(33, -7); ctx.lineTo(23, -4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.arc(19, -10, 2, 0, Math.PI * 2); ctx.fill();
  // tail
  ctx.fillStyle = '#e8c84a';
  ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-28, -6); ctx.lineTo(-26, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawMarge(ctx, x, y, s, t, throwing) {
  // Cook Marge STIRRING with steam, or THROWING a pie mid-air.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // dress + apron
  ctx.fillStyle = '#7a4a7e';
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(-30, -70, -12, -78); ctx.lineTo(12, -78); ctx.quadraticCurveTo(30, -70, 22, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath(); ctx.moveTo(-14, -76); ctx.lineTo(14, -76); ctx.lineTo(18, -20); ctx.lineTo(-18, -20); ctx.closePath(); ctx.fill();
  // head + bun + cap
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(0, -92, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a8a8a';
  ctx.beginPath(); ctx.arc(-2, -104, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath(); ctx.ellipse(0, -102, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  // arm stirring a pot (or throwing)
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 8;
  if (throwing) {
    ctx.beginPath(); ctx.moveTo(12, -70); ctx.lineTo(34, -96); ctx.stroke();
  } else {
    const sw = Math.sin(t * 8) * 6;
    ctx.beginPath(); ctx.moveTo(12, -70); ctx.lineTo(30, -48 + sw); ctx.stroke();
    // pot + steam
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath(); ctx.ellipse(34, -44, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(28 + i * 7, -54);
      ctx.quadraticCurveTo(30 + i * 7 + Math.sin(t * 4 + i) * 4, -66, 28 + i * 7, -78);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawGus(ctx, x, y, s, t) {
  // Gus the pig, BIG with a visible body, tripping over a pumpkin.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(0.12);
  ctx.fillStyle = '#e89aa8';
  ctx.beginPath(); ctx.ellipse(0, -34, 52, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(48, -40, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
  // snout
  ctx.fillStyle = '#d97a8c';
  ctx.beginPath(); ctx.ellipse(64, -40, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a4a5a';
  ctx.beginPath(); ctx.arc(62, -42, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(67, -42, 2, 0, Math.PI * 2); ctx.fill();
  // ear + eye
  ctx.fillStyle = '#d97a8c';
  ctx.beginPath(); ctx.moveTo(40, -54); ctx.lineTo(48, -68); ctx.lineTo(54, -52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.arc(50, -46, 3, 0, Math.PI * 2); ctx.fill();
  // curly tail
  ctx.strokeStyle = '#d97a8c';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-52, -40, 8, 0, Math.PI * 1.6); ctx.stroke();
  // legs, one tripping forward
  ctx.strokeStyle = '#d97a8c';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(-34, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -6); ctx.lineTo(44, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-8, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(14, 0); ctx.stroke();
  ctx.restore();
}

export function drawHenrietta(ctx, x, y, s, t, gesturing) {
  // Henrietta the hen, flock leader, mid-gesture with a wing raised.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath(); ctx.ellipse(0, -26, 26, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, -46, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath(); ctx.ellipse(16, -56, 6, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a020';
  ctx.beginPath(); ctx.moveTo(25, -48); ctx.lineTo(35, -45); ctx.lineTo(25, -42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.arc(19, -48, 2, 0, Math.PI * 2); ctx.fill();
  // raised wing gesturing
  const gw = gesturing ? Math.sin(t * 5) * 0.3 : 0;
  ctx.fillStyle = '#e8dcc0';
  ctx.save();
  ctx.translate(-14, -30);
  ctx.rotate(-1.1 - gw);
  ctx.beginPath(); ctx.ellipse(0, -12, 8, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#e8a020';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-10, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(10, 0); ctx.stroke();
  ctx.restore();
}

export function drawWaffles(ctx, x, y, s, t) {
  // Waffles the duck floating on a plank on the creek.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#8a6238';
  ctx.beginPath(); ctx.ellipse(0, 6, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e4a26';
  ctx.fillRect(-44, 2, 88, 4);
  // duck body
  ctx.fillStyle = '#4a7a9e';
  ctx.beginPath(); ctx.ellipse(0, -12, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(18, -26, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8912a';
  ctx.beginPath(); ctx.moveTo(26, -28); ctx.lineTo(38, -24); ctx.lineTo(26, -20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.arc(21, -28, 2.2, 0, Math.PI * 2); ctx.fill();
  // wing paddling
  const pad = Math.sin(t * 6) * 5;
  ctx.fillStyle = '#3a5a7a';
  ctx.beginPath(); ctx.ellipse(-4, -8 + pad, 14, 7, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBramble(ctx, x, y, s, t) {
  // Bramble the goat headbutting a fence.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath(); ctx.ellipse(0, -30, 34, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(32, -44, 14, 12, 0.3, 0, Math.PI * 2); ctx.fill();
  // horns
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(28, -54); ctx.quadraticCurveTo(34, -66, 26, -68); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(38, -54); ctx.quadraticCurveTo(46, -64, 40, -68); ctx.stroke();
  // beard + eye
  ctx.fillStyle = '#c9bda0';
  ctx.beginPath(); ctx.ellipse(40, -34, 5, 7, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.arc(36, -46, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8e0cc';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-20, -10); ctx.lineTo(-24, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -10); ctx.lineTo(20, 0); ctx.stroke();
  ctx.restore();
}

export function drawChicken(ctx, x, y, s, t, seed) {
  // A chicken SCATTERING wings-up with feathers in the air.
  const fl = Math.sin(t * 14 + seed) * 0.8;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath(); ctx.ellipse(0, -12, 12, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(9, -22, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath(); ctx.ellipse(9, -27, 3.5, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a020';
  ctx.beginPath(); ctx.moveTo(14, -23); ctx.lineTo(19, -21); ctx.lineTo(14, -19); ctx.closePath(); ctx.fill();
  // wings up
  ctx.fillStyle = '#e8dcc0';
  ctx.save(); ctx.rotate(-0.8 - fl * 0.3); ctx.beginPath(); ctx.ellipse(-8, -18, 5, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.rotate(0.6 + fl * 0.3); ctx.beginPath(); ctx.ellipse(6, -18, 5, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#e8a020';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-3, -3); ctx.lineTo(-4, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3, -3); ctx.lineTo(4, 0); ctx.stroke();
  ctx.restore();
  // a feather in the air
  ctx.fillStyle = 'rgba(242,234,216,0.95)';
  ctx.save();
  ctx.translate(x + 18, y - 34 + Math.sin(t * 3 + seed) * 4);
  ctx.rotate(t + seed);
  ctx.beginPath(); ctx.ellipse(0, 0, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- items ----------------------------------------------------------------
export function drawCorn(ctx, x, y, s, gold, t) {
  const bob = Math.sin(t * 4 + x * 0.1) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  if (gold) {
    ctx.shadowColor = '#ffd94a';
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = gold ? '#ffd94a' : '#f2b63a';
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = gold ? '#c98a10' : '#c98a1a';
  for (let r = -1; r <= 1; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.beginPath(); ctx.arc(r * 5, -8 + c * 8, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#5a8a2a';
  ctx.beginPath(); ctx.moveTo(-6, -13); ctx.lineTo(-12, -22); ctx.lineTo(-2, -16); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6, -13); ctx.lineTo(12, -22); ctx.lineTo(2, -16); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawKnife(ctx, x, y, s, angle, t) {
  // Knife MID-FLIGHT with a motion trail — never resting.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(-26, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-44, -6); ctx.lineTo(-22, -6); ctx.stroke();
  // blade
  const bg = ctx.createLinearGradient(0, -8, 0, 8);
  bg.addColorStop(0, '#f2f4f6');
  bg.addColorStop(1, '#9aa4ae');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(-24, -6); ctx.lineTo(16, -6); ctx.lineTo(30, 0); ctx.lineTo(16, 6); ctx.lineTo(-24, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-40, -4, 16, 8);
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(-28, -4, 3, 8);
  ctx.restore();
}

export function drawPumpkin(ctx, x, y, s, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  const g = ctx.createRadialGradient(-6, -8, 4, 0, 0, 26);
  g.addColorStop(0, '#ff9a3a');
  g.addColorStop(1, '#d96a12');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b34d0a';
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.ellipse(i * 8, 0, 6, 20, 0, 0, Math.PI); ctx.stroke();
  }
  ctx.strokeStyle = '#4a7a2a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(4, -28, 10, -28); ctx.stroke();
  ctx.restore();
}

export function drawGravyPuddle(ctx, x, y, w) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, w / 2);
  g.addColorStop(0, '#8a5a2a');
  g.addColorStop(0.7, '#6e4420');
  g.addColorStop(1, 'rgba(110,68,32,0.15)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, w / 2, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,160,0.35)';
  ctx.beginPath(); ctx.ellipse(x - w / 5, y - 3, w / 6, 3, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawFlag(ctx, x, y, s, t) {
  const wave = Math.sin(t * 8) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#fff8e0';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(26, -28 + wave);
  ctx.lineTo(0, -20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawOven(ctx, x, y, s, flaring, t) {
  // A barn oven, flaring with flames and sparks when the rush is on.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#4a4a4a';
  rr(ctx, -70, -150, 140, 150, 10);
  ctx.fill();
  ctx.fillStyle = '#2a2a2a';
  rr(ctx, -56, -120, 112, 70, 8);
  ctx.fill();
  if (flaring) {
    const f = 0.7 + 0.3 * Math.sin(t * 11);
    // glow spilling out of the oven mouth
    const og = ctx.createRadialGradient(0, -85, 6, 0, -85, 110);
    og.addColorStop(0, 'rgba(255,180,60,0.55)');
    og.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = og;
    ctx.fillRect(-110, -195, 220, 220);
    const fg = ctx.createLinearGradient(0, -120, 0, -50);
    fg.addColorStop(0, 'rgba(255,220,90,0.95)');
    fg.addColorStop(0.5, 'rgba(255,120,30,0.9)');
    fg.addColorStop(1, 'rgba(200,40,10,0.85)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-50, -54);
    ctx.quadraticCurveTo(-30, -110 * f, -10, -60);
    ctx.quadraticCurveTo(0, -120 * f, 12, -62);
    ctx.quadraticCurveTo(30, -105 * f, 50, -54);
    ctx.closePath(); ctx.fill();
    // flames licking up out of the mouth, above the oven top
    ctx.fillStyle = 'rgba(255,150,40,0.9)';
    for (let i = -1; i <= 1; i++) {
      const fx = i * 26;
      const fh = (34 + 14 * Math.sin(t * 10 + i * 2.4)) * f;
      ctx.beginPath();
      ctx.moveTo(fx - 12, -118);
      ctx.quadraticCurveTo(fx, -118 - fh, fx + 12, -118);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd94a';
    for (let i = 0; i < 10; i++) {
      const sx = -50 + i * 11 + Math.sin(t * 9 + i * 2) * 5;
      const sy = -140 - ((t * 70 + i * 29) % 70);
      ctx.globalAlpha = 0.9 - (sy + 140) / 90;
      ctx.fillRect(sx, sy, 3, 3);
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.ellipse(0, -85, 40, 22, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#8a8a8a';
  ctx.fillRect(-70, -150, 140, 10);
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.arc(56, -140, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawLantern(ctx, x, y, s, t) {
  const glow = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.globalAlpha = 0.25 * glow;
  ctx.fillStyle = '#ffcf6a';
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -34); ctx.stroke();
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(-12, -24, 24, 6);
  ctx.fillStyle = '#ffcf6a';
  rr(ctx, -10, -18, 20, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(-12, 8, 24, 5);
  ctx.restore();
}
