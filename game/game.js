// Gobble Into the Golden Hour — A Turkey's Seven-Fence 3D Escape From the Thanksgiving Table
// Hand-drawn 2.5D canvas chase game. Original art, original sounds, original names.
// No third-party code, no network requests, no emoji. Keyboard + mouse. Desktop browser.
// Written fresh from the R6/R7 prose briefs (turkey-run-game-01).
'use strict';

// ---------- utils ----------
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const s of stops) g.addColorStop(s[0], s[1]);
  return g;
}
function rgrad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const s of stops) g.addColorStop(s[0], s[1]);
  return g;
}
function wrapLines(text, maxChars) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------- game data (prose brief) ----------
const LEGS = [
  { name: 'Barnyard Breakout', venue: 'barnyard', sky: ['#ffd98a', '#ff9d4d', '#c96a2e'], ground: '#b98a4a', road: '#caa06a', dist: 620, rush: 'The Lantern Chase', caller: 'Hank', line: 'That bird is DINNER, and dinner does not RUN!', hint: 'Dodge the traps. Grab the corn.' },
  { name: 'Cornfield Maze', venue: 'cornfield', sky: ['#ffe6a0', '#ffb84d', '#d98a2e'], ground: '#8a7a2e', road: '#c9a85e', dist: 680, rush: 'Corn Kernel Hail', caller: 'Gus', line: 'HONK! Kernels everywhere! Keep running!', hint: 'Corn rows hide knives. Watch the glint.' },
  { name: 'Pumpkin Patch Dash', venue: 'pumpkin', sky: ['#ff9e57', '#b45a8a', '#4a2e6e'], ground: '#7a4a26', road: '#8a5a30', dist: 720, rush: 'The Great Gravy Flood', caller: 'Marge', line: 'The gravy pot TIPPED! Ride the wave, Gobble!', hint: 'Gravy slides you FAST — but you cannot steer mid-slide.' },
  { name: 'The Old Barn', venue: 'barn', sky: ['#ffcf7a', '#e08a3e', '#7a3a1e'], ground: '#6e4a26', road: '#8a6238', dist: 760, rush: 'The Oven Roar', caller: 'Marge', line: 'The oven is HOT and the knife is SHARP!', hint: 'Ovens glow before they spit fire. Jump the flames.' },
  { name: 'Orchard Sprint', venue: 'orchard', sky: ['#ffe9a8', '#ffab5e', '#c96a3e'], ground: '#7a6a2e', road: '#b99a58', dist: 800, rush: 'The Harvest Moon Stampede', caller: 'Henrietta', line: 'The whole barnyard is stampeding! Thread the herd!', hint: 'The herd runs with you. Slip between the animals.' },
  { name: 'Creek Crossing', venue: 'creek', sky: ['#cfe8ff', '#ffb84d', '#e08a4e'], ground: '#5e7a4a', road: '#9a8a58', dist: 840, rush: 'The Windmill Gale', caller: 'Percy', line: 'The windmill is spinning wild! Hold your feathers!', hint: 'The gale shoves you sideways. Lean into it.' },
  { name: 'Golden Gate', venue: 'gate', sky: ['#ffe9a0', '#ff8a3e', '#8a3e6e'], ground: '#a87a3e', road: '#d9b06a', dist: 900, rush: 'The Golden Gate Rush', caller: 'Gobble', line: 'One more fence and I am FREE!', hint: 'The gate is open. Run like the wind.' },
];
const UPGRADES = [
  { id: 'wing-boots', name: 'Wing Boots', desc: '+12% run speed, every leg.', cost: 100 },
  { id: 'feather-plate', name: 'Feather Plating', desc: '+1 max life (start legs with 4).', cost: 250 },
  { id: 'corn-magnet', name: 'Corn Magnet', desc: 'Corn drifts toward Gobble.', cost: 150 },
  { id: 'sharp-spurs', name: 'Sharp Spurs', desc: '+25% score from corn and bursts.', cost: 200 },
  { id: 'gravy-skates', name: 'Gravy Skates', desc: 'Gravy slides last twice as long.', cost: 180 },
  { id: 'lucky-shoe', name: 'Lucky Horseshoe', desc: 'Combo never drops below x2.', cost: 160 },
  { id: 'lantern-light', name: 'Lantern Light', desc: 'Hazards flash a warning a beat earlier.', cost: 120 },
  { id: 'biscuit-treat', name: 'Biscuit Treat', desc: 'Biscuit trips Hank: he closes in slower.', cost: 220 },
];
const REFIT_POOL = [
  { id: 'gold-feather', name: 'Golden Feather', rarity: 'Rare', set: 'Golden Feather Set', desc: '+40% burst score.' },
  { id: 'gold-beak', name: 'Golden Beak', rarity: 'Common', set: 'Golden Feather Set', desc: '+15% corn score.' },
  { id: 'gold-tail', name: 'Golden Tail', rarity: 'Common', set: 'Golden Feather Set', desc: '+1 burst charge per leg.' },
  { id: 'harvest-hat', name: 'Harvest Hat', rarity: 'Common', set: 'Harvest Set', desc: '+20% score on farm legs.' },
  { id: 'harvest-apron', name: 'Harvest Apron', rarity: 'Rare', set: 'Harvest Set', desc: 'One free hit per leg.' },
  { id: 'harvest-boots', name: 'Harvest Boots', rarity: 'Common', set: 'Harvest Set', desc: '+8% speed on dirt.' },
  { id: 'creek-waders', name: 'Creek Waders', rarity: 'Common', set: 'Creek Set', desc: 'Creek water never slows you.' },
  { id: 'creek-net', name: 'Creek Net', rarity: 'Rare', set: 'Creek Set', desc: 'Catch 2x corn over the creek.' },
  { id: 'barn-lantern', name: 'Barn Lantern', rarity: 'Common', set: 'Barn Set', desc: 'Ovens glow brighter, earlier.' },
  { id: 'barn-key', name: 'Barn Key', rarity: 'Rare', set: 'Barn Set', desc: 'Unlock the loft shortcut: +200 score.' },
  { id: 'orchard-basket', name: 'Orchard Basket', rarity: 'Common', set: 'Orchard Set', desc: 'Apples count as corn.' },
  { id: 'pumpkin-charm', name: 'Pumpkin Charm', rarity: 'Rare', set: 'Pumpkin Set', desc: 'Pumpkins roll away from you.' },
];
const RUSH_NAMES = ['The Lantern Chase', 'Corn Kernel Hail', 'The Great Gravy Flood', 'The Oven Roar', 'The Harvest Moon Stampede', 'The Windmill Gale'];
const DIALOGUE = {
  Gobble: 'Not today, Hank! This turkey is NOT dinner!',
  Hank: 'Get back here, you overgrown drumstick!',
  Marge: 'Hank! The oven is on! Do NOT let him past the gate!',
  Henrietta: 'Run, Gobble, run! The fence is low by the creek!',
  Gus: 'HONK! HONK! The farmer is coming!',
  Daffodil: 'Quack! This way, Gobble! Through the pumpkins!',
  Percy: 'Oof! Watch the pumpkins! They roll!',
  Waffles: 'Quack — I surf the gravy so you do not have to!',
  Bramble: 'Baa! I cleared the fence! Your turn, bird!',
};
const FEATS = [
  { id: 'burst1', name: 'First Feather Burst', desc: 'Fire a decoy burst.' },
  { id: 'slide3', name: 'Gravy Surfer', desc: 'Slide on gravy 3 times.' },
  { id: 'corn100', name: 'Corn Hoarder', desc: 'Collect 100 corn in one run.' },
  { id: 'nohit', name: 'Untouchable', desc: 'Finish a leg without a hit.' },
  { id: 'rushes', name: 'Rush Rider', desc: 'Complete all 6 rushes.' },
  { id: 'escape', name: 'Free Bird', desc: 'Escape through the Golden Gate.' },
];

// ---------- state ----------
const SAVE_KEY = 'gobble-golden-hour-v1';
const S = {
  screen: 'title', // title | map | shop | play | results | caught | escaped | shot
  shot: null,
  leg: 0,
  score: 0,
  corn: 300,
  lives: 3,
  maxLives: 3,
  combo: 1,
  comboTimer: 0,
  distance: 0,
  legScore: 0,
  legCorn: 0,
  legScores: [0, 0, 0, 0, 0, 0, 0],
  legsDone: [false, false, false, false, false, false, false],
  upgrades: [],
  refits: [],
  rushesDone: [],
  feats: [],
  bursts: 1,
  burstCd: 0,
  sliding: 0,
  slideCount: 0,
  hank: 0.35, // 0 far .. 1 caught
  paused: false,
  muted: false,
  t: 0,
  msg: '',
  msgT: 0,
  rushActive: null,
  rushT: 0,
  banner: '',
  bannerT: 0,
  shopCards: [],
  shopMsg: '',
  results: null,
  hitFlash: 0,
  runCornTotal: 0,
  legHits: 0,
  buttons: [],
  play: null, // live run state
};
function hasUpgrade(id) { return S.upgrades.indexOf(id) !== -1; }
function hasRefit(id) { return S.refits.indexOf(id) !== -1; }
function setBonus(setName) {
  let n = 0;
  for (const r of S.refits) { const c = REFIT_POOL.find(x => x.id === r); if (c && c.set === setName) n++; }
  return n >= 2 ? n : 0;
}
function addFeat(id) { if (S.feats.indexOf(id) === -1) S.feats.push(id); }

// ---------- save / load (3 slots) ----------
function readSaves() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (!raw) return [null, null, null]; const arr = JSON.parse(raw); return Array.isArray(arr) ? arr : [null, null, null]; }
  catch (e) { return [null, null, null]; }
}
function saveSlot(slot) {
  const saves = readSaves();
  saves[slot] = { corn: S.corn, legsDone: S.legsDone.slice(), legScores: S.legScores.slice(), upgrades: S.upgrades.slice(), refits: S.refits.slice(), rushesDone: S.rushesDone.slice(), feats: S.feats.slice(), score: S.score, savedAt: new Date().toISOString() };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(saves)); } catch (e) {}
  S.shopMsg = 'Saved to slot ' + (slot + 1) + '.';
  return true;
}
function loadSlot(slot) {
  const saves = readSaves();
  const d = saves[slot];
  if (!d) return false;
  S.corn = d.corn; S.legsDone = d.legsDone.slice(); S.legScores = d.legScores.slice();
  S.upgrades = d.upgrades.slice(); S.refits = d.refits.slice(); S.rushesDone = d.rushesDone.slice();
  S.feats = d.feats.slice(); S.score = d.score || 0;
  S.maxLives = hasUpgrade('feather-plate') ? 4 : 3;
  return true;
}

// ---------- audio (WebAudio, original blips + menu theme) ----------
let AC = null, themeTimer = null;
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  return AC;
}
function beep(freq, dur, type, vol, slideTo) {
  if (S.muted) return;
  const ac = audio(); if (!ac) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  } catch (e) {}
}
function sfx(name) {
  if (name === 'corn') beep(880, 0.09, 'triangle', 0.07, 1320);
  else if (name === 'hit') beep(160, 0.25, 'sawtooth', 0.12, 60);
  else if (name === 'burst') { beep(300, 0.3, 'sine', 0.1, 1200); beep(600, 0.2, 'triangle', 0.06, 1800); }
  else if (name === 'slide') beep(500, 0.35, 'sine', 0.07, 180);
  else if (name === 'win') { beep(523, 0.15, 'triangle', 0.09); setTimeout(() => beep(659, 0.15, 'triangle', 0.09), 140); setTimeout(() => beep(784, 0.3, 'triangle', 0.09), 280); }
  else if (name === 'click') beep(700, 0.05, 'square', 0.04);
  else if (name === 'rush') { beep(220, 0.4, 'sawtooth', 0.08, 440); }
}
const THEME_NOTES = [392, 494, 587, 494, 440, 494, 587, 784, 659, 587, 494, 440];
function startTheme() {
  if (themeTimer || S.muted) return;
  let i = 0;
  themeTimer = setInterval(() => {
    if (S.muted || S.screen === 'play') return;
    beep(THEME_NOTES[i % THEME_NOTES.length], 0.22, 'triangle', 0.035);
    i++;
  }, 260);
}
function stopTheme() { if (themeTimer) { clearInterval(themeTimer); themeTimer = null; } }

