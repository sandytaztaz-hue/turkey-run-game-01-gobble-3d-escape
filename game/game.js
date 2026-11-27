'use strict';
/* Gobble Into the Golden Hour — a turkey's seven-fence 3D escape.
   Pseudo-3D chase: a 3/4 rear-high camera looks DOWN a farm road that recedes
   into golden-hour depth. Gobble runs INTO the screen; Hank and Biscuit loom
   behind, close to the camera. All art is drawn on canvas, no emoji, no images,
   no network. Keyboard + mouse. */
const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';
const SEED = 20261128;

/* ---------- seeded random ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(SEED);
function rr(a, b) { return a + rng() * (b - a); }
function ri(a, b) { return Math.floor(rr(a, b + 1)); }
function pick(arr) { return arr[Math.floor(rng() * arr.length)]; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

/* ---------- audio: WebAudio synth, music layers + SFX ---------- */
let AC = null, muted = false, musicTimer = null, musicStep = 0;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.12, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
function noiseBurst(dur, vol) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(), g = c.createGain();
  g.gain.value = vol || 0.15; s.buffer = buf; s.connect(g); g.connect(c.destination); s.start();
}
const SFX = {
  gobble() { tone(420, 0.09, 'square', 0.10, 300); setTimeout(() => tone(520, 0.08, 'square', 0.10, 380), 90); setTimeout(() => tone(600, 0.12, 'square', 0.10, 300), 180); },
  coin() { tone(880, 0.07, 'sine', 0.12); setTimeout(() => tone(1320, 0.12, 'sine', 0.12), 70); },
  burst() { noiseBurst(0.35, 0.20); tone(300, 0.3, 'sawtooth', 0.08, 900); },
  hit() { tone(160, 0.25, 'sawtooth', 0.18, 60); noiseBurst(0.2, 0.18); },
  jump() { tone(300, 0.15, 'sine', 0.10, 700); },
  slide() { noiseBurst(0.4, 0.10); tone(500, 0.35, 'triangle', 0.07, 180); },
  stun() { tone(1200, 0.1, 'sine', 0.10); setTimeout(() => tone(1500, 0.15, 'sine', 0.10), 100); },
  honk() { tone(700, 0.15, 'sawtooth', 0.10, 500); setTimeout(() => tone(650, 0.2, 'sawtooth', 0.10, 450), 140); },
  click() { tone(660, 0.05, 'square', 0.08); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.12), i * 110)); },
  sad() { [400, 350, 300, 200].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.10), i * 140)); },
};
const THEME = [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 880, 1046, 880, 784];
function startMusic() {
  if (musicTimer || muted) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    tone(THEME[musicStep % THEME.length], 0.22, 'triangle', 0.05);
    if (musicStep % 4 === 0) tone(130, 0.3, 'sine', 0.05);
    musicStep++;
  }, 240);
}
function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }

/* ---------- data: legs, cast, rushes, upgrades, refits, feats ---------- */
const LEGS = [
  { name: 'Barnyard Breakout', sub: 'Dawn at the coop — Hank wakes up', sky: ['#f7b267', '#f4845f'], hill: '#7a9e4b', ground: '#a9803e', road: '#8a6a35', roadEdge: '#6b4f24', len: 900, hazard: 'fence', helper: 'Henrietta', rush: 0, quote: 'Flap like you mean it!' },
  { name: 'Cornfield Maze', sub: 'Tall amber corn — knife glint ahead', sky: ['#f9c46b', '#e07a4f'], hill: '#8aa84f', ground: '#b98a2e', road: '#96692a', roadEdge: '#6e4c1c', len: 1100, hazard: 'scarecrow', helper: 'Gus', rush: 1, quote: 'HONK! Knife!' },
  { name: 'Pumpkin Patch Dash', sub: 'Giant pumpkins — Auntie Maple hides', sky: ['#f6a45c', '#d95f43'], hill: '#6f9a44', ground: '#a86a28', road: '#8a5a24', roadEdge: '#5f3d16', len: 1200, hazard: 'wheelbarrow', helper: 'Auntie Maple', rush: 2, quote: 'The woods remember the fast ones, dear.' },
  { name: 'The Old Barn', sub: 'The oven glows — Marge has the knife', sky: ['#e8915a', '#b84a3a'], hill: '#5f8a3e', ground: '#8a5a2c', road: '#7a4a20', roadEdge: '#523214', len: 1300, hazard: 'oven', helper: 'Percy', rush: 3, quote: 'Oops. I appear to be in the way.' },
  { name: 'Orchard Sprint', sub: 'Apples falling — Biscuit joins the chase', sky: ['#f2a65e', '#c65a4a'], hill: '#7fae52', ground: '#9a7a30', road: '#86602c', roadEdge: '#5a4018', len: 1400, hazard: 'apple', helper: 'Waffles', rush: 4, quote: 'Quack! I found a shortcut through the ditch!' },
  { name: 'Creek Crossing', sub: 'Fog on the water — Daffodil guides', sky: ['#e8b478', '#a86a5a'], hill: '#6a8a5a', ground: '#7a7a44', road: '#6a5a30', roadEdge: '#463a1c', len: 1500, hazard: 'log', helper: 'Daffodil', rush: 5, quote: 'Step on the dry logs, not the shiny ones!' },
  { name: 'Golden Gate', sub: 'Sunset road — the Wild Woods ahead', sky: ['#f9c46b', '#e07a4f'], hill: '#4a7a3a', ground: '#b0822f', road: '#8a6228', roadEdge: '#5f421a', len: 1600, hazard: 'trap', helper: 'Bramble', rush: -1, quote: 'Headbutt the gate, Gobble — I will hold the fence!' },
];
const CAST = [
  { name: 'Gobble', role: 'Hero turkey', line: 'Not today, Hank!' },
  { name: 'Farmer Hank Bramble', role: 'The chaser', line: 'Come back here, dinner!' },
  { name: 'Biscuit', role: 'Farm dog, joins leg 5', line: 'Woof! (translation: dinner!)' },
  { name: 'Cook Marge', role: 'Leg 4, carving knife', line: "The oven's already hot, birdie." },
  { name: 'Henrietta', role: 'Hen cheerleader', line: 'Flap like you mean it!' },
  { name: 'Gus', role: 'Goose lookout', line: 'HONK! Knife!' },
  { name: 'Daffodil', role: 'Creek guide', line: 'Step on the dry logs!' },
  { name: 'Percy', role: 'Pig blocker', line: 'Oops. I appear to be in the way.' },
  { name: 'Auntie Maple', role: 'Hidden elder, leg 3', line: 'The woods remember the fast ones, dear.' },
  { name: 'Waffles', role: 'Duck helper, leg 5', line: 'Quack! Shortcut through the ditch!' },
  { name: 'Bramble', role: 'Goat helper, leg 7', line: 'Headbutt the gate — I hold the fence!' },
];
const RUSHES = [
  { name: 'FEED-TIME RUSH', caller: 'Hank', line: 'Feeding time is CANCELLED, bird!', fx: 'speed', desc: 'Hank + Biscuit double speed' },
  { name: 'RAIN SHOWER', caller: 'Gus', line: 'Rain! Corn is worth double — grab it!', fx: 'rain', desc: 'Slippery road, corn x2' },
  { name: 'FOGGY DAWN', caller: 'Daffodil', line: 'Fog! Watch for the knife glint!', fx: 'fog', desc: 'Low visibility, knife glints shine' },
  { name: 'HARVEST FESTIVAL', caller: 'Henrietta', line: 'The whole flock is cheering for you!', fx: 'cheer', desc: 'Flock cheers, bonus corn, extra helpers' },
  { name: 'THE GREAT GRAVY FLOOD', caller: 'Marge', line: 'The gravy boat has TIPPED!', fx: 'flood', desc: 'A wave of gravy sweeps the leg — ride the high ground' },
  { name: 'THE HARVEST MOON STAMPEDE', caller: 'Bramble', line: 'The whole barnyard is running!', fx: 'stampede', desc: 'Every animal at once — thread the herd at dusk' },
];
const UPGRADES = [
  { id: 'boots', name: 'Wing Boots', cost: 60, desc: '+15% run speed', icon: 'boot' },
  { id: 'magnet', name: 'Corn Magnet', cost: 80, desc: 'Pickup radius x2', icon: 'magnet' },
  { id: 'pouch', name: 'Feather Pouch', cost: 100, desc: '+1 Feather Burst charge', icon: 'pouch' },
  { id: 'horn', name: 'Gobble Horn', cost: 90, desc: 'Gobble Stun lasts 4s', icon: 'horn' },
  { id: 'legs', name: 'Sturdy Legs', cost: 120, desc: 'Survive one extra hit', icon: 'legs' },
  { id: 'clover', name: 'Lucky Clover', cost: 110, desc: '+1 life, every run', icon: 'clover' },
  { id: 'steps', name: 'Quiet Steps', cost: 70, desc: 'Hank runs 20% slower', icon: 'steps' },
  { id: 'scarf', name: 'Warm Scarf', cost: 85, desc: 'Oven heat cannot hurt you', icon: 'scarf' },
];
const REFITS = [
  { id: 'goldfeather', name: 'Golden Feather', rare: 'Rare', set: 'Golden Feather Set', desc: '+20% score, +1 combo cap' },
  { id: 'copperpot', name: 'Copper Pot Lid', rare: 'Common', set: 'Copper Kitchen Set', desc: '+10% all points' },
  { id: 'enamel', name: 'Blue Enamel Pan', rare: 'Common', set: 'Blue Enamel Set', desc: 'Corn worth +2 each' },
  { id: 'nightrun', name: 'Night Express Spurs', rare: 'Rare', set: 'Night Express Set', desc: '+25% speed at dusk legs' },
  { id: 'harvest', name: 'Harvest Moon Charm', rare: 'Rare', set: 'Harvest Moon Set', desc: 'Rushes give double corn' },
  { id: 'maple', name: 'Maple Leaf Token', rare: 'Rare', set: 'Golden Feather Set', desc: 'Auntie Maple shortcut always open' },
  { id: 'ironbeak', name: 'Iron Beak Guard', rare: 'Common', set: 'Copper Kitchen Set', desc: 'Knife hits cost half a heart' },
  { id: 'duskcape', name: 'Dusk Cape', rare: 'Common', set: 'Night Express Set', desc: 'Fog legs: visibility +40%' },
  { id: 'gravyboots', name: 'Gravy Boots', rare: 'Rare', set: 'Harvest Moon Set', desc: 'Gravy Slides steerable + longer' },
  { id: 'sunseed', name: 'Sunflower Seed Sack', rare: 'Common', set: 'Blue Enamel Set', desc: 'Start each leg with +30 corn' },
];
const FEATS = [
  { id: 'nolife', name: 'No life lost', test: (s) => s.bestLivesLost === 0 && s.legsCleared >= 1 },
  { id: 'all7', name: 'All 7 legs cleared', test: (s) => s.legsCleared >= 7 },
  { id: 'corn5000', name: '5,000 corn banked', test: (s) => s.totalCorn >= 5000 },
  { id: 'rush6', name: 'All 6 rushes survived', test: (s) => s.rushesDone >= 6 },
  { id: 'combo5', name: 'Combo x5 reached', test: (s) => s.bestCombo >= 5 },
  { id: 'slide10', name: '10 Gravy Slides ridden', test: (s) => s.slides >= 10 },
  { id: 'burst20', name: '20 Feather Bursts', test: (s) => s.bursts >= 20 },
  { id: 'score10k', name: '10,000 points in one run', test: (s) => s.bestScore >= 10000 },
];
const HAZARD_NAMES = { fence: 'Fence', scarecrow: 'Scarecrow', wheelbarrow: 'Wheelbarrow', oven: 'Glowing Oven', apple: 'Falling Apple', log: 'Slippery Log', trap: 'Snap Trap', knife: 'Carving Knife', pitchfork: 'Pitchfork', hay: 'Hay Bale' };
const PICKUP_NAMES = ['corn', 'pumpkin seed', 'acorn', 'berry', 'apple', 'bread crumb', 'sunflower seed', 'clover', 'feather', 'golden corn', 'maple leaf', 'freedom feather'];

/* ---------- state + saves ---------- */
const SAVE_KEY = 'gobble-golden-hour-save-';
function freshSave() {
  return { corn: 0, totalCorn: 0, legsCleared: 0, legScores: [0, 0, 0, 0, 0, 0, 0], upgrades: {}, refits: [], rushesDone: 0, bestCombo: 0, bestScore: 0, slides: 0, bursts: 0, bestLivesLost: 99, escapes: 0, catches: 0 };
}
let S = freshSave();
let slot = 1;
let screen = 'title';           // title | map | shop | play | results | caught | escaped
let legIndex = 0;
let run = null;                 // active run state
let resultsData = null;
let shopRefits = [];
let shopMsg = '';
let banner = null;              // {text, sub, t}
let toast = null;
let paused = false;
let clock = 0;
let frame = 0;

