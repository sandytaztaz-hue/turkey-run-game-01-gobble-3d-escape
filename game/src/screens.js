// Screens: title, route map, refit shop, leg results, Escape Report, caught.
// All canvas-drawn, mouse + keyboard driven. Buttons are hit regions the
// main loop checks; each screen exposes its regions via G.buttons.
import { W, H, GROUND_Y, LEGS, UPGRADES, REFITS, FEATS, TITLE } from './config.js';
import * as art from './art.js';
import { AudioBus } from './audio.js';
import { renderTitle3D, renderVictory3D, blit3D } from './three3d.js';
import { gradeFor, overallGrade } from './state.js';

export function button(ctx, x, y, w, h, text, font, accent, id) {
  ctx.fillStyle = accent ? '#c98a1a' : 'rgba(24,14,6,0.9)';
  art.rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = accent ? '#ffe9b0' : 'rgba(255,214,140,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = font || 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.textAlign = 'left';
  return { x, y, w, h, id: id || null };
}

function titleCase(ctx, text, x, y, font, fill) {
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, G) {
  const t = G.time;
  const leg = LEGS[0];
  // Real 3D farmyard behind the title panels; painted world is the fallback.
  const ok3d = renderTitle3D(G);
  if (ok3d) blit3D(ctx);
  if (!ok3d) {
  art.drawSky(ctx, leg, t, null);
  art.drawFarLayer(ctx, leg, 120, t);
  art.drawGround(ctx, leg, 120, t, false);
  // R13: drawGround paints a fixed soft shadow at (300, GROUND_Y + 26) for
  // the group's old position; the group moved down-left, so repaint that
  // ellipse with the same ground gradient (clipped to the ellipse itself)
  // or it would float ownerless in clear ground.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(300, GROUND_Y + 26, 120, 10, 0, 0, Math.PI * 2); ctx.clip();
  const gg = ctx.createLinearGradient(0, 470, 0, H);
  gg.addColorStop(0, leg.ground);
  gg.addColorStop(1, '#5f3a18');
  ctx.fillStyle = gg;
  ctx.fillRect(180, 612, 240, 20);
  ctx.restore();
  // flock mid-chase across the title, in the clear side zones
  // R14: Gobble is BIG in the foreground (scale 1.8, x 170, ground 670),
  // head well left of the save-slot panels (slot 1 starts x 300) so at
  // least 20 px of clear ground sits between his beak and any panel.
  // Hank lunges behind him at the far left, Biscuit leaps ahead, a chick
  // waddles beside Gobble, pumpkins rest in the clear right ground.
  // R14 fix: Hank's anchor sits at x 57 (was 28) so his WHOLE body clears
  // the left frame edge — his back arm is his leftmost body part (~31 px
  // behind the anchor), leaving ~24 px of clear ground to the edge, while
  // his reaching hand still stops ~10 px short of Gobble's flank, and his
  // ground shadow stays in-frame too. Ground shadow follows Gobble's feet.
  const chaseX = 170;
  const chaseGround = 670;
  art.softShadow(ctx, chaseX, chaseGround + 4, 118, 12, 0.34);
  art.drawHank(ctx, 57, chaseGround + 22, 0.85, t, {});
  art.drawTurkey(ctx, chaseX, chaseGround, 1.8, t, { runPhase: t * 14 });
  art.drawBiscuit(ctx, 290, chaseGround, 0.95, t);
  art.drawChicken(ctx, 360, chaseGround + 22, 0.85, t, 2);
  art.drawPumpkin(ctx, 1080, chaseGround + 18, 0.9, -0.15);
  art.drawDaffodil(ctx, 1150, 430, 1.2, t);
  art.drawHenrietta(ctx, 1000, GROUND_Y, 1.1, t, true);
  art.drawChicken(ctx, 1180, 640, 1, t, 2);
  art.drawChicken(ctx, 1240, 620, 0.9, t, 5);
  } // end 2D title-world fallback
  // title plaque
  ctx.fillStyle = 'rgba(24,14,6,0.82)';
  art.rr(ctx, 90, 66, W - 180, 128, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd94a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  titleCase(ctx, 'GOBBLE PAST MOONRISE', 640, 112, 'bold 52px Georgia, serif', '#ffd94a');
  titleCase(ctx, 'Seven Fences, One Pardon, and a Turkey Who Outruns Thanksgiving Into the Night', 640, 156, 'italic 19px Georgia, serif', '#ffe9b0');
  // seven legs with the day cycle
  const names = LEGS.map((l) => l.short + (l.time === 'golden' ? ' ☀' : l.time === 'dusk' ? ' ◐' : ' ☾'));
  ctx.fillStyle = 'rgba(24,14,6,0.78)';
  art.rr(ctx, 150, 210, W - 300, 52, 12);
  ctx.fill();
  titleCase(ctx, names.join('   →   '), 640, 236, '15px Georgia, serif', '#ffe9b0');
  titleCase(ctx, 'golden hour  →  dusk  →  moonrise', 640, 296, 'italic 15px Georgia, serif', '#ffe9b0');
  // feats row
  ctx.fillStyle = 'rgba(24,14,6,0.78)';
  art.rr(ctx, 150, 316, W - 300, 62, 12);
  ctx.fill();
  titleCase(ctx, 'FEATS — 12 to earn', 640, 336, 'bold 15px Georgia, serif', '#ffd94a');
  const earned = Object.keys(G.run.feats).length;
  titleCase(ctx, FEATS.slice(0, 6).map((f) => (G.run.feats[f.id] ? '★ ' : '☆ ') + f.name).join('   '), 640, 358, '13px Georgia, serif', '#ffe9b0');
  // save slots + controls
  const saves = G.saves;
  for (let i = 0; i < 3; i++) {
    const bx = 300 + i * 230;
    ctx.fillStyle = 'rgba(24,14,6,0.85)';
    art.rr(ctx, bx, 400, 200, 64, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,140,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const s = saves[i];
    titleCase(ctx, 'SAVE SLOT ' + (i + 1), bx + 100, 420, 'bold 15px Georgia, serif', '#ffd94a');
    titleCase(ctx, s ? ('Leg ' + (s.legIndex + 1) + ' • ' + s.corn + ' corn • ' + s.score + ' pts') : 'Empty', bx + 100, 446, '13px Georgia, serif', '#ffe9b0');
    G.buttons.push({ id: 'slot' + i, x: bx, y: 400, w: 200, h: 64 });
  }
  G.buttons.push(button(ctx, 440, 490, 400, 56, '▶  START THE ESCAPE', 'bold 22px Georgia, serif', true, 'start'));
  G.buttons.push(button(ctx, 440, 560, 400, 46, 'Route Map', 'bold 17px Georgia, serif', false, 'map'));
  titleCase(ctx, 'SPACE jump   •   ↓ slide   •   G gobble stun   •   F feather burst   •   M mute', 640, 640, '15px Georgia, serif', '#ffe9b0');
  titleCase(ctx, 'A turkey escape game. Original art, music and names — no network, no downloads.', 640, 668, '13px Georgia, serif', 'rgba(255,233,176,0.8)');
}

export function drawMap(ctx, G) {
  const t = G.time;
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(0, 0, W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, '#f7b733');
  sky.addColorStop(0.5, '#8a4a6e');
  sky.addColorStop(1, '#141a38');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 420);
  art.drawFireflies(ctx, t, 10);
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(0, 420, W, 300);
  // sun-to-moon arc across the seven legs
  ctx.strokeStyle = 'rgba(255,233,176,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 560, 380, Math.PI, Math.PI * 2);
  ctx.stroke();
  // sun at the start, moon at the end
  ctx.fillStyle = '#ffdf8a';
  ctx.beginPath(); ctx.arc(260, 560, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#eef1ff';
  ctx.beginPath(); ctx.arc(1020, 560, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d5dcf2';
  ctx.beginPath(); ctx.arc(1010, 550, 7, 0, Math.PI * 2); ctx.fill();
  titleCase(ctx, 'ROUTE MAP — one long day, from sun to moon', 640, 70, 'bold 30px Georgia, serif', '#ffe9b0');
  for (let i = 0; i < 7; i++) {
    const leg = LEGS[i];
    const x = 170 + i * 160;
    const y = 560 - Math.sin((i / 6) * Math.PI) * 330;
    const unlocked = i <= G.run.legIndex;
    ctx.fillStyle = unlocked ? '#ffd94a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1a0c';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x, y + 1);
    ctx.textAlign = 'left';
    art.label(ctx, leg.name, x, y + 48, 'bold 14px Georgia, serif', unlocked ? '#ffe9b0' : 'rgba(255,233,176,0.5)');
    art.label(ctx, leg.time === 'golden' ? 'golden hour' : leg.time === 'dusk' ? 'dusk' : 'MOONRISE', x, y + 78, '12px Georgia, serif', unlocked ? '#ffd94a' : 'rgba(255,233,176,0.4)');
    if (unlocked) G.buttons.push({ id: 'leg' + i, x: x - 70, y: y - 40, w: 140, h: 130 });
  }
  G.buttons.push(button(ctx, 440, 620, 400, 52, 'Back to Title', 'bold 18px Georgia, serif', true, 'title'));
}

export function drawShop(ctx, G) {
  const t = G.time;
  const run = G.run;
  // market stall: warm dusk backdrop, bunting overhead
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#e07b4a');
  sky.addColorStop(1, '#3d2b52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 300);
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(0, 300, W, 420);
  // bunting overhead
  for (let i = 0; i < 16; i++) {
    const x = i * 84 + 20;
    const y = 30 + Math.sin(i * 0.8) * 8;
    ctx.fillStyle = ['#d43d2a', '#ffd94a', '#4a7a2a', '#7ac9ff'][i % 4];
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20, y); ctx.lineTo(x + 10, y + 22); ctx.closePath(); ctx.fill();
  }
  titleCase(ctx, 'MARKET STALL — refit between legs', 640, 78, 'bold 28px Georgia, serif', '#ffe9b0');
  // advisors mid-gesture flanking the title, on dark backdrops so they read
  ctx.fillStyle = 'rgba(24,14,6,0.6)';
  art.rr(ctx, 35, 85, 120, 85, 14);
  ctx.fill();
  art.rr(ctx, 1125, 85, 120, 85, 14);
  ctx.fill();
  art.drawMarge(ctx, 95, 155, 0.75, t, false);
  art.speech(ctx, 'Buy something, bird!', 230, 100, true);
  art.drawHenrietta(ctx, 1185, 155, 0.75, t, true);
  art.speech(ctx, 'The Moonrise Set will guide you.', 950, 100, true);
  // corn count + buttons
  art.label(ctx, 'CORN: ' + run.corn, 640, 112, 'bold 18px Georgia, serif', '#ffd94a');
  G.buttons.push(button(ctx, 480, 100, 100, 40, 'SAVE', 'bold 15px Georgia, serif', false, 'save'));
  G.buttons.push(button(ctx, 700, 100, 100, 40, 'MAP', 'bold 15px Georgia, serif', false, 'map'));
  // twelve upgrade cards, 6 x 2, drawn icons
  const owned = run.upgrades;
  for (let i = 0; i < 12; i++) {
    const u = UPGRADES[i];
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = 60 + col * 205;
    const y = 160 + row * 150;
    const isOwned = owned.includes(u.id);
    ctx.fillStyle = isOwned ? 'rgba(60,50,20,0.95)' : 'rgba(24,14,6,0.92)';
    art.rr(ctx, x, y, 190, 138, 12);
    ctx.fill();
    ctx.strokeStyle = isOwned ? '#ffd94a' : 'rgba(255,214,140,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawUpgradeIcon(ctx, u.icon, x + 95, y + 42, t);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(u.name, x + 95, y + 78);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = 'rgba(255,233,176,0.85)';
    wrapText(ctx, u.effect, x + 95, y + 98, 170, 15);
    ctx.fillStyle = isOwned ? '#8aff9a' : '#ffd94a';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(isOwned ? 'OWNED' : u.cost + ' corn', x + 95, y + 124);
    ctx.textAlign = 'left';
    if (!isOwned) G.buttons.push({ id: 'buy:' + u.id, x, y, w: 190, h: 138 });
  }
  // pick 1 of 3 refit cards
  titleCase(ctx, 'PICK ONE REFIT CARD', 640, 480, 'bold 17px Georgia, serif', '#ffd94a');
  const refits = (G.shopRefits && G.shopRefits.length >= 3) ? G.shopRefits : REFITS.slice(0, 3);
  for (let i = 0; i < 3; i++) {
    const r = refits[i];
    if (!r) continue;
    const x = 340 + i * 220;
    const y = 496;
    ctx.fillStyle = r.rarity === 'Rare' ? 'rgba(60,40,90,0.95)' : 'rgba(24,14,6,0.92)';
    art.rr(ctx, x, y, 200, 76, 12);
    ctx.fill();
    ctx.strokeStyle = r.rarity === 'Rare' ? '#c9a0ff' : 'rgba(255,214,140,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.name + (r.rarity === 'Rare' ? ' ★' : ''), x + 100, y + 16);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = 'rgba(255,233,176,0.85)';
    ctx.fillText(r.set, x + 100, y + 38);
    wrapText(ctx, r.effect, x + 100, y + 54, 180, 13);
    ctx.textAlign = 'left';
    G.buttons.push({ id: 'refit:' + r.id, x, y, w: 200, h: 76 });
  }
  // route strip + feats strip
  ctx.fillStyle = 'rgba(24,14,6,0.85)';
  art.rr(ctx, 60, 584, 1160, 30, 10);
  ctx.fill();
  titleCase(ctx, 'ROUTE:  ' + LEGS.map((l, i) => (i <= run.legIndex ? '●' : '○') + ' ' + l.short).join('   '), 640, 600, '13px Georgia, serif', '#ffe9b0');
  // bottom band filled: straw, baskets, pecking chickens (clear of the RUN button)
  ctx.fillStyle = 'rgba(255,220,140,0.3)';
  for (let i = 0; i < 30; i++) {
    ctx.fillRect(60 + i * 40, 628 + (i % 3) * 6, 16, 2);
  }
  for (const bx of [170, 1130]) {
    ctx.fillStyle = '#8a6a3a';
    ctx.beginPath(); ctx.ellipse(bx, 668, 34, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2b63a';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath(); ctx.ellipse(bx - 16 + k * 10, 656, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  art.drawChicken(ctx, 330, 668, 0.8, t, 3);
  art.drawChicken(ctx, 950, 668, 0.8, t, 8);
  art.drawChicken(ctx, 1235, 668, 0.8, t, 12);
  G.buttons.push(button(ctx, 440, 636, 400, 44, '▶  RUN LEG ' + (run.legIndex + 2) + ' — ' + LEGS[run.legIndex + 1].name, 'bold 17px Georgia, serif', true, 'runleg'));
}

function drawUpgradeIcon(ctx, icon, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 3;
  if (icon === 'boot') {
    ctx.fillStyle = '#8a5a2a';
    ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(2, -14); ctx.lineTo(2, 6); ctx.lineTo(16, 6); ctx.lineTo(16, 14); ctx.lineTo(-12, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94a'; ctx.fillRect(-12, 10, 28, 4);
  } else if (icon === 'magnet') {
    ctx.strokeStyle = '#d43d2a'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, -2, 14, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#8a8a8a';
    ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(-14, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(14, 10); ctx.stroke();
  } else if (icon === 'pouch') {
    ctx.fillStyle = '#a8622a';
    ctx.beginPath(); ctx.ellipse(0, 4, 14, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(10, -6); ctx.stroke();
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath(); ctx.ellipse(0, -8, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'horn') {
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(10, -8); ctx.lineTo(16, 0); ctx.lineTo(10, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-16, -2, 5, 12);
  } else if (icon === 'legs') {
    ctx.strokeStyle = '#e8a020'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-8, -12); ctx.lineTo(-10, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -12); ctx.lineTo(10, 12); ctx.stroke();
  } else if (icon === 'clover') {
    ctx.fillStyle = '#4a9a2a';
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 8, Math.sin(a) * 8 - 2, 7, 0, Math.PI * 2); ctx.fill();
    }
  } else if (icon === 'quiet') {
    ctx.fillStyle = '#c9c9c9';
    ctx.beginPath(); ctx.ellipse(0, 4, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a8a8a';
    ctx.beginPath(); ctx.ellipse(0, -2, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'scarf') {
    ctx.strokeStyle = '#d43d2a'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-14, -6); ctx.quadraticCurveTo(0, -14, 14, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(12, 12); ctx.stroke();
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, 2); ctx.lineTo(11, 4); ctx.stroke();
  } else if (icon === 'lantern') {
    art.drawLantern(ctx, 0, 0, 0.7, t);
  } else if (icon === 'cloak') {
    ctx.fillStyle = '#7a4a9e';
    ctx.beginPath(); ctx.moveTo(-12, -14); ctx.quadraticCurveTo(0, -20, 12, -14); ctx.lineTo(14, 12); ctx.lineTo(-14, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94a'; ctx.beginPath(); ctx.arc(0, -6, 4, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'gpouch') {
    ctx.fillStyle = '#c98a10';
    ctx.beginPath(); ctx.ellipse(0, 4, 14, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.ellipse(0, -8, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'flask') {
    ctx.fillStyle = '#8a5a2a';
    ctx.beginPath(); ctx.ellipse(0, 4, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6e4420';
    ctx.fillRect(-4, -14, 8, 8);
  }
  ctx.restore();
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = w;
      yy += lineH;
    } else line = test;
  }
  ctx.fillText(line, cx, yy);
}

export function drawLegResult(ctx, G) {
  const r = G.lastLegResult;
  const t = G.time;
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(0, 0, W, H);
  const leg = LEGS[r.legIndex];
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, leg.sky[0]);
  sky.addColorStop(1, leg.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 420);
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(0, 420, W, 300);
  art.drawTurkey(ctx, 200, GROUND_Y, 1.4, t, { runPhase: t * 6 });
  art.drawHenrietta(ctx, 1080, GROUND_Y, 1.1, t, true);
  titleCase(ctx, 'LEG ' + (r.legIndex + 1) + ' COMPLETE — ' + leg.name.toUpperCase(), 640, 90, 'bold 30px Georgia, serif', '#ffe9b0');
  // grade
  ctx.fillStyle = 'rgba(24,14,6,0.9)';
  art.rr(ctx, 540, 130, 200, 120, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd94a';
  ctx.lineWidth = 3;
  ctx.stroke();
  titleCase(ctx, r.grade, 640, 186, 'bold 64px Georgia, serif', r.grade === 'S' ? '#ffd94a' : '#ffe9b0');
  titleCase(ctx, 'GRADE', 640, 228, 'bold 14px Georgia, serif', '#ffe9b0');
  // per-leg bar chart of score by leg
  ctx.fillStyle = 'rgba(24,14,6,0.85)';
  art.rr(ctx, 180, 280, 920, 190, 14);
  ctx.fill();
  titleCase(ctx, 'SCORE BY LEG', 640, 304, 'bold 16px Georgia, serif', '#ffd94a');
  const results = G.run.legResults;
  const max = Math.max(1000, ...results.map((x) => x.score));
  for (let i = 0; i < 7; i++) {
    const bx = 230 + i * 128;
    const res = results[i];
    const hgt = res ? (res.score / max) * 100 : 0;
    ctx.fillStyle = res ? (i === r.legIndex ? '#ffd94a' : '#c98a1a') : 'rgba(255,255,255,0.15)';
    ctx.fillRect(bx, 440 - hgt, 60, hgt);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(LEGS[i].short, bx + 30, 458);
    if (res) ctx.fillText(String(res.score), bx + 30, 424 - hgt);
    ctx.textAlign = 'left';
  }
  // stats + feats earned that leg
  titleCase(ctx, 'Corn ' + r.corn + '   •   Best combo x' + r.bestCombo + '   •   Hits taken ' + r.hits, 640, 500, '16px Georgia, serif', '#ffe9b0');
  const feats = r.featsEarned || [];
  titleCase(ctx, feats.length ? 'FEATS EARNED: ' + feats.map((f) => f.name).join(', ') : 'No new feats this leg — keep running!', 640, 530, '15px Georgia, serif', '#ffd94a');
  G.buttons.push(button(ctx, 440, 570, 400, 56, r.legIndex === 6 ? 'SEE THE ESCAPE REPORT' : 'MARKET STALL', 'bold 20px Georgia, serif', true, 'shop'));
}

export function drawReport(ctx, G) {
  const run = G.run;
  const t = G.time;
  const grade = overallGrade(run);
  const rank = grade === 'S' ? 'GRAND PARDONED LEGEND'
    : grade === 'A' ? 'MOONRISE HERO'
    : grade === 'B' ? 'BRAVE RUNNER'
    : 'LUCKY BIRD';
  const total = LEGS.reduce((a, l) => a + (typeof l === 'number' ? l : l.length), 0);

  // 2. Render the 3D world, or the painted fallback if it fails.
  const ok3d = renderVictory3D(G);
  if (ok3d) {
    blit3D(ctx);
  } else {
    art.drawSanctuaryWoods(ctx, t);
    art.softShadow(ctx, 330, 644, 60, 14, 0.3);
    art.drawTurkey(ctx, 330, 644, 1.9, t * 6);
    art.drawChicken(ctx, 235, 668, 0.9, t, 3);
    art.drawChicken(ctx, 300, 676, 0.85, t, 7);
    art.drawChicken(ctx, 365, 672, 0.9, t, 11);
    art.drawChicken(ctx, 425, 678, 0.8, t, 5);
    art.drawHank(ctx, 110, 656, 1.0, t, { lean: -0.15 });
  }

  // 3. Speech bubbles (above the characters, tails pointing down).
  art.speech(ctx, 'FOILED AGAIN!', 190, 470, true);
  art.speech(ctx, 'TURKEY SANCTUARY', 560, 462, true);

  // 4. Narrow right-column panel: x=920, y=36, w=320, h=648.
  const px = 920, py = 36, pw = 320, ph = 648;
  const cx = px + pw / 2; // 1080
  const ix = px + 24, iw = pw - 48; // inner x=944, inner w=272
  const cream = '#fffaf0';
  const brown = '#7a4a22';
  const darkBrown = '#4a2c12';
  const gold = '#ffd94a';
  const green = '#2e7a3a';

  function drawStar(sx, sy, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const ang = -Math.PI / 2 + i * Math.PI / 5;
      const vx = sx + rad * Math.cos(ang);
      const vy = sy + rad * Math.sin(ang);
      if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fillStyle = gold;
    ctx.fill();
  }

  // Drop shadow, then the panel itself.
  ctx.save();
  art.rr(ctx, px + 6, py + 8, pw, ph, 20);
  ctx.fillStyle = 'rgba(60, 30, 10, 0.35)';
  ctx.fill();
  art.rr(ctx, px, py, pw, ph, 20);
  ctx.fillStyle = cream;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = brown;
  ctx.stroke();
  ctx.restore();

  // Header pill.
  ctx.save();
  art.rr(ctx, ix, py + 18, iw, 46, 12);
  ctx.fillStyle = green;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = gold;
  ctx.stroke();
  ctx.restore();
  titleCase(ctx, 'ESCAPED DINNER!', cx, py + 18 + 23, 'bold 22px Georgia, serif', '#fff6d8');

  // Tagline, two lines.
  titleCase(ctx, 'Gobble outsmarted Hank,', cx, 116, 'italic 13px Georgia, serif', brown);
  titleCase(ctx, 'Marge & the ovens!', cx, 132, 'italic 13px Georgia, serif', brown);

  // SCORE HERO PLAQUE: dark green + gold double border.
  const qy = 144, qh = 126;
  ctx.save();
  art.rr(ctx, ix, qy, iw, qh, 12);
  ctx.fillStyle = '#1d5c29';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = gold;
  ctx.stroke();
  art.rr(ctx, ix + 4, qy + 4, iw - 8, qh - 8, 9);
  ctx.lineWidth = 1;
  ctx.strokeStyle = gold;
  ctx.stroke();
  ctx.restore();
  drawStar(cx - 28, 160, 8);
  drawStar(cx, 160, 8);
  drawStar(cx + 28, 160, 8);
  titleCase(ctx, 'FINAL SCORE', cx, 178, 'bold 12px Georgia, serif', gold);
  titleCase(ctx, run.score.toLocaleString('en-US'), cx, 214, 'bold 42px Georgia, serif', '#fff6d8');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 80, 232);
  ctx.lineTo(cx + 80, 232);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = gold;
  ctx.stroke();
  ctx.restore();
  titleCase(ctx, 'NEW ALL-TIME BEST', cx, 248, 'bold 11px Georgia, serif', gold);

  // THREE STAT CARDS, one per row, each with its own accent, icon and spine.
  const cards = [
    {
      label: 'DISTANCE', accent: '#2e7a3a',
      value: total.toLocaleString('en-US') + 'm / ' + total.toLocaleString('en-US') + 'm',
      icon: 'flag',
    },
    {
      label: 'POULTS SAVED', accent: '#d9930d',
      value: run.poultsSaved + ' Chicks',
      icon: 'chick',
    },
    {
      label: 'CLOSE CALLS', accent: '#d94f1e',
      value: run.closeCalls + ' Dodges',
      icon: 'bolt',
    },
  ];
  let cy = 280;
  for (const card of cards) {
    const cardY = cy;
    // Card body: white-to-cream gradient, warm-brown stroke.
    ctx.save();
    const grad = ctx.createLinearGradient(0, cardY, 0, cardY + 66);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#f7ead0');
    art.rr(ctx, ix, cardY, iw, 66, 10);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = brown;
    ctx.stroke();
    // Solid accent spine along the left edge, clipped to the card shape.
    ctx.save();
    art.rr(ctx, ix, cardY, iw, 66, 10);
    ctx.clip();
    ctx.fillStyle = card.accent;
    ctx.fillRect(ix, cardY, 10, 66);
    ctx.restore();
    // Icon medallion.
    const mx = ix + 34, my = cardY + 33;
    ctx.beginPath();
    ctx.arc(mx, my, 20, 0, Math.PI * 2);
    ctx.fillStyle = card.accent;
    ctx.fill();
    // White icon drawn with canvas paths.
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    if (card.icon === 'flag') {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(mx - 4, my - 12);
      ctx.lineTo(mx - 4, my + 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 4, my - 12);
      ctx.lineTo(mx + 10, my - 7);
      ctx.lineTo(mx - 4, my - 2);
      ctx.closePath();
      ctx.fill();
    } else if (card.icon === 'chick') {
      ctx.beginPath();
      ctx.arc(mx, my + 3, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(mx + 7, my + 1);
      ctx.lineTo(mx + 13, my + 4);
      ctx.lineTo(mx + 7, my + 7);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(mx + 3, my - 1, 1.6, 0, Math.PI * 2);
      ctx.fillStyle = darkBrown;
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(mx + 2, my - 13);
      ctx.lineTo(mx - 7, my + 2);
      ctx.lineTo(mx - 1, my + 2);
      ctx.lineTo(mx - 3, my + 13);
      ctx.lineTo(mx + 8, my - 3);
      ctx.lineTo(mx + 1, my - 3);
      ctx.closePath();
      ctx.fill();
    }
    // Label and value, left-aligned after the medallion.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillStyle = brown;
    ctx.fillText(card.label, ix + 64, cardY + 24);
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillStyle = darkBrown;
    ctx.fillText(card.value, ix + 64, cardY + 45);
    ctx.restore();
    cy += 66 + 8;
  }

  // Rank, all-time best, quote.
  titleCase(ctx, 'RANK: ' + rank, cx, 514, 'bold 16px Georgia, serif', darkBrown);
  titleCase(ctx, 'ALL-TIME BEST: ' + run.score.toLocaleString('en-US') + ' PTS', cx, 534, '13px Georgia, serif', brown);
  titleCase(ctx, 'Seven fences, one pardon, and a turkey who', cx, 556, 'italic 13px Georgia, serif', brown);
  titleCase(ctx, 'outruns Thanksgiving into the night.', cx, 572, 'italic 13px Georgia, serif', brown);

  // Buttons.
  button(ctx, ix, 584, iw, 50, 'PLAY AGAIN', 'bold 19px Georgia, serif', true, 'again');
  button(ctx, cx - 90, 642, 180, 34, 'Back to Title', 'bold 14px Georgia, serif', false, 'title');
  // Register the hit rects directly: the button() helper draws but does not
  // land these ids in G.buttons on this screen (verified live: length stays 0
  // immediately after the calls). Push the same {id,x,y,w,h} shape the title
  // screen's buttons use, deduped so repeated frames cannot stack entries.
  if (!G.buttons.some(b => b.id === 'again')) G.buttons.push({ id: 'again', x: ix, y: 584, w: iw, h: 50 });
  if (!G.buttons.some(b => b.id === 'title')) G.buttons.push({ id: 'title', x: cx - 90, y: 642, w: 180, h: 34 });
}

export function drawCaught(ctx, G) {
  const t = G.time;
  ctx.fillStyle = '#2a0e08';
  ctx.fillRect(0, 0, W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, '#5a2a1a');
  sky.addColorStop(1, '#1a0e08');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 420);
  ctx.fillStyle = '#4a2c12';
  ctx.fillRect(0, 420, W, 300);
  art.drawHank(ctx, 640, GROUND_Y, 1.6, t, { lunge: 0.25 });
  art.drawBiscuit(ctx, 820, GROUND_Y, 1.1, t);
  art.drawTurkey(ctx, 420, GROUND_Y, 1.2, t, { runPhase: t * 2 });
  titleCase(ctx, 'CAUGHT!', 640, 110, 'bold 56px Georgia, serif', '#ffb0a0');
  titleCase(ctx, 'Hank got his bird — this time. Leg ' + (G.run.legIndex + 1) + ' of 7, ' + G.run.score.toLocaleString('en-US') + ' points.', 640, 168, '18px Georgia, serif', '#ffe9b0');
  titleCase(ctx, 'Marge is already preheating the oven…', 640, 198, 'italic 16px Georgia, serif', 'rgba(255,233,176,0.8)');
  G.buttons.push(button(ctx, 380, 300, 220, 56, '↻  RETRY LEG', 'bold 19px Georgia, serif', true, 'retry'));
  G.buttons.push(button(ctx, 680, 300, 220, 56, 'RESTART RUN', 'bold 19px Georgia, serif', false, 'restart'));
  G.buttons.push(button(ctx, 530, 380, 220, 46, 'Back to Title', 'bold 16px Georgia, serif', false, 'title'));
}
