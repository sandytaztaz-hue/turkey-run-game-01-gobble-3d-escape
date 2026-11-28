// Play screen: renders the scrolling world and the slim HUD bar.
// HUD: score, corn, combo + gold timer, hearts, HANK meter, GOBBLE meter,
// burst tokens, pardon moon token, sound toggle. One bar, ~56px.
import { W, H, HUD_H, GROUND_Y, LEGS, FEATS } from './config.js';
import * as art from './art.js';
import { AudioBus } from './audio.js';
import { renderPlay3D, blit3D } from './three3d.js';

export function drawPlay(ctx, G, dt) {
  const p = G.play;
  const run = G.run;
  const leg = p.leg;
  const t = G.time;
  ctx.save();
  if (p.shake > 0) {
    ctx.translate((Math.sin(t * 47) * 4), (Math.cos(t * 39) * 3));
  }
  // Real 3D world (Three.js) behind the 2D HUD and bubbles; if WebGL is
  // unavailable the painted world below is the fallback.
  const pl = p.player;
  const hankX = p.player.x - 190 - (p.hankGap - 50) * 2.4;
  const ok3d = renderPlay3D(G);
  if (ok3d) blit3D(ctx);
  if (!ok3d) {
  if (p.sanctuaryGolden) {
    // leg-7 Sanctuary Woods at golden hour: sun rays, hazy far trees,
    // warm path — the flock runs home in the light, no night overlay.
    art.drawSanctuaryWoods(ctx, t);
  } else {
    art.drawSky(ctx, leg, t + p.dist * 0.002, p.rng);
    art.drawFarLayer(ctx, leg, p.dist, t);
    art.drawGround(ctx, leg, p.dist, t, leg.time === 'night');
    if (leg.id === 5) art.drawCreek(ctx, p.dist, t, 1050);
    if (leg.time === 'night') art.drawFireflies(ctx, t, leg.id === 5 ? 26 : 14);
  }

  const night = leg.time === 'night' && !p.sanctuaryGolden;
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

  // Hank chasing behind, Biscuit leaping beside him — in the staged barn
  // tableau Hank lunges in from the right and Biscuit leaps over the table
  const hankX = p.player.x - 190 - (p.hankGap - 50) * 2.4;
  if (leg.id === 3 && p.tableau) {
    ctx.save();
    ctx.translate(2 * 990, 0); ctx.scale(-1, 1);
    art.drawHank(ctx, 990, GROUND_Y, 1.2, t, { lunge: 0.25 });
    ctx.restore();
    ctx.save();
    ctx.translate(2 * 850, 0); ctx.scale(-1, 1);
    art.drawBiscuit(ctx, 850, 470, 1.1, t);
    ctx.restore();
  } else {
    art.drawHank(ctx, Math.max(60, hankX), GROUND_Y, 1.15, t, { lunge: p.hankLunge });
    art.drawBiscuit(ctx, Math.max(120, hankX + 70), GROUND_Y, 0.9, t);
  }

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
  // staged barn tableau: Gobble BIG at the centre of the table
  const gobbleScale = (leg.id === 3 && p.tableau) ? 1.5 : 1.15;
  art.drawTurkey(ctx, pl.x, gy, gobbleScale, t, { runPhase: pl.runPhase, sliding: pl.sliding });
  ctx.globalAlpha = 1;
  } // end 2D-world fallback
  else {
    // 3D mode: the legacy scout draw is skipped, so compute Daffodil's
    // flag here and draw her warning bubble over the 3D scene.
    updateScoutFlag3D(ctx, p, t);
  }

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

  // rush banner on a wooden sign in the field (never over the HUD); in the
  // barn it hangs in clear wall space above the table
  if (p.rushBannerT > 0 && p.rush) {
    drawRushSign(ctx, p.rush.name, p.bannerX || 640, p.bannerY || (leg.id === 3 ? 210 : 470));
  }

  // callout bubbles from characters
  if (p.calloutT > 0 && p.callout) {
    const who = p.callout.who;
    // Marge's callout sits beside her: left in the staged tableau, at the
    // table's right end in live play — never over the shelves or jars
    const margeX = leg.id === 3 ? (p.tableau ? 300 : 1010) : 1080;
    const margeY = leg.id === 3 ? (p.tableau ? 330 : 235) : 250;
    const cx = who === 'Hank' ? Math.max(200, hankX + 40) : who === 'Marge' ? margeX + 30 : who === 'Gus' ? 900 : pl.x + 90;
    const cy = who === 'Hank' ? GROUND_Y - 190 : who === 'Marge' ? margeY : GROUND_Y - 200;
    art.speech(ctx, p.callout.text, cx, cy, true);
  }
  if (p.slideCalloutT > 0) {
    art.pill(ctx, 'GRAVY SLIDE!', pl.x + 60, GROUND_Y - 170, 'bold 20px Georgia, serif', '#ffe9b0', 'rgba(110,68,32,0.92)');
  }
  // staged second bubble (e.g. NARROW ESCAPE! in the kitchen shot) — kept
  // clear of Gobble and of the first callout by the stager's coordinates
  if (p.extraBubble) {
    art.speech(ctx, p.extraBubble.text, p.extraBubble.x, p.extraBubble.y, true);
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
  art.label(ctx, leg.name + '  •  ' + Math.round(p.dist) + 'm / ' + leg.length + 'm', 640, H - 44, '13px Georgia, serif', '#ffe9b0', 'rgba(10,6,2,0.95)');

  ctx.restore();
  drawHUD(ctx, G);
}

function updateScoutFlag3D(ctx, p, t) {
  // Daffodil flies ahead and flags the next hazard (same rule as the 2D draw).
  const dx = p.player.x + 250 + Math.sin(t * 2) * 12;
  const dy = GROUND_Y - 210 + Math.sin(t * 3) * 10;
  let next = null;
  let best = 1e9;
  for (const hz of p.hazards) {
    if (hz.x > p.player.x + 40 && hz.x - p.player.x < best) { best = hz.x - p.player.x; next = hz; }
  }
  if (next) {
    const word = next.kind === 'knife' ? 'Knife ahead!' : next.kind === 'trap' ? 'Trap!' : next.kind === 'pumpkin' ? 'Pumpkin rolling!' : next.kind === 'apple' ? 'Apple falling!' : 'Flames ahead!';
    if (p.rushBannerT <= 0) art.speech(ctx, word, dx + 40, dy - 56, false);
    p.scoutFlag = { kind: next.kind, x: next.x, word };
  } else {
    p.scoutFlag = null;
  }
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
  // back wall: warm wood planks with visible grain, not flat brown
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(0, 150, W, 330);
  art.woodGrain(ctx, 0, 150, W, 330, '#6e4520', 'rgba(50,26,8,0.45)');
  ctx.fillStyle = 'rgba(255,200,120,0.10)';
  ctx.fillRect(0, 150, W, 26);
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
  // wreath (right wall, clear of the rush-sign pocket at x 450-830)
  ctx.strokeStyle = '#4a7a2a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(950, 200, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#d43d2a';
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    ctx.beginPath(); ctx.arc(950 + Math.cos(a) * 20, 200 + Math.sin(a) * 20, 4, 0, Math.PI * 2); ctx.fill();
  }
  // second small window with moonlight (right wall, above the shelves)
  ctx.fillStyle = '#1d2b52';
  ctx.fillRect(1140, 175, 54, 64);
  ctx.fillStyle = '#eef1ff';
  ctx.beginPath(); ctx.arc(1167, 197, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 4;
  ctx.strokeRect(1140, 175, 54, 64);
  // garlic braid hanging between the sign pocket and the wreath
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(860, 175); ctx.lineTo(860, 235); ctx.stroke();
  ctx.fillStyle = '#f2ead8';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(860 - 8 + (i % 2) * 16, 195 + i * 12, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  // horseshoe over the right shelves
  ctx.strokeStyle = '#8a8a8a';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(1050, 210, 16, 0.3, Math.PI - 0.3); ctx.stroke();
  // hanging lantern by the right edge
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1252, 168); ctx.lineTo(1252, 184); ctx.stroke();
  ctx.fillStyle = '#ffcf6a';
  ctx.beginPath(); ctx.arc(1252, 200, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,207,106,0.25)';
  ctx.beginPath(); ctx.arc(1252, 200, 20, 0, Math.PI * 2); ctx.fill();
  // shelves full of jars and pies (raised so Daffodil flies clear below them)
  for (const sy of [280, 350]) {
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(780, sy, 450, 10);
    for (let i = 0; i < 8; i++) {
      const jx = 796 + i * 56;
      const colors = ['#d97a3a', '#c9a86a', '#a85a5a', '#7a9a4a'];
      ctx.fillStyle = colors[i % 4];
      ctx.beginPath(); ctx.ellipse(jx, sy - 14, 12, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2c1c';
      ctx.fillRect(jx - 8, sy - 32, 16, 5);
    }
  }
  // pies on the lower shelf
  for (let i = 0; i < 4; i++) {
    const px = 820 + i * 110;
    ctx.fillStyle = '#c98a3a';
    ctx.beginPath(); ctx.ellipse(px, 342, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4a1a';
    ctx.beginPath(); ctx.ellipse(px, 342, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // long table across the middle: Gobble stands on it, Marge's pot steams on it
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.beginPath(); ctx.ellipse(640, 600, 340, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(320, 505, 640, 20);
  ctx.fillStyle = '#a86a32';
  ctx.fillRect(320, 505, 640, 6);
  // checkered runner down the middle of the tabletop
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 ? '#c94f38' : '#f2ead8';
    ctx.fillRect(480 + i * 20, 505, 20, 6);
  }
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(320, 525, 640, 8);
  ctx.fillRect(350, 533, 18, 63);
  ctx.fillRect(912, 533, 18, 63);
  // soft shadow on the tabletop where Gobble stands
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(640, 508, 90, 8, 0, 0, Math.PI * 2); ctx.fill();
  // ovens, BIG and flaring (one each side)
  art.drawOven(ctx, 100, GROUND_Y, 1.25, flaring, t);
  art.drawOven(ctx, 1180, GROUND_Y, 1.2, flaring, t);
  if (flaring) {
    // heat shimmer rising off the left oven mouth (clear wall above it)
    ctx.strokeStyle = 'rgba(255,220,140,0.35)';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(100 + i * 34, 400);
      ctx.quadraticCurveTo(100 + i * 34 + Math.sin(t * 6 + i) * 8, 372, 100 + i * 34, 344);
      ctx.stroke();
    }
  }
  // Marge: BIG at the left in the staged tableau (throwing a pie); at the
  // table's right end in live play so she never covers Gobble's run lane
  const throwing = p.rush && p.rush.name === "OVEN'S LAST CALL";
  const margeX = p.tableau ? 300 : 1010;
  const margeS = p.tableau ? 1.6 : 1.3;
  art.drawMarge(ctx, margeX, GROUND_Y, margeS, t, throwing);
  // her steaming pot on the table, spoon still in it — she stirs AND throws
  const potX = p.tableau ? 375 : 930;
  ctx.fillStyle = '#3a3a3a';
  ctx.beginPath(); ctx.ellipse(potX, 498, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222222';
  ctx.beginPath(); ctx.ellipse(potX, 494, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(potX + 6, 492); ctx.lineTo(potX + 16, 470); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(potX - 8 + i * 8, 488);
    ctx.quadraticCurveTo(potX - 6 + i * 8 + Math.sin(t * 4 + i) * 4, 472, potX - 8 + i * 8, 458);
    ctx.stroke();
  }
  if (throwing) {
    // pie mid-air, arcing from Marge's hand toward Gobble through clear air
    const px = (margeX + p.player.x) / 2;
    const py = 405;
    ctx.fillStyle = '#c98a3a';
    ctx.beginPath(); ctx.ellipse(px, py, 26, 9, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4a1a';
    ctx.beginPath(); ctx.ellipse(px, py, 18, 5, 0.3, 0, Math.PI * 2); ctx.fill();
    // crumbs trailing back toward Marge's hand
    const dir = margeX > px ? 1 : -1;
    ctx.fillStyle = '#c98a3a';
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath(); ctx.arc(px + dir * i * 26, py + i * 8, 3, 0, Math.PI * 2); ctx.fill();
    }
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
  // chickens scattering wings-up: under the table, fleeing across it, past the oven
  art.drawChicken(ctx, 430, GROUND_Y, 1.8, t, 1);
  art.drawChicken(ctx, 760, 505, 1.7, t, 4);
  art.drawChicken(ctx, 1120, GROUND_Y, 1.8, t, 7);
  // kitchen floor: checkered tile with grout lines and a warm oven-glow
  // reflection, like a real roasting kitchen (the ground gradient is under it)
  const tile = 64;
  for (let ty = 596; ty < H; ty += tile) {
    for (let tx = 0; tx < W; tx += tile) {
      const even = ((tx / tile) + (ty / tile)) % 2 === 0;
      ctx.fillStyle = even ? 'rgba(240,222,190,0.92)' : 'rgba(196,150,110,0.92)';
      ctx.fillRect(tx, ty, tile, tile);
    }
  }
  ctx.strokeStyle = 'rgba(120,80,40,0.55)';
  ctx.lineWidth = 2;
  for (let tx = 0; tx <= W; tx += tile) {
    ctx.beginPath(); ctx.moveTo(tx, 596); ctx.lineTo(tx, H); ctx.stroke();
  }
  for (let ty = 596; ty <= H; ty += tile) {
    ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(W, ty); ctx.stroke();
  }
  // oven glow washing across the tiles near both ovens
  const glowL = ctx.createRadialGradient(100, 640, 10, 100, 640, 260);
  glowL.addColorStop(0, 'rgba(255,170,60,0.30)');
  glowL.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glowL;
  ctx.fillRect(0, 596, 360, 124);
  const glowR = ctx.createRadialGradient(1180, 640, 10, 1180, 640, 260);
  glowR.addColorStop(0, 'rgba(255,170,60,0.30)');
  glowR.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glowR;
  ctx.fillRect(920, 596, 360, 124);
  // floor lived-in: straw, kernels, feathers, skid marks, rolling pumpkin
  ctx.fillStyle = 'rgba(255,220,140,0.4)';
  for (const [sx, sy] of [[70, 640], [220, 660], [700, 650], [1010, 665], [1240, 630]]) {
    ctx.fillRect(sx, sy, 16, 2);
    ctx.fillRect(sx + 4, sy + 6, 10, 2);
  }
  ctx.fillStyle = '#f2b63a';
  for (const [kx, ky] of [[120, 620], [260, 645], [560, 640], [880, 630], [1060, 620], [1210, 660]]) {
    ctx.beginPath(); ctx.ellipse(kx, ky, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(242,234,216,0.95)';
  for (const [fx, fy] of [[180, 630], [500, 655], [1080, 660]]) {
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(0.6); ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // skid marks trailing Hank's lunge
  ctx.strokeStyle = 'rgba(40,22,8,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(1010 + i * 14, 628); ctx.lineTo(1080 + i * 14, 640); ctx.stroke();
  }
  // a pumpkin rolling past Hank (tilted, mid-roll) and one resting by the left oven
  art.drawPumpkin(ctx, 980, 650, 1, 0.4);
  // one resting pumpkin by the left oven
  art.drawPumpkin(ctx, 150, 655, 0.85, -0.2);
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

function hudPill(ctx, x, y, w, h) {
  // chunky HUD pill with depth: soft shadow, lit top edge, dark body
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  art.rr(ctx, x + 2, y + 3, w, h, 10);
  ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(255,220,150,0.28)');
  g.addColorStop(0.2, 'rgba(48,28,10,0.92)');
  g.addColorStop(1, 'rgba(10,6,2,0.95)');
  ctx.fillStyle = g;
  art.rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.55)';
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 1.5);
  ctx.lineTo(x + w - 10, y + 1.5);
  ctx.stroke();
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
  // depth pills behind every HUD group (fixed layout, same order as below)
  hudPill(ctx, 10, 6, 200, 44);
  hudPill(ctx, 200, 6, 104, 44);
  hudPill(ctx, 292, 6, 144, 44);
  hudPill(ctx, 424, 6, 108, 44);
  hudPill(ctx, 520, 6, 132, 44);
  hudPill(ctx, 646, 6, 138, 44);
  hudPill(ctx, 772, 6, 104, 44);
  hudPill(ctx, 864, 6, 124, 44);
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
  // sound toggle: pill sized to fit its label, right edge 16px inside the frame
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  art.rr(ctx, W - 92, 10, 76, 36, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(AudioBus.muted ? 'MUTE' : 'SOUND', W - 54, 29);
  ctx.textAlign = 'left';
  ctx.restore();
}