function saveTo(n) {
  try { localStorage.setItem(SAVE_KEY + n, JSON.stringify(S)); return true; } catch (e) { return false; }
}
function loadFrom(n) {
  try {
    const raw = localStorage.getItem(SAVE_KEY + n);
    if (!raw) return false;
    const d = JSON.parse(raw);
    S = Object.assign(freshSave(), d);
    slot = n; return true;
  } catch (e) { return false; }
}
function slotInfo(n) {
  try {
    const raw = localStorage.getItem(SAVE_KEY + n);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return { corn: d.corn || 0, legs: d.legsCleared || 0, score: d.bestScore || 0 };
  } catch (e) { return null; }
}
function hasUp(id) { return !!S.upgrades[id]; }
function speedMul() { let m = 1 + (hasUp('boots') ? 0.15 : 0) + (S.refits.includes('nightrun') ? 0.1 : 0); return m; }
function hankMul() { return (hasUp('steps') ? 0.8 : 1); }
function scoreMul() { return 1 + (S.refits.includes('goldfeather') ? 0.2 : 0) + (S.refits.includes('copperpot') ? 0.1 : 0); }
function setBonusText() {
  const sets = {};
  S.refits.forEach(id => { const r = REFITS.find(x => x.id === id); if (r) sets[r.set] = (sets[r.set] || 0) + 1; });
  const out = [];
  for (const k in sets) if (sets[k] >= 2) out.push(k + ' x' + sets[k] + ' (+10% all points)');
  return out;
}

/* ---------- pseudo-3D projection ---------- */
const HORIZON = 252;
function proj(lane, t) {
  const p = Math.pow(t, 1.45);
  const y = HORIZON + (H - HORIZON) * p;
  const scale = 0.10 + Math.pow(t, 1.7) * 1.55;
  const roadHalf = 8 + Math.pow(t, 1.35) * 430;
  return { x: W / 2 + lane * roadHalf, y, s: scale, roadHalf };
}
function roadEdgesAt(t) {
  const p = proj(-1, t), q = proj(1, t);
  return { lx: p.x, rx: q.x, y: p.y };
}
function grad(x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(s => g.addColorStop(s[0], s[1]));
  return g;
}
function ellipse(x, y, rx, ry, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function rrect(x, y, w, h, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
}
function text(str, x, y, size, color, align, weight, shadow) {
  ctx.font = (weight || '700') + ' ' + size + 'px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  if (shadow) { ctx.fillStyle = 'rgba(40,16,0,0.85)'; ctx.fillText(str, x + 2, y + 2); }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function pill(x, y, w, h, fill, stroke) {
  rrect(x, y, w, h, h / 2, fill);
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

/* ---------- background: golden-hour 3D world ---------- */
function drawSky(leg, t) {
  const g = grad(0, 0, 0, HORIZON + 40, [[0, leg.sky[0]], [0.7, leg.sky[1]], [1, '#e8a06a']]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 40);
  // low sun + god-ray shafts
  const sunX = 980, sunY = 150;
  const sg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  sg.addColorStop(0, 'rgba(255,244,200,0.95)'); sg.addColorStop(0.35, 'rgba(255,214,130,0.55)'); sg.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 190, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = '#ffe9a8';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(sunX - 20 + i * 26, sunY + 10); ctx.lineTo(sunX + 60 + i * 26, 620);
    ctx.lineTo(sunX + 110 + i * 26, 620); ctx.lineTo(sunX + 30 + i * 26, sunY + 10);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // clouds + birds, all moving slowly
  ctx.fillStyle = 'rgba(255,235,200,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((clock * 6 + i * 340) % 1500) - 110, cy = 52 + i * 26;
    ellipse(cx, cy, 66, 15, 'rgba(255,235,200,0.85)');
    ellipse(cx + 34, cy + 6, 44, 12, 'rgba(255,235,200,0.8)');
    ellipse(cx - 38, cy + 7, 40, 11, 'rgba(255,235,200,0.75)');
  }
  ctx.strokeStyle = 'rgba(60,30,20,0.8)'; ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i++) {
    const bx = ((clock * 22 + i * 230) % 1400) - 60, by = 96 + (i % 3) * 30 + Math.sin(clock * 2 + i) * 4;
    ctx.beginPath(); ctx.moveTo(bx - 12, by); ctx.quadraticCurveTo(bx - 4, by - 7, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 7, bx + 12, by); ctx.stroke();
  }
  // far hills + tree line
  ctx.fillStyle = leg.hill;
  ctx.beginPath(); ctx.moveTo(0, HORIZON); ctx.quadraticCurveTo(220, HORIZON - 52, 480, HORIZON - 8);
  ctx.quadraticCurveTo(760, HORIZON - 66, 1020, HORIZON - 14); ctx.quadraticCurveTo(1180, HORIZON - 34, 1280, HORIZON - 6);
  ctx.lineTo(1280, HORIZON + 4); ctx.lineTo(0, HORIZON + 4); ctx.closePath(); ctx.fill();
  // distant farm buildings: barn, farmhouse, windmill
  drawDistantBarn(180, HORIZON - 46, 0.55);
  drawDistantHouse(1050, HORIZON - 40, 0.5);
  drawWindmill(880, HORIZON - 96, 0.8);
  // tree line silhouettes
  for (let i = 0; i < 26; i++) {
    const tx = (i * 53 + 17) % 1280, th = 14 + ((i * 37) % 22);
    ctx.fillStyle = i % 3 ? '#4a6a2e' : '#5d7a33';
    ctx.beginPath(); ctx.moveTo(tx - 9, HORIZON + 2); ctx.lineTo(tx, HORIZON - th); ctx.lineTo(tx + 9, HORIZON + 2); ctx.closePath(); ctx.fill();
  }
  // dust motes in the light
  ctx.fillStyle = 'rgba(255,240,190,0.5)';
  for (let i = 0; i < 22; i++) {
    const mx = (i * 173 + clock * 12) % 1280, my = 300 + ((i * 97) % 380) + Math.sin(clock + i) * 6;
    ctx.beginPath(); ctx.arc(mx, my, 1.6, 0, Math.PI * 2); ctx.fill();
  }
}
function drawDistantBarn(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#8a2f22'; ctx.fillRect(-52, -34, 104, 52);
  ctx.fillStyle = '#6e241a'; ctx.beginPath(); ctx.moveTo(-60, -32); ctx.lineTo(0, -66); ctx.lineTo(60, -32); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7c46b'; ctx.fillRect(-14, -6, 28, 24);
  ctx.strokeStyle = '#3a1408'; ctx.lineWidth = 2; ctx.strokeRect(-14, -6, 28, 24);
  ctx.fillStyle = '#f7c46b'; ctx.fillRect(-40, -26, 16, 14); ctx.fillRect(24, -26, 16, 14);
  ctx.restore();
}
function drawDistantHouse(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#e8d9b0'; ctx.fillRect(-46, -30, 92, 46);
  ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.moveTo(-54, -28); ctx.lineTo(0, -58); ctx.lineTo(54, -28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd977'; ctx.fillRect(-34, -20, 14, 14); ctx.fillRect(20, -20, 14, 14); ctx.fillRect(-7, -8, 14, 24);
  ctx.restore();
}
function drawWindmill(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#7a5a38'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-7, -58); ctx.lineTo(7, -58); ctx.lineTo(12, 0); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(0, -58); ctx.rotate(clock * 0.7);
  ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke(); ctx.fillStyle = 'rgba(240,220,180,0.9)'; ctx.fillRect(-3, -34, 6, 22); }
  ctx.restore(); ctx.restore();
}
function drawGround(leg, rushFx) {
  // field ground with perspective strips
  const g = grad(0, HORIZON, 0, H, [[0, leg.ground], [1, '#5f3d16']]);
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // plough furrows converging to the vanishing point
  ctx.strokeStyle = 'rgba(60,30,8,0.35)'; ctx.lineWidth = 2;
  for (let i = -8; i <= 8; i++) {
    if (i === 0) continue;
    ctx.beginPath(); ctx.moveTo(W / 2 + i * 14, HORIZON + 4);
    ctx.lineTo(W / 2 + i * 150, H); ctx.stroke();
  }
  // road: perspective polygon with centre dashes + edge stones
  ctx.fillStyle = leg.road;
  ctx.beginPath(); ctx.moveTo(640 - 10, HORIZON + 2); ctx.lineTo(640 + 10, HORIZON + 2);
  ctx.lineTo(640 + 440, H); ctx.lineTo(640 - 440, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = leg.roadEdge; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(640 - 10, HORIZON + 2); ctx.lineTo(640 - 440, H); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(640 + 10, HORIZON + 2); ctx.lineTo(640 + 440, H); ctx.stroke();
  // dashed centre line receding
  ctx.fillStyle = 'rgba(255,240,190,0.85)';
  for (let t = 0.12; t < 1; t += 0.09) {
    const p = proj(0, t);
    ctx.fillRect(p.x - 3 * p.s, p.y, 6 * p.s, 16 * p.s + 4);
  }
  // dotted route line showing the way ahead (winner pattern)
  ctx.fillStyle = '#fff3c4';
  for (let t = 0.06; t < 0.95; t += 0.055) {
    const p = proj(0.62, t);
    ctx.beginPath(); ctx.arc(p.x, p.y - 4 * p.s, 3.4 * p.s + 1, 0, Math.PI * 2); ctx.fill();
  }
  // long shadows stretching toward the camera
  ctx.fillStyle = 'rgba(40,16,0,0.18)';
  for (let i = 0; i < 7; i++) {
    const sx = 120 + i * 180;
    ctx.beginPath(); ctx.moveTo(sx, 420); ctx.lineTo(sx + 26, 420); ctx.lineTo(sx + 90, 700); ctx.lineTo(sx - 30, 700); ctx.closePath(); ctx.fill();
  }
  if (rushFx === 'flood') {
    // gravy wave sweeping the leg
    const gy = HORIZON + 120 + Math.sin(clock * 1.4) * 14;
    const gg = grad(0, gy, 0, gy + 90, [[0, 'rgba(150,84,20,0.95)'], [1, 'rgba(120,60,10,0.95)']]);
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.moveTo(0, gy + 40);
    for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, gy + Math.sin(x * 0.02 + clock * 3) * 12);
    ctx.lineTo(1280, gy + 90); ctx.lineTo(0, gy + 90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,140,0.5)';
    for (let x = 30; x < 1280; x += 90) ellipse(x, gy + 18 + Math.sin(x + clock * 2) * 6, 26, 6, 'rgba(255,220,140,0.45)');
  }
  if (rushFx === 'rain') {
    ctx.strokeStyle = 'rgba(200,220,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      const rx = (i * 211 + clock * 300) % 1300 - 10, ry = (i * 137 + clock * 900) % 720;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 22); ctx.stroke();
    }
  }
  if (rushFx === 'fog') {
    ctx.fillStyle = 'rgba(230,225,210,0.28)'; ctx.fillRect(0, HORIZON, W, H - HORIZON);
    ctx.fillStyle = 'rgba(240,238,228,0.35)'; ctx.fillRect(0, HORIZON, W, 150);
  }
}
function drawFencesAndGrass(leg, scroll) {
  // near fences + grass tufts + corn stalks whipping past (foreground, both sides)
  for (let i = 0; i < 9; i++) {
    const t = 0.28 + ((i * 0.11 + scroll * 0.35) % 0.72);
    const pl = proj(-1.28, t), pr = proj(1.28, t);
    drawFencePost(pl.x, pl.y, pl.s);
    drawFencePost(pr.x, pr.y, pr.s);
    // rails
    ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 3 * pl.s;
    const pl2 = proj(-1.28, Math.min(1, t + 0.11));
    ctx.beginPath(); ctx.moveTo(pl.x, pl.y - 26 * pl.s); ctx.lineTo(pl2.x, pl2.y - 26 * pl2.s); ctx.stroke();
    const pr2 = proj(1.28, Math.min(1, t + 0.11));
    ctx.beginPath(); ctx.moveTo(pr.x, pr.y - 26 * pr.s); ctx.lineTo(pr2.x, pr2.y - 26 * pr2.s); ctx.stroke();
  }
  // grass tufts + corn stalks in the foreground
  for (let i = 0; i < 26; i++) {
    const t = 0.35 + ((i * 0.073 + scroll * 0.5) % 0.65);
    const side = i % 2 ? -1 : 1;
    const lane = side * (1.25 + (i % 3) * 0.22);
    const p = proj(lane, t);
    const sway = Math.sin(clock * 6 + i) * 4 * p.s;
    ctx.strokeStyle = i % 4 === 0 ? '#c98a2e' : '#5d7a33'; ctx.lineWidth = 2.5 * p.s;
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath(); ctx.moveTo(p.x + b * 5 * p.s, p.y);
      ctx.quadraticCurveTo(p.x + b * 8 * p.s + sway, p.y - 26 * p.s, p.x + b * 12 * p.s + sway * 2, p.y - 44 * p.s); ctx.stroke();
    }
    if (i % 4 === 0) { ctx.fillStyle = '#e8b93e'; ellipse(p.x + sway * 2, p.y - 48 * p.s, 5 * p.s, 9 * p.s, '#e8b93e'); }
  }
}
function drawFencePost(x, y, s) {
  ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 4 * s, y - 44 * s, 8 * s, 44 * s);
  ctx.fillStyle = '#8f6238'; ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 44 * s); ctx.lineTo(x, y - 52 * s); ctx.lineTo(x + 5 * s, y - 44 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 4 * s, y - 8 * s, 8 * s, 8 * s);
}