// ---------- character drawing (all hand-drawn, volume + shading, mid-action poses) ----------
function drawShadow(ctx, x, y, rx, ry, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 0.28 : a;
  ctx.fillStyle = '#2a1408'; ell(ctx, x, y, rx, ry); ctx.fill(); ctx.restore();
}
function drawGobble(ctx, x, y, s, o) {
  // o: {lean, run (0..1 phase), slide, wings (up/back), burst}
  o = o || {};
  const lean = o.lean == null ? 0.35 : o.lean;
  const ph = o.run || 0;
  const legSwing = Math.sin(ph * Math.PI * 2) * 0.5;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(lean * 0.35);
  drawShadow(ctx, 6, 34, 34, 9, 0.3);
  // tail feathers streaming behind
  ctx.save(); ctx.translate(-26, -6); ctx.rotate(-0.5 + Math.sin(ph * 6) * 0.06);
  for (let i = -2; i <= 2; i++) {
    ctx.save(); ctx.rotate(i * 0.22);
    ctx.fillStyle = grad(ctx, 0, 0, -34, 0, [[0, '#8a5a2e'], [1, '#5e3a1a']]);
    ctx.beginPath(); ctx.ellipse(-20, 0, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c98a3e'; ctx.beginPath(); ctx.ellipse(-36, 0, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // legs mid-stride
  ctx.strokeStyle = '#d98a2e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, 22); ctx.lineTo(-4 + legSwing * 16, 36); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, 22); ctx.lineTo(8 - legSwing * 16, 36); ctx.stroke();
  ctx.fillStyle = '#d98a2e';
  ell(ctx, -4 + legSwing * 16, 37, 7, 3); ctx.fill();
  ell(ctx, 8 - legSwing * 16, 37, 7, 3); ctx.fill();
  // body — big brown oval with gradient + feather scallops
  ctx.fillStyle = rgrad(ctx, 0, 0, 4, 34, [[0, '#a8703a'], [0.6, '#7a4e22'], [1, '#4e2e12']]);
  ell(ctx, 0, 0, 30, 26); ctx.fill();
  ctx.fillStyle = 'rgba(200,140,70,0.5)';
  for (let i = 0; i < 5; i++) { ell(ctx, -16 + i * 8, 8 + (i % 2) * 5, 6, 4); ctx.fill(); }
  // wing swept back
  ctx.save(); ctx.translate(-6, -2); ctx.rotate(o.slide ? -0.9 : -0.45);
  ctx.fillStyle = grad(ctx, 0, 0, -26, 0, [[0, '#8a5a2e'], [1, '#4e2e12']]);
  ctx.beginPath(); ctx.ellipse(-14, 0, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c98a3e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-28, -2); ctx.moveTo(-8, 2); ctx.lineTo(-28, 4); ctx.stroke();
  ctx.restore();
  // neck + head
  ctx.fillStyle = grad(ctx, 0, -20, 0, -44, [[0, '#b06a30'], [1, '#8a4a1e']]);
  ctx.beginPath(); ctx.ellipse(14, -30, 8, 14, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = rgrad(ctx, 20, -46, 2, 13, [[0, '#d9a05e'], [1, '#8a4a1e']]);
  ctx.beginPath(); ctx.arc(20, -46, 12, 0, Math.PI * 2); ctx.fill();
  // wattle + snood
  ctx.fillStyle = '#c92e2e'; ell(ctx, 24, -38, 4, 7); ctx.fill();
  ctx.fillStyle = '#e05a2e'; ctx.beginPath(); ctx.moveTo(28, -50); ctx.lineTo(34, -44); ctx.lineTo(28, -44); ctx.closePath(); ctx.fill();
  // beak
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.moveTo(30, -48); ctx.lineTo(40, -44); ctx.lineTo(30, -41); ctx.closePath(); ctx.fill();
  // eye — wide, looking ahead
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(24, -50, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(25, -50, 2.2, 0, Math.PI * 2); ctx.fill();
  // head feathers
  ctx.strokeStyle = '#5e3a1a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(14, -56); ctx.lineTo(12, -62); ctx.moveTo(18, -57); ctx.lineTo(18, -63); ctx.stroke();
  ctx.restore();
}
function drawHank(ctx, x, y, s, o) {
  // o: {run phase, lunge (0..1), knife (up/down), hatOff}
  o = o || {};
  const ph = o.run || 0;
  const sw = Math.sin(ph * Math.PI * 2) * 0.45;
  const lunge = o.lunge || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.12 - lunge * 0.25);
  drawShadow(ctx, 0, 46, 40, 10, 0.32);
  // legs: one driving forward, one pushing off
  ctx.strokeStyle = '#3a2e22'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(-16 + sw * 10, 44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, 18); ctx.lineTo(20 - sw * 12 + lunge * 10, 44); ctx.stroke();
  ctx.fillStyle = '#5e3a1a';
  ell(ctx, -16 + sw * 10, 45, 9, 4); ctx.fill();
  ell(ctx, 20 - sw * 12 + lunge * 10, 45, 9, 4); ctx.fill();
  // overalls body
  ctx.fillStyle = grad(ctx, 0, -30, 0, 20, [[0, '#4a6a9e'], [1, '#2e4466']]);
  rr(ctx, -20, -28, 40, 50, 10); ctx.fill();
  // shirt sleeves + arms: one reaching forward, one pumping back
  ctx.strokeStyle = '#c94a3e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(16, -18); ctx.lineTo(34 + lunge * 14, -26 - lunge * 6); ctx.stroke(); // reaching arm
  ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(-30 - sw * 8, 2); ctx.stroke(); // pumping arm
  // reaching hand, fingers spread
  ctx.fillStyle = '#e8b88a';
  ell(ctx, 36 + lunge * 14, -27 - lunge * 6, 7, 6); ctx.fill();
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(40 + lunge * 14, -30 - lunge * 6 + i * 4); ctx.lineTo(47 + lunge * 14, -32 - lunge * 6 + i * 4); ctx.stroke(); }
  // knife glinting in the reaching hand
  ctx.save(); ctx.translate(40 + lunge * 14, -34 - lunge * 6); ctx.rotate(-0.7);
  ctx.fillStyle = '#d9d9d9'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -3); ctx.lineTo(16, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(4, -1, 8, 1);
  ctx.fillStyle = '#5e3a1a'; ctx.fillRect(-7, -2, 7, 4);
  ctx.restore();
  // head: face, beard, nose
  ctx.fillStyle = rgrad(ctx, 0, -42, 2, 16, [[0, '#f2c89a'], [1, '#d9a05e']]);
  ctx.beginPath(); ctx.arc(0, -42, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.ellipse(0, -32, 12, 7, 0, 0, Math.PI); ctx.fill(); // beard
  ctx.fillStyle = '#e8b88a'; ell(ctx, 4, -40, 4, 5); ctx.fill(); // nose
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.arc(-5, -46, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -46, 2, 0, Math.PI * 2); ctx.fill();
  // hat tilted, sliding off
  ctx.save(); ctx.translate(-2, -56); ctx.rotate(-0.35 - lunge * 0.15);
  ctx.fillStyle = '#8a6a2e'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a87e36'; ctx.fillRect(-10, -12, 20, 12);
  ctx.fillStyle = '#5e3a1a'; ctx.fillRect(-10, -3, 20, 3);
  ctx.restore();
  // sweat drop flying
  ctx.fillStyle = '#bfe8ff'; ell(ctx, 22, -52, 3, 5); ctx.fill();
  ctx.restore();
}
function drawBiscuit(ctx, x, y, s, o) {
  // dog mid-leap: all four legs tucked/stretched, ears flying back, mouth open mid-bark
  o = o || {};
  const ph = o.run || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.15);
  drawShadow(ctx, 0, 26, 26, 7, 0.28);
  // hind legs stretched back, front legs tucked
  ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(-26, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(-18, 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(20, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, 6); ctx.lineTo(24, 12); ctx.stroke();
  // body
  ctx.fillStyle = rgrad(ctx, 0, 0, 4, 26, [[0, '#b98a4e'], [0.6, '#8a5a2e'], [1, '#5e3a1a']]);
  ell(ctx, 0, 0, 26, 13); ctx.fill();
  ctx.fillStyle = '#e8d9b8'; ell(ctx, 2, 7, 16, 6); ctx.fill(); // belly
  // tail up, wagging
  ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-24, -4); ctx.quadraticCurveTo(-34, -14, -28, -22); ctx.stroke();
  // head with ears flying back
  ctx.fillStyle = rgrad(ctx, 26, -8, 2, 13, [[0, '#c99a5e'], [1, '#8a5a2e']]);
  ctx.beginPath(); ctx.arc(26, -8, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5e3a1a';
  ctx.beginPath(); ctx.ellipse(18, -16, 4, 9, 0.7, 0, Math.PI * 2); ctx.fill(); // ear flying back
  ctx.beginPath(); ctx.ellipse(24, -18, 4, 9, 0.4, 0, Math.PI * 2); ctx.fill();
  // snout + open mouth barking
  ctx.fillStyle = '#c99a5e'; ell(ctx, 36, -4, 8, 6); ctx.fill();
  ctx.fillStyle = '#5e2010'; ell(ctx, 38, 0, 5, 3); ctx.fill();
  ctx.fillStyle = '#e05a5a'; ell(ctx, 37, 1, 3, 2); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ell(ctx, 42, -6, 3, 2.5); ctx.fill(); // nose
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(28, -12, 2.4, 0, Math.PI * 2); ctx.fill();
  // motion arc under him
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 30, 34, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.restore();
}
function drawChicken(ctx, x, y, s, o) {
  // scattering: wings UP, feet off ground, feathers in the air
  o = o || {};
  const flap = o.flap == null ? 0.5 : o.flap;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.tilt || 0.2);
  drawShadow(ctx, 0, 18, 14, 4, 0.22);
  // wings up
  ctx.save(); ctx.translate(-2, -2); ctx.rotate(-1.1 - flap * 0.5);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-10, 0, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-20, -3); ctx.moveTo(-6, 2); ctx.lineTo(-20, 3); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(2, -2); ctx.rotate(1.1 + flap * 0.5);
  ctx.fillStyle = '#f2ead6'; ctx.beginPath(); ctx.ellipse(10, 0, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // body
  ctx.fillStyle = rgrad(ctx, 0, 0, 2, 15, [[0, '#ffffff'], [1, '#d9c9a8']]);
  ell(ctx, 0, 0, 13, 11); ctx.fill();
  // head + comb + beak open
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(8, -12, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c92e2e';
  ctx.beginPath(); ctx.moveTo(4, -18); ctx.lineTo(6, -23); ctx.lineTo(8, -18); ctx.lineTo(10, -23); ctx.lineTo(12, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2a13e'; ctx.beginPath(); ctx.moveTo(14, -13); ctx.lineTo(20, -11); ctx.lineTo(14, -9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(10, -13, 1.8, 0, Math.PI * 2); ctx.fill();
  // legs tucked mid-flap
  ctx.strokeStyle = '#f2a13e'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-3, 9); ctx.lineTo(-6, 15); ctx.moveTo(4, 9); ctx.lineTo(7, 14); ctx.stroke();
  // loose feathers around
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ell(ctx, -18, -14, 4, 2.5); ctx.fill();
  ell(ctx, 16, -22, 4, 2.5); ctx.fill();
  ctx.restore();
}
function drawDuck(ctx, x, y, s, o) {
  // Waffles surfing: wings out balancing, body low on a plank
  o = o || {};
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.tilt || -0.08);
  // plank
  ctx.fillStyle = grad(ctx, -34, 0, 34, 0, [[0, '#8a5a2e'], [0.5, '#b98a4e'], [1, '#6e4520']]);
  rr(ctx, -36, 12, 72, 8, 4); ctx.fill();
  ctx.strokeStyle = '#5e3a1a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-20, 13); ctx.lineTo(-20, 19); ctx.moveTo(14, 13); ctx.lineTo(14, 19); ctx.stroke();
  drawShadow(ctx, 0, 26, 30, 5, 0.25);
  // wings out for balance
  ctx.save(); ctx.translate(0, -4); ctx.rotate(-0.7);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-14, 0, 13, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(0, -4); ctx.rotate(0.7);
  ctx.fillStyle = '#f2ead6'; ctx.beginPath(); ctx.ellipse(14, 0, 13, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // body
  ctx.fillStyle = rgrad(ctx, 0, 0, 2, 16, [[0, '#ffffff'], [1, '#d9c9a8']]);
  ell(ctx, 0, 0, 16, 12); ctx.fill();
  // head + orange beak
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(10, -13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f28a2e'; ctx.beginPath(); ctx.moveTo(16, -14); ctx.lineTo(25, -12); ctx.lineTo(16, -9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(12, -15, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawGoat(ctx, x, y, s, o) {
  // Bramble leaping: body stretched, legs tucked, horns back, hay flying
  o = o || {};
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.tilt || -0.2);
  drawShadow(ctx, 0, 30, 28, 6, 0.25);
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, 6); ctx.lineTo(-26, 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, 8); ctx.lineTo(-18, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, 6); ctx.lineTo(22, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, 4); ctx.lineTo(26, 12); ctx.stroke();
  // body
  ctx.fillStyle = rgrad(ctx, 0, 0, 4, 26, [[0, '#e8e0d0'], [0.6, '#b8a888'], [1, '#8a7a58']]);
  ell(ctx, 0, 0, 26, 14); ctx.fill();
  ctx.fillStyle = '#c9b896'; ell(ctx, -8, -8, 14, 6); ctx.fill(); // shaggy back
  // head + horns + beard
  ctx.fillStyle = rgrad(ctx, 26, -10, 2, 12, [[0, '#e8e0d0'], [1, '#b8a888']]);
  ctx.beginPath(); ctx.arc(26, -10, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6e5a3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(20, -18); ctx.quadraticCurveTo(14, -26, 20, -28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28, -19); ctx.quadraticCurveTo(26, -28, 32, -29); ctx.stroke();
  ctx.fillStyle = '#d9c9a8'; ctx.beginPath(); ctx.moveTo(24, -2); ctx.lineTo(28, 8); ctx.lineTo(31, 0); ctx.closePath(); ctx.fill(); // beard
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(29, -12, 2.2, 0, Math.PI * 2); ctx.fill();
  // hay flying off
  ctx.strokeStyle = '#e8c95e'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = -0.4 + i * 0.25;
    ctx.beginPath(); ctx.moveTo(-30 - i * 3, -6 - i * 2); ctx.lineTo(-38 - i * 3, -10 - i * 3); ctx.stroke();
  }
  ctx.restore();
}
function drawMarge(ctx, x, y, s, o) {
  // Cook Marge mid-stir: arm circling a spoon, other hand holding knife up
  o = o || {};
  const ph = o.run || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  drawShadow(ctx, 0, 44, 30, 8, 0.3);
  // dress
  ctx.fillStyle = grad(ctx, 0, -20, 0, 44, [[0, '#7a9e5e'], [1, '#4a6a3e']]);
  ctx.beginPath(); ctx.moveTo(-14, -20); ctx.quadraticCurveTo(-26, 20, -22, 44); ctx.lineTo(22, 44); ctx.quadraticCurveTo(26, 20, 14, -20); ctx.closePath(); ctx.fill();
  // apron
  ctx.fillStyle = '#f2ead6'; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(10, -14); ctx.lineTo(14, 26); ctx.lineTo(-14, 26); ctx.closePath(); ctx.fill();
  // stirring arm circling
  const sa = Math.sin(ph * 4) * 6, ca = Math.cos(ph * 4) * 4;
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(24 + ca, 6 + sa); ctx.stroke();
  // spoon
  ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(24 + ca, 6 + sa); ctx.lineTo(30 + ca, 16 + sa); ctx.stroke();
  ell(ctx, 31 + ca, 18 + sa, 4, 5); ctx.fillStyle = '#b8b8b8'; ctx.fill();
  // knife hand up
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-24, -26); ctx.stroke();
  ctx.save(); ctx.translate(-26, -30); ctx.rotate(0.6);
  ctx.fillStyle = '#d9d9d9'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(18, -3); ctx.lineTo(18, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5e3a1a'; ctx.fillRect(-8, -2, 8, 4);
  ctx.restore();
  // head + hair bun + face
  ctx.fillStyle = rgrad(ctx, 0, -34, 2, 14, [[0, '#f2c89a'], [1, '#d9a05e']]);
  ctx.beginPath(); ctx.arc(0, -34, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.arc(0, -42, 12, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.arc(0, -48, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.arc(-5, -36, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -36, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a2e2e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -29, 4, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.restore();
}
function drawHenrietta(ctx, x, y, s, o) {
  // hen waving a lantern from the fence
  o = o || {};
  const wave = Math.sin((o.run || 0) * 6) * 0.3;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  drawShadow(ctx, 0, 16, 13, 4, 0.22);
  // wing raised waving
  ctx.save(); ctx.translate(2, -4); ctx.rotate(-1.6 + wave);
  ctx.fillStyle = '#e8d9b8'; ctx.beginPath(); ctx.ellipse(0, -10, 5, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // lantern in raised wing — big, with a warm glow halo so it reads at a glance
  const lx = 2 + Math.sin(-1.6 + wave) * -11, ly = -4 + Math.cos(-1.6 + wave) * -11;
  ctx.fillStyle = 'rgba(255,190,80,0.3)';
  ctx.beginPath(); ctx.arc(lx, ly - 2, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2e2e'; ctx.fillRect(lx - 7, ly - 11, 14, 17);
  ctx.fillStyle = rgrad(ctx, lx, ly - 2, 1, 10, [[0, '#ffe9a0'], [1, '#ff8a2e']]);
  ell(ctx, lx, ly - 2, 6, 7); ctx.fill();
  ctx.fillStyle = '#2e2e2e'; ctx.fillRect(lx - 8, ly - 14, 16, 3);
  // body
  ctx.fillStyle = rgrad(ctx, 0, 0, 2, 14, [[0, '#c98a3e'], [1, '#8a5a1e']]);
  ell(ctx, 0, 0, 13, 11); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(7, -11, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c92e2e';
  ctx.beginPath(); ctx.moveTo(3, -16); ctx.lineTo(5, -21); ctx.lineTo(7, -16); ctx.lineTo(9, -21); ctx.lineTo(11, -16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2a13e'; ctx.beginPath(); ctx.moveTo(12, -12); ctx.lineTo(18, -10); ctx.lineTo(12, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(9, -12, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawPumpkin(ctx, x, y, s, o) {
  // rolling pumpkin: ribs + stem, motion lines
  o = o || {};
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.roll || 0);
  if (o.rolling) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-34, 6); ctx.lineTo(-48, 6); ctx.moveTo(-32, -2); ctx.lineTo(-44, -2); ctx.stroke();
  }
  ctx.fillStyle = rgrad(ctx, -4, -6, 2, 20, [[0, '#ffb84d'], [0.6, '#e0781e'], [1, '#a84a0e']]);
  ell(ctx, 0, 0, 20, 16); ctx.fill();
  ctx.strokeStyle = '#c95a0e'; ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(i * 8, 0, 5, 15, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.strokeStyle = '#5e7a2e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(4, -20, 8, -20); ctx.stroke();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-4, -4); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(8, -4); ctx.lineTo(6, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 4, 6, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
}
function drawKnifeFlying(ctx, x, y, s, angle, trail) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle || 0.5); ctx.scale(s, s);
  if (trail) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-34, 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(-28, 8); ctx.stroke();
  }
  ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, -4); ctx.lineTo(20, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(4, -1, 12, 1);
  ctx.fillStyle = '#5e3a1a'; ctx.fillRect(-9, -3, 9, 6);
  // glint
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(12, 2); ctx.moveTo(12, -6); ctx.lineTo(8, 2); ctx.stroke();
  ctx.restore();
}
function drawCornCob(ctx, x, y, s, bob) {
  ctx.save(); ctx.translate(x, y + (bob || 0)); ctx.scale(s, s);
  ctx.fillStyle = grad(ctx, -6, -12, 6, 12, [[0, '#ffe95e'], [1, '#e0a81e']]);
  ell(ctx, 0, 0, 7, 13); ctx.fill();
  ctx.fillStyle = 'rgba(180,120,10,0.6)';
  for (let r = -2; r <= 2; r++) for (let c = -1; c <= 1; c++) { ell(ctx, c * 4, r * 5, 1.6, 1.6); ctx.fill(); }
  ctx.fillStyle = '#5e8a2e';
  ctx.beginPath(); ctx.moveTo(-5, 10); ctx.lineTo(-10, 18); ctx.lineTo(-2, 14); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(5, 10); ctx.lineTo(10, 18); ctx.lineTo(2, 14); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawHeart(ctx, x, y, s, filled) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = filled ? '#e02e3e' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-8, -2, -5, -8, 0, -4);
  ctx.bezierCurveTo(5, -8, 8, -2, 0, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}

// ---------- scenery ----------
function drawSky(ctx, stops, sunX, sunY, moon) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 300, [[0, stops[0]], [0.55, stops[1]], [1, stops[2]]]);
  ctx.fillRect(0, 0, 1280, 300);
  if (moon) {
    ctx.fillStyle = '#f2ead6'; ctx.beginPath(); ctx.arc(1120, 70, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9c9a8';
    ctx.beginPath(); ctx.arc(1108, 62, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1132, 80, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(242,234,214,0.25)'; ctx.beginPath(); ctx.arc(1120, 70, 52, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = rgrad(ctx, sunX, sunY, 4, 120, [[0, 'rgba(255,240,180,0.95)'], [0.4, 'rgba(255,200,90,0.5)'], [1, 'rgba(255,180,60,0)']]);
    ctx.beginPath(); ctx.arc(sunX, sunY, 120, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff2b8'; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }
  // god-ray shafts
  ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = '#ffe9a0';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(sunX - 60 + i * 50, sunY);
    ctx.lineTo(sunX + 40 + i * 50, sunY);
    ctx.lineTo(sunX + 140 + i * 70, 300);
    ctx.lineTo(sunX - 40 + i * 70, 300);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawHills(ctx, baseY, c1, c2) {
  ctx.fillStyle = c1;
  ctx.beginPath(); ctx.moveTo(0, baseY);
  ctx.quadraticCurveTo(220, baseY - 70, 480, baseY - 10);
  ctx.quadraticCurveTo(760, baseY - 80, 1020, baseY - 20);
  ctx.quadraticCurveTo(1180, baseY - 50, 1280, baseY - 10);
  ctx.lineTo(1280, baseY + 40); ctx.lineTo(0, baseY + 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.moveTo(0, baseY + 20);
  ctx.quadraticCurveTo(300, baseY - 30, 640, baseY + 10);
  ctx.quadraticCurveTo(980, baseY - 40, 1280, baseY + 16);
  ctx.lineTo(1280, baseY + 60); ctx.lineTo(0, baseY + 60); ctx.closePath(); ctx.fill();
}
function drawBarn(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = grad(ctx, -90, -110, 90, 20, [[0, '#c94a3e'], [1, '#8a2e22']]);
  ctx.fillRect(-90, -60, 180, 110);
  ctx.fillStyle = '#7a2a1e';
  ctx.beginPath(); ctx.moveTo(-100, -60); ctx.lineTo(0, -120); ctx.lineTo(100, -60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5e2010'; ctx.fillRect(-100, -64, 200, 8);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 36, -58); ctx.lineTo(i * 36, 48); ctx.stroke(); }
  // door with warm glow spilling
  ctx.fillStyle = '#3a1e0e'; ctx.fillRect(-28, -6, 56, 56);
  ctx.fillStyle = grad(ctx, -28, 0, 28, 50, [[0, '#ffd98a'], [1, '#ff8a2e']]);
  ctx.fillRect(-24, 0, 48, 50);
  ctx.strokeStyle = '#5e2010'; ctx.lineWidth = 3; ctx.strokeRect(-28, -6, 56, 56);
  // hayloft window
  ctx.fillStyle = '#ffe9a0'; ctx.fillRect(-14, -92, 28, 22);
  ctx.strokeStyle = '#5e2010'; ctx.lineWidth = 3; ctx.strokeRect(-14, -92, 28, 22);
  ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(0, -70); ctx.moveTo(-14, -81); ctx.lineTo(14, -81); ctx.stroke();
  ctx.restore();
}
function drawWindmill(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = grad(ctx, -14, 0, 14, 0, [[0, '#d9c9a8'], [1, '#8a7a58']]);
  ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-8, -110); ctx.lineTo(8, -110); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill();
  const a = t * 0.7;
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.translate(0, -112); ctx.rotate(a + i * Math.PI / 2);
    ctx.fillStyle = 'rgba(240,230,200,0.9)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, -8); ctx.lineTo(52, -4); ctx.lineTo(52, 4); ctx.lineTo(10, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#5e4a2e'; ctx.beginPath(); ctx.arc(0, -112, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawFenceRow(ctx, y, s, gap) {
  // wooden fence receding in perspective (two rails + posts)
  ctx.save();
  ctx.fillStyle = '#7a5a30';
  ctx.fillRect(0, y, 1280, 6 * s);
  ctx.fillStyle = '#8a6a38';
  ctx.fillRect(0, y + 16 * s, 1280, 6 * s);
  for (let x = 20; x < 1280; x += gap) {
    ctx.fillStyle = grad(ctx, x, y - 14 * s, x, y + 30 * s, [[0, '#a87e46'], [1, '#6e4a22']]);
    ctx.fillRect(x, y - 14 * s, 10 * s, 40 * s);
    ctx.fillStyle = '#5e3a1a'; ctx.fillRect(x, y - 16 * s, 10 * s, 4 * s);
  }
  ctx.restore();
}
function drawLanternPost(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#4a2e16'; ctx.fillRect(-4, -90, 8, 90);
  ctx.fillStyle = '#5e3a1a'; ctx.fillRect(-4, -96, 30, 6);
  const flick = 0.85 + Math.sin(t * 7 + x) * 0.15;
  ctx.fillStyle = 'rgba(255,190,80,' + (0.25 * flick) + ')';
  ctx.beginPath(); ctx.arc(22, -78, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2e2e'; ctx.fillRect(14, -92, 16, 26);
  ctx.fillStyle = rgrad(ctx, 22, -79, 1, 10, [[0, '#fff2b8'], [1, '#ff8a2e']]);
  ell(ctx, 22, -79, 6, 8); ctx.fill();
  ctx.restore();
}
// perspective ground: road receding to a vanishing point, dotted route line
function project(d, laneX) {
  const t = clamp(1 - d / 240, 0, 1);
  const y = 330 + (660 - 330) * Math.pow(t, 1.5);
  const sc = 0.12 + 0.88 * Math.pow(t, 1.35);
  const x = 640 + laneX * (30 + 430 * t);
  return { x, y, s: sc, t };
}
function drawRoad(ctx, leg, t) {
  const L = LEGS[leg];
  // ground
  ctx.fillStyle = grad(ctx, 0, 300, 0, 720, [[0, shade(L.ground, 20)], [1, shade(L.ground, -30)]]);
  ctx.fillRect(0, 300, 1280, 420);
  // field texture: grass tufts / corn stubble whipping past
  const rng = mulberry32(99 + leg * 7);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  for (let i = 0; i < 90; i++) {
    const gx = rng() * 1280, gy = 320 + rng() * 380;
    const onRoad = Math.abs(gx - 640) < (gy - 300) * 0.9 + 40;
    if (onRoad) continue;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 4 - rng() * 6, gy - 8 - rng() * 8); ctx.stroke();
  }
  // road trapezoid
  ctx.fillStyle = grad(ctx, 0, 330, 0, 720, [[0, shade(L.road, 10)], [1, shade(L.road, -25)]]);
  ctx.beginPath(); ctx.moveTo(600, 330); ctx.lineTo(680, 330); ctx.lineTo(1060, 720); ctx.lineTo(220, 720); ctx.closePath(); ctx.fill();
  // road edges
  ctx.strokeStyle = 'rgba(255,240,200,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(600, 330); ctx.lineTo(220, 720); ctx.moveTo(680, 330); ctx.lineTo(1060, 720); ctx.stroke();
  // dotted route line down the middle, scrolling
  ctx.fillStyle = '#ffe9a0';
  const off = (t * 60) % 46;
  for (let d = 240; d > 0; d -= 22) {
    const p = project(d, 0);
    const r = 2 + p.s * 5;
    ctx.beginPath(); ctx.arc(p.x, p.y + off * p.s * 0.4, r, 0, Math.PI * 2); ctx.fill();
  }
  // long shadows stretching toward camera
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#2a1408';
  ctx.beginPath(); ctx.moveTo(560, 340); ctx.lineTo(600, 340); ctx.lineTo(420, 720); ctx.lineTo(300, 720); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(700, 340); ctx.lineTo(740, 340); ctx.lineTo(980, 720); ctx.lineTo(860, 720); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawGravyWave(ctx, x0, y0, x1, y1, t) {
  // glossy gravy crest sweeping diagonally across the frame
  ctx.save();
  const g = grad(ctx, x0, y0, x1, y1, [[0, '#d9a03e'], [0.45, '#a87428'], [0.7, '#7a4e14'], [1, '#54320a']]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 0; i <= 10; i++) {
    const px = x0 + (x1 - x0) * i / 10;
    const py = y0 + (y1 - y0) * i / 10 + Math.sin(i * 1.7 + t * 2) * 10;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(x1, y1 + 70); ctx.lineTo(x0, y0 + 90); ctx.closePath(); ctx.fill();
  // foam crest highlights
  ctx.strokeStyle = 'rgba(255,230,160,0.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const px = x0 + (x1 - x0) * i / 10;
    const py = y0 + (y1 - y0) * i / 10 + Math.sin(i * 1.7 + t * 2) * 10;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // gravy drips falling off the crest
  ctx.fillStyle = 'rgba(217,160,62,0.9)';
  for (let i = 0; i < 7; i++) {
    const px = x0 + (x1 - x0) * (0.1 + i * 0.13);
    const py = y0 + (y1 - y0) * (0.1 + i * 0.13) + 26 + (i % 3) * 8;
    ell(ctx, px, py, 5, 8 + (i % 2) * 4); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,240,190,0.7)';
  for (let i = 0; i < 8; i++) {
    const px = x0 + (x1 - x0) * (0.08 + i * 0.11);
    const py = y0 + (y1 - y0) * (0.08 + i * 0.11) + Math.sin(i * 2.1 + t * 2) * 10;
    ell(ctx, px, py - 6, 8 + (i % 3) * 3, 3); ctx.fill();
  }
  // sheen streaks on the wave face
  ctx.strokeStyle = 'rgba(255,220,140,0.35)'; ctx.lineWidth = 8;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x0 + 120 + i * 260, y0 + 30 + i * 12);
    ctx.quadraticCurveTo(x0 + 260 + i * 260, y0 + 60, x0 + 380 + i * 260, y0 + 44);
    ctx.stroke();
  }
  ctx.restore();
}
function drawSplash(ctx, x, y, s, n, seed) {
  const rng = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, r = rng() * 46 * s;
    const px = x + Math.cos(a) * r, py = y - Math.abs(Math.sin(a)) * 40 * s - rng() * 20;
    ctx.fillStyle = i % 2 ? 'rgba(255,225,150,0.9)' : 'rgba(160,100,30,0.85)';
    ell(ctx, px, py, 2 + rng() * 4, 2 + rng() * 3); ctx.fill();
  }
  ctx.restore();
}
function drawFeatherBurst(ctx, x, y, s, t) {
  // decoy exploding mid-air: ghost turkey dissolving + feathers radiating + shockwave ring
  ctx.save();
  const ringR = 20 + ((t * 40) % 46);
  ctx.strokeStyle = 'rgba(255,240,200,' + (0.9 - ((t * 40) % 46) / 60) + ')';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, ringR, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, ringR * 0.6, 0, Math.PI * 2); ctx.stroke();
  // ghost turkey shape dissolving
  ctx.save(); ctx.globalAlpha = 0.45; ctx.translate(x, y); ctx.scale(0.5, 0.5);
  ctx.fillStyle = '#e8d9b8'; ell(ctx, 0, 0, 26, 20); ctx.fill();
  ctx.beginPath(); ctx.arc(16, -22, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // feathers radiating
  const rng = mulberry32(7);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + t * 0.4;
    const r = 26 + rng() * 46;
    const fx = x + Math.cos(a) * r, fy = y + Math.sin(a) * r * 0.7;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(a + 1.2);
    ctx.fillStyle = i % 3 === 0 ? '#8a5a2e' : '#e8d9b8';
    ell(ctx, 0, 0, 9, 4); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function drawLabelBar(ctx, x, y, w, h, text, fg) {
  // solid dark bar with clear padding — labels never overlap art
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.88)';
  rr(ctx, x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,140,0.7)'; ctx.lineWidth = 2;
  rr(ctx, x + 1, y + 1, w - 2, h - 2, 6); ctx.stroke();
  ctx.fillStyle = fg || '#ffe9a0';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}
function drawBanner(ctx, text, sub, y) {
  ctx.save();
  const w = 760;
  ctx.fillStyle = 'rgba(20,10,4,0.82)';
  rr(ctx, 640 - w / 2, y, w, 64, 10); ctx.fill();
  ctx.strokeStyle = '#ffcf5e'; ctx.lineWidth = 3;
  rr(ctx, 640 - w / 2 + 2, y + 2, w - 4, 60, 8); ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, y + 24);
  if (sub) {
    ctx.fillStyle = '#fff2c8'; ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText(sub, 640, y + 48);
  }
  ctx.restore();
}
function drawWoodSign(ctx, x, y, w, h, title, lines, accent) {
  ctx.save();
  ctx.fillStyle = grad(ctx, x, y, x, y + h, [[0, '#a87e46'], [1, '#6e4a22']]);
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = '#4e2e12'; ctx.lineWidth = 3; rr(ctx, x + 2, y + 2, w - 4, h - 4, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 8, y + h * i / 4); ctx.lineTo(x + w - 8, y + h * i / 4); ctx.stroke(); }
  ctx.fillStyle = accent || '#ffe9a0'; ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(title, x + 14, y + 10);
  ctx.fillStyle = '#fff2d0'; ctx.font = '15px Georgia, serif';
  lines.forEach((ln, i) => ctx.fillText(ln, x + 14, y + 36 + i * 20));
  ctx.restore();
}

// ---------- staged shots (deterministic, fixed seed) ----------
function drawHUD(ctx, legIdx, opts) {
  opts = opts || {};
  ctx.save();
  ctx.fillStyle = grad(ctx, 0, 0, 0, 56, [[0, '#3a2410'], [1, '#241608']]);
  ctx.fillRect(0, 0, 1280, 56);
  ctx.fillStyle = 'rgba(255,220,140,0.35)'; ctx.fillRect(0, 54, 1280, 2);
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('SCORE ' + S.score, 18, 20);
  ctx.fillText('CORN ' + S.corn, 18, 42);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('LEG ' + (legIdx + 1) + ' — ' + LEGS[legIdx].name.toUpperCase(), 240, 20);
  ctx.fillText('COMBO x' + S.combo, 240, 42);
  // lives as hearts
  for (let i = 0; i < S.maxLives; i++) drawHeart(ctx, 560 + i * 26, 28, 1.1, i < S.lives);
  // burst meter
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; rr(ctx, 660, 18, 150, 14, 7); ctx.fill();
  ctx.fillStyle = '#ffcf5e'; rr(ctx, 660, 18, 150 * clamp(S.burstCd > 0 ? 0 : 1, 0, 1), 14, 7); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('BURST', 664, 42);
  // distance progress
  const prog = opts.progress == null ? 0.55 : opts.progress;
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; rr(ctx, 840, 18, 220, 12, 6); ctx.fill();
  ctx.fillStyle = '#7ac74a'; rr(ctx, 840, 18, 220 * prog, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('DIST ' + Math.round(prog * 100) + '%', 844, 42);
  // sound toggle
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(S.muted ? 'SOUND OFF [M]' : 'SOUND ON [M]', 1262, 28);
  ctx.restore();
}
function drawShotPlay(ctx, t) {
  // NEW SHOT 1 — THE GREAT GRAVY FLOOD, Leg 3 Pumpkin Patch Dash, deeper dusk,
  // LOW close camera over Gobble's shoulder. Crowded: every figure mid-action.
  const rng = mulberry32(20261128);
  // dusk sky: deep amber fading to dusk purple, moon rising
  ctx.fillStyle = grad(ctx, 0, 0, 0, 240, [[0, '#ff9e57'], [0.5, '#b45a8a'], [1, '#4a2e6e']]);
  ctx.fillRect(0, 0, 1280, 240);
  // stars fading in
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 40; i++) { const sx = rng() * 1280, sy = rng() * 150; ell(ctx, sx, sy, 1.4, 1.4); ctx.fill(); }
  // moon rising upper right
  ctx.fillStyle = '#f2ead6'; ctx.beginPath(); ctx.arc(1150, 92, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9c9a8';
  ctx.beginPath(); ctx.arc(1140, 84, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1160, 100, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(242,234,214,0.22)'; ctx.beginPath(); ctx.arc(1150, 92, 46, 0, Math.PI * 2); ctx.fill();
  // dark dusk hills silhouette
  ctx.fillStyle = '#3a2350';
  ctx.beginPath(); ctx.moveTo(0, 240);
  ctx.quadraticCurveTo(300, 180, 640, 225);
  ctx.quadraticCurveTo(980, 170, 1280, 220);
  ctx.lineTo(1280, 260); ctx.lineTo(0, 260); ctx.closePath(); ctx.fill();
  // pumpkin patch ground (upper ground, behind wave)
  ctx.fillStyle = grad(ctx, 0, 240, 0, 480, [[0, '#6e4520'], [1, '#4e2e12']]);
  ctx.fillRect(0, 240, 1280, 240);
  // pumpkin vines snaking on the ground
  ctx.strokeStyle = '#4a6a2e'; ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const vy = 260 + i * 34;
    ctx.beginPath(); ctx.moveTo(0, vy);
    ctx.quadraticCurveTo(320, vy - 14, 640, vy + 6);
    ctx.quadraticCurveTo(960, vy + 18, 1280, vy - 4);
    ctx.stroke();
  }
  // fence line across the frame with lantern posts
  drawFenceRow(ctx, 252, 1.1, 120);
  drawLanternPost(ctx, 180, 268, 1.1, t);
  drawLanternPost(ctx, 1080, 268, 1.1, t + 2);
  // Bramble the goat LEAPING the fence, hay flying (top-left)
  drawGoat(ctx, 320, 218, 1.35, { tilt: -0.45 });
  // Henrietta WAVING a lantern from the fence (right)
  drawHenrietta(ctx, 1000, 232, 1.25, { run: t });
  // chicken scattering by the fence (background)
  drawChicken(ctx, 640, 300, 1.0, { flap: 0.9, tilt: -0.4 });
  drawChicken(ctx, 760, 292, 0.9, { flap: 0.4, tilt: 0.5 });
  // Hank waist-deep in the gravy, LUNGING with the knife glinting — drawn AFTER the
  // wave so his head and knife stay visible, with a gravy lip over his legs below.
  // (An earlier draft drew him before the wave and the crest covered his head.)
  drawGravyWave(ctx, -20, 500, 1300, 420, t);
  // foreground gravy sheet — glossy, with sheen streaks
  ctx.fillStyle = grad(ctx, 0, 520, 0, 720, [[0, '#8a5a1a'], [0.5, '#6e4210'], [1, '#3a2008']]);
  ctx.fillRect(0, 520, 1280, 200);
  ctx.strokeStyle = 'rgba(255,220,140,0.4)'; ctx.lineWidth = 6;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(60 + i * 240, 600 + (i % 2) * 40);
    ctx.quadraticCurveTo(240 + i * 240, 580 + (i % 2) * 40, 420 + i * 240, 604 + (i % 2) * 40);
    ctx.stroke();
  }
  drawHank(ctx, 900, 500, 1.9, { run: t * 2, lunge: 0.85 });
  // knife glint star at the blade tip so the lunge reads at a glance
  ctx.save();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1018, 392); ctx.lineTo(1018, 424);
  ctx.moveTo(1002, 408); ctx.lineTo(1034, 408);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(1008, 398); ctx.lineTo(1028, 418); ctx.moveTo(1028, 398); ctx.lineTo(1008, 418); ctx.stroke();
  ctx.restore();
  // gravy lip in front of Hank's legs — waterline at his WAIST (~y500), so his chest,
  // both arms and the glinting knife stay visible above the wave
  ctx.save();
  ctx.fillStyle = grad(ctx, 800, 495, 1000, 600, [[0, '#b98a30'], [0.5, '#8a5a1a'], [1, '#5e3a10']]);
  ctx.beginPath();
  ctx.moveTo(800, 506);
  ctx.quadraticCurveTo(850, 492, 900, 500);
  ctx.quadraticCurveTo(950, 508, 1000, 498);
  ctx.lineTo(1000, 600); ctx.lineTo(800, 600); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,160,0.9)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(800, 506);
  ctx.quadraticCurveTo(850, 492, 900, 500);
  ctx.quadraticCurveTo(950, 508, 1000, 498);
  ctx.stroke();
  // foam bubbles + sheen streaks on the lip face
  ctx.fillStyle = 'rgba(255,240,190,0.75)';
  ell(ctx, 836, 500, 9, 3); ctx.fill();
  ell(ctx, 928, 503, 11, 3); ctx.fill();
  ell(ctx, 972, 499, 7, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,140,0.35)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(820, 540); ctx.quadraticCurveTo(880, 528, 950, 542); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(830, 570); ctx.quadraticCurveTo(890, 560, 960, 572); ctx.stroke();
  ctx.restore();
  // Biscuit LEAPING through the wave, water flying off his fur
  drawBiscuit(ctx, 230, 418, 1.5, { run: t * 2 });
  drawSplash(ctx, 250, 452, 1.2, 10, 41);
  // Waffles SURFING a loose plank on the gravy, wake trailing behind the plank
  drawDuck(ctx, 720, 428, 1.4, { tilt: -0.12 });
  drawSplash(ctx, 660, 462, 1.1, 10, 45);
  drawSplash(ctx, 700, 470, 1.0, 8, 42);
  // pumpkins ROLLING across the foreground
  drawPumpkin(ctx, 180, 606, 1.15, { roll: 0.4, rolling: true });
  drawPumpkin(ctx, 620, 648, 1.35, { roll: -0.3, rolling: true });
  drawPumpkin(ctx, 980, 616, 1.1, { roll: 0.5, rolling: true });
  drawPumpkin(ctx, 420, 520, 0.9, { roll: 0.2, rolling: true });
  drawPumpkin(ctx, 1140, 660, 1.2, { roll: -0.5, rolling: true });
  // chickens SCATTERING wings-up in the foreground
  drawChicken(ctx, 140, 548, 1.15, { flap: 0.8, tilt: -0.5 });
  drawChicken(ctx, 1080, 566, 1.1, { flap: 0.3, tilt: 0.45 });
  drawChicken(ctx, 830, 600, 0.95, { flap: 0.9, tilt: -0.3 });
  // Gobble LARGE in the lower frame, GRAVY SLIDING low and leaning into the slide
  drawGobble(ctx, 480, 580, 2.2, { lean: 0.55, run: t * 3, slide: true });
  // slide lines + gravy spray behind Gobble
  ctx.strokeStyle = 'rgba(255,240,190,0.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(380, 640 + i * 12); ctx.lineTo(300 - i * 12, 646 + i * 12); ctx.stroke();
  }
  drawSplash(ctx, 380, 640, 1.4, 14, 43);
  drawSplash(ctx, 560, 660, 1.1, 8, 44);
  // corn kernels + feathers flying everywhere
  const rng2 = mulberry32(555);
  for (let i = 0; i < 22; i++) {
    const kx = rng2() * 1280, ky = 300 + rng2() * 360;
    if (i % 2) { ctx.fillStyle = '#ffe95e'; ell(ctx, kx, ky, 4, 3); ctx.fill(); }
    else { ctx.fillStyle = '#e8d9b8'; ctx.save(); ctx.translate(kx, ky); ctx.rotate(rng2() * 3); ell(ctx, 0, 0, 8, 3.5); ctx.fill(); ctx.restore(); }
  }
  // feather burst decoy exploding mid-air (upper middle-right)
  drawFeatherBurst(ctx, 700, 300, 1.0, t);
  // dust + gravy spray puffs
  ctx.fillStyle = 'rgba(220,180,120,0.35)';
  for (let i = 0; i < 10; i++) {
    const px = 120 + rng2() * 1040, py = 480 + rng2() * 200;
    ell(ctx, px, py, 14 + rng2() * 18, 8 + rng2() * 8); ctx.fill();
  }
  // rush banner — wooden sign style, top centre below HUD
  drawBanner(ctx, 'THE GREAT GRAVY FLOOD', 'Leg 3 — Pumpkin Patch Dash  ·  Marge: "The gravy pot TIPPED! Ride the wave, Gobble!"', 66);
  // labels on solid dark bars with clear padding — measured clear of burst, splash and meter
  drawLabelBar(ctx, 430, 200, 150, 36, 'DECOY');
  drawLabelBar(ctx, 820, 336, 140, 34, 'HANK');
  // slim HUD bar on top
  drawHUD(ctx, 2, { progress: 0.62 });
}
function drawShotTitle(ctx, t) {
  // TITLE — same golden cornfield composition as R6: flock running in a chase line
  // receding into depth, big title above the action, legs + saves + controls on signposts.
  const rng = mulberry32(20261128);
  drawSky(ctx, ['#ffd98a', '#ff9d4d', '#c96a2e'], 1020, 110, false);
  drawHills(ctx, 300, '#c98a3e', '#a86a2e');
  drawBarn(ctx, 180, 250, 0.9);
  drawWindmill(ctx, 1120, 290, 0.9, t);
  drawRoad(ctx, 1, t);
  // corn rows whipping past on both sides
  ctx.strokeStyle = '#5e7a2e'; ctx.lineWidth = 4;
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const y = 330 + rng() * 360;
    const x = 640 + side * (140 + rng() * 380) * (0.4 + (y - 330) / 500);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y - 26); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 22); ctx.stroke();
    ctx.fillStyle = '#ffe95e'; ell(ctx, x, y - 18, 4, 7); ctx.fill();
  }
  // chase line receding into depth: Gobble ahead, flock behind, Hank + Biscuit looming near camera
  drawGobble(ctx, 640, 372, 0.55, { lean: 0.4, run: t * 3 });
  drawChicken(ctx, 600, 410, 0.6, { flap: 0.7, tilt: -0.4 });
  drawChicken(ctx, 686, 408, 0.6, { flap: 0.4, tilt: 0.4 });
  drawDuck(ctx, 560, 448, 0.7, { tilt: -0.1 });
  drawGoat(ctx, 716, 452, 0.75, { tilt: -0.25 });
  drawChicken(ctx, 640, 480, 0.8, { flap: 0.9, tilt: 0.3 });
  drawBiscuit(ctx, 520, 560, 1.15, { run: t * 2 });
  drawHank(ctx, 700, 580, 1.5, { run: t * 2, lunge: 0.6 });
  drawFeatherBurst(ctx, 640, 330, 0.8, t);
  drawKnifeFlying(ctx, 760, 420, 0.9, 0.7, true);
  // big title above the action
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.55)'; rr(ctx, 220, 66, 840, 96, 12); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('GOBBLE INTO THE GOLDEN HOUR', 640, 100);
  ctx.fillStyle = '#fff2d0'; ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText("A Turkey's Seven-Fence 3D Escape From the Thanksgiving Table", 640, 138);
  ctx.restore();
  // signposts: legs, saves, controls
  drawWoodSign(ctx, 24, 190, 250, 190, 'THE SEVEN LEGS', ['1 Barnyard Breakout', '2 Cornfield Maze', '3 Pumpkin Patch Dash', '4 The Old Barn', '5 Orchard Sprint', '6 Creek Crossing', '7 Golden Gate']);
  drawWoodSign(ctx, 1006, 190, 250, 150, 'SAVE SLOTS', ['Slot 1 — empty', 'Slot 2 — empty', 'Slot 3 — empty']);
  drawWoodSign(ctx, 1006, 356, 250, 130, 'CONTROLS', ['Arrows / A D — steer', 'SPACE — Feather Burst', 'P pause · M mute']);
  drawWoodSign(ctx, 24, 396, 250, 110, 'PRESS ENTER', ['or click START', 'to open the route map']);
  // START button
  ctx.save();
  ctx.fillStyle = grad(ctx, 540, 640, 740, 690, [[0, '#ffcf5e'], [1, '#c98a1e']]);
  rr(ctx, 540, 636, 200, 52, 10); ctx.fill();
  ctx.strokeStyle = '#5e3a1a'; ctx.lineWidth = 3; rr(ctx, 542, 638, 196, 48, 8); ctx.stroke();
  ctx.fillStyle = '#3a2008'; ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('START', 640, 663);
  ctx.restore();
}

function drawShotBarn(ctx, t) {
  // BARN — leg 4 kitchen in 3/4 perspective: ovens glowing, Marge stirring mid-stir,
  // Hank grabbing, chicken flapping off the table, knife quivering in the wall.
  // back wall, covered — hanging utensils at angles, window with a view
  ctx.fillStyle = grad(ctx, 0, 0, 0, 720, [[0, '#8a5a30'], [1, '#5e3a1e']]);
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#6e4522'; ctx.fillRect(0, 0, 1280, 300);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3;
  for (let x = 0; x < 1280; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 300); ctx.stroke(); }
  // window with golden view
  ctx.save();
  ctx.fillStyle = '#2e1a08'; ctx.fillRect(880, 60, 220, 160);
  ctx.fillStyle = grad(ctx, 880, 60, 1100, 220, [[0, '#ffd98a'], [1, '#ff8a3e']]);
  ctx.fillRect(892, 72, 196, 136);
  ctx.fillStyle = '#c98a3e';
  ctx.beginPath(); ctx.moveTo(900, 208); ctx.quadraticCurveTo(990, 150, 1080, 208); ctx.lineTo(1080, 208); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2e1a08'; ctx.lineWidth = 6; ctx.strokeRect(880, 60, 220, 160);
  ctx.beginPath(); ctx.moveTo(990, 60); ctx.lineTo(990, 220); ctx.moveTo(880, 140); ctx.lineTo(1100, 140); ctx.stroke();
  ctx.restore();
  // hanging utensils at angles, shaken by the chase — hung below the banner line
  const utens = [[120, 160, -0.3], [190, 150, 0.25], [260, 170, -0.15], [330, 150, 0.4], [400, 165, -0.35]];
  for (const u of utens) {
    ctx.save(); ctx.translate(u[0], u[1]); ctx.rotate(u[2]);
    ctx.strokeStyle = '#c9c9c9'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 60); ctx.stroke();
    ctx.fillStyle = '#d9d9d9'; ell(ctx, 0, 74, 12, 14); ctx.fill();
    ctx.restore();
  }
  // sacks + barrels along the wall
  ctx.fillStyle = '#b99a58';
  ell(ctx, 700, 280, 46, 30); ctx.fill();
  ell(ctx, 780, 284, 40, 26); ctx.fill();
  ctx.fillStyle = '#8a6a38';
  ctx.fillRect(1180, 220, 60, 80); ctx.fillRect(1180, 200, 60, 10);
  ctx.fillStyle = '#6e4a22'; ctx.fillRect(1180, 240, 60, 6);
  // lantern glowing (below the banner line)
  ctx.fillStyle = 'rgba(255,190,80,0.25)'; ctx.beginPath(); ctx.arc(560, 205, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2e2e'; ctx.fillRect(548, 181, 24, 40);
  ctx.fillStyle = rgrad(ctx, 560, 201, 1, 14, [[0, '#fff2b8'], [1, '#ff8a2e']]);
  ell(ctx, 560, 201, 9, 12); ctx.fill();
  // floor with perspective boards
  ctx.fillStyle = grad(ctx, 0, 300, 0, 720, [[0, '#7a5230'], [1, '#4e3016']]);
  ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(1280, 300); ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(640 + (i - 4) * 60, 300); ctx.lineTo(640 + (i - 4) * 220, 720); ctx.stroke(); }
  // ovens glowing left, flames mid-lick, embers floating up
  ctx.save();
  ctx.fillStyle = grad(ctx, 60, 330, 300, 560, [[0, '#4a2e1e'], [1, '#2e1a0e']]);
  rr(ctx, 60, 330, 240, 230, 10); ctx.fill();
  ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 4; rr(ctx, 62, 332, 236, 226, 8); ctx.stroke();
  for (const ox of [110, 210]) {
    ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(ox, 470, 42, 0, Math.PI * 2); ctx.fill();
    const fl = 0.8 + Math.sin(t * 9 + ox) * 0.2;
    ctx.fillStyle = 'rgba(255,120,20,' + (0.85 * fl) + ')';
    ctx.beginPath();
    ctx.moveTo(ox - 26, 490);
    ctx.quadraticCurveTo(ox - 30, 440, ox - 8, 428);
    ctx.quadraticCurveTo(ox, 400, ox + 8, 428);
    ctx.quadraticCurveTo(ox + 30, 440, ox + 26, 490);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,100,0.9)';
    ctx.beginPath(); ctx.ellipse(ox, 478, 12, 14, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('OVEN', 180, 360);
  ctx.restore();
  // embers floating up
  ctx.fillStyle = 'rgba(255,160,60,0.9)';
  for (let i = 0; i < 12; i++) {
    const ex = 90 + ((i * 53 + t * 30) % 200), ey = 430 - ((i * 37 + t * 60) % 160);
    ell(ctx, ex, ey, 3, 3); ctx.fill();
  }
  // big table centre
  ctx.fillStyle = grad(ctx, 380, 480, 900, 560, [[0, '#a87e46'], [1, '#6e4a22']]);
  ctx.beginPath(); ctx.moveTo(380, 500); ctx.lineTo(900, 500); ctx.lineTo(940, 640); ctx.lineTo(340, 640); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5e3a1a'; ctx.fillRect(400, 640, 16, 60); ctx.fillRect(860, 640, 16, 60);
  // pot with steam curls on the table
  ctx.fillStyle = '#3a3a3a'; ell(ctx, 560, 486, 46, 16); ctx.fill();
  ctx.fillStyle = '#555'; ctx.fillRect(514, 452, 92, 34);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(540 + i * 20, 448);
    ctx.quadraticCurveTo(530 + i * 20, 420 - Math.sin(t * 3 + i) * 6, 545 + i * 20, 396);
    ctx.stroke();
  }
  // pot lid SPINNING in the air
  ctx.save(); ctx.translate(700, 400); ctx.rotate(t * 2);
  ctx.fillStyle = '#c9c9c9'; ell(ctx, 0, 0, 26, 6); ctx.fill();
  ctx.fillStyle = '#8a8a8a'; ell(ctx, 0, -4, 5, 4); ctx.fill();
  ctx.restore();
  // table props — no bare table: cutting board, bowl of corn, rolling pin, scattered kernels
  ctx.fillStyle = '#c9a85e'; rr(ctx, 620, 520, 90, 46, 6); ctx.fill();
  ctx.strokeStyle = '#8a6a2e'; ctx.lineWidth = 2; rr(ctx, 622, 522, 86, 42, 5); ctx.stroke();
  drawPumpkin(ctx, 665, 542, 0.55, {});
  ctx.fillStyle = '#7a4a9e'; ell(ctx, 770, 548, 34, 14); ctx.fill();
  ctx.fillStyle = '#ffe95e';
  for (let i = 0; i < 8; i++) { ell(ctx, 748 + (i % 4) * 14, 542 + Math.floor(i / 4) * 8, 4, 3); ctx.fill(); }
  ctx.save(); ctx.translate(860, 528); ctx.rotate(0.35);
  ctx.fillStyle = '#b98a4e'; rr(ctx, -34, -6, 68, 12, 6); ctx.fill();
  ctx.fillStyle = '#8a6a38'; ctx.fillRect(-42, -4, 8, 8); ctx.fillRect(34, -4, 8, 8);
  ctx.restore();
  ctx.fillStyle = '#ffe95e';
  for (let i = 0; i < 10; i++) { ell(ctx, 600 + i * 26, 580 + (i % 3) * 10, 3, 2.5); ctx.fill(); }
  // chicken FLAPPING off the table
  drawChicken(ctx, 800, 440, 1.5, { flap: 0.9, tilt: 0.5 });
  // Hank GRABBING at the chicken
  drawHank(ctx, 980, 560, 1.7, { run: t * 2, lunge: 0.9 });
  // Marge STIRRING mid-stir at the pot
  drawMarge(ctx, 480, 560, 1.6, { run: t });
  // knife QUIVERING stuck in the wall (right)
  ctx.save(); ctx.translate(1140, 420);
  ctx.rotate(0.15 + Math.sin(t * 14) * 0.03);
  ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(34, -6); ctx.lineTo(34, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5e3a1a'; ctx.fillRect(-16, -5, 16, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-20, -12); ctx.lineTo(-28, -20); ctx.moveTo(-20, 12); ctx.lineTo(-28, 20); ctx.stroke();
  ctx.restore();
  // banner
  drawBanner(ctx, 'THE OLD BARN — LEG 4', 'Marge: "The oven is HOT and the knife is SHARP!"', 66);
  drawLabelBar(ctx, 60, 66, 170, 36, 'OVEN: HOT');
  drawHUD(ctx, 3, { progress: 0.48 });
  // HUD overlaps banner area — redraw banner below HUD is fine; move banner down instead:
  // (banner drawn at y=66 sits under the 56px HUD; keep as is — it reads as a sub-bar)
}
function drawShotShop(ctx, t) {
  // SHOP — market stall in perspective, packed: 8 upgrades + pick-1-of-3 refit cards +
  // flock advice mid-gesture + route map + corn balance + save slots.
  // dusk market sky + stalls behind
  ctx.fillStyle = grad(ctx, 0, 0, 0, 260, [[0, '#ffcf7a'], [0.6, '#ff9d4d'], [1, '#c96a2e']]);
  ctx.fillRect(0, 0, 1280, 260);
  drawHills(ctx, 250, '#a86a2e', '#8a5a22');
  drawBarn(ctx, 1120, 210, 0.6);
  // stall awning (striped) across the top
  ctx.save();
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 ? '#c94a3e' : '#f2ead6';
    ctx.beginPath();
    ctx.moveTo(i * 80, 56); ctx.lineTo((i + 1) * 80, 56); ctx.lineTo((i + 1) * 80 + 20, 130); ctx.lineTo(i * 80 + 20, 130);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, 128, 1280, 8);
  ctx.restore();
  // stall counter in perspective
  ctx.fillStyle = grad(ctx, 0, 480, 0, 640, [[0, '#a87e46'], [1, '#6e4a22']]);
  ctx.beginPath(); ctx.moveTo(60, 480); ctx.lineTo(1220, 480); ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4e2e12'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(60, 480); ctx.lineTo(1220, 480); ctx.stroke();
  // shelf of goods behind the counter — low enough to show under the refit cards
  ctx.fillStyle = '#7a5a30'; ctx.fillRect(90, 360, 1100, 14);
  for (let i = 0; i < 9; i++) {
    const gx = 120 + i * 118;
    drawPumpkin(ctx, gx, 342, 0.55, {});
    drawCornCob(ctx, gx + 44, 348, 0.7, 0);
  }
  // Marge mid-counting coins, coins mid-toss in the air (left of her, clear of the cards)
  drawMarge(ctx, 640, 420, 1.35, { run: t });
  ctx.fillStyle = '#ffcf5e';
  for (let i = 0; i < 4; i++) {
    const cx = 520 + i * 22, cy = 410 - i * 16 - Math.sin(t * 3 + i) * 6;
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a87e1e'; ctx.lineWidth = 2; ctx.stroke();
  }
  // flock advice mid-gesture
  drawHenrietta(ctx, 180, 420, 1.3, { run: t }); // pointing at the Wing Boots card
  ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(215, 440); ctx.lineTo(295, 495); ctx.stroke();
  drawChicken(ctx, 1100, 430, 1.25, { flap: 0.8, tilt: 0.3 }); // Gus honking wings up — use chicken pose for Gus
  drawDuck(ctx, 1180, 470, 1.1, { tilt: 0.1 });
  // 8 upgrade cards in two rows on the counter
  const ups = UPGRADES;
  for (let i = 0; i < 8; i++) {
    const cx = 300 + (i % 4) * 190, cy = 500 + Math.floor(i / 4) * 92;
    ctx.fillStyle = grad(ctx, cx, cy, cx, cy + 80, [[0, '#f2ead6'], [1, '#d9c9a8']]);
    rr(ctx, cx, cy, 172, 80, 8); ctx.fill();
    ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 2; rr(ctx, cx + 1, cy + 1, 170, 78, 7); ctx.stroke();
    ctx.fillStyle = '#3a2008'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(ups[i].name, cx + 10, cy + 8);
    ctx.fillStyle = '#5e3a1a'; ctx.font = '13px Georgia, serif';
    wrapLines(ups[i].desc, 24).forEach((ln, li) => ctx.fillText(ln, cx + 10, cy + 30 + li * 15));
    ctx.fillStyle = '#a87e1e'; ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(ups[i].cost + ' corn', cx + 10, cy + 58);
  }
  // pick-1-of-3 refit cards row (above the counter, centre) — live shop shows the
  // dealt cards; the staged screenshot shows a fixed deterministic trio.
  drawBanner(ctx, 'PICK ONE REFIT CARD', 'Set bonus: 2 of a set unlocks the farm set bonus', 148);
  const cards = S.shopCards.length === 3 ? S.shopCards : [REFIT_POOL[0], REFIT_POOL[4], REFIT_POOL[8]];
  for (let i = 0; i < 3; i++) {
    const cx = 420 + i * 150, cy = 224;
    ctx.fillStyle = cards[i].rarity === 'Rare' ? grad(ctx, cx, cy, cx, cy + 110, [[0, '#ffe9a0'], [1, '#e0a81e']]) : grad(ctx, cx, cy, cx, cy + 110, [[0, '#fff'], [1, '#d9d9d9']]);
    rr(ctx, cx, cy, 132, 110, 8); ctx.fill();
    ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 2; rr(ctx, cx + 1, cy + 1, 130, 108, 7); ctx.stroke();
    ctx.fillStyle = '#3a2008'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(cards[i].name, cx + 8, cy + 8);
    ctx.fillStyle = cards[i].rarity === 'Rare' ? '#8a6a00' : '#5e5e5e'; ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(cards[i].rarity, cx + 8, cy + 30);
    ctx.fillStyle = '#5e3a1a'; ctx.font = '12px Georgia, serif';
    wrapLines(cards[i].set, 18).forEach((ln, li) => ctx.fillText(ln, cx + 8, cy + 46 + li * 14));
    wrapLines(cards[i].desc, 20).forEach((ln, li) => ctx.fillText(ln, cx + 8, cy + 74 + li * 14));
  }
  // route map mini (left) + corn balance + save slots (right)
  drawWoodSign(ctx, 24, 148, 240, 150, 'ROUTE MAP', ['Barnyard > Cornfield', 'Pumpkin > Barn > Orchard', 'Creek > GOLDEN GATE']);
  drawWoodSign(ctx, 1016, 148, 240, 110, 'CORN BALANCE', ['Corn: ' + S.corn, 'Score: ' + S.score]);
  drawWoodSign(ctx, 1016, 272, 240, 90, 'SAVE SLOTS', ['Slot 1 · Slot 2 · Slot 3']);
  drawLabelBar(ctx, 24, 66, 240, 36, 'MARKET STALL — MARGE');
  drawHUD(ctx, 2, { progress: 0.4 });
}

