// game.js — Gobble's Autumn Morning: a seven-leg turkey escape across a storybook farm.
// Hand-painted 2.5D canvas, high three-quarter morning view. Keyboard + mouse, no network.
(function () {
  'use strict';
  var A = window.ART;
  var C = A.chars;
  var cv = document.getElementById('cv');
  var ctx = cv.getContext('2d');
  var W = 1280, H = 720;

  var LEGS = [
    { name: 'Barnyard Breakout', place: 'the coop yard', rush: 'FEED-TIME RUSH', caller: 'Marge: "Dinner is at dawn, birdie!"', hazard: 'fence' },
    { name: 'Cornfield Maze', place: 'amber corn rows', rush: 'RAIN SHOWER', caller: 'Gus: "HONK! The rows are slick!"', hazard: 'trap' },
    { name: 'Pumpkin Patch Dash', place: 'the pumpkin patch', rush: 'THE GREAT GRAVY FLOOD', caller: 'Henrietta: "The gravy is coming! Ride the high ground!"', hazard: 'wheelbarrow' },
    { name: 'The Old Barn', place: 'the barn kitchen', rush: 'FEED-TIME RUSH', caller: 'Marge: "The oven\'s already hot, birdie."', hazard: 'oven' },
    { name: 'Orchard Sprint', place: 'the apple orchard', rush: 'THE HARVEST MOON STAMPEDE', caller: 'Percy: "The whole barnyard is running!"', hazard: 'ladder' },
    { name: 'Creek Crossing', place: 'the cold creek', rush: 'FOGGY DAWN', caller: 'Daffodil: "Follow my quack across the logs!"', hazard: 'water' },
    { name: 'Golden Gate', place: 'the road to the Wild Woods', rush: 'HARVEST FESTIVAL', caller: 'Auntie Maple: "The woods remember the fast ones, dear."', hazard: 'pitchfork' }
  ];
  var RUSH_NAMES = ['FEED-TIME RUSH', 'RAIN SHOWER', 'THE GREAT GRAVY FLOOD', 'THE HARVEST MOON STAMPEDE', 'FOGGY DAWN', 'HARVEST FESTIVAL'];
  var UPGRADES = [
    { id: 'boots', icon: 'BOOT', name: 'Wing Boots', desc: '+speed on every leg', price: 40 },
    { id: 'magnet', icon: 'MAGNET', name: 'Corn Magnet', desc: 'corn flies to you', price: 50 },
    { id: 'pouch', icon: 'POUCH', name: 'Feather Pouch', desc: '+1 burst charge', price: 60 },
    { id: 'horn', icon: 'HORN', name: 'Gobble Horn', desc: 'longer gobble stun', price: 55 },
    { id: 'legs', icon: 'LEGS', name: 'Sturdy Legs', desc: 'survive one extra hit', price: 80 },
    { id: 'clover', icon: 'CLOVER', name: 'Lucky Clover', desc: '+1 life', price: 90 },
    { id: 'steps', icon: 'STEPS', name: 'Quiet Steps', desc: 'Hank runs slower', price: 70 },
    { id: 'scarf', icon: 'SCARF', name: 'Warm Scarf', desc: 'oven heat resist', price: 65 }
  ];
  var REFITS = [
    { id: 'barn', name: 'Barn Boots', set: 'Barn Set', desc: 'slide longer', rarity: 'COMMON', color: '#c98a4a' },
    { id: 'maple', name: 'Maple Charm', set: 'Maple Set', desc: 'combo holds x5', rarity: 'RARE', color: '#8a4a9a' },
    { id: 'creek', name: 'Creek Waders', set: 'Creek Set', desc: 'no slip in rain', rarity: 'COMMON', color: '#3f8fd8' },
    { id: 'gold', name: 'Golden Feather', set: 'Golden Feather Set', desc: '+10% all points', rarity: 'RARE', color: '#e8a13c' },
    { id: 'dawn', name: 'Dawn Lantern', set: 'Dawn Set', desc: 'fog cannot hide knives', rarity: 'COMMON', color: '#e8d13c' }
  ];
  var CAST = [
    { name: 'Gobble', line: '"Not today, Hank!"' },
    { name: 'Hank Bramble', line: '"Come back here, dinner!"' },
    { name: 'Biscuit', line: '"Woof! The turkey smells like gravy!"' },
    { name: 'Marge', line: '"The oven\'s already hot, birdie."' },
    { name: 'Henrietta', line: '"Flap like you mean it!"' },
    { name: 'Gus', line: '"HONK! Knife!"' },
    { name: 'Daffodil', line: '"Follow my quack across the logs!"' },
    { name: 'Percy', line: '"Oops. I was standing here all along."' },
    { name: 'Auntie Maple', line: '"The woods remember the fast ones, dear."' },
    { name: 'Waffles', line: '"Surf the puddle, don\'t fight it!"' },
    { name: 'Bramble', line: '"Fences are for jumping, friend."' }
  ];

  // ---- State ----
  var S = {
    screen: 'title', leg: 0, score: 0, corn: 640, lives: 3, combo: 1, burst: 2,
    hank: 62, gobble: 88, distance: 0, progress: 0, muted: false,
    legScores: [0, 0, 0, 0, 0, 0, 0], legsDone: [false, false, false, false, false, false, false],
    rushesDone: 0, slides: 0, feats: [], owned: {}, refits: [], refitOffer: null,
    lane: 1, py: 420, vy: 0, jumping: false, sliding: 0, slideLock: 0,
    entities: [], spawnT: 0, banner: null, bannerT: 0, rushActive: null, rushT: 0,
    results: null, caught: false, time: 0, phase: 0, msg: '', msgT: 0,
    grade: 'S', saveSlot: 1, stampede: 0, rain: 0, fog: 0, flood: 0
  };
  var LEG_LEN = 900; // distance units per leg
  var LEG_TIME = 60; // seconds target per leg

  // ---- Audio: WebAudio synth SFX + menu theme, mute toggle ----
  var AC = null, themeTimer = null;
  function audio() {
    if (!AC) {
      try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
    }
    return AC;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (S.muted) return;
    var ac = audio();
    if (!ac) return;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  }
  function sfx(name) {
    if (name === 'gobble') { tone(420, 0.12, 'square', 0.10, 300); tone(520, 0.12, 'square', 0.10, 340); }
    else if (name === 'corn') { tone(880, 0.08, 'sine', 0.10, 1320); }
    else if (name === 'hit') { tone(160, 0.25, 'sawtooth', 0.16, 60); }
    else if (name === 'burst') { tone(300, 0.3, 'triangle', 0.14, 900); }
    else if (name === 'slide') { tone(500, 0.35, 'sine', 0.08, 900); }
    else if (name === 'stun') { tone(660, 0.2, 'square', 0.10, 440); }
    else if (name === 'buy') { tone(660, 0.1, 'sine', 0.10); tone(990, 0.14, 'sine', 0.10); }
    else if (name === 'win') { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { tone(f, 0.22, 'triangle', 0.12); }, i * 120); }); }
    else if (name === 'lose') { [400, 300, 200].forEach(function (f, i) { setTimeout(function () { tone(f, 0.25, 'sawtooth', 0.10); }, i * 140); }); }
  }
  var THEME = [392, 523, 659, 523, 587, 659, 784, 659, 523, 587, 659, 587, 494, 587, 659, 784];
  function startTheme() {
    if (themeTimer) return;
    var i = 0;
    themeTimer = setInterval(function () {
      if (S.muted || (S.screen !== 'title' && S.screen !== 'map' && S.screen !== 'shop')) return;
      tone(THEME[i % THEME.length], 0.28, 'triangle', 0.05);
      i++;
    }, 300);
  }

  // ---- Save slots (localStorage) ----
  function saveGame(slot) {
    slot = slot || S.saveSlot;
    var data = { corn: S.corn, score: S.score, legsDone: S.legsDone, legScores: S.legScores, owned: S.owned, refits: S.refits, rushesDone: S.rushesDone, lives: S.lives };
    try { localStorage.setItem('gobble-r11-slot' + slot, JSON.stringify(data)); } catch (e) {}
    S.msg = 'Saved to Slot ' + slot;
    S.msgT = 2;
  }
  function loadGame(slot) {
    try {
      var raw = localStorage.getItem('gobble-r11-slot' + slot);
      if (!raw) return false;
      var d = JSON.parse(raw);
      S.corn = d.corn; S.score = d.score; S.legsDone = d.legsDone; S.legScores = d.legScores;
      S.owned = d.owned || {}; S.refits = d.refits || []; S.rushesDone = d.rushesDone || 0; S.lives = d.lives || 3;
      S.saveSlot = slot;
      return true;
    } catch (e) { return false; }
  }
  function slotInfo(slot) {
    try {
      var raw = localStorage.getItem('gobble-r11-slot' + slot);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  // ---- Helpers ----
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function legY(lane) { return 470 + lane * 62; }
  function showBanner(text, sub) {
    S.banner = { text: text, sub: sub || '' };
    S.bannerT = 3;
  }
  function gradeFor(score) {
    if (score >= 4000) return 'S';
    if (score >= 2800) return 'A';
    if (score >= 1800) return 'B';
    return 'C';
  }
  function legScore() {
    return Math.round(S.distance * 2 + S.corn * 0.5 + S.combo * 120);
  }

  // ---- ONE shared HUD for every leg and every staged shot ----
  function drawHUD() {
    ctx.save();
    ctx.fillStyle = 'rgba(18,24,12,0.92)';
    ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = '#e8a13c';
    ctx.fillRect(0, 56, W, 3);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('SCORE ' + S.score, 18, 20);
    ctx.fillText('CORN ' + S.corn, 18, 42);
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = '#ffcf5e';
    ctx.fillText('COMBO x' + S.combo, 190, 20);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('LEG ' + (S.leg + 1) + '/7 ' + LEGS[S.leg].name.toUpperCase(), 190, 42);
    // progress bar
    ctx.fillStyle = '#33402a';
    ctx.fillRect(470, 16, 180, 12);
    ctx.fillStyle = '#7fc24a';
    ctx.fillRect(470, 16, 180 * clamp(S.progress, 0, 1), 12);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(Math.round(S.progress * 100) + '%', 656, 44);
    // hearts
    var hx = 700;
    for (var i = 0; i < 3; i++) {
      ctx.fillStyle = i < S.lives ? '#e23b2e' : '#5a3a32';
      ctx.beginPath();
      ctx.arc(hx + i * 30, 28, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < S.lives ? '#ff8a7a' : '#7a5a50';
      ctx.beginPath();
      ctx.arc(hx + i * 30 - 3, 25, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // HANK proximity bar (red) and GOBBLE bar (green)
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = '#ff9a8a';
    ctx.fillText('HANK', 810, 16);
    ctx.fillStyle = '#5a2020';
    ctx.fillRect(860, 8, 120, 12);
    ctx.fillStyle = '#e23b2e';
    ctx.fillRect(860, 8, 120 * clamp(S.hank / 100, 0, 1), 12);
    ctx.fillStyle = '#a8e88a';
    ctx.fillText('GOBBLE', 810, 42);
    ctx.fillStyle = '#203a1a';
    ctx.fillRect(860, 34, 120, 12);
    ctx.fillStyle = '#5da338';
    ctx.fillRect(860, 34, 120 * clamp(S.gobble / 100, 0, 1), 12);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('BURST x' + S.burst, 1000, 20);
    ctx.fillText('SOUND [' + (S.muted ? 'X' : 'M') + ']', 1000, 42);
    ctx.fillStyle = '#ffcf5e';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('DIST ' + Math.round(S.distance) + 'm', 1150, 20);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('SAVE [S]', 1150, 42);
    ctx.restore();
  }

  // ---- Scene painters (morning storybook farm) ----
  function paintFarm(ctx2, seed, withBarn) {
    A.morningSky(ctx2, W, H, seed);
    A.farmGround(ctx2, W, H, 300, seed);
    // distant hills + trees
    ctx2.fillStyle = '#5a9a3a';
    ctx2.beginPath();
    ctx2.moveTo(0, 300);
    ctx2.quadraticCurveTo(320, 240, 640, 292);
    ctx2.quadraticCurveTo(960, 250, 1280, 296);
    ctx2.lineTo(1280, 320);
    ctx2.lineTo(0, 320);
    ctx2.closePath();
    ctx2.fill();
    if (withBarn) A.redBarn(ctx2, 1010, 330, 0.85);
    A.farmhouse(ctx2, 210, 300, 0.8);
    A.appleTree(ctx2, 480, 330, 1.0, seed + 1);
    A.appleTree(ctx2, 1180, 340, 0.9, seed + 2);
    A.appleTree(ctx2, 60, 350, 0.8, seed + 3);
    A.fence(ctx2, 60, 420, 1160, seed + 4);
    A.hayBale(ctx2, 180, 560, 1.0);
    A.hayBale(ctx2, 1120, 580, 0.9);
    A.pumpkin(ctx2, 330, 620, 1.0, seed + 5);
    A.pumpkin(ctx2, 950, 640, 0.9, seed + 6);
    A.pumpkin(ctx2, 700, 660, 0.8, seed + 7);
  }

  function drawTitle() {
    paintFarm(ctx, 11, true);
    C.rooster(ctx, 640, 396, 1.0, S.phase);
    // chase line across the middle
    C.gobble(ctx, 480, 500, 1.15, S.phase, 1);
    C.chicken(ctx, 380, 520, 1.0, S.phase, 1, '#f3e8d0');
    C.chicken(ctx, 320, 540, 0.9, S.phase, 1, '#d8c8a8');
    C.biscuit(ctx, 600, 540, 1.0, S.phase, 1);
    C.hank(ctx, 250, 560, 1.15, S.phase, 1);
    C.marge(ctx, 190, 580, 0.9, S.phase);
    C.pig(ctx, 900, 560, 1.0, S.phase, 1);
    // big title banner top-centre
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,10,0.90)';
    ctx.beginPath();
    ctx.roundRect(140, 66, 1000, 96, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText("Gobble's Autumn Morning", 640, 104);
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillStyle = '#ffcf5e';
    ctx.fillText('Seven Fences, One Farmer, and a Turkey Who Outruns', 640, 136);
    ctx.fillText('Thanksgiving Before Breakfast', 640, 158);
    ctx.restore();
    // seven fences panel bottom-left
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,10,0.88)';
    ctx.beginPath();
    ctx.roundRect(24, 600, 300, 104, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('SEVEN FENCES', 40, 620);
    ctx.font = '14px Georgia, serif';
    ctx.fillText('1. Barnyard Breakout   2. Cornfield Maze', 40, 642);
    ctx.fillText('3. Pumpkin Patch Dash   4. The Old Barn', 40, 660);
    ctx.fillText('5. Orchard Sprint   6. Creek Crossing', 40, 678);
    ctx.fillText('7. Golden Gate', 40, 696);
    ctx.restore();
    A.pill(ctx, 24, 576, 'Not today, Hank!', 'bold 15px Georgia, serif', '#fff3cf', 'rgba(20,16,10,0.88)');
    // save slots + controls bottom-right
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,10,0.88)';
    ctx.beginPath();
    ctx.roundRect(956, 600, 300, 104, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('SAVE SLOTS', 972, 620);
    ctx.font = '14px Georgia, serif';
    for (var s = 1; s <= 3; s++) {
      var info = slotInfo(s);
      ctx.fillText('Slot ' + s + ' — ' + (info ? (info.legsDone.filter(Boolean).length + '/7 legs, ' + info.corn + ' corn') : 'empty'), 972, 620 + s * 18);
    }
    ctx.restore();
    A.pill(ctx, 900, 576, 'CONTROLS: Arrows / WASD, Space gobble, Shift burst', 'bold 13px Georgia, serif', '#fff3cf', 'rgba(20,16,10,0.88)');
    A.barCenter(ctx, 640, 668, 'PRESS ENTER TO RUN', 'bold 20px Georgia, serif', '#ffe9b0', 'rgba(20,16,10,0.92)');
  }

  function drawMap() {
    paintFarm(ctx, 21, true);
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,10,0.90)';
    ctx.beginPath();
    ctx.roundRect(300, 66, 680, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('ROUTE MAP — SEVEN FENCES TO FREEDOM', 640, 100);
    ctx.restore();
    // route line with 7 fence posts
    ctx.save();
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(120, 620);
    ctx.quadraticCurveTo(640, 380, 1160, 620);
    ctx.stroke();
    ctx.setLineDash([]);
    for (var i = 0; i < 7; i++) {
      var t = i / 6;
      var x = 120 + t * 1040;
      var y = 620 - Math.sin(t * Math.PI) * 240;
      ctx.fillStyle = S.legsDone[i] ? '#7fc24a' : (i === S.leg ? '#ffcf5e' : '#8a5a2e');
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x, y + 6);
      ctx.fillStyle = '#ffe9b0';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(LEGS[i].name, x, y + 44);
      if (i === S.leg) C.gobble(ctx, x, y - 44, 0.55, S.phase, 1);
    }
    ctx.restore();
    A.barCenter(ctx, 640, 668, 'ENTER: run leg ' + (S.leg + 1) + ' — ' + LEGS[S.leg].name + '    [B] shop    [S] save', 'bold 17px Georgia, serif');
    // cast quotes
    var q = CAST[S.leg % CAST.length];
    A.pill(ctx, 40, 140, q.name + ': ' + q.line, 'bold 15px Georgia, serif');
  }

  function drawShop() {
    A.morningSky(ctx, W, H, 31);
    A.farmGround(ctx, W, H, 250, 31);
    A.marketStall(ctx, 640, 330, 1.35, 32);
    A.bunting(ctx, 60, 120, 1160);
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,10,0.90)';
    ctx.beginPath();
    ctx.roundRect(300, 66, 680, 48, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('MORNING MARKET — REFIT & UPGRADES', 640, 98);
    ctx.restore();
    // one row of 8 upgrade cards
    for (var i = 0; i < 8; i++) {
      var u = UPGRADES[i];
      var x = 24 + i * 157;
      var owned = !!S.owned[u.id];
      ctx.save();
      ctx.fillStyle = owned ? 'rgba(60,90,40,0.95)' : 'rgba(20,16,10,0.92)';
      ctx.beginPath();
      ctx.roundRect(x, 380, 148, 128, 10);
      ctx.fill();
      ctx.strokeStyle = owned ? '#7fc24a' : '#e8a13c';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e8a13c';
      ctx.beginPath();
      ctx.arc(x + 74, 412, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#201410';
      ctx.font = 'bold 9px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(u.icon, x + 74, 415);
      ctx.fillStyle = '#ffe9b0';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText(u.name, x + 74, 452);
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = '#ffcf5e';
      ctx.fillText(u.desc, x + 74, 470);
      ctx.fillStyle = owned ? '#a8e88a' : '#ffe9b0';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(owned ? 'OWNED' : u.price + ' corn [' + (i + 1) + ']', x + 74, 494);
      ctx.restore();
    }
    // pick-1-of-3 refit cards
    var offer = S.refitOffer || [REFITS[0], REFITS[1], REFITS[2]];
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,10,0.92)';
    ctx.beginPath();
    ctx.roundRect(340, 516, 600, 120, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('PICK ONE REFIT CARD', 640, 540);
    ctx.restore();
    for (var j = 0; j < 3; j++) {
      var r = offer[j];
      var rx = 360 + j * 200;
      ctx.save();
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.roundRect(rx, 548, 180, 76, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(r.rarity + ' — ' + r.set, rx + 90, 568);
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(r.name, rx + 90, 590);
      ctx.font = '13px Georgia, serif';
      ctx.fillText(r.desc + ' — press ' + ['Q', 'W', 'E'][j], rx + 90, 610);
      ctx.restore();
    }
    A.bar(ctx, 24, 668, 'ROUTE: 1 Barnyard > 2 Cornfield > 3 Pumpkin > 4 Barn > 5 Orchard > 6 Creek > 7 Golden Gate', 'bold 15px Georgia, serif');
    A.pill(ctx, 980, 668, 'CORN: ' + S.corn, 'bold 15px Georgia, serif');
    A.pill(ctx, 1110, 668, 'SAVE [S] MAP [M]', 'bold 13px Georgia, serif');
    C.marge(ctx, 90, 360, 0.9, S.phase);
    A.pill(ctx, 150, 300, 'HONK! Knife!', 'bold 14px Georgia, serif');
    ctx.save();
    ctx.fillStyle = '#f3e8d0';
    ctx.beginPath();
    ctx.ellipse(1240, 340, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    A.pill(ctx, 1000, 300, 'Wing Boots first!', 'bold 14px Georgia, serif');
  }

  // ---- Play: high three-quarter farm, Gobble sprinting, Hank closing ----
  function drawPlay() {
    var leg = LEGS[S.leg];
    A.morningSky(ctx, W, H, 41 + S.leg);
    A.farmGround(ctx, W, H, 300, 41 + S.leg);
    // leg-specific backdrop
    if (S.leg === 2) { for (var p = 0; p < 7; p++) A.pumpkin(ctx, 90 + p * 180, 600 + (p % 2) * 40, 0.9, 50 + p); A.redBarn(ctx, 1050, 340, 0.8); }
    if (S.leg === 3) {
      // barn kitchen: warm oven left, table centre
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(0, 300, W, 420);
      A.speckle(ctx, 0, 300, W, 420, 55, 200, ['#a06a35', '#6b4210', '#c98a4a']);
      ctx.fillStyle = '#e86a10';
      ctx.beginPath();
      ctx.roundRect(40, 380, 120, 150, 8);
      ctx.fill();
      ctx.fillStyle = '#ffb13c';
      ctx.beginPath();
      ctx.roundRect(60, 400, 80, 110, 6);
      ctx.fill();
      ctx.fillStyle = '#5e2f16';
      ctx.fillRect(300, 560, 680, 26);
      ctx.fillRect(330, 586, 20, 80);
      ctx.fillRect(930, 586, 20, 80);
      C.knifeFlying(ctx, 700, 420, -0.4, 1.0);
      C.knifeFlying(ctx, 900, 380, 0.5, 0.9);
      C.knifeStuck(ctx, 1200, 420, 0.3, 1.0);
    }
    if (S.leg === 4) { for (var t = 0; t < 4; t++) A.appleTree(ctx, 120 + t * 300, 340, 1.0, 60 + t); }
    if (S.leg === 5) { ctx.fillStyle = '#5a9ad8'; ctx.beginPath(); ctx.ellipse(640, 640, 500, 60, 0, 0, Math.PI * 2); ctx.fill(); }
    if (S.leg === 0 || S.leg === 1 || S.leg === 6) { A.redBarn(ctx, 1080, 330, 0.8); A.farmhouse(ctx, 200, 300, 0.75); }
    A.fence(ctx, 60, 420, 1160, 70 + S.leg);
    A.hayBale(ctx, 150, 600, 0.9);
    A.hayBale(ctx, 1140, 620, 0.85);
    // fog / rain overlays for rushes
    if (S.fog > 0) { ctx.fillStyle = 'rgba(220,230,240,' + (0.25 * S.fog) + ')'; ctx.fillRect(0, 56, W, H - 56); }
    if (S.rain > 0) {
      ctx.strokeStyle = 'rgba(180,210,240,0.7)';
      ctx.lineWidth = 2;
      for (var ri = 0; ri < 40; ri++) {
        var rx = (ri * 97 + S.time * 300) % 1280;
        var ry = (ri * 173 + S.time * 500) % 660 + 56;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 16);
        ctx.stroke();
      }
    }
    // entities: puddles, corn, hazards
    for (var e = 0; e < S.entities.length; e++) {
      var en = S.entities[e];
      if (en.kind === 'puddle') C.gravyPuddle(ctx, en.x, en.y, 120, en.seed);
      else if (en.kind === 'corn') {
        ctx.fillStyle = '#f2c13c';
        ctx.beginPath();
        ctx.ellipse(en.x, en.y, 9, 6, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe08a';
        ctx.beginPath();
        ctx.ellipse(en.x - 2, en.y - 2, 4, 2, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (en.kind === 'oven') {
        ctx.fillStyle = '#e86a10';
        ctx.beginPath();
        ctx.roundRect(en.x - 30, en.y - 46, 60, 46, 6);
        ctx.fill();
        ctx.fillStyle = '#ffb13c';
        ctx.beginPath();
        ctx.roundRect(en.x - 20, en.y - 36, 40, 30, 4);
        ctx.fill();
      } else if (en.kind === 'knife') {
        C.knifeFlying(ctx, en.x, en.y, en.angle || -0.4, 0.9);
      } else if (en.kind === 'fence' || en.kind === 'bale' || en.kind === 'trap') {
        ctx.fillStyle = en.kind === 'trap' ? '#5e2f16' : '#8a5a2e';
        ctx.beginPath();
        ctx.roundRect(en.x - 22, en.y - 30, 44, 30, 4);
        ctx.fill();
        ctx.strokeStyle = '#e23b2e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(en.x - 22, en.y - 30);
        ctx.lineTo(en.x + 22, en.y);
        ctx.moveTo(en.x + 22, en.y - 30);
        ctx.lineTo(en.x - 22, en.y);
        ctx.stroke();
      } else if (en.kind === 'decoy') {
        C.gobble(ctx, en.x, en.y, 0.9, S.phase, 1);
      } else if (en.kind === 'feather') {
        ctx.fillStyle = 'rgba(200,140,70,0.9)';
        ctx.beginPath();
        ctx.ellipse(en.x, en.y, 8, 4, en.angle || 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // stampede animals crossing
    if (S.stampede > 0) {
      for (var st = 0; st < 5; st++) {
        var sx = ((st * 260 + S.time * 420) % 1500) - 100;
        if (st % 2) C.chicken(ctx, sx, 620 + (st % 3) * 30, 0.9, S.phase + st, 1, '#d8c8a8');
        else C.pig(ctx, sx, 640 + (st % 2) * 30, 0.9, S.phase + st, 1);
      }
    }
    // helpers mid-action
    C.waffles(ctx, 300, 660, 0.9, S.phase, 1);
    C.bramble(ctx, 1150, 470, 0.9, S.phase, -1);
    C.biscuit(ctx, 120, 560, 0.95, S.phase, 1);
    C.chicken(ctx, 80, 640, 0.9, S.phase, 1, '#f3e8d0');
    // Hank closing behind-left
    var hankX = 120 + (100 - S.hank) * 1.6;
    C.hank(ctx, hankX, legY(S.lane) + 30, 1.15, S.phase, 1);
    // Gobble centre, sliding or sprinting
    var gy = S.py + (S.jumping ? -Math.sin(S.jumpT * Math.PI) * 70 : 0);
    A.shadow(ctx, 420, S.py + 34, 44, 10);
    if (S.sliding > 0) {
      ctx.strokeStyle = 'rgba(255,240,190,0.7)';
      ctx.lineWidth = 3;
      for (var sl = 0; sl < 3; sl++) {
        ctx.beginPath();
        ctx.moveTo(380 - sl * 14, gy + 20 + sl * 6);
        ctx.lineTo(340 - sl * 14, gy + 20 + sl * 6);
        ctx.stroke();
      }
    }
    C.gobble(ctx, 420, gy, 1.25, S.phase, 1);
    // burst feathers
    if (S.burstFx > 0) {
      ctx.fillStyle = 'rgba(255,240,200,0.85)';
      ctx.beginPath();
      ctx.arc(420, gy - 10, 40 + (0.5 - S.burstFx) * 60, 0, Math.PI * 2);
      ctx.fill();
    }
    drawHUD();
    // banner + caller line
    if (S.banner && S.bannerT > 0) {
      A.barCenter(ctx, 640, 84, S.banner.text, 'bold 26px Georgia, serif', '#ffcf5e', 'rgba(20,16,10,0.92)');
      if (S.banner.sub) A.barCenter(ctx, 640, 132, S.banner.sub, 'bold 16px Georgia, serif', '#fff3cf', 'rgba(20,16,10,0.88)');
    }
    if (S.msg && S.msgT > 0) A.pill(ctx, 520, 180, S.msg, 'bold 16px Georgia, serif');
    if (S.rushActive) A.pill(ctx, 24, 84, S.rushActive + ' — world changed!', 'bold 15px Georgia, serif', '#ffcf5e');
  }

  function drawResults() {
    paintFarm(ctx, 81, true);
    var r = S.results;
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,10,0.92)';
    ctx.beginPath();
    ctx.roundRect(220, 70, 840, 580, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(r.escaped ? 'ESCAPED! THE WILD WOODS WELCOME YOU' : 'LEG ' + (r.leg + 1) + ' COMPLETE — ' + LEGS[r.leg].name.toUpperCase(), 640, 116);
    ctx.font = 'bold 60px Georgia, serif';
    ctx.fillStyle = '#ffcf5e';
    ctx.fillText('GRADE ' + r.grade, 640, 184);
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('Final score ' + r.score + '   •   Corn ' + S.corn + '   •   Rushes ' + S.rushesDone + '/6   •   Gravy slides ' + S.slides, 640, 220);
    // score-by-leg bar chart
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('SCORE BY LEG', 280, 252);
    var max = Math.max.apply(null, S.legScores.concat([100]));
    for (var i = 0; i < 7; i++) {
      var bx = 280 + i * 100;
      var bh = (S.legScores[i] / max) * 150;
      ctx.fillStyle = S.legsDone[i] ? '#7fc24a' : '#5a5a4a';
      ctx.fillRect(bx, 400 - bh, 70, bh);
      ctx.fillStyle = '#ffe9b0';
      ctx.font = '14px Georgia, serif';
      ctx.fillText('L' + (i + 1), bx + 18, 420);
      ctx.fillText(String(S.legScores[i]), bx + 4, 392 - bh);
    }
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('FEATS', 280, 470);
    ctx.font = '15px Georgia, serif';
    var feats = ['All 7 legs', 'No life lost', '5,000 corn', 'All 6 rushes', '10 gravy slides', 'Combo x5 held'];
    var got = [S.legsDone.every(Boolean), S.lives === 3, S.corn >= 5000, S.rushesDone >= 6, S.slides >= 10, S.combo >= 5];
    for (var f = 0; f < feats.length; f++) {
      ctx.fillStyle = got[f] ? '#a8e88a' : '#8a8a7a';
      ctx.fillText((got[f] ? '[x] ' : '[ ] ') + feats[f], 280 + (f % 3) * 260, 494 + Math.floor(f / 3) * 24);
    }
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(r.escaped ? 'PRESS ENTER TO PLAY AGAIN' : 'PRESS ENTER FOR THE NEXT LEG  •  [M] map  •  [B] shop', 640, 600);
    ctx.restore();
  }

  function drawGameOver() {
    paintFarm(ctx, 91, true);
    C.hank(ctx, 700, 560, 1.4, S.phase, 1);
    C.gobble(ctx, 520, 560, 1.1, S.phase, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,10,0.92)';
    ctx.beginPath();
    ctx.roundRect(280, 90, 720, 200, 12);
    ctx.fill();
    ctx.fillStyle = '#ff9a8a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('CAUGHT! ON THE MENU...', 640, 150);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('Hank got you on leg ' + (S.leg + 1) + ' — ' + LEGS[S.leg].name, 640, 196);
    ctx.fillText('Score ' + S.score + '  •  Corn ' + S.corn, 640, 232);
    ctx.fillStyle = '#ffcf5e';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('PRESS ENTER TO TRY AGAIN  •  [M] back to map', 640, 268);
    ctx.restore();
  }

  // ---- Staged shots (deterministic, ?shot=play|title|barn|shop) ----
  function stageShot(kind) {
    S.phase = 1.2;
    S.screen = kind === 'title' ? 'title' : kind === 'shop' ? 'shop' : 'play';
    if (kind === 'title') { drawTitle(); return; }
    if (kind === 'shop') {
      S.corn = 640;
      S.refitOffer = [REFITS[0], REFITS[1], REFITS[2]];
      drawShop();
      return;
    }
    if (kind === 'barn') {
      S.leg = 3;
      S.score = 2840; S.corn = 512; S.combo = 3; S.lives = 3; S.burst = 2;
      S.hank = 58; S.gobble = 82; S.progress = 0.55; S.distance = 495;
      S.py = 470; S.lane = 1; S.phase = 1.2;
      // barn kitchen in morning light, clear radius around Gobble
      A.morningSky(ctx, W, H, 71);
      ctx.fillStyle = '#f7ecd2';
      ctx.fillRect(0, 240, W, 480);
      // window left with morning sun shaft
      ctx.fillStyle = '#bfe6fb';
      ctx.beginPath();
      ctx.roundRect(60, 280, 200, 180, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,170,0.35)';
      ctx.beginPath();
      ctx.moveTo(90, 300);
      ctx.lineTo(260, 300);
      ctx.lineTo(560, 700);
      ctx.lineTo(260, 700);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a5a2e';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(160, 280);
      ctx.lineTo(160, 460);
      ctx.moveTo(60, 370);
      ctx.lineTo(260, 370);
      ctx.stroke();
      // oven glowing warm on the left
      ctx.fillStyle = '#5e2f16';
      ctx.beginPath();
      ctx.roundRect(300, 420, 170, 220, 8);
      ctx.fill();
      ctx.fillStyle = '#e86a10';
      ctx.beginPath();
      ctx.roundRect(320, 450, 130, 120, 6);
      ctx.fill();
      ctx.fillStyle = '#ffb13c';
      ctx.beginPath();
      ctx.roundRect(340, 470, 90, 80, 4);
      ctx.fill();
      // shelves with jars and pies
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(560, 300, 640, 12);
      ctx.fillRect(560, 380, 640, 12);
      var jarCols = ['#d43d28', '#e8a13c', '#7fc24a', '#3f8fd8'];
      for (var j = 0; j < 8; j++) {
        ctx.fillStyle = jarCols[j % 4];
        ctx.beginPath();
        ctx.roundRect(580 + j * 76, 262, 44, 38, 5);
        ctx.fill();
        ctx.fillStyle = '#e8b13c';
        ctx.beginPath();
        ctx.ellipse(600 + j * 76, 352, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // big table centre-bottom
      ctx.fillStyle = '#a06a35';
      ctx.fillRect(360, 560, 560, 26);
      ctx.fillRect(390, 586, 22, 90);
      ctx.fillRect(868, 586, 22, 90);
      A.pumpkin(ctx, 400, 545, 0.5, 72);
      A.pumpkin(ctx, 880, 545, 0.5, 73);
      ctx.fillStyle = '#e8d13c';
      for (var k = 0; k < 12; k++) ctx.fillRect(480 + k * 26, 548, 8, 5);
      // Gobble BIG centre of table, clear radius
      A.shadow(ctx, 640, 566, 50, 10);
      C.gobble(ctx, 640, 520, 1.5, 1.2, 1);
      // knives arc through clear air above the table, never crossing Gobble
      C.knifeFlying(ctx, 480, 440, -0.5, 1.0);
      C.knifeFlying(ctx, 820, 430, 0.6, 1.0);
      C.knifeStuck(ctx, 1180, 420, 0.4, 1.0);
      // cast mid-action
      C.marge(ctx, 240, 600, 1.0, 1.2);
      C.hank(ctx, 1060, 640, 1.2, 1.2, -1);
      C.biscuit(ctx, 760, 620, 0.9, 1.2, -1);
      C.chicken(ctx, 960, 640, 0.9, 1.2, -1, '#f3e8d0');
      C.chicken(ctx, 180, 660, 0.85, 1.2, 1, '#d8c8a8');
      A.hayBale(ctx, 60, 660, 0.8);
      A.hayBale(ctx, 1220, 670, 0.8);
      drawHUD();
      A.barCenter(ctx, 640, 84, 'THE OLD BARN — LEG 4', 'bold 26px Georgia, serif', '#ffcf5e');
      A.pill(ctx, 560, 132, 'FEED-TIME RUSH', 'bold 15px Georgia, serif', '#ffcf5e');
      A.pill(ctx, 60, 132, "The oven's hot!", 'bold 15px Georgia, serif');
      A.pill(ctx, 320, 400, 'OVEN: HOT', 'bold 15px Georgia, serif', '#fff3cf', 'rgba(140,30,10,0.9)');
      A.pill(ctx, 980, 300, 'COME BACK!', 'bold 15px Georgia, serif');
      A.pill(ctx, 980, 660, 'HONK! THE BARN!', 'bold 15px Georgia, serif');
      return;
    }
    // play: leg 3 pumpkin patch dash, mid gravy slide
    S.leg = 2;
    S.score = 3120; S.corn = 640; S.combo = 2; S.lives = 3; S.burst = 2;
    S.hank = 64; S.gobble = 86; S.progress = 0.62; S.distance = 558;
    S.py = 520; S.lane = 1; S.phase = 1.2; S.sliding = 1;
    A.morningSky(ctx, W, H, 41);
    A.farmGround(ctx, W, H, 300, 41);
    ctx.fillStyle = '#5a9a3a';
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.quadraticCurveTo(320, 240, 640, 292);
    ctx.quadraticCurveTo(960, 250, 1280, 296);
    ctx.lineTo(1280, 320);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();
    A.redBarn(ctx, 1010, 330, 0.85);
    A.appleTree(ctx, 480, 330, 1.0, 42);
    A.appleTree(ctx, 60, 350, 0.8, 43);
    A.marketStall(ctx, 1200, 420, 0.7, 44);
    A.fence(ctx, 60, 420, 1160, 45);
    A.hayBale(ctx, 180, 560, 1.0);
    A.hayBale(ctx, 1120, 580, 0.9);
    for (var pp = 0; pp < 8; pp++) A.pumpkin(ctx, 90 + pp * 160, 610 + (pp % 2) * 36, 0.95, 50 + pp);
    // gravy puddle under Gobble + slide lines + spray
    C.gravyPuddle(ctx, 640, 560, 260, 55);
    ctx.strokeStyle = 'rgba(255,240,190,0.7)';
    ctx.lineWidth = 3;
    for (var s2 = 0; s2 < 3; s2++) {
      ctx.beginPath();
      ctx.moveTo(560 - s2 * 16, 540 + s2 * 8);
      ctx.lineTo(500 - s2 * 16, 540 + s2 * 8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(139,90,30,0.9)';
    for (var sp = 0; sp < 8; sp++) {
      ctx.beginPath();
      ctx.arc(560 + sp * 12, 520 - sp * 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gobble centre, mid-slide
    A.shadow(ctx, 640, 570, 46, 10);
    C.gobble(ctx, 640, 520, 1.3, 1.2, 1);
    // Hank behind-left mid-lunge, knife mid-flight
    C.hank(ctx, 300, 560, 1.2, 1.2, 1);
    C.knifeFlying(ctx, 480, 460, -0.4, 1.0);
    C.biscuit(ctx, 960, 480, 1.1, 1.2, -1);
    C.waffles(ctx, 860, 640, 0.9, 1.2, 1);
    C.bramble(ctx, 1080, 470, 0.9, 1.2, -1);
    C.chicken(ctx, 120, 620, 0.9, 1.2, 1, '#f3e8d0');
    C.chicken(ctx, 1180, 620, 0.85, 1.2, -1, '#d8c8a8');
    A.pumpkin(ctx, 760, 660, 0.7, 56);
    drawHUD();
    A.barCenter(ctx, 640, 84, 'THE GREAT GRAVY FLOOD', 'bold 26px Georgia, serif', '#ffcf5e');
    A.pill(ctx, 560, 132, 'GRAVY SLIDE!', 'bold 16px Georgia, serif', '#ffcf5e');
    A.pill(ctx, 40, 132, 'DECOY', 'bold 15px Georgia, serif');
    A.pill(ctx, 1120, 132, 'HANK: CLOSE!', 'bold 15px Georgia, serif', '#ff9a8a');
  }

  // ---- Update: run, jump, slide, spawn, collide, rush ----
  function spawnEntity() {
    var roll = Math.random();
    var lane = Math.floor(Math.random() * 3);
    var y = legY(lane);
    if (roll < 0.22) S.entities.push({ kind: 'puddle', x: 1400, y: y + 30, seed: Math.floor(Math.random() * 900) });
    else if (roll < 0.55) S.entities.push({ kind: 'corn', x: 1400, y: y - 10 });
    else if (roll < 0.68) S.entities.push({ kind: 'knife', x: 1400, y: y - 40, angle: -0.4 });
    else if (roll < 0.82) S.entities.push({ kind: S.leg === 3 ? 'oven' : 'fence', x: 1400, y: y + 10 });
    else S.entities.push({ kind: 'bale', x: 1400, y: y + 10 });
  }

  function triggerRush() {
    var leg = LEGS[S.leg];
    S.rushActive = leg.rush;
    S.rushT = 12;
    S.rushesDone++;
    showBanner(leg.rush, leg.caller);
    sfx('win');
    if (leg.rush === 'THE GREAT GRAVY FLOOD') {
      S.flood = 1;
      for (var i = 0; i < 3; i++) S.entities.push({ kind: 'puddle', x: 700 + i * 300, y: legY(i % 3) + 30, seed: 100 + i });
    } else if (leg.rush === 'THE HARVEST MOON STAMPEDE') { S.stampede = 1; }
    else if (leg.rush === 'RAIN SHOWER') { S.rain = 1; }
    else if (leg.rush === 'FOGGY DAWN') { S.fog = 1; }
    else if (leg.rush === 'HARVEST FESTIVAL') {
      for (var c = 0; c < 6; c++) S.entities.push({ kind: 'corn', x: 800 + c * 90, y: legY(c % 3) - 10 });
    }
  }

  function hitPlayer(kind) {
    if (S.owned.legs && S.owned.legsUsed !== true) { S.owned.legsUsed = true; S.msg = 'Sturdy Legs saved you!'; S.msgT = 2; return; }
    S.lives--;
    S.combo = 1;
    S.hank = clamp(S.hank + 18, 0, 100);
    sfx('hit');
    S.msg = kind === 'oven' ? 'Oven burn!' : kind === 'knife' ? 'Knife graze!' : 'Tripped!';
    S.msgT = 1.5;
    if (S.lives <= 0) {
      S.screen = 'gameover';
      sfx('lose');
    }
  }

  function update(dt) {
    S.time += dt;
    S.phase += dt * 6;
    if (S.bannerT > 0) S.bannerT -= dt;
    if (S.msgT > 0) S.msgT -= dt;
    if (S.burstFx > 0) S.burstFx -= dt;
    if (S.screen !== 'play') return;
    var speed = 260 + (S.owned.boots ? 40 : 0) + (S.sliding > 0 ? 160 : 0);
    S.distance += speed * dt / 10;
    S.progress = clamp(S.distance / LEG_LEN, 0, 1);
    S.score += Math.round(speed * dt * 0.1 * S.combo);
    // Hank closes in slowly, gobble meter recovers
    S.hank = clamp(S.hank + dt * (S.owned.steps ? 0.4 : 0.9) - (S.stunT > 0 ? 3 * dt : 0), 0, 100);
    if (S.stunT > 0) S.stunT -= dt;
    S.gobble = clamp(S.gobble + dt * 2, 0, 100);
    if (S.hank >= 100) { S.screen = 'gameover'; sfx('lose'); return; }
    // rush at halfway
    if (S.progress >= 0.5 && !S.rushActive) triggerRush();
    if (S.rushT > 0) { S.rushT -= dt; if (S.rushT <= 0) { S.rushActive = null; S.stampede = 0; S.rain = 0; S.fog = 0; S.flood = 0; } }
    // slide timer
    if (S.sliding > 0) { S.sliding -= dt; if (S.sliding <= 0) S.slideLock = 0; }
    // spawn
    S.spawnT -= dt;
    if (S.spawnT <= 0) { spawnEntity(); S.spawnT = 0.7 + Math.random() * 0.6; }
    // move entities left
    var move = speed * dt;
    for (var i = S.entities.length - 1; i >= 0; i--) {
      var en = S.entities[i];
      en.x -= move;
      if (en.x < -80) { S.entities.splice(i, 1); continue; }
      var dx = Math.abs(en.x - 420);
      var dy = Math.abs((en.y - 20) - S.py);
      if (dx < 46 && dy < 60) {
        if (en.kind === 'corn') {
          S.corn += 5 * S.combo;
          S.score += 10 * S.combo;
          S.combo = clamp(S.combo + 1, 1, 5);
          sfx('corn');
          S.entities.splice(i, 1);
        } else if (en.kind === 'puddle') {
          if (S.sliding <= 0) {
            S.sliding = 1.1;
            S.slideLock = 1;
            S.slides++;
            sfx('slide');
            S.msg = 'GRAVY SLIDE!';
            S.msgT = 1.2;
          }
        } else if (en.kind === 'oven' || en.kind === 'knife' || en.kind === 'fence' || en.kind === 'bale' || en.kind === 'trap') {
          if (S.jumping && en.kind !== 'oven' && en.kind !== 'knife') { S.entities.splice(i, 1); S.score += 25; continue; }
          hitPlayer(en.kind);
          S.entities.splice(i, 1);
          if (S.screen !== 'play') return;
        }
      }
    }
    // jump physics
    if (S.jumping) {
      S.jumpT += dt * 1.6;
      if (S.jumpT >= 1) { S.jumping = false; S.jumpT = 0; }
    }
    // leg complete
    if (S.progress >= 1) finishLeg(false);
  }

  function finishLeg(escaped) {
    var sc = legScore();
    S.legScores[S.leg] = sc;
    S.score += sc;
    S.legsDone[S.leg] = true;
    S.grade = gradeFor(sc + S.score / 10);
    S.results = { leg: S.leg, score: S.score, grade: S.grade, escaped: escaped };
    S.screen = 'results';
    sfx('win');
    // offer a fresh refit trio for the shop
    S.refitOffer = [REFITS[(S.leg) % REFITS.length], REFITS[(S.leg + 1) % REFITS.length], REFITS[(S.leg + 2) % REFITS.length]];
  }

  function startLeg(n) {
    S.leg = n;
    S.distance = 0;
    S.progress = 0;
    S.entities = [];
    S.rushActive = null;
    S.rushT = 0;
    S.stampede = 0; S.rain = 0; S.fog = 0; S.flood = 0;
    S.lane = 1;
    S.py = legY(1);
    S.sliding = 0;
    S.hank = 55;
    S.gobble = 88;
    S.screen = 'play';
    showBanner('LEG ' + (n + 1) + ' — ' + LEGS[n].name.toUpperCase(), LEGS[n].place + ' • ' + LEGS[n].caller);
    startTheme();
  }

  function doBurst() {
    if (S.burst <= 0 || S.screen !== 'play') return;
    S.burst--;
    S.burstFx = 0.5;
    S.hank = clamp(S.hank - 30, 0, 100);
    S.entities.push({ kind: 'decoy', x: 560, y: S.py });
    for (var i = 0; i < 8; i++) S.entities.push({ kind: 'feather', x: 420 + Math.random() * 80 - 40, y: S.py - 20 + Math.random() * 40, angle: Math.random() * 3 });
    sfx('burst');
    S.msg = 'FEATHER BURST!';
    S.msgT = 1.2;
  }

  function doGobble() {
    if (S.screen !== 'play') return;
    var stun = S.owned.horn ? 3 : 2;
    S.stunT = stun;
    S.hank = clamp(S.hank - 15, 0, 100);
    S.gobble = clamp(S.gobble - 30, 0, 100);
    sfx('gobble');
    sfx('stun');
    S.msg = 'GOBBLE STUN!';
    S.msgT = 1;
  }

  function buyUpgrade(i) {
    var u = UPGRADES[i];
    if (!u || S.owned[u.id]) return false;
    if (S.corn < u.price) { S.msg = 'Not enough corn!'; S.msgT = 1.5; return false; }
    S.corn -= u.price;
    S.owned[u.id] = true;
    if (u.id === 'clover') S.lives = clamp(S.lives + 1, 0, 3);
    if (u.id === 'pouch') S.burst++;
    sfx('buy');
    return true;
  }

  function pickRefit(i) {
    var offer = S.refitOffer || [REFITS[0], REFITS[1], REFITS[2]];
    var r = offer[i];
    if (!r) return false;
    S.refits.push(r.id);
    S.refitOffer = null;
    sfx('buy');
    S.msg = 'Refit: ' + r.name + ' (' + r.set + ')';
    S.msgT = 2;
    return true;
  }

  // ---- Input ----
  function onKey(e) {
    var k = e.key;
    // On shop / results / game-over screens, M means MAP first (mute lives on title/play/map).
    if ((S.screen === 'shop' || S.screen === 'results' || S.screen === 'gameover') && (k === 'm' || k === 'M')) { S.screen = 'map'; return; }
    if (k === 'm' || k === 'M') { S.muted = !S.muted; return; }
    if (k === 's' || k === 'S') { if (S.screen !== 'play') saveGame(S.saveSlot); return; }
    if (S.screen === 'title' && (k === 'Enter' || k === ' ')) { S.screen = 'map'; startTheme(); return; }
    if (S.screen === 'map') {
      if (k === 'Enter') { startLeg(S.leg); return; }
      if (k === 'b' || k === 'B') { S.screen = 'shop'; return; }
      if (k === 'ArrowRight') { S.leg = clamp(S.leg + 1, 0, 6); return; }
      if (k === 'ArrowLeft') { S.leg = clamp(S.leg - 1, 0, 6); return; }
    }
    if (S.screen === 'shop') {
      if (k >= '1' && k <= '8') { buyUpgrade(parseInt(k, 10) - 1); return; }
      if (k === 'm' || k === 'M') { S.screen = 'map'; return; }
      if (k === 'Enter') { S.screen = 'map'; return; }
    }
    if (S.screen === 'results') {
      if (k === 'Enter') {
        if (S.results && S.results.escaped) { resetRun(); S.screen = 'title'; return; }
        if (S.leg < 6) { S.screen = 'shop'; S.refitOffer = S.refitOffer || [REFITS[0], REFITS[1], REFITS[2]]; }
        else { S.screen = 'map'; }
        return;
      }
      if (k === 'm' || k === 'M') { S.screen = 'map'; return; }
      if (k === 'b' || k === 'B') { S.screen = 'shop'; return; }
    }
    if (S.screen === 'gameover') {
      if (k === 'Enter') { S.lives = 3; startLeg(S.leg); return; }
      if (k === 'm' || k === 'M') { S.screen = 'map'; return; }
    }
    if (S.screen === 'play') {
      if (k === 'ArrowUp' || k === 'w' || k === 'W') {
        if (!S.jumping) { S.jumping = true; S.jumpT = 0; }
        return;
      }
      if (k === 'ArrowDown' || k === 's' || k === 'S') { if (!S.jumping) { S.lane = clamp(S.lane + 1, 0, 2); S.py = legY(S.lane); } return; }
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { if (!S.jumping) { S.lane = clamp(S.lane - 1, 0, 2); S.py = legY(S.lane); } return; }
      if (k === ' ' || k === 'Spacebar') { doGobble(); return; }
      if (k === 'Shift') { doBurst(); return; }
      if (k === 'Escape') { S.screen = 'map'; return; }
    }
    // refit pick keys work on shop screen via 1-3 handled above for upgrades; use q/w/e for refits
    if (S.screen === 'shop' && (k === 'q' || k === 'w' || k === 'e')) {
      pickRefit(k === 'q' ? 0 : k === 'w' ? 1 : 2);
    }
  }
  document.addEventListener('keydown', onKey);
  cv.addEventListener('click', function (ev) {
    var r = cv.getBoundingClientRect();
    var x = (ev.clientX - r.left) * (W / r.width);
    var y = (ev.clientY - r.top) * (H / r.height);
    if (S.screen === 'title') { S.screen = 'map'; startTheme(); return; }
    if (S.screen === 'map') { startLeg(S.leg); return; }
    if (S.screen === 'shop') {
      for (var i = 0; i < 8; i++) {
        var cx = 24 + i * 157;
        if (x >= cx && x <= cx + 148 && y >= 380 && y <= 508) { buyUpgrade(i); return; }
      }
      for (var j = 0; j < 3; j++) {
        var rx = 360 + j * 200;
        if (x >= rx && x <= rx + 180 && y >= 548 && y <= 624) { pickRefit(j); return; }
      }
      return;
    }
    if (S.screen === 'play') {
      if (y < 200) doBurst();
      else if (!S.jumping) { S.jumping = true; S.jumpT = 0; }
      return;
    }
    if (S.screen === 'results' || S.screen === 'gameover') {
      if (S.screen === 'results') {
        if (S.results && S.results.escaped) { resetRun(); S.screen = 'title'; }
        else S.screen = 'shop';
      } else { S.lives = 3; startLeg(S.leg); }
    }
  });

  function resetRun() {
    S.score = 0; S.corn = 640; S.lives = 3; S.combo = 1; S.burst = 2;
    S.legScores = [0, 0, 0, 0, 0, 0, 0];
    S.legsDone = [false, false, false, false, false, false, false];
    S.rushesDone = 0; S.slides = 0; S.leg = 0;
  }

  // ---- Render dispatch + loop with rAF watchdog ----
  function render() {
    ctx.clearRect(0, 0, W, H);
    if (S.screen === 'title') drawTitle();
    else if (S.screen === 'map') drawMap();
    else if (S.screen === 'shop') drawShop();
    else if (S.screen === 'play') drawPlay();
    else if (S.screen === 'results') drawResults();
    else if (S.screen === 'gameover') drawGameOver();
  }

  var lastRaf = 0;
  var lastFrame = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    lastRaf = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  // watchdog: headless Chrome rAF can stall on long runs — tick manually if quiet.
  // Never tick in staged-shot mode: the staged scene is drawn once and must stay put.
  var STAGED = false;
  setInterval(function () {
    var now = performance.now();
    if (!STAGED && now - lastRaf > 400 && S.screen === 'play') {
      var dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;
      update(dt);
      render();
    }
  }, 250);

  // ---- Playtest / driver API ----
  window.GOBBLE = {
    state: S,
    legs: LEGS,
    upgrades: UPGRADES,
    refits: REFITS,
    rushes: RUSH_NAMES,
    startLeg: startLeg,
    buyUpgrade: buyUpgrade,
    pickRefit: pickRefit,
    saveGame: saveGame,
    loadGame: loadGame,
    slotInfo: slotInfo,
    doBurst: doBurst,
    doGobble: doGobble,
    finishLeg: finishLeg,
    hitPlayer: hitPlayer,
    triggerRush: triggerRush,
    resetRun: resetRun,
    go: function (screen) { S.screen = screen; render(); },
    setCorn: function (v) { S.corn = v; },
    key: function (k) { onKey({ key: k }); }
  };

  // ---- Init: staged shot or live title ----
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot === 'play' || shot === 'title' || shot === 'barn' || shot === 'shop') {
    STAGED = true;
    stageShot(shot);
  } else {
    S.py = legY(1);
    startTheme();
    requestAnimationFrame(frame);
  }
})();