/* ---------- characters: drawn with volume, always mid-action ---------- */
function drawTurkey(x, y, s, ph, opts) {
  opts = opts || {};
  const run = Math.sin(ph * 9);
  const run2 = Math.sin(ph * 9 + Math.PI);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // long shadow toward camera
  ctx.fillStyle = 'rgba(40,16,0,0.25)';
  ctx.beginPath(); ctx.ellipse(4, 26, 30, 7, 0.12, 0, Math.PI * 2); ctx.fill();
  // tail feathers streaming behind (left = behind, running right-to-left into depth: body leans forward)
  ctx.save(); ctx.translate(-16, -6); ctx.rotate(-0.5 + run * 0.06);
  for (let i = -2; i <= 2; i++) {
    const g2 = ctx.createLinearGradient(0, 0, -34, i * 8);
    g2.addColorStop(0, '#7a4a22'); g2.addColorStop(1, '#4a2a12');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.ellipse(-22, i * 9, 20, 6.5, i * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c98a3e'; ctx.beginPath(); ctx.ellipse(-38, i * 9, 6, 4, i * 0.22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // legs mid-stride
  ctx.strokeStyle = '#e8a13e'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, 14); ctx.lineTo(-8 + run * 12, 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 14); ctx.lineTo(12 + run2 * 12, 26); ctx.stroke();
  // feet
  ctx.fillStyle = '#e8a13e';
  ellipse(-8 + run * 12, 27, 6, 2.5, '#e8a13e'); ellipse(12 + run2 * 12, 27, 6, 2.5, '#e8a13e');
  // body: shaded brown with highlight, leaning forward
  const bg = ctx.createLinearGradient(-14, -22, 14, 16);
  bg.addColorStop(0, '#a06a32'); bg.addColorStop(0.55, '#7a4a22'); bg.addColorStop(1, '#4a2a12');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, 0, 22, 17, -0.18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,160,0.35)';
  ctx.beginPath(); ctx.ellipse(-4, -8, 12, 7, -0.3, 0, Math.PI * 2); ctx.fill();
  // wing tucked back, mid-flap
  ctx.fillStyle = '#5f3a18';
  ctx.beginPath(); ctx.ellipse(-4, -2, 14, 7, -0.5 + run * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a28';
  ctx.beginPath(); ctx.ellipse(-6, -4, 9, 4.5, -0.5 + run * 0.12, 0, Math.PI * 2); ctx.fill();
  // neck + head
  ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(14, -12); ctx.quadraticCurveTo(24, -26, 22, -34); ctx.stroke();
  const hg = ctx.createRadialGradient(20, -40, 2, 22, -38, 12);
  hg.addColorStop(0, '#c94f38'); hg.addColorStop(1, '#8a2f22');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(22, -38, 10, 0, Math.PI * 2); ctx.fill();
  // wattle + beak
  ctx.fillStyle = '#d43a2a'; ctx.beginPath(); ctx.ellipse(26, -30, 3.5, 6, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b13e'; ctx.beginPath(); ctx.moveTo(30, -40); ctx.lineTo(40, -36); ctx.lineTo(30, -33); ctx.closePath(); ctx.fill();
  // eye: wide, determined
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(25, -42, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(26, -42, 1.8, 0, Math.PI * 2); ctx.fill();
  // burst feathers flying off
  if (opts.burst) {
    for (let i = 0; i < 10; i++) {
      const a = -0.4 - i * 0.28, d = 26 + (i % 3) * 14;
      ctx.fillStyle = i % 2 ? '#c98a3e' : '#7a4a22';
      ctx.save(); ctx.translate(Math.cos(a) * d, -10 + Math.sin(a) * d * 0.7); ctx.rotate(a + ph);
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
}
function drawFarmer(x, y, s, ph, opts) {
  opts = opts || {};
  const run = Math.sin(ph * 8);
  const run2 = Math.sin(ph * 8 + Math.PI);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,16,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 58, 34, 8, 0.1, 0, Math.PI * 2); ctx.fill();
  // legs: one driving forward, one pushing off
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, 22); ctx.lineTo(-14 + run * 16, 56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 22); ctx.lineTo(16 + run2 * 16, 56); ctx.stroke();
  // boots
  ctx.fillStyle = '#5a3418';
  ellipse(-14 + run * 16, 57, 9, 4.5, '#5a3418'); ellipse(16 + run2 * 16, 57, 9, 4.5, '#5a3418');
  // body: overalls, leaning forward, arm reaching out
  const bg = ctx.createLinearGradient(-16, -30, 16, 26);
  bg.addColorStop(0, '#b8452f'); bg.addColorStop(1, '#7a2418');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(-16, -28); ctx.quadraticCurveTo(0, -38, 16, -26); ctx.lineTo(14, 24); ctx.lineTo(-14, 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f4a6e'; ctx.fillRect(-13, -6, 26, 30);
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-13, -6, 26, 4);
  // reaching arm toward Gobble (forward = up-left in this view)
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -18); ctx.lineTo(-34 - run * 4, -44); ctx.stroke();
  ctx.fillStyle = '#e8b88a';
  for (let f = 0; f < 3; f++) { ctx.beginPath(); ctx.arc(-38 - run * 4 + f * 3, -48 - f * 2, 2.6, 0, Math.PI * 2); ctx.fill(); }
  // pumping arm back
  ctx.strokeStyle = '#b8452f'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(14, -18); ctx.lineTo(30 + run2 * 6, 2); ctx.stroke();
  // head + hat sliding off
  ctx.fillStyle = '#e8b88a'; ctx.beginPath(); ctx.arc(2, -44, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.arc(2, -52, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(6, -47, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(7, -47, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -36); ctx.quadraticCurveTo(6, -33, 12, -37); ctx.stroke();
  // straw hat tilted, sliding off
  ctx.save(); ctx.translate(-4, -56); ctx.rotate(-0.45 + run * 0.05);
  ctx.fillStyle = '#d9b45e'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8923e'; ctx.beginPath(); ctx.ellipse(0, -4, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // sweat drop flying
  ctx.fillStyle = '#bfe3ff'; ctx.beginPath(); ctx.ellipse(20 + run * 3, -58, 3, 5, 0.4, 0, Math.PI * 2); ctx.fill();
  if (opts.stunned) {
    ctx.fillStyle = '#ffe94e';
    for (let i = 0; i < 3; i++) { const a = ph * 2 + i * 2.1; ctx.beginPath(); ctx.arc(2 + Math.cos(a) * 18, -58 + Math.sin(a) * 6, 3, 0, Math.PI * 2); ctx.fill(); }
  }
  if (opts.knife) {
    // knife glinting mid-air ahead of his hand
    ctx.save(); ctx.translate(-52 - run * 4, -58); ctx.rotate(-0.7 + Math.sin(ph * 6) * 0.15);
    ctx.fillStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(5, 0); ctx.lineTo(0, 16); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a3418'; ctx.fillRect(-4, 14, 8, 10);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(8, 6); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function drawDog(x, y, s, ph) {
  const run = Math.sin(ph * 10);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // mid-leap: all four legs tucked/stretched, motion arc under
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 30, 34, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.fillStyle = 'rgba(40,16,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 34, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
  const bg = ctx.createLinearGradient(-20, -14, 20, 10);
  bg.addColorStop(0, '#c98a4e'); bg.addColorStop(1, '#8a5a28');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, -2, 24, 11, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, 4); ctx.lineTo(-28, 14 + run * 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-18, 18 - run * 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, 4); ctx.lineTo(26, 12 + run * 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 6); ctx.lineTo(20, 18 - run * 4); ctx.stroke();
  // head, ears flying back, mouth open mid-bark
  ctx.fillStyle = '#c98a4e'; ctx.beginPath(); ctx.arc(26, -10, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a28'; ctx.beginPath(); ctx.ellipse(18, -20, 5, 9, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a28'; ctx.beginPath(); ctx.ellipse(30, -22, 5, 9, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4420'; ctx.beginPath(); ctx.ellipse(36, -6, 7, 5, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(38, -8, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a2f22'; ctx.beginPath(); ctx.ellipse(33, 0, 5, 3, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(29, -14, 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(30, -14, 1.5, 0, Math.PI * 2); ctx.fill();
  // tail wagging hard
  ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-22, -6); ctx.quadraticCurveTo(-34, -16 + run * 6, -30, -26 + run * 6); ctx.stroke();
  ctx.restore();
}
function drawHen(x, y, s, ph, col) {
  const flap = Math.sin(ph * 12);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,16,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 20, 18, 4, 0, 0, Math.PI * 2); ctx.fill();
  const body = col || '#e8e0d0';
  const bg = ctx.createLinearGradient(-10, -14, 10, 10);
  bg.addColorStop(0, '#fff'); bg.addColorStop(0.5, body); bg.addColorStop(1, '#9a8a70');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2); ctx.fill();
  // wings UP flapping
  ctx.fillStyle = body;
  ctx.save(); ctx.translate(-8, -4); ctx.rotate(-0.9 - flap * 0.4); ctx.beginPath(); ctx.ellipse(-8, 0, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(8, -4); ctx.rotate(0.9 + flap * 0.4); ctx.beginPath(); ctx.ellipse(8, 0, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(10, -12, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d43a2a'; ctx.beginPath(); ctx.ellipse(10, -18, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b13e'; ctx.beginPath(); ctx.moveTo(16, -13); ctx.lineTo(22, -11); ctx.lineTo(16, -9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(12, -14, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8a13e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-3, 10); ctx.lineTo(-5, 19); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, 10); ctx.lineTo(6, 19); ctx.stroke();
  ctx.restore();
}
function drawGoose(x, y, s, ph) {
  const flap = Math.sin(ph * 11);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,16,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 22, 20, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0ead8'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 11, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(-6, -6); ctx.rotate(-1.1 - flap * 0.35); ctx.fillStyle = '#ddd2b8'; ctx.beginPath(); ctx.ellipse(-10, 0, 14, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(6, -6); ctx.rotate(1.1 + flap * 0.35); ctx.fillStyle = '#ddd2b8'; ctx.beginPath(); ctx.ellipse(10, 0, 14, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#f0ead8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(10, -8); ctx.quadraticCurveTo(18, -20, 16, -28); ctx.stroke();
  ctx.fillStyle = '#f0ead8'; ctx.beginPath(); ctx.arc(16, -30, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e87a1e'; ctx.beginPath(); ctx.moveTo(21, -31); ctx.lineTo(28, -29); ctx.lineTo(21, -26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(18, -32, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawDuck(x, y, s, ph) {
  const flap = Math.sin(ph * 13);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,16,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 18, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2e6c8'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a6e3a'; ctx.beginPath(); ctx.arc(10, -10, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e87a1e'; ctx.beginPath(); ctx.moveTo(16, -11); ctx.lineTo(23, -9); ctx.lineTo(16, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(12, -12, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(13, -12, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(-6, -2); ctx.rotate(-0.8 - flap * 0.4); ctx.fillStyle = '#e8d9b0'; ctx.beginPath(); ctx.ellipse(-7, 0, 9, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#e87a1e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-3, 8); ctx.lineTo(-5, 17); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, 8); ctx.lineTo(6, 17); ctx.stroke();
  ctx.restore();
}
function drawGoat(x, y, s, ph) {
  const run = Math.sin(ph * 9);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,16,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 26, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e0d0'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8bca0'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(-18 + run * 8, 25); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(-8 + run * -8, 25); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(14 + run * 8, 25); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, 6); ctx.lineTo(20 + run * -8, 25); ctx.stroke();
  // head lowered, mid-headbutt charge
  ctx.fillStyle = '#e8e0d0'; ctx.beginPath(); ctx.ellipse(26, -2, 10, 8, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9cba8'; ctx.beginPath(); ctx.ellipse(34, 2, 6, 4.5, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(22, -10); ctx.quadraticCurveTo(20, -20, 26, -22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -10); ctx.quadraticCurveTo(32, -20, 26, -22); ctx.stroke();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(29, -5, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8bca0'; ctx.beginPath(); ctx.ellipse(32, -12, 4, 7, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8bca0'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(-28, -14 + run * 4); ctx.stroke();
  ctx.restore();
}
function drawPig(x, y, s, ph) {
  const wob = Math.sin(ph * 7);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,16,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 22, 24, 5, 0, 0, Math.PI * 2); ctx.fill();
  const bg = ctx.createLinearGradient(-18, -12, 18, 12);
  bg.addColorStop(0, '#f2b8c8'); bg.addColorStop(1, '#d98a9e');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d98a9e'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i += 2) {
    ctx.beginPath(); ctx.moveTo(i * 12, 10); ctx.lineTo(i * 13 + wob * 3, 21); ctx.stroke();
  }
  ctx.fillStyle = '#f2b8c8'; ctx.beginPath(); ctx.arc(22, -2, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e87a9e'; ctx.beginPath(); ctx.ellipse(29, 0, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a2f44'; ctx.beginPath(); ctx.arc(28, -2, 1.2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(30, 2, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b8c8'; ctx.beginPath(); ctx.ellipse(16, -10, 4, 6, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(24, -6, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d98a9e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-20, -6); ctx.quadraticCurveTo(-28, -2, -26, 4 + wob * 4); ctx.stroke();
  ctx.restore();
}
function drawCook(x, y, s, ph) {
  const stir = Math.sin(ph * 6);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,16,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 56, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
  // apron dress, mid-stir lean
  const bg = ctx.createLinearGradient(-16, -30, 16, 56);
  bg.addColorStop(0, '#f0ead8'); bg.addColorStop(1, '#c8bca0');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(-14, -26); ctx.quadraticCurveTo(0, -34, 14, -26); ctx.lineTo(20, 54); ctx.lineTo(-20, 54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8452f'; ctx.fillRect(-14, -26, 28, 8);
  // stirring arm circling
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -16); ctx.lineTo(26 + stir * 8, 6 + Math.cos(ph * 6) * 6); ctx.stroke();
  // spoon
  ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(26 + stir * 8, 6 + Math.cos(ph * 6) * 6); ctx.lineTo(34 + stir * 8, 20); ctx.stroke();
  ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.ellipse(35 + stir * 8, 22, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
  // knife raised in other hand
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(-28, -38); ctx.stroke();
  ctx.save(); ctx.translate(-30, -46); ctx.rotate(0.5);
  ctx.fillStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(4, 0); ctx.lineTo(0, 14); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3418'; ctx.fillRect(-3, 12, 6, 8); ctx.restore();
  // head + bun
  ctx.fillStyle = '#e8b88a'; ctx.beginPath(); ctx.arc(0, -42, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.arc(0, -50, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.arc(0, -56, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.arc(4, -44, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(2, -36); ctx.quadraticCurveTo(6, -34, 9, -37); ctx.stroke();
  ctx.restore();
}

/* ---------- entities: hazards, pickups, gravy, knife ---------- */
function drawCornKernel(x, y, s, ph) {
  ctx.save(); ctx.translate(x, y + Math.sin(ph * 5 + x) * 3 * s); ctx.scale(s, s);
  const g = ctx.createRadialGradient(-2, -3, 1, 0, 0, 9);
  g.addColorStop(0, '#ffe98a'); g.addColorStop(1, '#d98a1e');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 7, 9, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,0,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-3, -6); ctx.lineTo(-3, 6); ctx.moveTo(0, -7); ctx.lineTo(0, 7); ctx.moveTo(3, -6); ctx.lineTo(3, 6); ctx.stroke();
  ctx.restore();
}
function drawGravyPuddle(x, y, s, ph) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 40);
  g.addColorStop(0, 'rgba(190,110,30,0.95)'); g.addColorStop(1, 'rgba(120,60,10,0.95)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, 42, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,140,0.6)';
  ctx.beginPath(); ctx.ellipse(-8, -4, 16, 4, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,190,0.8)';
  ctx.beginPath(); ctx.ellipse(10 + Math.sin(ph * 3) * 4, 2, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function drawHazard(kind, x, y, s, ph) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (kind === 'fence') {
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-26, -40, 8, 40); ctx.fillRect(18, -40, 8, 40);
    ctx.fillStyle = '#8f6238'; ctx.fillRect(-30, -34, 60, 7); ctx.fillRect(-30, -16, 60, 7);
    ctx.fillStyle = '#a86a3a'; ctx.fillRect(-30, -34, 60, 3);
  } else if (kind === 'scarecrow') {
    ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.moveTo(-18, -32); ctx.lineTo(18, -32); ctx.stroke();
    ctx.fillStyle = '#c98a3e'; ctx.beginPath(); ctx.arc(0, -52, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9b45e'; ctx.beginPath(); ctx.ellipse(0, -58, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b8452f'; ctx.beginPath(); ctx.moveTo(-14, -46); ctx.lineTo(14, -46); ctx.lineTo(10, -18); ctx.lineTo(-10, -18); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(18, -32); ctx.rotate(Math.sin(ph * 3) * 0.3); ctx.fillStyle = '#e8b93e'; ctx.beginPath(); ctx.ellipse(6, 0, 8, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  } else if (kind === 'wheelbarrow') {
    ctx.fillStyle = '#5a7a3a'; ctx.beginPath(); ctx.moveTo(-22, -18); ctx.lineTo(22, -18); ctx.lineTo(16, 0); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8912e'; ctx.beginPath(); ctx.arc(0, -20, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-18, -2); ctx.lineTo(-28, 6); ctx.moveTo(18, -2); ctx.lineTo(28, 6); ctx.stroke();
    ctx.fillStyle = '#2a1a0e'; ctx.beginPath(); ctx.arc(0, 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.arc(0, 4, 3, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'oven') {
    const fl = Math.sin(ph * 9) * 3;
    const og = ctx.createLinearGradient(-26, -50, 26, 0);
    og.addColorStop(0, '#5a3a22'); og.addColorStop(1, '#3a2412');
    ctx.fillStyle = og; ctx.fillRect(-26, -50, 52, 50);
    const fg = ctx.createRadialGradient(0, -18, 2, 0, -18, 22);
    fg.addColorStop(0, '#fff3a0'); fg.addColorStop(0.5, '#f28a1e'); fg.addColorStop(1, '#b83a10');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(0, -18, 16, 14 + fl, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1a0e'; ctx.fillRect(-20, -44, 40, 6);
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(-12, -56, 3, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(12, -56, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,160,60,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-10 + i * 10, -52); ctx.quadraticCurveTo(-6 + i * 10, -66, -10 + i * 10, -78); ctx.stroke(); }
  } else if (kind === 'apple') {
    ctx.fillStyle = 'rgba(40,16,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 4, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
    const ag = ctx.createRadialGradient(-3, -6, 1, 0, 0, 11);
    ag.addColorStop(0, '#ff8a7a'); ag.addColorStop(1, '#b81e1e');
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(0, -4, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(3, -20); ctx.stroke();
    ctx.fillStyle = '#5d8a33'; ctx.beginPath(); ctx.ellipse(7, -17, 5, 3, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'log') {
    ctx.fillStyle = '#6b4a26'; ctx.beginPath(); ctx.ellipse(0, -4, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6238'; ctx.beginPath(); ctx.ellipse(0, -6, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,8,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, -6, 18, 4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#c8b078'; ctx.beginPath(); ctx.ellipse(-26, -4, 4, 8, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'trap') {
    ctx.fillStyle = '#8a8a8a'; ctx.fillRect(-20, -4, 40, 6);
    ctx.save(); ctx.translate(0, -4); ctx.rotate(-0.5 + Math.sin(ph * 8) * 0.15);
    ctx.fillStyle = '#b8b8b8'; ctx.fillRect(-18, -14, 36, 5); ctx.restore();
    ctx.strokeStyle = '#5a5a5a'; ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 7, -16); ctx.lineTo(i * 7, -4); ctx.stroke(); }
    ctx.fillStyle = '#e8b93e'; ctx.beginPath(); ctx.arc(0, -8, 4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'knife') {
    ctx.save(); ctx.rotate(Math.sin(ph * 7) * 0.4);
    ctx.fillStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(7, 0); ctx.lineTo(0, 24); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a3418'; ctx.fillRect(-5, 20, 10, 14);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(10, 10); ctx.stroke();
    ctx.restore();
  } else if (kind === 'hay') {
    ctx.fillStyle = '#d9b45e'; ctx.beginPath(); ctx.ellipse(0, -12, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8923e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -12, 18, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -12, 10, 5, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (kind === 'pitchfork') {
    ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44); ctx.stroke();
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 8, -44); ctx.lineTo(i * 8, -56); ctx.stroke(); }
    ctx.fillStyle = '#5a3418'; ctx.fillRect(-3, -2, 6, 6);
  }
  ctx.restore();
}
function drawFeatherBurst(x, y, s, ph) {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + ph * 0.4;
    const d = (14 + (i % 4) * 9) * s;
    ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7); ctx.rotate(a);
    ctx.fillStyle = i % 2 ? '#c98a3e' : '#f0ead8';
    ctx.beginPath(); ctx.ellipse(0, 0, 8 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.strokeStyle = 'rgba(255,240,190,0.7)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, 26 * s + Math.sin(ph * 5) * 4, 0, Math.PI * 2); ctx.stroke();
}
function drawDecoy(x, y, s, ph) {
  ctx.save(); ctx.globalAlpha = 0.55; drawTurkey(x, y, s, ph, {}); ctx.restore();
  ctx.fillStyle = 'rgba(255,240,190,0.85)';
  ctx.font = '700 13px Trebuchet MS'; ctx.textAlign = 'center';
  ctx.fillText('DECOY!', x, y - 62 * s);
}

/* ---------- run lifecycle ---------- */
function newRun(li) {
  const leg = LEGS[li];
  rng = mulberry32(SEED + li * 7919);
  run = {
    leg: li, dist: 0, len: leg.len, score: 0, cornRun: 0, combo: 0, bestCombo: 0,
    lives: 3 + (hasUp('clover') ? 1 : 0), livesLost: 0, lane: 0, jumpT: 0, jumpV: 0,
    burst: hasUp('pouch') ? 2 : 1, burstMax: hasUp('pouch') ? 2 : 1, burstReady: 1,
    gobbleT: 0, gobbleReady: 1, sliding: 0, slideCount: 0, stunT: 0,
    hankDist: 100, hankSpeed: 1, entities: [], particles: [],
    time: 0, scroll: 0, speed: 1, rushDone: false, rushFx: null, rushT: 0,
    helpers: [], spawnT: 0, knifeT: 2.5, done: false, caught: false,
  };
  // helpers join mid-leg: the leg's named helper + Waffles/Bramble cameo
  run.helpers = [leg.helper];
  if (li >= 4) run.helpers.push('Waffles');
  if (li >= 6) run.helpers.push('Bramble');
  banner = { text: 'LEG ' + (li + 1) + ' — ' + leg.name.toUpperCase(), sub: leg.sub, t: 3 };
  screen = 'play'; paused = false;
}
function spawnEntity() {
  const leg = LEGS[run.leg];
  const r = rng();
  const lane = rr(-0.85, 0.85);
  if (r < 0.42) {
    run.entities.push({ kind: 'corn', lane, t: 0.03, val: 10, spin: rr(0, 6) });
  } else if (r < 0.52) {
    run.entities.push({ kind: 'gravy', lane, t: 0.03, spin: 0 });
  } else if (r < 0.62) {
    const kinds = ['fence', 'scarecrow', 'wheelbarrow', 'oven', 'apple', 'log', 'trap', 'hay', 'pitchfork'];
    const k = leg.hazard && rng() < 0.5 ? leg.hazard : pick(kinds);
    run.entities.push({ kind: k, lane, t: 0.03, spin: rr(0, 6) });
  } else if (r < 0.68) {
    run.entities.push({ kind: 'knife', lane, t: 0.03, spin: rr(0, 6) });
  } else if (r < 0.74) {
    run.entities.push({ kind: 'goldcorn', lane, t: 0.03, val: 50, spin: rr(0, 6) });
  } else if (r < 0.80) {
    run.entities.push({ kind: 'feather', lane, t: 0.03, val: 5, spin: rr(0, 6) });
  } else if (r < 0.86 && run.rushFx === 'stampede') {
    run.entities.push({ kind: 'stampede', lane, t: 0.03, spin: rr(0, 6) });
  } else {
    run.entities.push({ kind: 'corn', lane: rr(-0.85, 0.85), t: 0.03, val: 10, spin: rr(0, 6) });
  }
}
function triggerRush() {
  const leg = LEGS[run.leg];
  if (leg.rush < 0 || run.rushDone) return;
  const rush = RUSHES[leg.rush];
  run.rushDone = true; run.rushFx = rush.fx; run.rushT = 6;
  banner = { text: rush.name, sub: rush.caller + ': "' + rush.line + '"', t: 3.5 };
  SFX.honk();
  if (rush.fx === 'flood') {
    for (let i = 0; i < 5; i++) run.entities.push({ kind: 'gravy', lane: rr(-0.8, 0.8), t: 0.1 + i * 0.12, spin: 0 });
  }
  if (rush.fx === 'stampede') {
    for (let i = 0; i < 6; i++) run.entities.push({ kind: 'stampede', lane: rr(-0.85, 0.85), t: 0.08 + i * 0.09, spin: rr(0, 6) });
  }
}
function doBurst() {
  if (!run || run.burstReady < 1 || run.done) return false;
  run.burstReady = 0;
  S.bursts++;
  run.speed = 2.1; run.burstT = 0.9;
  run.particles.push({ kind: 'burst', x: 0, t: 0, life: 0.8 });
  run.entities.push({ kind: 'decoy', lane: run.lane, t: 0.66, spin: 0, life: 2.2 });
  run.hankDist = Math.min(100, run.hankDist + 28);
  banner = { text: 'FEATHER BURST!', sub: 'Hank grabs the decoy — run!', t: 1.6 };
  SFX.burst();
  return true;
}
function doGobble() {
  if (!run || run.gobbleReady < 1 || run.done) return false;
  run.gobbleReady = 0;
  if (rng() < 0.72) {
    run.stunT = hasUp('horn') ? 4 : 2;
    run.hankDist = Math.min(100, run.hankDist + 18);
    banner = { text: 'GOBBLE STUN!', sub: 'Hank is frozen — go, go, go!', t: 1.6 };
    SFX.stun();
  } else {
    run.hankDist = Math.max(8, run.hankDist - 14);
    banner = { text: 'TOO LOUD!', sub: 'Biscuit heard that — he runs faster!', t: 1.6 };
    SFX.honk();
  }
  SFX.gobble();
  return true;
}
function loseLife(cause) {
  if (!run) return;
  run.lives--; run.livesLost++; run.combo = 0;
  SFX.hit();
  banner = { text: 'OUCH! ' + cause.toUpperCase(), sub: run.lives > 0 ? 'Shake it off — keep running!' : 'Hank is right behind you…', t: 2 };
  run.hankDist = Math.max(10, run.hankDist - 30);
  if (run.lives <= 0) { endCaught(); }
}
function endCaught() {
  if (!run || run.done) return;
  run.done = true; run.caught = true;
  S.catches++;
  SFX.sad();
  screen = 'caught';
}
function finishLeg() {
  if (!run || run.done) return;
  run.done = true;
  const leg = LEGS[run.leg];
  const grade = run.lives === (3 + (hasUp('clover') ? 1 : 0)) && run.bestCombo >= 3 ? 'S' : run.lives >= 2 ? 'A' : run.lives >= 1 ? 'B' : 'C';
  const legScore = Math.round((run.score + run.dist * 2) * scoreMul());
  S.legScores[run.leg] = Math.max(S.legScores[run.leg], legScore);
  S.corn += run.cornRun; S.totalCorn += run.cornRun;
  S.bestCombo = Math.max(S.bestCombo, run.bestCombo);
  S.bestScore = Math.max(S.bestScore, legScore);
  S.bestLivesLost = Math.min(S.bestLivesLost, run.livesLost);
  S.slides += run.slideCount;
  if (run.rushDone) S.rushesDone = Math.max(S.rushesDone, run.leg + 1 > S.rushesDone ? S.rushesDone + 1 : S.rushesDone);
  if (run.leg + 1 > S.legsCleared) S.legsCleared = run.leg + 1;
  resultsData = { leg: run.leg, grade, score: legScore, corn: run.cornRun, combo: run.bestCombo, lives: run.lives, rush: run.rushDone };
  saveTo(slot);
  SFX.fanfare();
  if (run.leg === 6) { S.escapes++; screen = 'escaped'; }
  else screen = 'results';
}
function updateRun(dt) {
  if (!run || run.done || paused) return;
  const leg = LEGS[run.leg];
  run.time += dt; clock += dt; frame++;
  // speed + distance
  let targetSpeed = 1 * speedMul();
  if (run.burstT > 0) { run.burstT -= dt; targetSpeed = 2.1; }
  if (run.sliding > 0) { run.sliding -= dt; targetSpeed = 1.7; }
  run.speed = lerp(run.speed, targetSpeed, dt * 3);
  run.dist += run.speed * dt * 46;
  run.scroll += run.speed * dt;
  // rush triggers at 45% of the leg
  if (!run.rushDone && run.dist > leg.len * 0.45) triggerRush();
  if (run.rushT > 0) { run.rushT -= dt; if (run.rushT <= 0) run.rushFx = null; }
  // meters refill
  run.burstReady = Math.min(1, run.burstReady + dt * 0.25);
  run.gobbleReady = Math.min(1, run.gobbleReady + dt * 0.2);
  // Hank closes in; burst/pickups push him back
  if (run.stunT > 0) run.stunT -= dt;
  else run.hankDist -= dt * 3.2 * hankMul() * (run.rushFx === 'speed' ? 2 : 1) * (run.sliding > 0 ? 0.4 : 1);
  if (run.hankDist <= 0) { loseLife('Hank grabbed you'); run.hankDist = 55; if (run.done) return; }
  // jump physics
  if (run.jumpV !== 0 || run.jumpT > 0) {
    run.jumpT += run.jumpV * dt; run.jumpV -= 3.4 * dt;
    if (run.jumpT <= 0) { run.jumpT = 0; run.jumpV = 0; }
  }
  // spawn
  run.spawnT -= dt;
  if (run.spawnT <= 0) { spawnEntity(); run.spawnT = rr(0.28, 0.6) / run.speed; }
  // knife throws from Hank
  run.knifeT -= dt;
  if (run.knifeT <= 0) {
    run.entities.push({ kind: 'knife', lane: run.lane + rr(-0.2, 0.2), t: 0.9, spin: rr(0, 6), thrown: true });
    run.knifeT = rr(3.5, 6);
    banner = { text: 'KNIFE!', sub: 'Gus: "HONK! Knife!"', t: 1.2 };
  }
  // entities approach
  const gobT = 0.62;
  for (let i = run.entities.length - 1; i >= 0; i--) {
    const e = run.entities[i];
    e.t += dt * 0.16 * run.speed * (e.thrown ? 1.6 : 1);
    if (e.kind === 'decoy') { e.life -= dt; if (e.life <= 0) { run.entities.splice(i, 1); continue; } }
    if (e.t > 1.05) { run.entities.splice(i, 1); continue; }
    const near = Math.abs(e.t - gobT) < 0.075;
    const laneHit = Math.abs(e.lane - run.lane) < 0.16;
    const airborne = run.jumpT > 0.25;
    if (near && laneHit) {
      if (e.kind === 'corn' || e.kind === 'goldcorn' || e.kind === 'feather') {
        const mult = run.rushFx === 'rain' ? 2 : 1;
        const val = (e.val || 10) * mult * (hasUp('magnet') ? 1 : 1);
        run.cornRun += val; run.score += Math.round(val * (1 + run.combo * 0.2));
        run.combo = Math.min(5, run.combo + 1); run.bestCombo = Math.max(run.bestCombo, run.combo);
        run.hankDist = Math.min(100, run.hankDist + 1.5);
        SFX.coin();
        run.entities.splice(i, 1); continue;
      }
      if (e.kind === 'gravy') {
        if (run.sliding <= 0) {
          run.sliding = 0.9; run.slideCount++;
          banner = { text: 'GRAVY SLIDE!', sub: 'Fast — but no steering mid-slide!', t: 1.4 };
          SFX.slide();
        }
        continue;
      }
      if (e.kind === 'stampede') {
        if (!airborne) { loseLife('Stampede trample'); run.entities.splice(i, 1); if (run.done) return; continue; }
        continue;
      }
      if (e.kind === 'decoy') continue;
      // hazards
      if (!airborne) {
        if (e.kind === 'oven' && hasUp('scarf')) { run.entities.splice(i, 1); banner = { text: 'WARM SCARF!', sub: 'The oven heat slides right off.', t: 1.4 }; continue; }
        loseLife(HAZARD_NAMES[e.kind] || 'Hazard');
        run.entities.splice(i, 1);
        if (run.done) return;
        continue;
      }
    }
  }
  // particles
  for (let i = run.particles.length - 1; i >= 0; i--) {
    run.particles[i].life -= dt; if (run.particles[i].life <= 0) run.particles.splice(i, 1);
  }
  if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
  if (run.dist >= leg.len) finishLeg();
}

/* ---------- HUD + screens ---------- */
function drawHUD() {
  ctx.fillStyle = 'rgba(30,14,4,0.92)'; ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#f7c46b'; ctx.fillRect(0, 56, W, 3);
  const leg = run ? LEGS[run.leg] : LEGS[0];
  text('GOBBLE INTO THE GOLDEN HOUR', 16, 18, 17, '#ffd977', 'left', '800');
  text((run ? 'LEG ' + (run.leg + 1) + '/7 · ' + leg.name : 'MAP'), 16, 40, 13, '#f0ead8');
  let x = 430;
  text('SCORE ' + (run ? run.score : S.bestScore), x, 28, 16, '#fff'); x += 150;
  text('CORN ' + (S.corn + (run ? run.cornRun : 0)), x, 28, 16, '#ffd977'); x += 130;
  // lives as drawn hearts
  text('LIVES', x, 28, 14, '#f0ead8'); x += 52;
  for (let i = 0; i < 4; i++) {
    const alive = run ? i < run.lives : i < 3;
    ctx.fillStyle = alive ? '#e84a3a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(x + 6, 24, 6, 0, Math.PI * 2); ctx.arc(x + 16, 24, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, 26); ctx.lineTo(x + 22, 26); ctx.lineTo(x + 11, 38); ctx.closePath(); ctx.fill();
    x += 28;
  }
  x += 8;
  text('COMBO x' + (run ? run.combo : 0), x, 28, 16, run && run.combo >= 3 ? '#7dff8a' : '#fff');
  // burst + gobble meters (progress % and distance live on the bottom bar)
  if (run) {
    text('BURST', 990, 16, 11, '#ffd977');
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(990, 24, 80, 8);
    ctx.fillStyle = '#ff9a2e'; ctx.fillRect(990, 24, 80 * run.burstReady, 8);
    text('GOBBLE', 990, 44, 11, '#ffd977');
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(990, 50, 80, 6);
    ctx.fillStyle = '#7dff8a'; ctx.fillRect(990, 50, 80 * run.gobbleReady, 6);
  }
  // farmer proximity face
  if (run) {
    const px = 1135, py = 28;
    const prox = clamp(run.hankDist / 100, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = prox > 0.5 ? '#7dff8a' : prox > 0.25 ? '#ffd977' : '#ff5a3a';
    ctx.beginPath(); ctx.arc(px, py, 20 * prox + 4, 0, Math.PI * 2); ctx.fill();
    text('HANK', px, py + 30, 10, '#fff', 'center');
  }
  // mute toggle
  pill(1216, 14, 52, 28, muted ? '#5a3a22' : '#8a5a28', '#f7c46b');
  text(muted ? 'MUTE' : 'SOUND', 1242, 28, 11, '#fff', 'center');
}
function drawBanner() {
  if (!banner) return;
  const a = clamp(banner.t, 0, 1);
  ctx.save(); ctx.globalAlpha = a;
  pill(340, 78, 600, 54, 'rgba(30,14,4,0.9)', '#f7c46b');
  text(banner.text, 640, 98, 24, '#ffd977', 'center', '800');
  text(banner.sub, 640, 122, 14, '#f0ead8', 'center');
  ctx.restore();
}
function drawPlay() {
  const leg = LEGS[run.leg];
  const rushFx = run.rushFx;
  drawSky(leg, clock);
  drawGround(leg, rushFx);
  // mid-ground farm buildings per leg
  const midT = 0.16;
  const ml = proj(-1.5, midT), mr = proj(1.5, midT);
  if (run.leg === 3) { drawDistantBarn(ml.x + 60, ml.y - 10, 1.1); }
  if (run.leg === 1) { for (let i = 0; i < 3; i++) { const cp = proj(-1.9 + i * 0.3, 0.12 + i * 0.03); drawCornStalk(cp.x, cp.y, cp.s * 1.4); } }
  // helpers running alongside, mid-action
  run.helpers.forEach((h, i) => {
    const hp = proj(i % 2 ? -1.05 : 1.05, 0.42 + (i * 0.05));
    if (h === 'Henrietta') drawHen(hp.x, hp.y - 10 * hp.s, hp.s * 0.9, clock + i);
    else if (h === 'Gus') drawGoose(hp.x, hp.y - 10 * hp.s, hp.s * 0.9, clock + i);
    else if (h === 'Waffles') drawDuck(hp.x, hp.y - 8 * hp.s, hp.s * 0.85, clock + i);
    else if (h === 'Bramble') drawGoat(hp.x, hp.y - 8 * hp.s, hp.s * 0.85, clock + i);
    else if (h === 'Daffodil') drawDuck(hp.x, hp.y - 8 * hp.s, hp.s * 0.85, clock + i);
    else if (h === 'Percy') drawPig(hp.x, hp.y - 6 * hp.s, hp.s * 0.85, clock + i);
    else if (h === 'Auntie Maple') drawHen(hp.x, hp.y - 10 * hp.s, hp.s * 0.9, clock + i, '#c98a5e');
  });
  // entities, depth-sorted (far first)
  const sorted = run.entities.slice().sort((a, b) => a.t - b.t);
  for (const e of sorted) {
    const p = proj(e.lane, e.t);
    if (e.kind === 'corn') drawCornKernel(p.x, p.y - 8 * p.s, p.s, clock + e.spin);
    else if (e.kind === 'goldcorn') { drawCornKernel(p.x, p.y - 8 * p.s, p.s * 1.5, clock + e.spin); text('x5', p.x, p.y - 26 * p.s, 12 * p.s + 8, '#ffd977', 'center', '800'); }
    else if (e.kind === 'feather') { ctx.fillStyle = '#f0ead8'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 10 * p.s, 8 * p.s, 4 * p.s, 0.5, 0, Math.PI * 2); ctx.fill(); }
    else if (e.kind === 'gravy') drawGravyPuddle(p.x, p.y, p.s, clock);
    else if (e.kind === 'decoy') drawDecoy(p.x, p.y - 14 * p.s, p.s * 0.95, clock);
    else if (e.kind === 'stampede') { if (Math.floor(e.spin) % 2) drawPig(p.x, p.y - 6 * p.s, p.s, clock + e.spin); else drawHen(p.x, p.y - 8 * p.s, p.s, clock + e.spin); }
    else drawHazard(e.kind, p.x, p.y - 6 * p.s, p.s, clock + e.spin);
  }
  // Gobble: mid-stride into the depth, at t=0.62
  const gp = proj(run.lane, 0.62);
  const gy = gp.y - run.jumpT * 160 - (run.sliding > 0 ? 2 : 0);
  if (run.sliding > 0) {
    // slide lines + splash
    ctx.strokeStyle = 'rgba(255,240,190,0.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(gp.x - 30, gp.y + 10 + i * 6); ctx.lineTo(gp.x - 70, gp.y + 14 + i * 6); ctx.stroke(); }
    drawGravyPuddle(gp.x, gp.y + 8, gp.s * 0.9, clock);
  }
  drawTurkey(gp.x, gy - 12 * gp.s, gp.s, clock, { burst: run.burstT > 0 });
  if (run.burstT > 0) drawFeatherBurst(gp.x, gy - 20 * gp.s, gp.s, clock);
  // Hank + Biscuit looming large behind, close to camera (offset so Gobble stays visible)
  const hp = proj(run.lane * 0.4, 0.88);
  if (run.stunT > 0) drawFarmer(hp.x - 78, hp.y - 10 * hp.s, hp.s * 1.15, clock * 0.2, { stunned: true });
  else drawFarmer(hp.x - 78, hp.y - 10 * hp.s, hp.s * 1.15, clock, { knife: true });
  const bp = proj(run.lane * 0.4 + 0.35, 0.80);
  drawDog(bp.x + 46, bp.y - 8 * bp.s, bp.s * 0.9, clock);
  drawFencesAndGrass(leg, run.scroll);
  // stampede dust
  if (rushFx === 'stampede') {
    ctx.fillStyle = 'rgba(200,170,110,0.25)';
    for (let i = 0; i < 14; i++) ellipse((i * 197 + clock * 60) % 1280, 380 + (i % 5) * 60, 40, 14, 'rgba(200,170,110,0.22)');
  }
  // leg progress bar + helper speech
  ctx.fillStyle = 'rgba(30,14,4,0.85)'; ctx.fillRect(0, 668, W, 52);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; rrect(16, 686, 500, 14, 7, 'rgba(255,255,255,0.25)');
  ctx.fillStyle = '#ffd977'; rrect(16, 686, 500 * (run.dist / run.len), 14, 7, '#ffd977');
  text('LEG ' + (run.leg + 1) + '/7 · ' + leg.name + ' — ' + Math.round(run.dist / run.len * 100) + '%', 16, 676, 13, '#f0ead8');
  const helper = run.helpers[0];
  const hq = CAST.find(c => c.name === helper);
  text((hq ? hq.name : 'Henrietta') + ': "' + leg.quote + '"', 560, 692, 14, '#fff');
  text('[Arrows/WASD move]  [Up/Space jump]  [Shift Feather Burst]  [G Gobble]  [P pause]  [M mute]', 560, 712, 12, '#d8c8a8');
  drawHUD();
  drawBanner();
  if (paused) {
    ctx.fillStyle = 'rgba(20,10,2,0.6)'; ctx.fillRect(0, 0, W, H);
    pill(440, 300, 400, 120, 'rgba(30,14,4,0.95)', '#f7c46b');
    text('PAUSED', 640, 340, 32, '#ffd977', 'center', '800');
    text('Press P to resume · R to restart the leg', 640, 380, 15, '#fff', 'center');
  }
}
function drawCornStalk(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#5d7a33'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -70); ctx.stroke();
  ctx.fillStyle = '#7a9e4b';
  ctx.beginPath(); ctx.ellipse(-12, -30, 14, 5, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(12, -44, 14, 5, 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b93e'; ctx.beginPath(); ctx.ellipse(0, -52, 6, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* ---------- title / map / shop / results / end screens ---------- */
function drawTitle() {
  const leg = LEGS[6];
  drawSky(leg, clock);
  drawGround(leg, null);
  // the whole flock running in a chase line receding into depth
  const line = [
    { f: 'turkey', lane: 0, t: 0.5 }, { f: 'hen', lane: -0.5, t: 0.42 },
    { f: 'dog', lane: 0.4, t: 0.66 }, { f: 'goose', lane: 0.7, t: 0.38 },
    { f: 'duck', lane: -0.8, t: 0.34 }, { f: 'pig', lane: 0.85, t: 0.30 },
    { f: 'goat', lane: -0.3, t: 0.28 },
  ];
  line.forEach((o, i) => {
    const p = proj(o.lane, o.t);
    if (o.f === 'turkey') drawTurkey(p.x, p.y - 12 * p.s, p.s, clock + i, { burst: i === 0 });
    if (o.f === 'hen') drawHen(p.x, p.y - 8 * p.s, p.s, clock + i);
    if (o.f === 'dog') drawDog(p.x, p.y - 8 * p.s, p.s, clock + i);
    if (o.f === 'goose') drawGoose(p.x, p.y - 8 * p.s, p.s, clock + i);
    if (o.f === 'duck') drawDuck(p.x, p.y - 8 * p.s, p.s, clock + i);
    if (o.f === 'pig') drawPig(p.x, p.y - 6 * p.s, p.s, clock + i);
    if (o.f === 'goat') drawGoat(p.x, p.y - 8 * p.s, p.s, clock + i);
  });
  const hp = proj(0.1, 0.9);
  drawFarmer(hp.x, hp.y - 10 * hp.s, hp.s * 1.1, clock, { knife: true });
  drawFencesAndGrass(leg, clock * 0.4);
  // big title above the action
  ctx.fillStyle = 'rgba(30,14,4,0.72)'; ctx.fillRect(0, 56, W, 150);
  text('GOBBLE INTO THE GOLDEN HOUR', 640, 104, 46, '#ffd977', 'center', '900', true);
  text("A Turkey's Seven-Fence 3D Escape From the Thanksgiving Table", 640, 148, 20, '#fff', 'center', '600', true);
  text('7 legs · 6 named rushes · Gravy Slide · Feather Burst · Gobble Stun · 8 upgrades · pick-1-of-3 refits', 640, 180, 15, '#f0d8a8', 'center');
  // wooden signposts: 7 legs
  ctx.fillStyle = '#6b4a26'; ctx.fillRect(36, 250, 250, 330);
  ctx.fillStyle = '#8a6238'; ctx.fillRect(44, 258, 234, 314);
  text('THE SEVEN FENCES', 161, 282, 16, '#ffd977', 'center', '800');
  LEGS.forEach((l, i) => {
    const y = 310 + i * 36;
    const done = i < S.legsCleared;
    text((done ? '✓ ' : (i + 1) + '. ') + l.name, 58, y, 13, done ? '#7dff8a' : '#fff');
    text(done ? S.legScores[i] + ' pts' : '—', 270, y, 11, '#ffd977', 'right');
  });
  // save slots on fence boards
  ctx.fillStyle = '#6b4a26'; ctx.fillRect(994, 250, 250, 330);
  ctx.fillStyle = '#8a6238'; ctx.fillRect(1002, 258, 234, 314);
  text('SAVE SLOTS', 1119, 282, 16, '#ffd977', 'center', '800');
  for (let n = 1; n <= 3; n++) {
    const info = slotInfo(n);
    const y = 316 + (n - 1) * 52;
    pill(1014, y, 210, 42, n === slot ? '#a86a28' : '#5f3d16', '#f7c46b');
    text('SLOT ' + n + (info ? ' — ' + info.corn + ' corn · ' + info.legs + '/7 legs' : ' — empty'), 1119, y + 21, 13, '#fff', 'center');
  }
  text('Click a slot to load · ENTER starts', 1119, 484, 12, '#d8c8a8', 'center');
  text('SCORE ' + S.bestScore + ' · CORN ' + S.corn + ' · ESCAPES ' + S.escapes, 1119, 512, 13, '#ffd977', 'center');
  text('Arrows/WASD move · Up/Space jump', 1119, 538, 12, '#d8c8a8', 'center');
  text('Shift Burst · G Gobble · M mute', 1119, 558, 12, '#d8c8a8', 'center');
  pill(520, 640, 240, 48, '#a86a28', '#ffd977');
  text('PRESS ENTER TO RUN', 640, 664, 18, '#fff', 'center', '800');
  drawHUD();
}
function drawMap() {
  const leg = LEGS[0];
  drawSky(leg, clock);
  drawGround(leg, null);
  drawFencesAndGrass(leg, clock * 0.3);
  ctx.fillStyle = 'rgba(30,14,4,0.75)'; ctx.fillRect(0, 56, W, 70);
  text('THE FARM ROUTE — SEVEN FENCES TO FREEDOM', 640, 88, 26, '#ffd977', 'center', '800', true);
  text('Click a fence to run that leg · Shop between legs · Corn ' + S.corn, 640, 114, 15, '#fff', 'center');
  // route map: dotted line through 7 fence markers receding into depth
  const stops = [];
  for (let i = 0; i < 7; i++) {
    const t = 0.22 + i * 0.1;
    const lane = Math.sin(i * 1.1) * 0.55;
    stops.push(proj(lane, t));
  }
  ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 4; ctx.setLineDash([2, 14]);
  ctx.beginPath(); stops.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }); ctx.stroke();
  ctx.setLineDash([]);
  stops.forEach((p, i) => {
    const done = i < S.legsCleared;
    const next = i === S.legsCleared;
    ctx.fillStyle = done ? '#7dff8a' : next ? '#ffd977' : '#8a6238';
    ctx.beginPath(); ctx.arc(p.x, p.y, (next ? 26 : 20) * p.s + 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 3; ctx.stroke();
    text((i + 1), p.x, p.y, 16, '#3a2412', 'center', '800');
    text(LEGS[i].name, p.x, p.y + 34 * p.s + 16, 13, '#fff', 'center', '700', true);
    if (done) text(S.legScores[i] + ' pts', p.x, p.y + 52 * p.s + 16, 11, '#7dff8a', 'center', '700', true);
    if (next) text('NEXT', p.x, p.y - 40 * p.s - 12, 12, '#ffd977', 'center', '800', true);
  });
  // flock portraits + quotes along the bottom
  const flock = ['Henrietta', 'Gus', 'Daffodil', 'Percy', 'Waffles', 'Bramble', 'Auntie Maple'];
  flock.forEach((name, i) => {
    const x = 60 + i * 176, y = 560;
    pill(x, y, 164, 108, 'rgba(30,14,4,0.85)', '#8a6238');
    const c = CAST.find(v => v.name === name);
    text(name, x + 82, y + 18, 14, '#ffd977', 'center', '800');
    const words = wrapText('"' + (c ? c.line : '') + '"', 150);
    words.forEach((w, j) => text(w, x + 82, y + 44 + j * 16, 11, '#fff', 'center'));
  });
  pill(1010, 640, 240, 48, '#a86a28', '#ffd977');
  text('OPEN SHOP  [B]', 1130, 664, 16, '#fff', 'center', '800');
  pill(30, 640, 240, 48, '#5f3d16', '#f7c46b');
  text('BACK TO TITLE  [T]', 150, 664, 16, '#fff', 'center', '800');
  drawHUD();
}
function wrapText(str, maxW) {
  const words = str.split(' ');
  const lines = []; let cur = '';
  ctx.font = '11px Trebuchet MS';
  for (const w of words) {
    if (ctx.measureText(cur + ' ' + w).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}
function drawShop() {
  const leg = LEGS[4];
  drawSky(leg, clock);
  drawGround(leg, null);
  // market stall in perspective, packed
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath(); ctx.moveTo(180, 300); ctx.lineTo(1100, 300); ctx.lineTo(1180, 640); ctx.lineTo(100, 640); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a86a28';
  ctx.beginPath(); ctx.moveTo(180, 300); ctx.lineTo(1100, 300); ctx.lineTo(1120, 340); ctx.lineTo(160, 340); ctx.closePath(); ctx.fill();
  // striped awning
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#e84a3a' : '#f0ead8';
    ctx.beginPath(); ctx.moveTo(180 + i * 92, 300); ctx.lineTo(272 + i * 92, 300); ctx.lineTo(288 + i * 92, 340); ctx.lineTo(196 + i * 92, 340); ctx.closePath(); ctx.fill();
  }
  text('MARKET STALL — REFITS & UPGRADES', 640, 268, 26, '#ffd977', 'center', '800', true);
  text('Corn ' + S.corn + ' · Sets: ' + (setBonusText().join(' · ') || 'none yet — collect 2 of a set'), 640, 292, 13, '#fff', 'center');
  // pick-1-of-3 refit cards
  text('PICK 1 OF 3 REFIT CARDS', 640, 372, 16, '#ffd977', 'center', '800');
  shopRefits.forEach((r, i) => {
    const x = 300 + i * 240, y = 392;
    const owned = S.refits.includes(r.id);
    pill(x, y, 220, 96, owned ? '#3a5a2a' : (r.rare === 'Rare' ? '#5a3a6e' : '#5f3d16'), '#f7c46b');
    text(r.name, x + 110, y + 18, 15, '#fff', 'center', '800');
    text(r.rare + ' · ' + r.set, x + 110, y + 40, 11, '#ffd977', 'center');
    const ws = wrapText(r.desc, 200);
    ws.forEach((w, j) => text(w, x + 110, y + 62 + j * 14, 11, '#f0ead8', 'center'));
    if (owned) text('OWNED', x + 110, y + 84, 11, '#7dff8a', 'center', '800');
  });
  text('Click a card to take it (free — one per visit)', 640, 504, 12, '#d8c8a8', 'center');
  // 8 upgrades in a row
  text('UPGRADES — click to buy with corn', 640, 532, 15, '#ffd977', 'center', '800');
  UPGRADES.forEach((u, i) => {
    const x = 52 + i * 152, y = 552;
    const owned = hasUp(u.id);
    const afford = S.corn >= u.cost;
    pill(x, y, 142, 92, owned ? '#3a5a2a' : afford ? '#5f3d16' : '#3a2412', '#f7c46b');
    text(u.name, x + 71, y + 16, 13, '#fff', 'center', '800');
    const ws = wrapText(u.desc, 130);
    ws.forEach((w, j) => text(w, x + 71, y + 38 + j * 13, 10, '#f0ead8', 'center'));
    text(owned ? 'OWNED' : u.cost + ' corn', x + 71, y + 76, 12, owned ? '#7dff8a' : afford ? '#ffd977' : '#ff8a7a', 'center', '800');
  });
  // flock advice mid-gesture + Marge counting coins
  drawHen(120, 300, 1.0, clock);
  text('Henrietta points: "Wing Boots!"', 120, 340, 11, '#fff', 'center');
  drawGoose(1160, 300, 1.0, clock);
  text('Gus honks: "Take the Rare one!"', 1160, 340, 11, '#fff', 'center');
  drawPig(90, 480, 0.9, clock);
  text('Percy nods along', 90, 516, 11, '#fff', 'center');
  if (shopMsg) { pill(440, 648, 400, 30, 'rgba(30,14,4,0.9)', '#f7c46b'); text(shopMsg, 640, 663, 13, '#ffd977', 'center'); }
  pill(30, 640, 200, 48, '#5f3d16', '#f7c46b');
  text('BACK TO MAP  [B]', 130, 664, 14, '#fff', 'center', '800');
  drawHUD();
}
function drawResults() {
  const d = resultsData || { leg: 0, grade: 'S', score: 0, corn: 0, combo: 0, lives: 3, rush: false };
  const leg = LEGS[d.leg];
  drawSky(leg, clock);
  drawGround(leg, null);
  // flock cheering mid-jump
  for (let i = 0; i < 5; i++) {
    const p = proj(-0.8 + i * 0.4, 0.35 + (i % 2) * 0.06);
    const bounce = Math.abs(Math.sin(clock * 4 + i)) * 14 * p.s;
    if (i === 0) drawHen(p.x, p.y - bounce, p.s, clock + i);
    else if (i === 1) drawGoose(p.x, p.y - bounce, p.s, clock + i);
    else if (i === 2) drawDuck(p.x, p.y - bounce, p.s, clock + i);
    else if (i === 3) drawPig(p.x, p.y - bounce, p.s, clock + i);
    else drawGoat(p.x, p.y - bounce, p.s, clock + i);
  }
  const gp = proj(0, 0.55);
  drawTurkey(gp.x, gp.y - 20 * gp.s, gp.s * 1.1, clock, { burst: true });
  // confetti + feathers falling
  for (let i = 0; i < 40; i++) {
    const fx = (i * 167 + clock * 30) % 1280, fy = (i * 89 + clock * 70) % 400 + 80;
    ctx.fillStyle = ['#ffd977', '#e84a3a', '#7dff8a', '#7ab8ff'][i % 4];
    ctx.fillRect(fx, fy, 6, 4);
  }
  ctx.fillStyle = 'rgba(30,14,4,0.88)'; ctx.fillRect(330, 70, 620, 560);
  ctx.strokeStyle = '#f7c46b'; ctx.lineWidth = 3; ctx.strokeRect(330, 70, 620, 560);
  text('LEG ' + (d.leg + 1) + ' COMPLETE — ' + leg.name.toUpperCase(), 640, 104, 22, '#ffd977', 'center', '800');
  text('GRADE ' + d.grade, 640, 152, 44, d.grade === 'S' ? '#ffd977' : '#fff', 'center', '900');
  text('Score ' + d.score + ' · Corn +' + d.corn + ' · Best combo x' + d.combo + ' · Lives left ' + d.lives, 640, 196, 15, '#fff', 'center');
  text('Rush: ' + (d.rush ? RUSHES[leg.rush] ? RUSHES[leg.rush].name + ' — SURVIVED' : '—' : 'none this leg'), 640, 220, 13, '#f0d8a8', 'center');
  // score-by-leg bar chart
  text('SCORE BY LEG', 640, 252, 14, '#ffd977', 'center', '800');
  const max = Math.max.apply(null, S.legScores.concat([1]));
  S.legScores.forEach((sc, i) => {
    const x = 380 + i * 78, bw = 52, bh = Math.max(4, sc / max * 110);
    ctx.fillStyle = i === d.leg ? '#ffd977' : '#8a6238';
    ctx.fillRect(x, 380 - bh, bw, bh);
    ctx.fillStyle = '#3a2412'; ctx.fillRect(x, 380 - bh, bw, 3);
    text('L' + (i + 1), x + 26, 396, 11, '#fff', 'center');
    if (sc > 0) text(sc, x + 26, 368 - bh, 10, '#ffd977', 'center', '700');
  });
  text('Rushes completed ' + S.rushesDone + '/6 · Legs cleared ' + S.legsCleared + '/7', 640, 424, 14, '#fff', 'center');
  text('FEATS', 640, 452, 14, '#ffd977', 'center', '800');
  FEATS.forEach((f, i) => {
    const done = f.test(S);
    const x = 370 + (i % 4) * 145, y = 474 + Math.floor(i / 4) * 26;
    text((done ? '✓ ' : '· ') + f.name, x, y, 12, done ? '#7dff8a' : '#d8c8a8');
  });
  pill(420, 548, 220, 48, '#a86a28', '#ffd977');
  text(d.leg < 6 ? 'NEXT LEG  [N]' : 'SEE FREEDOM  [N]', 530, 572, 16, '#fff', 'center', '800');
  pill(660, 548, 220, 48, '#5f3d16', '#f7c46b');
  text('BACK TO MAP  [M]', 770, 572, 16, '#fff', 'center', '800');
  drawHUD();
}
function drawCaught() {
  const leg = LEGS[run ? run.leg : 3];
  drawSky(leg, clock);
  drawGround(leg, null);
  const hp = proj(0.1, 0.85);
  drawFarmer(hp.x, hp.y - 10 * hp.s, hp.s * 1.1, clock * 0.3, {});
  const gp = proj(0.1, 0.62);
  drawTurkey(gp.x, gp.y - 10 * gp.s, gp.s * 0.8, clock * 0.3, {});
  const mp = proj(0.6, 0.7);
  drawCook(mp.x, mp.y - 8 * mp.s, mp.s, clock);
  ctx.fillStyle = 'rgba(30,14,4,0.85)'; ctx.fillRect(300, 180, 680, 300);
  ctx.strokeStyle = '#e84a3a'; ctx.lineWidth = 3; ctx.strokeRect(300, 180, 680, 300);
  text('CAUGHT!', 640, 232, 48, '#ff8a7a', 'center', '900', true);
  text('ON THE MENU… Hank got you!', 640, 288, 22, '#fff', 'center');
  text('Legs cleared ' + S.legsCleared + '/7 · Best score ' + S.bestScore + ' · Corn ' + S.corn, 640, 326, 15, '#ffd977', 'center');
  text('Hank: "Come back here, dinner!" — Marge: "The oven\'s already hot, birdie."', 640, 356, 13, '#f0d8a8', 'center');
  pill(420, 400, 220, 48, '#a86a28', '#ffd977');
  text('RETRY LEG  [R]', 530, 424, 16, '#fff', 'center', '800');
  pill(660, 400, 220, 48, '#5f3d16', '#f7c46b');
  text('BACK TO MAP  [M]', 770, 424, 16, '#fff', 'center', '800');
  drawHUD();
}
function drawEscaped() {
  const leg = LEGS[6];
  drawSky(leg, clock);
  drawGround(leg, null);
  // golden gate ahead, Gobble mid-leap through it
  const gate = proj(0, 0.18);
  ctx.fillStyle = '#f7c46b';
  ctx.fillRect(gate.x - 60 * gate.s - 20, gate.y - 90 * gate.s, 14, 90 * gate.s);
  ctx.fillRect(gate.x + 60 * gate.s + 6, gate.y - 90 * gate.s, 14, 90 * gate.s);
  ctx.fillStyle = '#ffd977'; ctx.fillRect(gate.x - 60 * gate.s - 20, gate.y - 96 * gate.s, 150 * gate.s + 40, 12);
  text('WILD WOODS', gate.x, gate.y - 110 * gate.s, 14, '#ffd977', 'center', '800', true);
  const gp = proj(0, 0.5);
  drawTurkey(gp.x, gp.y - 30 * gp.s, gp.s * 1.2, clock, { burst: true });
  for (let i = 0; i < 5; i++) {
    const p = proj(-0.9 + i * 0.45, 0.38);
    const bounce = Math.abs(Math.sin(clock * 4 + i)) * 12 * p.s;
    if (i % 2) drawHen(p.x, p.y - bounce, p.s, clock + i); else drawDuck(p.x, p.y - bounce, p.s, clock + i);
  }
  ctx.fillStyle = 'rgba(30,14,4,0.88)'; ctx.fillRect(300, 120, 680, 440);
  ctx.strokeStyle = '#ffd977'; ctx.lineWidth = 3; ctx.strokeRect(300, 120, 680, 440);
  text('FREE!', 640, 172, 52, '#ffd977', 'center', '900', true);
  text('The Wild Woods welcome you, Gobble.', 640, 226, 20, '#fff', 'center');
  const total = S.legScores.reduce((a, b) => a + b, 0);
  text('FINAL SCORE ' + total + ' · GRADE ' + (S.bestLivesLost === 0 ? 'S' : S.legsCleared >= 7 ? 'A' : 'B'), 640, 262, 18, '#ffd977', 'center', '800');
  text('Rushes ' + S.rushesDone + '/6 · Corn banked ' + S.totalCorn + ' · Escapes ' + S.escapes, 640, 292, 14, '#fff', 'center');
  text('SCORE BY LEG', 640, 322, 14, '#ffd977', 'center', '800');
  const max = Math.max.apply(null, S.legScores.concat([1]));
  S.legScores.forEach((sc, i) => {
    const x = 380 + i * 78, bw = 52, bh = Math.max(4, sc / max * 90);
    ctx.fillStyle = '#ffd977'; ctx.fillRect(x, 440 - bh, bw, bh);
    text('L' + (i + 1), x + 26, 454, 11, '#fff', 'center');
  });
  text('FEATS', 640, 484, 14, '#ffd977', 'center', '800');
  FEATS.forEach((f, i) => {
    const done = f.test(S);
    const x = 370 + (i % 4) * 145, y = 506 + Math.floor(i / 4) * 22;
    text((done ? '✓ ' : '· ') + f.name, x, y, 12, done ? '#7dff8a' : '#d8c8a8');
  });
  pill(520, 530, 240, 40, '#a86a28', '#ffd977');
  text('PLAY AGAIN  [R]', 640, 550, 16, '#fff', 'center', '800');
  drawHUD();
}
/* ---------- barn staged scene (leg 4, 3/4 perspective) ---------- */
function drawBarn() {
  // warm barn interior in 3/4 perspective
  const g = grad(0, 0, 0, H, [[0, '#7a4a22'], [0.6, '#5a3418'], [1, '#3a2412']]);
  ctx.fillStyle = g; ctx.fillRect(0, 56, W, H - 56);
  // back wall planks + window with golden view
  ctx.fillStyle = '#8a5a30';
  for (let i = 0; i < 9; i++) ctx.fillRect(0, 70 + i * 46, W, 3);
  ctx.fillStyle = '#f7c46b'; ctx.fillRect(880, 110, 220, 170);
  ctx.fillStyle = '#e8a13e'; ctx.fillRect(896, 126, 188, 138);
  ctx.fillStyle = '#7a9e4b'; ctx.beginPath(); ctx.moveTo(896, 264); ctx.lineTo(1084, 264); ctx.lineTo(1084, 220); ctx.quadraticCurveTo(1000, 190, 896, 230); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(1040, 150, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 6; ctx.strokeRect(880, 110, 220, 170);
  ctx.beginPath(); ctx.moveTo(990, 110); ctx.lineTo(990, 280); ctx.moveTo(880, 195); ctx.lineTo(1100, 195); ctx.stroke();
  // hanging utensils, shaken at angles
  for (let i = 0; i < 7; i++) {
    const ux = 90 + i * 110, tilt = Math.sin(clock * 2 + i) * 0.12;
    ctx.save(); ctx.translate(ux, 120); ctx.rotate(tilt);
    ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.stroke();
    ctx.fillStyle = '#b8b8b8';
    if (i % 3 === 0) { ctx.beginPath(); ctx.ellipse(0, 44, 12, 16, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (i % 3 === 1) { ctx.fillRect(-8, 30, 16, 26); }
    else { ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(10, 58); ctx.lineTo(-10, 58); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  // sacks, barrels, lantern
  ctx.fillStyle = '#c8b078'; ctx.beginPath(); ctx.ellipse(140, 620, 70, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8a068'; ctx.beginPath(); ctx.ellipse(230, 630, 60, 36, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5230'; ctx.fillRect(1120, 560, 70, 90); ctx.fillRect(1130, 540, 50, 24);
  ctx.fillStyle = '#f7c46b'; ctx.beginPath(); ctx.arc(640, 130, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,120,0.35)'; ctx.beginPath(); ctx.arc(640, 130, 60, 0, Math.PI * 2); ctx.fill();
  // cobwebs
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(90, 56); ctx.lineTo(0, 150); ctx.moveTo(45, 56); ctx.lineTo(45, 120); ctx.moveTo(0, 100); ctx.lineTo(70, 120); ctx.stroke();
  // ovens glowing, flames mid-lick, heat shimmer
  for (let i = 0; i < 3; i++) {
    const ox = 330 + i * 220, oy = 560;
    drawHazard('oven', ox, oy, 3.2, clock + i * 2);
    ctx.fillStyle = 'rgba(255,160,60,0.25)';
    ctx.beginPath(); ctx.ellipse(ox, oy - 120, 60, 90, 0, 0, Math.PI * 2); ctx.fill();
    // embers floating up
    for (let e = 0; e < 6; e++) {
      const ex = ox - 30 + ((e * 37 + clock * 40) % 60), ey = oy - 120 - ((e * 53 + clock * 90) % 160);
      ctx.fillStyle = '#ffb84e'; ctx.beginPath(); ctx.arc(ex, ey, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // table with Marge stirring mid-stir, Hank grabbing, chicken flapping off
  ctx.fillStyle = '#6b4a26'; ctx.fillRect(180, 470, 920, 30);
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(200, 500, 24, 150); ctx.fillRect(1056, 500, 24, 150);
  // steaming pot
  ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.ellipse(560, 450, 70, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a2a2a'; ctx.fillRect(490, 420, 140, 34);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(530 + i * 30, 420); ctx.quadraticCurveTo(520 + i * 30, 380 - Math.sin(clock * 3 + i) * 8, 535 + i * 30, 350); ctx.stroke(); }
  // pot lid spinning in the air
  ctx.save(); ctx.translate(700, 380 + Math.sin(clock * 4) * 10); ctx.rotate(clock * 3);
  ctx.fillStyle = '#b8b8b8'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  drawCook(430, 470, 2.2, clock);
  drawFarmer(880, 470, 2.0, clock, { knife: false });
  // chicken flapping off the table
  ctx.save(); ctx.translate(980, 400 + Math.sin(clock * 6) * 8); ctx.rotate(0.4);
  drawHen(0, 0, 1.6, clock); ctx.restore();
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = '#f0ead8';
    ctx.beginPath(); ctx.ellipse(940 + i * 12, 360 + Math.sin(i * 2 + clock * 5) * 10, 5, 3, i, 0, Math.PI * 2); ctx.fill();
  }
  // knife quivering in the wall
  ctx.save(); ctx.translate(1150, 300); ctx.rotate(0.15 + Math.sin(clock * 20) * 0.02);
  ctx.fillStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(8, 0); ctx.lineTo(0, 30); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3418'; ctx.fillRect(-6, 26, 12, 18);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-16, -20); ctx.lineTo(-24, -30); ctx.moveTo(16, -20); ctx.lineTo(24, -30); ctx.stroke();
  ctx.restore();
  // Gobble dodging a hay bale, mid-leap
  drawTurkey(300, 600 - Math.abs(Math.sin(clock * 3)) * 40, 1.6, clock, { burst: true });
  drawHazard('hay', 420, 640, 2.0, clock);
  text('LEG 4 — THE OLD BARN', 640, 92, 30, '#ffd977', 'center', '800', true);
  text('Marge stirs · Hank grabs · the oven glows · the knife quivers', 640, 660, 15, '#fff', 'center');
  drawHUD();
}

/* ---------- shot staging (deterministic, fixed seed) ---------- */
function stageShot(kind) {
  rng = mulberry32(SEED);
  clock = 12.5; // fixed moment so every render is identical
  S = freshSave();
  S.corn = 1250; S.totalCorn = 3420; S.legsCleared = 3;
  S.legScores = [1820, 2410, 1980, 0, 0, 0, 0];
  S.bestScore = 2410; S.bestCombo = 5; S.rushesDone = 3; S.slides = 7; S.bursts = 12;
  S.upgrades = { boots: true, magnet: true };
  S.refits = ['goldfeather', 'copperpot'];
  if (kind === 'play') {
    newRun(1); // leg 2 Cornfield Maze
    run.dist = 520; run.score = 1840; run.cornRun = 260; run.combo = 4; run.bestCombo = 5;
    run.hankDist = 42; run.burstT = 0.5; run.sliding = 0.5; run.slideCount = 3;
    run.rushDone = true; run.rushFx = 'rain'; run.rushT = 4;
    banner = { text: 'FEATHER BURST!', sub: 'Hank grabs the decoy — run!', t: 2 };
    const leg = LEGS[1];
    run.entities = [
      { kind: 'corn', lane: -0.5, t: 0.42, val: 10, spin: 1 }, { kind: 'corn', lane: -0.3, t: 0.5, val: 10, spin: 2 },
      { kind: 'corn', lane: 0.1, t: 0.36, val: 10, spin: 3 }, { kind: 'goldcorn', lane: 0.5, t: 0.44, val: 50, spin: 1 },
      { kind: 'corn', lane: 0.62, t: 0.55, val: 10, spin: 2 }, { kind: 'gravy', lane: 0, t: 0.60, spin: 0 },
      { kind: 'gravy', lane: -0.6, t: 0.72, spin: 0 }, { kind: 'knife', lane: 0.3, t: 0.30, spin: 2 },
      { kind: 'scarecrow', lane: -0.75, t: 0.22, spin: 1 }, { kind: 'fence', lane: 0.8, t: 0.26, spin: 0 },
      { kind: 'decoy', lane: -0.2, t: 0.68, spin: 0, life: 2 }, { kind: 'hay', lane: 0.7, t: 0.48, spin: 0 },
      { kind: 'feather', lane: 0.15, t: 0.52, val: 5, spin: 1 },
    ];
    screen = 'play';
  } else if (kind === 'title') {
    screen = 'title';
  } else if (kind === 'barn') {
    run = null; screen = 'barn';
  } else if (kind === 'shop') {
    shopRefits = [REFITS[0], REFITS[3], REFITS[8]];
    screen = 'shop';
  }
}

/* ---------- input ---------- */
const keys = {};
let clickQueue = [];
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
  clickQueue.push({ x, y });
});
function inBox(c, x, y, w, h) { return c.x >= x && c.x <= x + w && c.y >= y && c.y <= y + h; }
function handleClick(c) {
  SFX.click();
  if (c.x >= 1216 && c.x <= 1268 && c.y >= 14 && c.y <= 42) { muted = !muted; if (!muted) startMusic(); return; }
  if (screen === 'title') {
    for (let n = 1; n <= 3; n++) { if (inBox(c, 1014, 316 + (n - 1) * 52, 210, 42)) { slot = n; if (loadFrom(n)) shopMsg = 'Loaded slot ' + n; } }
    if (inBox(c, 520, 640, 240, 48)) { startMusic(); screen = 'map'; }
  } else if (screen === 'map') {
    // fence stops
    for (let i = 0; i < 7; i++) {
      const t = 0.22 + i * 0.1, lane = Math.sin(i * 1.1) * 0.55;
      const p = proj(lane, t);
      if (Math.hypot(c.x - p.x, c.y - p.y) < 40) { newRun(i); return; }
    }
    if (inBox(c, 1010, 640, 240, 48)) { rollShopRefits(); screen = 'shop'; }
    if (inBox(c, 30, 640, 240, 48)) screen = 'title';
  } else if (screen === 'shop') {
    shopRefits.forEach((r, i) => {
      if (inBox(c, 300 + i * 240, 392, 220, 96)) {
        if (!S.refits.includes(r.id)) { S.refits.push(r.id); shopMsg = 'Refit taken: ' + r.name + ' (' + r.set + ')'; SFX.fanfare(); saveTo(slot); }
        else shopMsg = 'Already owned: ' + r.name;
      }
    });
    UPGRADES.forEach((u, i) => {
      if (inBox(c, 52 + i * 152, 552, 142, 92)) {
        if (hasUp(u.id)) shopMsg = u.name + ' already owned.';
        else if (S.corn >= u.cost) { S.corn -= u.cost; S.upgrades[u.id] = true; shopMsg = 'Bought ' + u.name + '!'; SFX.coin(); saveTo(slot); }
        else shopMsg = 'Not enough corn for ' + u.name + ' (' + u.cost + ').';
      }
    });
    if (inBox(c, 30, 640, 200, 48)) screen = 'map';
  } else if (screen === 'results') {
    if (inBox(c, 420, 548, 220, 48)) { if (resultsData.leg < 6) { rollShopRefits(); screen = 'shop'; shopMsg = 'Next leg: ' + LEGS[resultsData.leg + 1].name; } else screen = 'escaped'; }
    if (inBox(c, 660, 548, 220, 48)) screen = 'map';
  } else if (screen === 'caught') {
    if (inBox(c, 420, 400, 220, 48)) newRun(run ? run.leg : 0);
    if (inBox(c, 660, 400, 220, 48)) screen = 'map';
  } else if (screen === 'escaped') {
    if (inBox(c, 520, 530, 240, 40)) { S = freshSave(); saveTo(slot); screen = 'title'; }
  }
}
function rollShopRefits() {
  rng = mulberry32((Date.now() % 100000) + S.corn * 7 + S.legsCleared * 131);
  const pool = REFITS.slice();
  shopRefits = [];
  while (shopRefits.length < 3 && pool.length) shopRefits.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  shopMsg = '';
}
window.addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  if (e.key === 'm' || e.key === 'M') { muted = !muted; if (!muted) startMusic(); }
  if (screen === 'title' && e.key === 'Enter') { startMusic(); screen = 'map'; }
  else if (screen === 'title' && ['1', '2', '3'].includes(e.key)) { slot = +e.key; loadFrom(slot); }
  else if (screen === 'map' && (e.key === 'b' || e.key === 'B')) { rollShopRefits(); screen = 'shop'; }
  else if (screen === 'map' && (e.key === 't' || e.key === 'T')) screen = 'title';
  else if (screen === 'shop' && (e.key === 'b' || e.key === 'B')) screen = 'map';
  else if (screen === 'play') {
    if (e.key === 'p' || e.key === 'P') paused = !paused;
    if (e.key === 'r' || e.key === 'R') newRun(run.leg);
    if ((e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && run && run.jumpT === 0) { run.jumpV = 1.9; SFX.jump(); }
    if (e.key === 'Shift') doBurst();
    if (e.key === 'g' || e.key === 'G') doGobble();
  } else if (screen === 'results' && (e.key === 'n' || e.key === 'N')) {
    if (resultsData.leg < 6) { rollShopRefits(); screen = 'shop'; } else screen = 'escaped';
  } else if (screen === 'results' && (e.key === 'm' || e.key === 'M')) screen = 'map';
  else if (screen === 'caught' && (e.key === 'r' || e.key === 'R')) newRun(run ? run.leg : 0);
  else if (screen === 'caught' && (e.key === 'm' || e.key === 'M')) screen = 'map';
  else if (screen === 'escaped' && (e.key === 'r' || e.key === 'R')) { S = freshSave(); saveTo(slot); screen = 'title'; }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
function updateKeys(dt) {
  if (screen !== 'play' || !run || run.done || paused) return;
  const steer = run.sliding > 0 ? 0 : 1;
  if (keys['arrowleft'] || keys['a']) run.lane = clamp(run.lane - dt * 1.6 * steer, -0.9, 0.9);
  if (keys['arrowright'] || keys['d']) run.lane = clamp(run.lane + dt * 1.6 * steer, -0.9, 0.9);
  if (keys[' '] && run.jumpT === 0) { run.jumpV = 1.9; keys[' '] = false; SFX.jump(); }
}

/* ---------- main loop ---------- */
let lastT = 0;
function frameLoop(ts) {
  const dt = Math.min(0.05, (ts - lastT) / 1000 || 0.016);
  lastT = ts;
  if (!SHOT) clock += dt;
  if (screen === 'play' && !SHOT) { updateKeys(dt); updateRun(dt); }
  else if (!SHOT) clock += dt * 0.4;
  while (clickQueue.length) handleClick(clickQueue.shift());
  ctx.clearRect(0, 0, W, H);
  if (screen === 'title') drawTitle();
  else if (screen === 'map') drawMap();
  else if (screen === 'shop') drawShop();
  else if (screen === 'play') drawPlay();
  else if (screen === 'results') drawResults();
  else if (screen === 'caught') drawCaught();
  else if (screen === 'escaped') drawEscaped();
  else if (screen === 'barn') drawBarn();
  requestAnimationFrame(frameLoop);
}

/* ---------- test / playtest API ---------- */
window.GOBBLE = {
  get state() { return { screen, slot, corn: S.corn, legsCleared: S.legsCleared, legScores: S.legScores.slice(), upgrades: Object.keys(S.upgrades), refits: S.refits.slice(), rushesDone: S.rushesDone, bestCombo: S.bestCombo, bestScore: S.bestScore, slides: S.slides, bursts: S.bursts, run: run ? { leg: run.leg, dist: run.dist, len: run.len, score: run.score, cornRun: run.cornRun, lives: run.lives, combo: run.combo, slideCount: run.slideCount, hankDist: run.hankDist, done: run.done } : null, results: resultsData, muted }; },
  get save() { return S; },
  startLeg(n) { newRun(n); return true; },
  buyUpgrade(id) {
    const u = UPGRADES.find(v => v.id === id); if (!u) return false;
    if (hasUp(id) || S.corn < u.cost) return false;
    S.corn -= u.cost; S.upgrades[id] = true; saveTo(slot); return true;
  },
  rollRefits() { rollShopRefits(); return shopRefits.map(r => r.id); },
  pickRefit(i) {
    const r = shopRefits[i]; if (!r || S.refits.includes(r.id)) return false;
    S.refits.push(r.id); saveTo(slot); return true;
  },
  saveTo(n) { return saveTo(n); },
  loadFrom(n) { return loadFrom(n); },
  setCorn(n) { S.corn = n; return S.corn; },
  setLane(v) { if (run) run.lane = clamp(v, -0.9, 0.9); return run ? run.lane : null; },
  jump() { if (run && run.jumpT === 0) { run.jumpV = 1.9; return true; } return false; },
  burst() { return doBurst(); },
  gobble() { return doGobble(); },
  slide() { if (run) { run.sliding = 0.9; run.slideCount++; return true; } return false; },
  hit(cause) { loseLife(cause || 'knife'); return run ? run.lives : null; },
  forceCaught() { if (run) { run.lives = 1; loseLife('Hank grabbed you'); } return screen; },
  completeLeg() { if (run) { run.dist = run.len; updateRun(0.016); } return screen; },
  rush(name) { if (run) { run.rushDone = false; triggerRush(); } return run ? run.rushFx : null; },
  goto(s) { screen = s; if (s === 'shop') rollShopRefits(); return screen; },
  setMuted(m) { muted = !!m; return muted; },
  shot() { return SHOT; },
};

/* ---------- boot ---------- */
(function boot() {
  loadFrom(slot);
  if (SHOT === 'play' || SHOT === 'title' || SHOT === 'barn' || SHOT === 'shop') {
    stageShot(SHOT);
  } else {
    shopRefits = [REFITS[1], REFITS[0], REFITS[4]];
    screen = 'title';
  }
  requestAnimationFrame(frameLoop);
})();