// ---------- gameplay ----------
const HAZARDS = {
  barnyard: ['trap', 'fence', 'knife'],
  cornfield: ['knife', 'pumpkin', 'trap'],
  pumpkin: ['pumpkin', 'knife', 'fence'],
  barn: ['oven', 'knife', 'trap'],
  orchard: ['fence', 'pumpkin', 'knife'],
  creek: ['fence', 'knife', 'trap'],
  gate: ['oven', 'knife', 'fence'],
};
function scoreMult() {
  let m = 1;
  if (hasUpgrade('sharp-spurs')) m *= 1.25;
  return m;
}
function startLeg(n) {
  S.leg = n;
  S.screen = 'play';
  S.distance = 0; S.legScore = 0; S.legCorn = 0; S.legHits = 0;
  S.lives = S.maxLives; S.combo = 1; S.comboTimer = 0;
  S.hank = 0.3; S.bursts = 1 + (hasRefit('gold-tail') ? 1 : 0);
  S.burstCd = 0; S.sliding = 0; S.banner = ''; S.bannerT = 0;
  S.rushActive = null; S.msg = LEGS[n].hint; S.msgT = 5;
  S.paused = false;
  S.play = {
    lane: 0, laneT: 0, t: 0, ents: [], spawnT: 0.5, cornT: 0.2, puddleT: 2.5,
    rushDone: false, invuln: 0, burstFx: 0, dust: [], keys: {},
  };
  sfx('click');
}
function spawnEnt(kind, lane) {
  S.play.ents.push({ kind, lane, d: 240, wob: Math.random() * 6 });
}
function updatePlay(dt) {
  const P = S.play;
  if (!P) return;
  P.t += dt;
  S.t += dt;
  if (S.paused) return;
  const leg = LEGS[S.leg];
  // speed + slide
  let speed = 150 + S.leg * 8;
  if (hasUpgrade('wing-boots')) speed *= 1.12;
  if (S.sliding > 0) { S.sliding -= dt; speed *= 1.6; }
  if (S.burstCd > 0) S.burstCd -= dt;
  if (P.invuln > 0) P.invuln -= dt;
  if (P.burstFx > 0) P.burstFx -= dt;
  if (S.bannerT > 0) S.bannerT -= dt;
  if (S.msgT > 0) S.msgT -= dt;
  // steering (not while sliding) — quick lane changes so dodges feel responsive
  if (S.sliding <= 0) {
    if (P.keys['ArrowLeft'] || P.keys['KeyA']) P.laneT = clamp(P.laneT - dt * 6, -1, 1);
    if (P.keys['ArrowRight'] || P.keys['KeyD']) P.laneT = clamp(P.laneT + dt * 6, -1, 1);
  }
  // snap lane target to nearest lane when keys released
  P.lane = lerp(P.lane, P.laneT, clamp(dt * 10, 0, 1));
  // Hank closes in slowly; Biscuit treat slows him
  S.hank = clamp(S.hank + dt * 0.006 * (hasUpgrade('biscuit-treat') ? 0.6 : 1), 0, 1);
  if (S.hank >= 1) return caught();
  // distance + score trickle
  S.distance += speed * dt * 0.35;
  S.legScore += speed * dt * 0.35 * 0.5 * scoreMult();
  // combo decay
  if (S.comboTimer > 0) { S.comboTimer -= dt; if (S.comboTimer <= 0) S.combo = hasUpgrade('lucky-shoe') ? 2 : 1; }
  // rush at halfway
  if (!P.rushDone && S.distance >= leg.dist * 0.5) {
    P.rushDone = true;
    S.rushActive = leg.rush;
    if (S.rushesDone.indexOf(leg.rush) === -1) S.rushesDone.push(leg.rush);
    S.banner = leg.rush.toUpperCase();
    S.bannerT = 3.2;
    S.msg = leg.caller + ': "' + leg.line + '"';
    S.msgT = 5;
    sfx('rush');
    if (S.rushesDone.length >= 6) addFeat('rushes');
  }
  // spawns
  P.spawnT -= dt;
  if (P.spawnT <= 0) {
    P.spawnT = 0.85 + Math.random() * 0.5;
    const lane = Math.floor(Math.random() * 3) - 1;
    const roll = Math.random();
    if (roll < 0.45) spawnEnt(pick(Math.random, HAZARDS[leg.venue]), lane);
    else if (roll < 0.8) spawnEnt('corn', lane);
    else spawnEnt('apple', lane);
  }
  P.puddleT -= dt;
  if (P.puddleT <= 0) {
    P.puddleT = S.rushActive === 'The Great Gravy Flood' ? 2.2 : 4.5;
    spawnEnt('puddle', Math.floor(Math.random() * 3) - 1);
  }
  // stampede visuals on leg 5 rush
  if (S.rushActive === 'The Harvest Moon Stampede' && Math.random() < dt * 1.2) {
    spawnEnt('herd', Math.floor(Math.random() * 3) - 1);
  }
  // move entities toward Gobble
  for (let i = P.ents.length - 1; i >= 0; i--) {
    const e = P.ents[i];
    e.d -= speed * dt * 0.9;
    // corn magnet pulls corn toward Gobble
    if (e.kind === 'corn' && hasUpgrade('corn-magnet') && e.d < 60) e.lane = lerp(e.lane, P.lane, dt * 4);
    if (e.d < 6 && e.d > -8) {
      const near = Math.abs(e.lane - P.lane) < 0.7;
      if (near) {
        if (e.kind === 'corn' || e.kind === 'apple') {
          const v = 10 * S.combo * scoreMult();
          S.legScore += v; S.legCorn++; S.runCornTotal++; S.corn += 1;
          S.combo = Math.min(5, S.combo + 1); S.comboTimer = 4;
          sfx('corn');
          P.ents.splice(i, 1);
          if (S.runCornTotal >= 100) addFeat('corn100');
          continue;
        }
        if (e.kind === 'puddle' && S.sliding <= 0) {
          S.sliding = hasUpgrade('gravy-skates') ? 2.4 : 1.2;
          S.slideCount++;
          sfx('slide');
          if (S.slideCount >= 3) addFeat('slide3');
          P.ents.splice(i, 1);
          continue;
        }
        if ((e.kind === 'oven' || e.kind === 'knife' || e.kind === 'trap' || e.kind === 'fence' || e.kind === 'pumpkin') && P.invuln <= 0) {
          hitHazard(e);
          P.ents.splice(i, 1);
          continue;
        }
      }
    }
    if (e.d < -14) P.ents.splice(i, 1);
  }
  // a hazard may have ended the run (caught) — never finish a leg after that
  if (S.screen !== 'play') return;
  // leg complete?
  if (S.distance >= leg.dist) finishLeg();
}
function hitHazard(e) {
  const P = S.play;
  // harvest apron absorbs one hit per leg
  if (hasRefit('harvest-apron') && !P.apronUsed) { P.apronUsed = true; S.msg = 'Harvest Apron absorbed the hit!'; S.msgT = 3; sfx('burst'); P.invuln = 1.5; return; }
  S.lives--; S.legHits++;
  S.combo = hasUpgrade('lucky-shoe') ? 2 : 1;
  S.hank = clamp(S.hank + 0.18, 0, 1);
  S.hitFlash = 0.5;
  P.invuln = 1.5;
  sfx('hit');
  if (S.lives <= 0) caught();
}
function fireBurst() {
  const P = S.play;
  if (!P || S.screen !== 'play' || S.paused) return false;
  if (S.bursts <= 0 || S.burstCd > 0) return false;
  S.bursts--; S.burstCd = 3; P.burstFx = 1.1;
  S.hank = Math.max(0.1, S.hank - 0.35);
  const bonus = 50 * S.combo * scoreMult() * (hasRefit('gold-feather') ? 1.4 : 1);
  S.legScore += bonus;
  addFeat('burst1');
  sfx('burst');
  return true;
}
function finishLeg() {
  const leg = LEGS[S.leg];
  S.legsDone[S.leg] = true;
  S.legScores[S.leg] = Math.round(S.legScore);
  S.score += Math.round(S.legScore);
  if (hasRefit('barn-key') && S.leg === 3) S.score += 200;
  if (S.legHits === 0) addFeat('nohit');
  let grade = 'C';
  if (S.legHits === 0 && S.legCorn >= 15) grade = 'S';
  else if (S.legHits <= 1) grade = 'A';
  else if (S.legHits <= 2) grade = 'B';
  const escaped = S.leg === 6;
  if (escaped) addFeat('escape');
  S.results = {
    leg: S.leg, grade, score: Math.round(S.legScore), corn: S.legCorn,
    total: S.score, rushes: S.rushesDone.length, escaped,
  };
  sfx('win');
  S.screen = escaped ? 'escaped' : 'results';
  S.play = null;
}
function caught() {
  S.screen = 'caught';
  S.play = null;
  sfx('hit');
}
// ---------- live play rendering ----------
function drawEntity(ctx, e, t) {
  const p = project(e.d, e.lane);
  const s = p.s;
  ctx.save();
  if (e.kind === 'corn') { drawCornCob(ctx, p.x, p.y, s * 1.1, Math.sin(t * 4 + e.wob) * 3 * s); }
  else if (e.kind === 'apple') {
    ctx.fillStyle = rgrad(ctx, p.x, p.y, 1, 14 * s, [[0, '#ff8a7a'], [1, '#c92e2e']]);
    ell(ctx, p.x, p.y, 11 * s, 11 * s); ctx.fill();
    ctx.fillStyle = '#5e7a2e'; ctx.fillRect(p.x - 1, p.y - 18 * s, 3 * s, 8 * s);
  }
  else if (e.kind === 'puddle') {
    ctx.fillStyle = grad(ctx, p.x - 40 * s, p.y, p.x + 40 * s, p.y, [[0, '#c98a2e'], [1, '#6e4210']]);
    ell(ctx, p.x, p.y, 44 * s, 12 * s); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,160,0.8)'; ctx.lineWidth = 2;
    ell(ctx, p.x, p.y - 2 * s, 30 * s, 6 * s); ctx.stroke();
  }
  else if (e.kind === 'oven') {
    const w = 70 * s, h = 80 * s;
    ctx.fillStyle = grad(ctx, p.x, p.y - h, p.x, p.y, [[0, '#4a2e1e'], [1, '#2e1a0e']]);
    rr(ctx, p.x - w / 2, p.y - h, w, h, 6 * s); ctx.fill();
    const fl = 0.7 + Math.sin(t * 9 + e.wob) * 0.3;
    ctx.fillStyle = 'rgba(255,120,20,' + fl + ')';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - h * 0.3, w * 0.32, h * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold ' + Math.max(10, 14 * s) + 'px Georgia, serif';
    ctx.textAlign = 'center'; ctx.fillText('OVEN', p.x, p.y - h - 6 * s);
  }
  else if (e.kind === 'knife') { drawKnifeFlying(ctx, p.x, p.y - 20 * s, s * 1.1, 0.6 + Math.sin(t * 5) * 0.2, true); }
  else if (e.kind === 'trap') {
    ctx.fillStyle = '#8a8a8a';
    ell(ctx, p.x, p.y, 26 * s, 8 * s); ctx.fill();
    ctx.strokeStyle = '#c9c9c9'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(p.x - 20 * s, p.y); ctx.lineTo(p.x - 6 * s, p.y - 14 * s); ctx.moveTo(p.x + 20 * s, p.y); ctx.lineTo(p.x + 6 * s, p.y - 14 * s); ctx.stroke();
  }
  else if (e.kind === 'fence') {
    ctx.fillStyle = '#7a5a30'; ctx.fillRect(p.x - 30 * s, p.y - 40 * s, 60 * s, 8 * s);
    ctx.fillStyle = '#8a6a38'; ctx.fillRect(p.x - 30 * s, p.y - 22 * s, 60 * s, 8 * s);
    ctx.fillStyle = '#6e4a22'; ctx.fillRect(p.x - 26 * s, p.y - 48 * s, 8 * s, 48 * s); ctx.fillRect(p.x + 18 * s, p.y - 48 * s, 8 * s, 48 * s);
  }
  else if (e.kind === 'pumpkin') { drawPumpkin(ctx, p.x, p.y - 8 * s, s * 1.2, { roll: t * 2 }); }
  else if (e.kind === 'herd') {
    if (Math.floor(e.wob) % 2) drawChicken(ctx, p.x, p.y - 10 * s, s * 1.1, { flap: 0.8, tilt: 0.3 });
    else drawGoat(ctx, p.x, p.y - 10 * s, s * 1.0, { tilt: -0.2 });
  }
  ctx.restore();
}
function drawPlay(ctx, t) {
  const leg = LEGS[S.leg];
  const P = S.play;
  const flood = S.rushActive === 'The Great Gravy Flood';
  const skyStops = flood ? ['#ff9e57', '#b45a8a', '#4a2e6e'] : leg.sky;
  drawSky(ctx, skyStops, 1020, 110, flood);
  drawHills(ctx, 300, flood ? '#3a2350' : '#c98a3e', flood ? '#2e1a40' : '#a86a2e');
  // venue buildings
  if (S.leg === 0 || S.leg === 3) drawBarn(ctx, 200, 260, 0.85);
  if (S.leg === 5) drawWindmill(ctx, 1100, 290, 0.9, t);
  if (S.leg === 2) { drawPumpkin(ctx, 160, 300, 0.8, {}); drawPumpkin(ctx, 1120, 296, 0.9, {}); }
  drawRoad(ctx, S.leg, t);
  if (flood) {
    // gravy sheen over the road
    ctx.fillStyle = 'rgba(140,90,25,0.35)';
    ctx.beginPath(); ctx.moveTo(600, 330); ctx.lineTo(680, 330); ctx.lineTo(1060, 720); ctx.lineTo(220, 720); ctx.closePath(); ctx.fill();
  }
  // entities depth-sorted far-to-near
  const ents = P.ents.slice().sort((a, b) => b.d - a.d);
  for (const e of ents) drawEntity(ctx, e, t);
  // Gobble — big, near camera, mid-stride / sliding
  const gx = 640 + P.lane * 150;
  const sliding = S.sliding > 0;
  if (P.invuln <= 0 || Math.floor(t * 10) % 2 === 0) {
    drawGobble(ctx, gx, 600, 1.9, { lean: sliding ? 0.55 : 0.35, run: t * 3, slide: sliding });
  }
  if (sliding) {
    ctx.strokeStyle = 'rgba(255,240,190,0.75)'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(gx - 60, 648 + i * 10); ctx.lineTo(gx - 130, 652 + i * 10); ctx.stroke(); }
    drawSplash(ctx, gx - 70, 650, 1.0, 8, 77);
  }
  // feather burst decoy
  if (P.burstFx > 0) {
    drawFeatherBurst(ctx, gx + 130, 470, 1.0, 1.1 - P.burstFx);
    drawLabelBar(ctx, 24, 76, 150, 36, 'DECOY');
  }
  // Hank + Biscuit looming behind, close to camera
  drawHank(ctx, 640 + P.lane * 60 - 260, 668, 1.35, { run: t * 2, lunge: 0.3 + S.hank * 0.5 });
  drawBiscuit(ctx, 640 + P.lane * 60 + 260, 660, 1.15, { run: t * 2 });
  // Hank proximity bar (bottom-left, solid dark bar)
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.85)'; rr(ctx, 24, 648, 260, 44, 8); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('HANK', 36, 670);
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; rr(ctx, 96, 660, 170, 12, 6); ctx.fill();
  ctx.fillStyle = S.hank > 0.7 ? '#e02e3e' : '#ffcf5e'; rr(ctx, 96, 660, 170 * S.hank, 12, 6); ctx.fill();
  ctx.restore();
  // hint / dialogue line
  if (S.msgT > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,10,4,0.75)'; rr(ctx, 340, 668, 600, 36, 8); ctx.fill();
    ctx.fillStyle = '#fff2d0'; ctx.font = 'italic 16px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(S.msg, 640, 687);
    ctx.restore();
  }
  // rush banner
  if (S.bannerT > 0) drawBanner(ctx, S.banner, LEGS[S.leg].caller + ': "' + LEGS[S.leg].line + '"', 76);
  // hit flash
  if (S.hitFlash > 0) { S.hitFlash -= 0.016; ctx.fillStyle = 'rgba(200,30,30,' + clamp(S.hitFlash, 0, 0.35) + ')'; ctx.fillRect(0, 0, 1280, 720); }
  drawHUD(ctx, S.leg, { progress: S.distance / LEGS[S.leg].dist });
  // pause overlay
  if (S.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#fff2d0';
    ctx.fillText('P to resume · Esc for the map', 640, 384);
  }
}

