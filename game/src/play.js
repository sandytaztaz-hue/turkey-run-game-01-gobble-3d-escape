// Play screen: renders the scrolling world and the slim HUD bar.
// HUD: score, corn, combo + gold timer, hearts, HANK meter, GOBBLE meter,
// burst tokens, pardon moon token, sound toggle. One bar, ~56px.
import { W, H, HUD_H, GROUND_Y, LEGS, FEATS } from './config.js';
import * as art from './art.js';
import { AudioBus } from './audio.js';

export function drawPlay(ctx, G, dt) {
  const p = G.play;
  const run = G.run;
  const leg = p.leg;
  const t = G.time;
  ctx.save();
  if (p.shake > 0) {
    ctx.translate((Math.sin(t * 47) * 4), (Math.cos(t * 39) * 3));
  }
  art.drawSky(ctx, leg, t + p.dist * 0.002, p.rng);
  art.drawFarLayer(ctx, leg, p.dist, t);
  art.drawGround(ctx, leg, p.dist, t, leg.time === 'night');
  if (leg.id === 5) art.drawCreek(ctx, p.dist, t, 1050);
  if (leg.time === 'night') art.drawFireflies(ctx, t, leg.id === 5 ? 26 : 14);

  const night = leg.time === 'night';
  // night darkness overlay with a lantern glow around Gobble
  if (night) {
    ctx.fillStyle = 'rgba(8,10,30,0.28)';
    ctx.fillRect(0, 0, W, H);
    const lg = ctx.createRadialGradient(p.player.x, GROUND_Y - 60, 20, p.player.x, GROUND_Y - 60, 260);
    lg.addColorStop(0, 'rgba(255,220,140,0.20)');
    lg.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(p.player.x - 260, GROUND_Y - 320, 520, 520);
  }

  // the barn interior (leg 4): ovens, shelves, wall band, Marge
  if (leg.id === 3) drawBarnInterior(ctx, p, t);

  // orchard trees (leg 5) and cornfield rows (leg 2)
  if (leg.id === 4) drawOrchard(ctx, p, t);
  if (leg.id === 1) drawCornRows(ctx, p, t);

  // gravy puddles
  for (const pud of p.puddles) art.drawGravyPuddle(ctx, pud.x, pud.y, pud.w);

  // corn
  for (const c of p.corns) art.drawCorn(ctx, c.x, c.y, 1, c.gold || p.comboTier >= 5, t);

  // hazards
  for (const hz of p.hazards) drawHazard(ctx, p, hz, t);

  // Daffodil scout: flies ahead, flags the next hazard
  drawDaffodilScout(ctx, p, t);

  // helpers in play
  if (leg.id === 5) art.drawWaffles(ctx, 1080, 540, 1.1, t);
  if (leg.id === 1 && p.dist < 200) art.drawBramble(ctx, 700, GROUND_Y, 1.1, t);
  if (leg.id === 6) {
    for (const f of p.flock) {
      art.drawTurkey(ctx, f.x, GROUND_Y, 0.85, t, { runPhase: f.phase });
    }
  }

  // decoys (feather burst)
  for (const d of p.decoys) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - d.t);
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.stroke();
    art.drawTurkey(ctx, d.x, GROUND_Y + 60, 0.9, t, { runPhase: t * 10 });
    ctx.restore();
  }

  // Hank chasing behind, Biscuit leaping beside him
  const hankX = p.player.x - 190 - (p.hankGap - 50) * 2.4;
  art.drawHank(ctx, Math.max(60, hankX), GROUND_Y, 1.15, t, { lunge: p.hankLunge });
  art.drawBiscuit(ctx, Math.max(120, hankX + 70), GROUND_Y, 0.9, t);

  // Gobble — always with a clear radius; at night a warm glow keeps him readable
  const pl = p.player;
  const gy = GROUND_Y + pl.y;
  if (night) {
    const gg = ctx.createRadialGradient(pl.x, gy - 50, 10, pl.x, gy - 50, 190);
    gg.addColorStop(0, 'rgba(255,214,140,0.42)');
    gg.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = gg;
    ctx.fillRect(pl.x - 190, gy - 240, 380, 380);
  }
  if (pl.invuln > 0 && Math.floor(t * 12) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  art.drawTurkey(ctx, pl.x, gy, 1.15, t, { runPhase: pl.runPhase, sliding: pl.sliding });
  ctx.globalAlpha = 1;

  // particles
  for (const pt of p.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Hank's lantern cone (leg 6, Midnight Harvest)
  if (leg.id === 5 && p.rush && p.rush.name === 'THE MIDNIGHT HARVEST') {
    const cx = p.coneX || 500;
    const cg = ctx.createLinearGradient(cx, 80, cx, GROUND_Y);
    cg.addColorStop(0, 'rgba(255,220,130,0.30)');
    cg.addColorStop(1, 'rgba(255,220,130,0.05)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(cx - 26, 90);
    ctx.lineTo(cx - 120, GROUND_Y);
    ctx.lineTo(cx + 120, GROUND_Y);
    ctx.lineTo(cx + 26, 90);
    ctx.closePath();
    ctx.fill();
    art.drawLantern(ctx, cx, 110, 1, t);
    if (p.inConeT > 0.4) {
      art.label(ctx, 'IN THE LIGHT! RUN!', cx, 150, 'bold 15px Georgia, serif', '#ffd94a');
    }
  }

  // rush banner on a wooden sign in the field (never over the HUD)
  if (p.rushBannerT > 0 && p.rush) {
    drawRushSign(ctx, p.rush.name, 640, 470);
  }

  // callout bubbles from characters
  if (p.calloutT > 0 && p.callout) {
    const who = p.callout.who;
    const cx = who === 'Hank' ? Math.max(200, hankX + 40) : who === 'Marge' ? 1080 : who === 'Gus' ? 900 : pl.x + 90;
    const cy = who === 'Hank' ? GROUND_Y - 190 : who === 'Marge' ? 250 : GROUND_Y - 200;
    art.speech(ctx, p.callout.text, cx, cy, true);
  }
  if (p.slideCalloutT > 0) {
    art.pill(ctx, 'GRAVY SLIDE!', pl.x + 60, GROUND_Y - 170, 'bold 20px Georgia, serif', '#ffe9b0', 'rgba(110,68,32,0.92)');
  }
  if (p.comboLostT > 0 && Math.floor(t * 8) % 2 === 0) {
    art.pill(ctx, 'COMBO LOST', 640, 120, 'bold 18px Georgia, serif', '#ffb0a0', 'rgba(80,10,10,0.9)');
  }

  // Moonrise Pardon cinematic: moonlight burst + feathers
  if (p.pardonCine > 0) {
    const a = Math.min(1, p.pardonCine);
    ctx.fillStyle = 'rgba(238,241,255,' + (0.35 * a) + ')';
    ctx.fillRect(0, 0, W, H);
    const mg = ctx.createRadialGradient(pl.x, GROUND_Y - 90, 10, pl.x, GROUND_Y - 90, 300);
    mg.addColorStop(0, 'rgba(255,255,255,0.9)');
    mg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(pl.x - 300, GROUND_Y - 390, 600, 600);
    art.pill(ctx, 'THE MOONRISE PARDON', 640, 200, 'bold 26px Georgia, serif', '#fff6d8', 'rgba(20,24,60,0.92)');
    art.pill(ctx, 'The Moonrise Gate grants Gobble one pardon — 5-second head start!', 640, 240, '16px Georgia, serif', '#ffe9b0');
  }

  // leg progress strip at the bottom
  const prog = Math.min(1, p.dist / leg.length);
  ctx.fillStyle = 'rgba(20,12,6,0.7)';
  ctx.fillRect(90, H - 26, W - 180, 10);
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(90, H - 26, (W - 180) * prog, 10);
  art.label(ctx, leg.name + '  •  ' + Math.round(p.dist) + 'm / ' + leg.length + 'm', 640, H - 44, '13px Georgia, serif', '#ffe9b0');

  ctx.restore();
  drawHUD(ctx, G);
}

function drawRushSign(ctx, name, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-8, 0, 16, 46);
  ctx.fillStyle = '#8a5a2a';
  art.rr(ctx, -190, -46, 380, 46, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd94a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 0, -22);
  ctx.restore();
}

function drawHazard(ctx, p, hz, t) {
  if (hz.kind === 'knife') art.drawKnife(ctx, hz.x, hz.y, 1, hz.angle + Math.sin(t * 3) * 0.1, t);
  else if (hz.kind === 'pumpkin') art.drawPumpkin(ctx, hz.x, hz.y, 1, hz.angle);
  else if (hz.kind === 'trap') {
    ctx.fillStyle = '#3a2c1c';
    ctx.beginPath(); ctx.moveTo(hz.x - 24, GROUND_Y); ctx.lineTo(hz.x, GROUND_Y - 26); ctx.lineTo(hz.x + 24, GROUND_Y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c9c9c9';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(hz.x + i * 9, GROUND_Y - 24); ctx.lineTo(hz.x + i * 9, GROUND_Y - 6); ctx.stroke();
    }
  } else if (hz.kind === 'apple') {
    ctx.fillStyle = '#d43d2a';
    ctx.beginPath(); ctx.arc(hz.x, hz.y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a1a10';
    ctx.beginPath(); ctx.arc(hz.x - 4, hz.y - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a7a2a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hz.x, hz.y - 12); ctx.lineTo(hz.x + 4, hz.y - 20); ctx.stroke();
  } else if (hz.kind === 'flame') {
    const f = 0.7 + 0.3 * Math.sin(t * 12 + hz.x);
    ctx.fillStyle = 'rgba(255,120,30,0.9)';
    ctx.beginPath();
    ctx.moveTo(hz.x - 22, GROUND_Y);
    ctx.quadraticCurveTo(hz.x - 10, GROUND_Y - 70 * f, hz.x, GROUND_Y - 20);
    ctx.quadraticCurveTo(hz.x + 10, GROUND_Y - 70 * f, hz.x + 22, GROUND_Y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.ellipse(hz.x, GROUND_Y - 18, 8, 12 * f, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDaffodilScout(ctx, p, t) {
  // Daffodil flies a few steps ahead and flags the next hazard.
  const dx = p.player.x + 250 + Math.sin(t * 2) * 12;
  const dy = GROUND_Y - 210 + Math.sin(t * 3) * 10;
  art.drawDaffodil(ctx, dx, dy, 1, t);
  let next = null;
  let best = 1e9;
  for (const hz of p.hazards) {
    if (hz.x > p.player.x + 40 && hz.x - p.player.x < best) { best = hz.x - p.player.x; next = hz; }
  }
  if (next) {
    const fy = next.kind === 'knife' ? next.y - 44 : GROUND_Y - 96;
    art.drawFlag(ctx, next.x, fy, 1.35, t);
    const word = next.kind === 'knife' ? 'Knife ahead!' : next.kind === 'trap' ? 'Trap!' : next.kind === 'pumpkin' ? 'Pumpkin rolling!' : next.kind === 'apple' ? 'Apple falling!' : 'Flames ahead!';
    if (p.rushBannerT <= 0) art.speech(ctx, word, dx + 40, dy - 56, false);
    p.scoutFlag = { kind: next.kind, x: next.x, word };
  } else {
    p.scoutFlag = null;
  }
}

function drawBarnInterior(ctx, p, t) {
  // The Old Barn: ovens flaring, shelves full of jars and pies, wall band
  // filled with hanging herbs, rope coil, pitchfork, wreath, second window.
  const flaring = p.rush && p.rush.name === "OVEN'S LAST CALL";
  // back wall
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(0, 150, W, 330);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let x = 0; x < W; x += 90) ctx.fillRect(x, 150, 4, 330);
  // wall band filled: hanging herbs, rope coil, pitchfork, wreath, window
  ctx.fillStyle = '#4a7a2a';
  for (let i = 0; i < 5; i++) {
    const hx = 60 + i * 30;
    ctx.beginPath(); ctx.ellipse(hx, 210, 10, 26, 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(330, 210, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(330, 210, 12, 0, Math.PI * 2); ctx.stroke();
  // pitchfork
  ctx.strokeStyle = '#8a8a8a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(420, 180); ctx.lineTo(420, 260); ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(420 + i * 8, 180); ctx.lineTo(420 + i * 8, 158); ctx.stroke();
  }
  // wreath
  ctx.strokeStyle = '#4a7a2a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(520, 205, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#d43d2a';
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    ctx.beginPath(); ctx.arc(520 + Math.cos(a) * 20, 205 + Math.sin(a) * 20, 4, 0, Math.PI * 2); ctx.fill();
  }
  // second small window with moonlight
  ctx.fillStyle = '#1d2b52';
  ctx.fillRect(600, 170, 54, 64);
  ctx.fillStyle = '#eef1ff';
  ctx.beginPath(); ctx.arc(627, 192, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 4;
  ctx.strokeRect(600, 170, 54, 64);
  // shelves full of jars and pies (top shelf kept clear of banners)
  for (const sy of [300, 380]) {
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(700, sy, 520, 10);
    for (let i = 0; i < 9; i++) {
      const jx = 716 + i * 56;
      const colors = ['#d97a3a', '#c9a86a', '#a85a5a', '#7a9a4a'];
      ctx.fillStyle = colors[i % 4];
      ctx.beginPath(); ctx.ellipse(jx, sy - 14, 12, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2c1c';
      ctx.fillRect(jx - 8, sy - 32, 16, 5);
    }
  }
  // pies on the lower shelf
  for (let i = 0; i < 4; i++) {
    const px = 740 + i * 110;
    ctx.fillStyle = '#c98a3a';
    ctx.beginPath(); ctx.ellipse(px, 372, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4a1a';
    ctx.beginPath(); ctx.ellipse(px, 372, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // ovens
  art.drawOven(ctx, 210, GROUND_Y, 1, flaring, t);
  art.drawOven(ctx, 1090, GROUND_Y, 1, flaring, t);
  // Marge stirring / throwing
  const throwing = p.rush && p.rush.name === "OVEN'S LAST CALL";
  art.drawMarge(ctx, 950, GROUND_Y, 1.05, t, throwing);
  if (throwing) {
    // pie mid-air
    const px = 950 - 120 - Math.sin(t * 2) * 40;
    const py = 380 + Math.sin(t * 2) * 20;
    ctx.fillStyle = '#c98a3a';
    ctx.beginPath(); ctx.ellipse(px, py, 26, 9, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4a1a';
    ctx.beginPath(); ctx.ellipse(px, py, 18, 5, 0.3, 0, Math.PI * 2); ctx.fill();
  }
  // a knife quivering in the wall, stuck from an earlier throw (clear wall space)
  const q = Math.sin(t * 22) * 2;
  ctx.save();
  ctx.translate(470, 235);
  ctx.rotate(0.5 + q * 0.01);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-18, 0); ctx.stroke();
  ctx.fillStyle = '#c9ced4';
  ctx.beginPath(); ctx.moveTo(-18, -5); ctx.lineTo(14, -5); ctx.lineTo(26, 0); ctx.lineTo(14, 5); ctx.lineTo(-18, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-32, -4, 14, 8);
  ctx.restore();
  // chickens scattering on the barn floor
  art.drawChicken(ctx, 520, GROUND_Y, 1, t, 1);
  art.drawChicken(ctx, 620, GROUND_Y, 0.9, t, 4);
  art.drawChicken(ctx, 760, GROUND_Y, 1, t, 7);
}

function drawOrchard(ctx, p, t) {
  // Apple trees with falling apples, ladders, hay bales.
  const off = (p.dist * 0.5) % 420;
  for (let i = -1; i < 4; i++) {
    const tx = i * 420 - off + 100;
    ctx.fillStyle = '#4a2c12';
    ctx.fillRect(tx - 10, 330, 20, 150);
    ctx.fillStyle = '#3a6a2a';
    ctx.beginPath(); ctx.arc(tx, 300, 74, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx - 50, 330, 44, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 50, 330, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d43d2a';
    for (let a = 0; a < 6; a++) {
      const ax = tx + Math.cos(a * 1.1) * 56;
      const ay = 300 + Math.sin(a * 1.3) * 40;
      ctx.beginPath(); ctx.arc(ax, ay, 8, 0, Math.PI * 2); ctx.fill();
    }
    // ladder leaning on the tree
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(tx + 60, 470); ctx.lineTo(tx + 90, 350); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx + 84, 470); ctx.lineTo(tx + 114, 350); ctx.stroke();
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(tx + 66 + r * 7, 448 - r * 30);
      ctx.lineTo(tx + 90 + r * 7, 448 - r * 30);
      ctx.stroke();
    }
  }
  // hay bales rolling
  for (let i = 0; i < 3; i++) {
    const bx = ((i * 520 + 300 - p.dist * 0.7) % (W + 300)) - 100;
    ctx.save();
    ctx.translate(bx, GROUND_Y - 8);
    ctx.rotate(p.dist * 0.002 + i);
    ctx.fillStyle = '#d9b45a';
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a8842a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function drawCornRows(ctx, p, t) {
  // Tall corn rows in depth, converging toward the horizon.
  const off = (p.dist * 0.6) % 130;
  for (let row = 0; row < 4; row++) {
    const baseY = 500 + row * 28;
    const h = 90 + row * 26;
    for (let i = -1; i < 12; i++) {
      const x = i * 130 - off + row * 40;
      const sway = Math.sin(t * 2 + i + row) * 6;
      ctx.strokeStyle = row % 2 ? '#5a8a2a' : '#6a9a32';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x + sway, baseY - h); ctx.stroke();
      ctx.fillStyle = '#f2b63a';
      ctx.beginPath(); ctx.ellipse(x + sway - 4, baseY - h * 0.6, 5, 10, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a7a2a';
      ctx.beginPath(); ctx.ellipse(x + sway + 8, baseY - h * 0.75, 12, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawHUD(ctx, G) {
  const run = G.run;
  const p = G.play;
  ctx.save();
  // slim bar
  ctx.fillStyle = 'rgba(24,14,6,0.92)';
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(0, HUD_H - 3, W, 3);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  let x = 16;
  // score
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('SCORE ' + run.score.toLocaleString('en-US'), x, 28);
  x += 190;
  // corn
  ctx.fillStyle = '#f2b63a';
  ctx.beginPath(); ctx.ellipse(x + 8, 28, 7, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(String(run.corn), x + 20, 28);
  x += 92;
  // combo meter + gold timer
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('COMBO x' + (p ? p.comboTier : 1), x, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x, 36, 110, 8);
  ctx.fillStyle = p && p.comboTier >= 5 ? '#ffd94a' : '#f2b63a';
  ctx.fillRect(x, 36, 110 * Math.min(1, (p ? p.comboStreak : 0) / 20), 8);
  if (p && p.comboTier >= 5) {
    ctx.fillStyle = '#ffd94a';
    ctx.fillRect(x, 48, 110 * Math.max(0, p.goldTimer / p.goldTimerMax), 4);
  }
  x += 132;
  // hearts
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < run.hearts ? '#e84a5a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x + i * 28, 28, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < run.hearts ? '#ff8a9a' : 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.arc(x + i * 28 - 3, 25, 3, 0, Math.PI * 2); ctx.fill();
  }
  x += 96;
  // HANK meter
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('HANK', x, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x, 26, 110, 9);
  ctx.fillStyle = '#e84a5a';
  ctx.fillRect(x, 26, 110 * Math.max(0, (p ? p.hankGap : 60) / 100), 9);
  x += 126;
  // GOBBLE meter (stun charge)
  ctx.fillText('GOBBLE', x, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x, 26, 110, 9);
  ctx.fillStyle = '#7ac9ff';
  ctx.fillRect(x, 26, 110 * (p && p.stunCharges > 0 ? 1 : 0), 9);
  x += 126;
  // burst tokens
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('BURST', x, 16);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = p && i < p.burstCharges ? '#ffd94a' : 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.arc(x + 12 + i * 22, 32, 8, 0, Math.PI * 2); ctx.fill();
  }
  x += 92;
  // pardon moon token
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(run.pardonUsed ? 'PARDON USED' : '1 PARDON', x, 16);
  ctx.fillStyle = run.pardonUsed ? 'rgba(255,255,255,0.25)' : '#eef1ff';
  ctx.beginPath(); ctx.arc(x + 26, 34, 12, 0, Math.PI * 2); ctx.fill();
  if (!run.pardonUsed) {
    ctx.fillStyle = '#c9d2f2';
    ctx.beginPath(); ctx.arc(x + 22, 30, 3, 0, Math.PI * 2); ctx.fill();
  }
  // sound toggle
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  art.rr(ctx, W - 52, 10, 40, 36, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(AudioBus.muted ? 'MUTE' : 'SOUND', W - 32, 29);
  ctx.textAlign = 'left';
  ctx.restore();
}
