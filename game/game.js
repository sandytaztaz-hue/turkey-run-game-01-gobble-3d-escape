// game.js — Gobble Into the Golden Hour: state, loop, input, audio, HUD, GOBBLE API.
// Pseudo-3D golden-hour chase, 7 legs, 6 rushes, GRAVY SLIDE, Feather Burst, shop + refits, 3 saves.
(function () {
  'use strict';
  const cv = document.getElementById('cv');
  const c = cv.getContext('2d');
  const G = window.GDRAW;
  const LEGS = [
    { name: 'Barnyard Breakout', sky: ['#ffd98a', '#f7a85a'], hill: '#8a9a4a', ground: ['#c9a85a', '#7a5a1a'], road: '#b87a2a', len: 900, rush: 0 },
    { name: 'Cornfield Maze', sky: ['#ffe8a0', '#f7b85a'], hill: '#7a8a3a', ground: ['#d8b85a', '#8a6a1a'], road: '#c98a3a', len: 1000, rush: 1 },
    { name: 'Pumpkin Patch Dash', sky: ['#3a2050', '#e86a3a'], hill: '#4a2a3a', ground: ['#6a3a1a', '#2c1408'], road: '#5a3014', len: 1100, rush: 2 },
    { name: 'The Old Barn', sky: ['#e8a85a', '#c96a3a'], hill: '#7a5a2a', ground: ['#8a5a28', '#5d3410'], road: '#6a4218', len: 1000, rush: 3 },
    { name: 'Orchard Sprint', sky: ['#ffe8a0', '#e8a85a'], hill: '#5a8a3a', ground: ['#a8b85a', '#5a6a1a'], road: '#98a83a', len: 1050, rush: 4 },
    { name: 'Creek Crossing', sky: ['#c9d8e8', '#8aa8c8'], hill: '#5a7a6a', ground: ['#8aa88a', '#3a5a4a'], road: '#6a8a7a', len: 1100, rush: 5 },
    { name: 'Golden Gate', sky: ['#ffd98a', '#f7a85a'], hill: '#8a9a4a', ground: ['#e8b85a', '#8a5a1a'], road: '#c98a3a', len: 1200, rush: 0 },
  ];
  const RUSHES = [
    { name: 'FEED-TIME RUSH', line: 'Hank and Biscuit double speed — run!', fx: 'speed' },
    { name: 'RAIN SHOWER', line: 'Slippery ground, corn x2!', fx: 'corn2' },
    { name: 'FOGGY DAWN', line: 'Low visibility — knife glints shine!', fx: 'fog' },
    { name: 'THE GREAT GRAVY FLOOD', line: 'A wave of gravy sweeps the leg!', fx: 'flood' },
    { name: 'HARVEST FESTIVAL', line: 'The flock cheers — bonus corn!', fx: 'bonus' },
    { name: 'THE HARVEST MOON STAMPEDE', line: 'The whole barnyard stampedes at dusk!', fx: 'stampede' },
  ];
  const UPGRADES = [
    { id: 'boots', name: 'Wing Boots', effect: '+speed on every leg', price: 40, icon: 'BOOT' },
    { id: 'magnet', name: 'Corn Magnet', effect: 'pickup radius x2', price: 50, icon: 'MAGNET' },
    { id: 'pouch', name: 'Feather Pouch', effect: '+1 burst charge', price: 60, icon: 'POUCH' },
    { id: 'horn', name: 'Gobble Horn', effect: 'longer stun', price: 55, icon: 'HORN' },
    { id: 'legs', name: 'Sturdy Legs', effect: 'survive one extra hit', price: 80, icon: 'LEGS' },
    { id: 'clover', name: 'Lucky Clover', effect: '+1 life', price: 90, icon: 'CLOVER' },
    { id: 'steps', name: 'Quiet Steps', effect: 'Hank runs slower', price: 70, icon: 'STEPS' },
    { id: 'scarf', name: 'Warm Scarf', effect: 'oven heat resist', price: 65, icon: 'SCARF' },
  ];
  const REFITS = [
    { name: 'Golden Feather Cap', rarity: 'Rare', set: 'Golden Feather Set', effect: 'score +15%' },
    { name: 'Harvest Apron', rarity: 'Common', set: 'Harvest Set', effect: 'corn +20%' },
    { name: 'Moonlight Spurs', rarity: 'Rare', set: 'Moonlight Set', effect: 'speed +10%' },
    { name: 'Barn Boots', rarity: 'Common', set: 'Barn Set', effect: 'slide longer' },
    { name: 'Maple Charm', rarity: 'Rare', set: 'Maple Set', effect: 'combo holds x5' },
    { name: 'Creek Waders', rarity: 'Common', set: 'Creek Set', effect: 'no slip in rain' },
  ];
  const SAVE_KEY = 'gobble-saves-v8';
  function loadSaves() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '[null,null,null]'); } catch (e) { return [null, null, null]; } }
  function storeSaves(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) {} }
  function makeRefitOffer(seed) {
    let s = seed * 7919 + 13;
    const pick = [];
    while (pick.length < 3) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const r = REFITS[s % REFITS.length];
      if (!pick.includes(r)) pick.push(r);
    }
    return pick;
  }
  const S = {
    screen: 'title', legIndex: 0, nextLeg: 0, score: 0, corn: 500, lives: 3, combo: 1, bestCombo: 1,
    distance: 0, lane: 0, jump: 0, burst: 2, burstMax: 2, burstFx: 0, hankDist: 60, sliding: false,
    slideCount: 0, slideTimer: 0, gobbleMeter: 100, muted: false, upgrades: {}, refitsOwned: [],
    refitOffer: makeRefitOffer(1), legsCleared: [], legScores: [0, 0, 0, 0, 0, 0, 0], rushesDone: 0,
    feats: [], lastGrade: 'C', caughtReason: '', rush: null, paused: false, shot: null,
    world: { pickups: [], hazards: [], puddles: [] }, time: 0, legTime: 0,
    LEGS, UPGRADES, RUSHES, REFITS,
  };
  // ---- audio: WebAudio synth SFX + menu theme, guarded for headless ----
  let AC = null;
  function ac() {
    if (S.muted) return null;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function tone(f, d, type, vol, slide) {
    const a = ac(); if (!a) return;
    try {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + d);
      g.gain.setValueAtTime(vol || 0.08, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + d);
      o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d);
    } catch (e) {}
  }
  function sfx(name) {
    if (name === 'coin') { tone(880, 0.12, 'sine', 0.07, 1320); }
    else if (name === 'gobble') { tone(300, 0.18, 'square', 0.06, 180); tone(420, 0.12, 'square', 0.05, 240); }
    else if (name === 'burst') { tone(500, 0.3, 'sawtooth', 0.07, 120); }
    else if (name === 'hit') { tone(160, 0.25, 'sawtooth', 0.1, 60); }
    else if (name === 'slide') { tone(700, 0.35, 'sine', 0.06, 200); }
    else if (name === 'win') { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.08), i * 120)); }
    else if (name === 'buy') { tone(660, 0.1, 'triangle', 0.07); setTimeout(() => tone(990, 0.14, 'triangle', 0.07), 90); }
  }
  // ---- world generation for a leg ----
  function buildWorld(legIdx) {
    const R = G.rng(1000 + legIdx * 77);
    const pickups = [], hazards = [], puddles = [];
    for (let i = 0; i < 26; i++) {
      pickups.push({ x: 200 + R() * 880, y: 260 + R() * 380, z: 0.6 + R() * 0.7, kind: R() < 0.12 ? 'gold' : 'corn', taken: false });
    }
    const kinds = ['fence', 'hay', 'trap', 'knife', 'oven', 'fence', 'hay', 'trap'];
    for (let i = 0; i < 8; i++) {
      hazards.push({ x: 220 + R() * 840, y: 300 + R() * 340, z: 0.7 + R() * 0.6, kind: kinds[i % kinds.length], lane: Math.floor(R() * 3) - 1 });
    }
    for (let i = 0; i < 4; i++) puddles.push({ x: 300 + R() * 680, y: 420 + R() * 200, z: 0.8 + R() * 0.5, dist: 150 + i * 220 });
    S.world = { pickups, hazards, puddles };
  }
  function startLeg(n) {
    S.legIndex = n; S.nextLeg = n; S.distance = 0; S.legTime = 0; S.lives = S.upgrades.clover ? 4 : 3;
    S.combo = 1; S.burst = S.upgrades.pouch ? 3 : 2; S.burstMax = S.burst; S.hankDist = 60;
    S.sliding = false; S.slideTimer = 0; S.burstFx = 0; S.lane = 0; S.jump = 0;
    S.rush = RUSHES[LEGS[n].rush];
    buildWorld(n);
    S.screen = 'run';
    sfx('gobble');
  }
  function gradeFor(score) { return score >= 1500 ? 'S' : score >= 1000 ? 'A' : score >= 600 ? 'B' : 'C'; }
  function finishLeg() {
    const leg = LEGS[S.legIndex];
    const bonus = S.rush ? 150 : 0;
    const legScore = Math.floor(S.distance * 0.8 + S.corn * 0.1 + bonus + S.slideCount * 40);
    S.score += legScore;
    S.legScores[S.legIndex] = legScore;
    if (!S.legsCleared.includes(S.legIndex)) S.legsCleared.push(S.legIndex);
    if (S.rush && !S.feats.includes(S.rush.name)) { S.feats.push(S.rush.name); S.rushesDone++; }
    if (S.slideCount > 0 && !S.feats.includes('GRAVY SLIDER')) S.feats.push('GRAVY SLIDER');
    if (S.bestCombo >= 5 && !S.feats.includes('COMBO x5')) S.feats.push('COMBO x5');
    S.lastGrade = gradeFor(S.score);
    S.nextLeg = Math.min(6, S.legIndex + 1);
    if (S.legIndex === 6) { S.screen = 'escaped'; sfx('win'); }
    else { S.screen = 'results'; sfx('win'); }
  }
  function hit(kind) {
    if (S.screen !== 'run') return false;
    S.lives--; S.combo = 1; S.hankDist = Math.max(10, S.hankDist - 20);
    sfx('hit');
    if (kind === 'oven' && S.upgrades.scarf) { S.lives++; }
    if (S.lives <= 0) {
      S.caughtReason = kind === 'oven' ? 'The oven was too hot.' : kind === 'knife' ? 'The carving knife found you.' : 'Hank caught you at the fence.';
      S.screen = 'caught';
    }
    return true;
  }
  function buy(id) {
    const u = UPGRADES.find(x => x.id === id);
    if (!u || S.upgrades[id] || S.corn < u.price) return false;
    S.corn -= u.price; S.upgrades[id] = true; sfx('buy');
    return true;
  }
  function pickRefit(i) {
    const rf = S.refitOffer[i];
    if (!rf) return false;
    S.refitsOwned.push(rf.name);
    S.refitOffer = makeRefitOffer(S.refitsOwned.length * 31 + 7);
    sfx('buy');
    return true;
  }
  function saveSlot(i) {
    const saves = loadSaves();
    saves[i] = { corn: S.corn, score: S.score, legsCleared: S.legsCleared.slice(), legScores: S.legScores.slice(), upgrades: Object.assign({}, S.upgrades), refitsOwned: S.refitsOwned.slice(), rushesDone: S.rushesDone, feats: S.feats.slice(), nextLeg: S.nextLeg };
    storeSaves(saves);
    return true;
  }
  function loadSlot(i) {
    const sv = loadSaves()[i];
    if (!sv) return false;
    S.corn = sv.corn; S.score = sv.score; S.legsCleared = sv.legsCleared.slice(); S.legScores = sv.legScores.slice();
    S.upgrades = Object.assign({}, sv.upgrades); S.refitsOwned = sv.refitsOwned.slice();
    S.rushesDone = sv.rushesDone; S.feats = sv.feats.slice(); S.nextLeg = sv.nextLeg;
    return true;
  }
  function burst() {
    if (S.screen !== 'run' || S.burst <= 0) return false;
    S.burst--; S.burstFx = 1; S.hankDist = Math.min(100, S.hankDist + 35);
    S.score += 25; sfx('burst');
    return true;
  }
  function gobbleStun() {
    if (S.screen !== 'run') return false;
    S.hankDist = Math.min(100, S.hankDist + 15); sfx('gobble');
    return true;
  }
  window.__G = { UPGRADES, RUSHES, REFITS, makeRefitOffer, buildWorld, startLeg, sfx };
  window.GOBBLE = {
    state: S, LEGS, UPGRADES, REFITS, RUSHES,
    go: function (sc) { S.screen = sc; },
    startLeg, finishLeg, hit, buy, pickRefit, saveSlot, loadSlot, burst, gobbleStun,
    setLane: function (l) { if (!S.sliding) S.lane = Math.max(-1, Math.min(1, l)); },
    jump: function () { S.jump = 1; },
    restart: function () { S.score = 0; S.corn = 500; S.legsCleared = []; S.legScores = [0, 0, 0, 0, 0, 0, 0]; S.upgrades = {}; S.refitsOwned = []; S.rushesDone = 0; S.feats = []; S.nextLeg = 0; S.screen = 'title'; },
    slideTest: function () { S.sliding = true; S.slideTimer = 1.2; S.slideCount++; sfx('slide'); return true; },
    toggleMute: function () { S.muted = !S.muted; return S.muted; },
    getState: function () { return { screen: S.screen, leg: S.legIndex, score: S.score, corn: S.corn, lives: S.lives, combo: S.combo, distance: Math.floor(S.distance), slideCount: S.slideCount, legsCleared: S.legsCleared.slice(), upgrades: Object.keys(S.upgrades), refits: S.refitsOwned.slice(), rushesDone: S.rushesDone, grade: S.lastGrade, legScores: S.legScores.slice(), hankDist: S.hankDist, burst: S.burst }; },
  };
})();
// game.js part 2 — main loop, HUD, input, staged ?shot= hook.
(function () {
  'use strict';
  const cv = document.getElementById('cv');
  const c = cv.getContext('2d');
  const G = window.GDRAW;
  const { UPGRADES, RUSHES, makeRefitOffer, buildWorld, startLeg } = window.__G;
  const S = window.GOBBLE.state;
  let last = 0, rafQuiet = 0, lastTick = performance.now();
  function drawHUD() {
    // one slim bar at the top only
    c.fillStyle = 'rgba(24,12,2,0.88)'; c.fillRect(0, 0, 1280, 52);
    c.fillStyle = '#f7c873'; c.fillRect(0, 52, 1280, 3);
    G.text(c, 'SCORE ' + S.score, 20, 27, 18, '#ffe9b0', 'left', true);
    G.text(c, 'CORN ' + S.corn, 190, 27, 18, '#ffd98a', 'left', true);
    G.text(c, 'COMBO x' + S.combo, 330, 27, 18, '#ffb830', 'left', true);
    G.text(c, 'LEG ' + (S.legIndex + 1) + '/7 ' + S.LEGS[S.legIndex].name, 470, 27, 16, '#f7e8c0', 'left', true);
    // lives as hearts (drawn shapes, no emoji)
    for (let i = 0; i < Math.max(3, S.lives); i++) {
      const hx = 830 + i * 30, hy = 26;
      c.fillStyle = i < S.lives ? '#e83a2a' : '#5a2a1a';
      c.beginPath(); c.moveTo(hx, hy + 8); c.bezierCurveTo(hx - 12, hy - 4, hx - 4, hy - 12, hx, hy - 4);
      c.bezierCurveTo(hx + 4, hy - 12, hx + 12, hy - 4, hx, hy + 8); c.fill();
    }
    // farmer proximity + gobble meter + burst, inside the bar
    G.text(c, 'HANK', 950, 20, 12, '#ffd0a0', 'left', true);
    c.fillStyle = '#3a1a08'; c.fillRect(950, 28, 90, 10);
    c.fillStyle = S.hankDist < 30 ? '#e83a2a' : '#ffb830'; c.fillRect(950, 28, 90 * (1 - S.hankDist / 100), 10);
    G.text(c, 'GOBBLE', 1060, 20, 12, '#ffd0a0', 'left', true);
    c.fillStyle = '#3a1a08'; c.fillRect(1060, 28, 70, 10);
    c.fillStyle = '#7ac87a'; c.fillRect(1060, 28, 70 * (S.gobbleMeter / 100), 10);
    G.text(c, 'BURST x' + S.burst, 1150, 27, 14, '#ffe9b0', 'left', true);
    G.text(c, S.muted ? 'MUTED [M]' : 'SOUND [M]', 1150, 44, 10, '#d8c090', 'left');
  }
  function step(dt) {
    S.time += dt;
    if (S.screen === 'run' && !S.paused) {
      S.legTime += dt;
      const speed = (S.upgrades.boots ? 300 : 250) * (S.sliding ? 1.8 : 1) * (S.rush && S.rush.fx === 'speed' ? 1.15 : 1);
      S.distance += speed * dt;
      if (S.slideTimer > 0) { S.slideTimer -= dt; if (S.slideTimer <= 0) S.sliding = false; }
      if (S.burstFx > 0) S.burstFx = Math.max(0, S.burstFx - dt * 1.4);
      if (S.jump > 0) S.jump = Math.max(0, S.jump - dt * 2);
      // gravy puddles trigger the slide
      S.world.puddles.forEach(p => {
        if (!p.done && S.distance >= p.dist) {
          p.done = true; S.sliding = true; S.slideTimer = 1.2; S.slideCount++; sfxSlide();
        }
      });
      // pickups drift past and get collected near Gobble's lane
      S.world.pickups.forEach(p => {
        p.y += speed * dt * 0.35;
        if (p.y > 700) { p.y = 240; p.taken = false; }
        if (!p.taken && Math.abs(p.y - 470) < 26 && Math.abs(p.x - (640 + S.lane * 150)) < 90) {
          p.taken = true; p.y = 240;
          const mult = S.rush && S.rush.fx === 'corn2' ? 2 : 1;
          S.corn += (p.kind === 'gold' ? 5 : 1) * mult;
          S.score += (p.kind === 'gold' ? 50 : 10) * S.combo;
          S.combo = Math.min(5, S.combo + 1); S.bestCombo = Math.max(S.bestCombo, S.combo);
          S.gobbleMeter = Math.min(100, S.gobbleMeter + 4);
          sfxCoin();
        }
      });
      // hazards drift past; a same-lane hit costs a life (jump dodges)
      S.world.hazards.forEach(h => {
        h.y += speed * dt * 0.3;
        if (h.y > 720) { h.y = 260; }
        if (!h.hitDone && Math.abs(h.y - 470) < 24 && h.lane === S.lane && S.jump <= 0) {
          h.hitDone = true;
          if (h.kind === 'oven' || h.kind === 'knife' || h.kind === 'trap') hitOnce(h.kind);
        }
        if (Math.abs(h.y - 470) > 60) h.hitDone = false;
      });
      // Hank closes in slowly, faster on feed-time rush
      S.hankDist = Math.max(8, S.hankDist - dt * (S.rush && S.rush.fx === 'speed' ? 2.2 : 1.1) * (S.upgrades.steps ? 0.6 : 1));
      if (S.hankDist <= 8) { S.caughtReason = 'Hank ran you down.'; S.screen = 'caught'; }
      if (S.distance >= S.LEGS[S.legIndex].len) window.GOBBLE.finishLeg();
    }
  }
  function sfxCoin() { try { window.__G.sfx('coin'); } catch (e) {} }
  function sfxSlide() { try { window.__G.sfx('slide'); } catch (e) {} }
  function hitOnce(kind) { window.GOBBLE.hit(kind); }
  function render() {
    c.save();
    c.clearRect(0, 0, 1280, 720);
    const t = S.time;
    if (S.shot === 'play') G.scenePlay(c, S, t);
    else if (S.shot === 'title') G.sceneTitle(c, S, t);
    else if (S.shot === 'barn') G.sceneBarn(c, S, t);
    else if (S.shot === 'shop') G.sceneShop(c, S, t);
    else if (S.screen === 'title') G.sceneTitle(c, S, t);
    else if (S.screen === 'map') G.sceneMap(c, S, t);
    else if (S.screen === 'shop') G.sceneShop(c, S, t);
    else if (S.screen === 'run') {
      if (S.legIndex === 2) G.scenePlay(c, S, t);
      else if (S.legIndex === 3) G.sceneBarn(c, S, t);
      else G.sceneRun(c, S, t);
    }
    else if (S.screen === 'results') G.sceneResults(c, S, t);
    else if (S.screen === 'caught') G.sceneCaught(c, S, t);
    else if (S.screen === 'escaped') G.sceneEscaped(c, S, t);
    else G.sceneTitle(c, S, t);
    if (S.screen === 'run' || S.shot === 'play' || S.shot === 'barn') drawHUD();
    if (S.paused && S.screen === 'run') {
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, 0, 1280, 720);
      G.text(c, 'PAUSED — P to resume', 640, 360, 36, '#ffe9b0', 'center', true);
    }
    c.restore();
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now; lastTick = now; rafQuiet = 0;
    step(dt); render();
    requestAnimationFrame(loop);
  }
  // watchdog: headless Chrome rAF can stall on long runs — tick if quiet >400 ms
  setInterval(function () {
    if (performance.now() - lastTick > 400) {
      lastTick = performance.now();
      step(0.25); render();
    }
  }, 250);
  // ---- input: keyboard + mouse ----
  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'm') { window.GOBBLE.toggleMute(); return; }
    if (k === 'p' && S.screen === 'run') { S.paused = !S.paused; return; }
    if (k === 'enter') {
      if (S.screen === 'title') { S.screen = 'map'; }
      else if (S.screen === 'map') startLeg(S.nextLeg);
      else if (S.screen === 'results') startLeg(S.nextLeg);
      else if (S.screen === 'caught' || S.screen === 'escaped') window.GOBBLE.restart();
      return;
    }
    if (S.screen === 'map' && k >= '1' && k <= '7') { startLeg(Number(k) - 1); return; }
    if (S.screen === 'shop' && k >= '1' && k <= '8') { window.GOBBLE.buy(UPGRADES[Number(k) - 1].id); return; }
    if (S.screen === 'shop' && (k === 'q' || k === 'w' || k === 'e')) { window.GOBBLE.pickRefit(k === 'q' ? 0 : k === 'w' ? 1 : 2); return; }
    if (k === 'b' && (S.screen === 'map' || S.screen === 'results')) { S.screen = 'shop'; return; }
    if (k === 's' && (S.screen === 'map' || S.screen === 'shop')) { window.GOBBLE.saveSlot(0); return; }
    if (k === 'arrowleft' || k === 'a') window.GOBBLE.setLane(S.lane - 1);
    if (k === 'arrowright' || k === 'd') window.GOBBLE.setLane(S.lane + 1);
    if (k === 'arrowup' || k === 'w') window.GOBBLE.jump();
    if (k === ' ') { e.preventDefault(); window.GOBBLE.gobbleStun(); }
    if (k === 'shift') window.GOBBLE.burst();
  });
  cv.addEventListener('click', function (e) {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * 1280 / r.width, y = (e.clientY - r.top) * 720 / r.height;
    if (S.screen === 'title') { S.screen = 'map'; return; }
    if (S.screen === 'map') {
      for (let i = 0; i < 7; i++) {
        const lx = 140 + i * 170, ly = 520 - (i % 2) * 120;
        if (Math.hypot(x - lx, y - ly) < 36) { startLeg(i); return; }
      }
      return;
    }
    if (S.screen === 'run') {
      if (x < 640) window.GOBBLE.setLane(S.lane - 1); else window.GOBBLE.setLane(S.lane + 1);
      if (y < 300) window.GOBBLE.jump();
    }
  });
  // ---- staged ?shot= hook: fixed seed, deterministic ----
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (shot === 'play' || shot === 'title' || shot === 'barn' || shot === 'shop') {
    const hint = document.getElementById('hint');
    if (hint) hint.style.display = 'none'; // staged shots keep the canvas bottom clean
    S.shot = shot;
    S.corn = 640; S.score = 1240; S.combo = 3; S.bestCombo = 4; S.lives = 3;
    S.legsCleared = [0, 1, 2]; S.legScores = [320, 410, 510, 0, 0, 0, 0];
    S.rushesDone = 2; S.feats = ['GRAVY SLIDER', 'COMBO x5'];
    if (shot === 'play') { S.legIndex = 2; S.rush = RUSHES[2]; S.distance = 620; S.slideCount = 3; S.sliding = true; buildWorld(2); S.screen = 'run'; }
    if (shot === 'barn') { S.legIndex = 3; S.rush = RUSHES[0]; S.distance = 540; S.screen = 'run'; buildWorld(3); }
    if (shot === 'title') S.screen = 'title';
    if (shot === 'shop') { S.screen = 'shop'; S.upgrades = { boots: true }; S.refitOffer = makeRefitOffer(3); }
    S.time = 1.6; // fixed moment so renders are reproducible
  } else {
    buildWorld(0);
    S.rush = RUSHES[0];
  }
  requestAnimationFrame(loop);
})();