// ---------- shop ----------
function dealRefitCards() {
  const pool = REFIT_POOL.filter(c => S.refits.indexOf(c.id) === -1);
  const rng = mulberry32((Date.now() % 100000) + S.corn);
  const out = [];
  const src = pool.length >= 3 ? pool : REFIT_POOL.slice();
  const copy = src.slice();
  while (out.length < 3 && copy.length) out.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]);
  S.shopCards = out;
}
function openShop() {
  dealRefitCards();
  S.screen = 'shop';
  S.shopMsg = 'Marge: "Fresh refits, Gobble! Pick ONE card, then spend your corn."';
  sfx('click');
}
function buyUpgrade(id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || hasUpgrade(id)) return false;
  if (S.corn < u.cost) { S.shopMsg = 'Not enough corn for ' + u.name + ' (' + u.cost + ').'; return false; }
  S.corn -= u.cost;
  S.upgrades.push(id);
  if (id === 'feather-plate') S.maxLives = 4;
  S.shopMsg = 'Bought ' + u.name + '! ' + u.desc;
  sfx('win');
  return true;
}
function pickRefit(i) {
  const c = S.shopCards[i];
  if (!c) return false;
  if (hasRefit(c.id)) return false;
  S.refits.push(c.id);
  const n = setBonus(c.set);
  S.shopMsg = 'Picked ' + c.name + ' (' + c.rarity + ', ' + c.set + ').' + (n >= 2 ? ' SET BONUS ACTIVE: ' + c.set + ' (' + n + ' pieces)!' : '');
  S.shopCards = [];
  sfx('win');
  return true;
}
// ---------- screens ----------
function drawTitle(ctx, t) {
  drawShotTitle(ctx, t);
  S.buttons = [{ x: 540, y: 636, w: 200, h: 52, label: 'START', fn: () => { S.screen = 'map'; sfx('click'); } }];
}
function drawMap(ctx, t) {
  drawSky(ctx, LEGS[0].sky, 1020, 110, false);
  drawHills(ctx, 300, '#c98a3e', '#a86a2e');
  drawBarn(ctx, 150, 250, 0.8);
  drawWindmill(ctx, 1130, 290, 0.85, t);
  drawRoad(ctx, 0, t);
  // route board
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.6)'; rr(ctx, 290, 84, 700, 470, 14); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('ROUTE MAP — SEVEN FENCES TO FREEDOM', 640, 122);
  ctx.fillStyle = '#fff2d0'; ctx.font = '16px Georgia, serif';
  ctx.fillText('Corn: ' + S.corn + '   ·   Score: ' + S.score + '   ·   Rushes: ' + S.rushesDone.length + '/6', 640, 150);
  ctx.restore();
  S.buttons = [];
  const path = [[370, 470], [480, 400], [600, 440], [700, 360], [820, 400], [920, 330], [1010, 250]];
  ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(330, 500);
  for (const p of path) ctx.lineTo(p[0], p[1]);
  ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 7; i++) {
    const p = path[i];
    const done = S.legsDone[i];
    ctx.fillStyle = done ? '#7ac74a' : '#ffcf5e';
    ctx.beginPath(); ctx.arc(p[0], p[1], 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2008'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#3a2008'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(done ? '✓' : String(i + 1), p[0], p[1] + 1);
    ctx.fillStyle = '#fff2d0'; ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(LEGS[i].name, p[0], p[1] + 44);
    ctx.font = '13px Georgia, serif'; ctx.fillStyle = '#ffe9a0';
    ctx.fillText(LEGS[i].rush, p[0], p[1] + 62);
    S.buttons.push({ x: p[0] - 30, y: p[1] - 30, w: 60, h: 60, label: 'LEG ' + (i + 1), fn: () => startLeg(i) });
  }
  // Gobble + Hank mascots on the map
  drawGobble(ctx, 330, 520, 1.1, { lean: 0.35, run: t * 3 });
  drawHank(ctx, 250, 540, 0.9, { run: t * 2, lunge: 0.4 });
  // dialogue line
  const cast = ['Gobble', 'Hank', 'Marge', 'Henrietta', 'Gus'];
  const who = cast[Math.floor(t / 4) % cast.length];
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.75)'; rr(ctx, 300, 580, 680, 40, 8); ctx.fill();
  ctx.fillStyle = '#fff2d0'; ctx.font = 'italic 17px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(who + ': "' + DIALOGUE[who] + '"', 640, 601);
  ctx.restore();
  // buttons: shop + saves
  S.buttons.push({ x: 60, y: 600, w: 200, h: 52, label: 'SHOP', fn: openShop });
  ctx.save();
  ctx.fillStyle = grad(ctx, 60, 600, 260, 652, [[0, '#ffcf5e'], [1, '#c98a1e']]);
  rr(ctx, 60, 600, 200, 52, 10); ctx.fill();
  ctx.strokeStyle = '#5e3a1a'; ctx.lineWidth = 3; rr(ctx, 62, 602, 196, 48, 8); ctx.stroke();
  ctx.fillStyle = '#3a2008'; ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SHOP', 160, 627);
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('SAVE:', 1020, 616);
  ctx.restore();
  for (let s = 0; s < 3; s++) {
    const saves = readSaves();
    const bx = 1080 + s * 66;
    ctx.save();
    ctx.fillStyle = saves[s] ? '#7ac74a' : '#8a6a38';
    rr(ctx, bx, 596, 58, 40, 8); ctx.fill();
    ctx.strokeStyle = '#3a2008'; ctx.lineWidth = 2; rr(ctx, bx + 1, 597, 56, 38, 7); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(s + 1), bx + 29, 617);
    ctx.restore();
    S.buttons.push({ x: bx, y: 596, w: 58, h: 40, label: 'SAVE ' + (s + 1), fn: () => { saveSlot(s); } });
  }
  // mute note
  ctx.fillStyle = '#ffe9a0'; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(S.muted ? 'SOUND OFF [M]' : 'SOUND ON [M]', 1262, 40);
}
function drawShop(ctx, t) {
  const cards = S.shopCards.length ? S.shopCards : [REFIT_POOL[0], REFIT_POOL[4], REFIT_POOL[8]];
  const savedCards = S.shopCards;
  S.shopCards = cards;
  drawShotShop(ctx, t);
  S.shopCards = savedCards;
  // overlay OWNED stamps + picked state
  S.buttons = [];
  for (let i = 0; i < 8; i++) {
    const cx = 300 + (i % 4) * 190, cy = 500 + Math.floor(i / 4) * 92;
    if (hasUpgrade(UPGRADES[i].id)) {
      ctx.save();
      ctx.fillStyle = 'rgba(122,199,74,0.9)'; rr(ctx, cx + 96, cy + 6, 68, 24, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('OWNED', cx + 130, cy + 19);
      ctx.restore();
    } else {
      S.buttons.push({ x: cx, y: cy, w: 172, h: 80, label: 'BUY ' + UPGRADES[i].name, fn: () => buyUpgrade(UPGRADES[i].id) });
    }
  }
  for (let i = 0; i < 3; i++) {
    const cx = 420 + i * 150, cy = 224;
    if (S.shopCards.length) {
      S.buttons.push({ x: cx, y: cy, w: 132, h: 110, label: 'PICK ' + S.shopCards[i].name, fn: () => pickRefit(i) });
    }
  }
  // back button + shop message
  ctx.save();
  ctx.fillStyle = grad(ctx, 1090, 664, 1240, 704, [[0, '#ffcf5e'], [1, '#c98a1e']]);
  rr(ctx, 1090, 664, 150, 40, 8); ctx.fill();
  ctx.strokeStyle = '#5e3a1a'; ctx.lineWidth = 2; rr(ctx, 1092, 666, 146, 36, 6); ctx.stroke();
  ctx.fillStyle = '#3a2008'; ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('BACK TO MAP', 1165, 685);
  ctx.restore();
  S.buttons.push({ x: 1090, y: 664, w: 150, h: 40, label: 'BACK', fn: () => { S.screen = 'map'; sfx('click'); } });
  if (S.shopMsg) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,10,4,0.8)'; rr(ctx, 24, 664, 900, 40, 8); ctx.fill();
    ctx.fillStyle = '#fff2d0'; ctx.font = '16px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(S.shopMsg, 40, 685);
    ctx.restore();
  }
}
function drawResults(ctx, t) {
  const R = S.results;
  ctx.fillStyle = grad(ctx, 0, 0, 0, 720, [[0, '#3a2410'], [1, '#1a0e06']]);
  ctx.fillRect(0, 0, 1280, 720);
  // cheering flock
  drawGobble(ctx, 640, 180, 1.4, { lean: 0.1, run: t * 2, slide: false });
  drawChicken(ctx, 480, 200, 1.1, { flap: 0.9, tilt: -0.4 });
  drawChicken(ctx, 800, 200, 1.1, { flap: 0.5, tilt: 0.4 });
  drawDuck(ctx, 380, 230, 1.0, { tilt: -0.1 });
  drawGoat(ctx, 900, 230, 1.0, { tilt: -0.2 });
  // confetti + feathers falling
  const rng = mulberry32(31);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = ['#ffcf5e', '#ff8a7a', '#7ac74a', '#fff2d0'][i % 4];
    const fx = rng() * 1280, fy = (rng() * 720 + t * 30) % 720;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(rng() * 3); ctx.fillRect(-4, -2, 8, 4); ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = 'rgba(242,234,214,0.95)'; rr(ctx, 290, 280, 700, 380, 14); ctx.fill();
  ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 4; rr(ctx, 294, 284, 692, 372, 12); ctx.stroke();
  ctx.fillStyle = '#3a2008'; ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('LEG ' + (R.leg + 1) + ' COMPLETE — GRADE ' + R.grade, 640, 330);
  ctx.font = '20px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('Leg score: ' + R.score + '   ·   Corn: ' + R.corn + '   ·   Total score: ' + R.total, 330, 372);
  ctx.fillText('Rushes completed: ' + R.rushes + ' / 6', 330, 400);
  // score-by-leg bar chart
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('SCORE BY LEG', 330, 436);
  const maxS = Math.max(1, ...S.legScores);
  for (let i = 0; i < 7; i++) {
    const bx = 330 + i * 92;
    const bh = Math.max(4, (S.legScores[i] / maxS) * 90);
    ctx.fillStyle = i === R.leg ? '#e0781e' : '#b98a4e';
    ctx.fillRect(bx, 530 - bh, 54, bh);
    ctx.fillStyle = '#3a2008'; ctx.font = '13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('L' + (i + 1), bx + 27, 548);
    if (S.legScores[i] > 0) ctx.fillText(String(S.legScores[i]), bx + 27, 524 - bh);
  }
  // feats checklist
  ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('FEATS', 330, 580);
  ctx.font = '14px Georgia, serif';
  FEATS.forEach((f, i) => {
    const got = S.feats.indexOf(f.id) !== -1;
    ctx.fillStyle = got ? '#2e7a1e' : '#8a7a58';
    ctx.fillText((got ? '✓ ' : '· ') + f.name, 330 + (i % 3) * 230, 604 + Math.floor(i / 3) * 20);
  });
  ctx.restore();
  S.buttons = [
    { x: 480, y: 676, w: 150, h: 36, label: 'MAP', fn: () => { S.screen = 'map'; sfx('click'); } },
    { x: 650, y: 676, w: 150, h: 36, label: 'REPLAY LEG', fn: () => startLeg(R.leg) },
  ];
  ctx.save();
  for (const b of S.buttons) {
    ctx.fillStyle = grad(ctx, b.x, b.y, b.x, b.y + b.h, [[0, '#ffcf5e'], [1, '#c98a1e']]);
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = '#5e3a1a'; ctx.lineWidth = 2; rr(ctx, b.x + 1, b.y + 1, b.w - 2, b.h - 2, 7); ctx.stroke();
    ctx.fillStyle = '#3a2008'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  ctx.restore();
}
function drawCaught(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 720, [[0, '#4a1a10'], [1, '#1a0806']]);
  ctx.fillRect(0, 0, 1280, 720);
  // Hank mid-grab with the turkey in his arms, Marge mid-reach, oven door mid-swing
  drawHank(ctx, 560, 420, 2.2, { run: t, lunge: 0.9 });
  drawGobble(ctx, 620, 380, 1.0, { lean: -0.3, run: t * 2 });
  drawMarge(ctx, 900, 460, 1.5, { run: t });
  ctx.fillStyle = '#2e1a0e'; rr(ctx, 150, 380, 120, 180, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,20,0.85)'; ctx.fillRect(165, 420, 90, 100);
  ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 4; rr(ctx, 150, 380, 120, 180, 8); ctx.stroke();
  ctx.save();
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 64px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('CAUGHT!', 640, 150);
  ctx.font = 'italic 22px Georgia, serif'; ctx.fillStyle = '#fff2d0';
  ctx.fillText('Hank got you on Leg ' + (S.leg + 1) + ' — ' + LEGS[S.leg].name + '. The oven is still hot...', 640, 200);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Score: ' + S.score + '  ·  Corn: ' + S.corn, 640, 240);
  ctx.restore();
  S.buttons = [
    { x: 470, y: 620, w: 160, h: 48, label: 'RETRY LEG', fn: () => startLeg(S.leg) },
    { x: 650, y: 620, w: 160, h: 48, label: 'MAP', fn: () => { S.screen = 'map'; sfx('click'); } },
  ];
  ctx.save();
  for (const b of S.buttons) {
    ctx.fillStyle = grad(ctx, b.x, b.y, b.x, b.y + b.h, [[0, '#ffcf5e'], [1, '#c98a1e']]);
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = '#5e3a1a'; ctx.lineWidth = 3; rr(ctx, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 8); ctx.stroke();
    ctx.fillStyle = '#3a2008'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  ctx.restore();
}
function drawEscaped(ctx, t) {
  drawSky(ctx, ['#ffe9a0', '#ff8a3e', '#8a3e6e'], 1020, 130, false);
  drawHills(ctx, 300, '#c98a3e', '#a86a2e');
  // golden gate
  ctx.fillStyle = grad(ctx, 540, 300, 740, 620, [[0, '#ffcf5e'], [1, '#c98a1e']]);
  ctx.fillRect(540, 320, 26, 300);
  ctx.fillRect(714, 320, 26, 300);
  ctx.beginPath(); ctx.arc(640, 330, 100, Math.PI, 0); ctx.lineTo(740, 330); ctx.lineTo(740, 300); ctx.arc(640, 300, 100, 0, Math.PI, true); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('GOLDEN GATE', 640, 290);
  // Gobble mid-leap through the gate, wings spread wide
  drawGobble(ctx, 640, 480, 1.8, { lean: 0.15, run: t * 2 });
  // flock mid-cheer behind him
  drawChicken(ctx, 420, 560, 1.2, { flap: 0.9, tilt: -0.4 });
  drawChicken(ctx, 860, 560, 1.2, { flap: 0.6, tilt: 0.4 });
  drawDuck(ctx, 300, 600, 1.1, { tilt: -0.1 });
  drawGoat(ctx, 980, 600, 1.1, { tilt: -0.2 });
  drawHenrietta(ctx, 520, 600, 1.2, { run: t });
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.55)'; rr(ctx, 340, 60, 600, 110, 12); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 52px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('ESCAPED!', 640, 108);
  ctx.font = 'italic 20px Georgia, serif'; ctx.fillStyle = '#fff2d0';
  ctx.fillText('Gobble is FREE! Final score: ' + S.score + '  ·  Corn: ' + S.corn, 640, 146);
  ctx.restore();
  S.buttons = [
    { x: 490, y: 660, w: 140, h: 44, label: 'MAP', fn: () => { S.screen = 'map'; sfx('click'); } },
    { x: 650, y: 660, w: 140, h: 44, label: 'PLAY AGAIN', fn: () => startLeg(0) },
  ];
  ctx.save();
  for (const b of S.buttons) {
    ctx.fillStyle = grad(ctx, b.x, b.y, b.x, b.y + b.h, [[0, '#ffcf5e'], [1, '#c98a1e']]);
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = '#5e3a1a'; ctx.lineWidth = 3; rr(ctx, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 8); ctx.stroke();
    ctx.fillStyle = '#3a2008'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  ctx.restore();
}
// ---------- input ----------
function handleClick(x, y) {
  startTheme();
  if (S.screen === 'shot') return false;
  for (let i = S.buttons.length - 1; i >= 0; i--) {
    const b = S.buttons[i];
    if (b.w > 0 && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.fn();
      return true;
    }
  }
  return false;
}
function handleKeyDown(code) {
  startTheme();
  if (code === 'KeyM') { S.muted = !S.muted; if (S.muted) stopTheme(); return; }
  if (S.screen === 'title' && (code === 'Enter' || code === 'Space')) { S.screen = 'map'; sfx('click'); return; }
  if (S.screen === 'play') {
    if (code === 'KeyP') { S.paused = !S.paused; return; }
    if (code === 'Escape') { S.screen = 'map'; S.play = null; return; }
    if (code === 'Space') { fireBurst(); return; }
    if (S.play) S.play.keys[code] = true;
    return;
  }
  if (S.screen === 'shop' && code === 'Escape') { S.screen = 'map'; return; }
  if ((S.screen === 'results' || S.screen === 'caught' || S.screen === 'escaped') && (code === 'Enter' || code === 'Escape')) { S.screen = 'map'; return; }
}
function handleKeyUp(code) { if (S.play) S.play.keys[code] = false; }
// ---------- main loop ----------
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
let lastTs = 0;
let lastTickAt = 0;
function frame(ts) {
  lastTickAt = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  ctx.clearRect(0, 0, 1280, 720);
  if (S.screen === 'shot') {
    const t = 1.2; // frozen deterministic time for screenshots
    if (S.shot === 'play') drawShotPlay(ctx, t);
    else if (S.shot === 'title') drawShotTitle(ctx, t);
    else if (S.shot === 'barn') drawShotBarn(ctx, t);
    else if (S.shot === 'shop') drawShotShop(ctx, t);
  } else {
    const t = S.t;
    if (S.screen === 'play' && S.play) updatePlay(dt);
    S.t += dt;
    if (S.screen === 'title') drawTitle(ctx, S.t);
    else if (S.screen === 'map') drawMap(ctx, S.t);
    else if (S.screen === 'shop') drawShop(ctx, S.t);
    else if (S.screen === 'play') drawPlay(ctx, S.t);
    else if (S.screen === 'results') drawResults(ctx, S.t);
    else if (S.screen === 'caught') drawCaught(ctx, S.t);
    else if (S.screen === 'escaped') drawEscaped(ctx, S.t);
  }
  requestAnimationFrame(frame);
}
// ---------- driver API (same handlers the UI calls) ----------
window.GOBBLE = {
  state: function () {
    return {
      screen: S.screen, shot: S.shot, leg: S.leg, score: S.score, corn: S.corn,
      lives: S.lives, maxLives: S.maxLives, combo: S.combo, distance: S.distance,
      legScore: S.legScore, legCorn: S.legCorn, legScores: S.legScores.slice(),
      legsDone: S.legsDone.slice(), upgrades: S.upgrades.slice(), refits: S.refits.slice(),
      rushesDone: S.rushesDone.slice(), feats: S.feats.slice(), slideCount: S.slideCount,
      hank: S.hank, bursts: S.bursts, results: S.results, muted: S.muted, paused: S.paused,
      shopCards: S.shopCards.map(c => c.id),
      saves: readSaves().map(s => (s ? { corn: s.corn, legsDone: s.legsDone.slice(), upgrades: s.upgrades.slice(), refits: s.refits.slice() } : null)),
      runCornTotal: S.runCornTotal,
      play: S.play ? { lane: S.play.lane, ents: S.play.ents.map(e => ({ kind: e.kind, lane: e.lane, d: Math.round(e.d) })), sliding: S.sliding } : null,
    };
  },
  click: handleClick,
  key: handleKeyDown,
  keyUp: handleKeyUp,
  startLeg, buyUpgrade, pickRefit, saveSlot, loadSlot, openShop,
  toMap: function () { S.screen = 'map'; },
  toTitle: function () { S.screen = 'title'; },
  ready: true,
};
// ---------- init ----------
(function init() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot === 'play' || shot === 'title' || shot === 'barn' || shot === 'shop') {
    S.screen = 'shot';
    S.shot = shot;
    // staged values so the HUD reads live
    S.score = 12480; S.corn = 342; S.lives = 3; S.combo = 3;
  }
  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect();
    handleClick((e.clientX - r.left) * (1280 / r.width), (e.clientY - r.top) * (720 / r.height));
  });
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].indexOf(e.code) !== -1) e.preventDefault();
    handleKeyDown(e.code);
  });
  window.addEventListener('keyup', (e) => handleKeyUp(e.code));
  requestAnimationFrame(frame);
  // Watchdog: headless Chrome can stop firing rAF when no frames are requested.
  // If the loop goes quiet for >400 ms, tick it manually so play never stalls.
  setInterval(() => {
    const now = performance.now();
    if (now - lastTickAt > 400) frame(now);
  }, 250);
})();
