// Gobble Past Moonrise — bootstrap, game loop, input, screen routing.
// Owns the G object every screen and the play loop share.
import { W, H, GROUND_Y, LEGS, UPGRADES, REFITS, FEATS } from './config.js';
import { freshRun, freshPlay, loadSaves, storeSaves, saveSnapshot, restoreSnapshot, gradeFor, overallGrade, checkFeat, upgradeById } from './state.js';
import { AudioBus } from './audio.js';
import { updateWorld, doJump, doSlide, doGobble, doBurst, spawnAhead, spawnPuddle, spawnCornArc } from './world.js';
import { drawPlay, drawHUD } from './play.js';
import { drawTitle, drawMap, drawShop, drawLegResult, drawReport, drawCaught, button } from './screens.js';
import { mulberry32, pick } from './rng.js';

export const G = {
  screen: 'title',
  run: freshRun(),
  play: null,
  saves: loadSaves(),
  shopRefits: [],
  lastLegResult: null,
  time: 0,
  buttons: [],
  errors: [],
  paused: false,
  shotMode: null,
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

window.addEventListener('error', (e) => {
  G.errors.push(String(e.message || e.error));
});

function chooseRefits() {
  const rng = mulberry32((Date.now() % 100000) + G.run.legIndex * 31);
  const pool = REFITS.slice();
  const out = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return out;
}

export function startLeg(n) {
  G.run.legIndex = n;
  G.play = freshPlay(n, G.run);
  if (n === 1) G.run.helpersUsed.bramble = true; // Bramble headbutts the cornfield fence open
  if (n === 5) G.run.helpersUsed.waffles = true; // Waffles ferries Gobble across the creek
  if (G.run.upgrades.includes('flask')) spawnPuddle(G.play, 700, 150);
  if (G.run.upgrades.includes('scarf') && G.run.hearts < 3) G.run.hearts = 3;
  G.screen = 'play';
  AudioBus.ensure();
  AudioBus.startMusic();
}

function finishLeg() {
  const p = G.play;
  const run = G.run;
  const legScore = p.legScore;
  const grade = gradeFor(legScore, p.legHits, p.legIndex);
  const featsEarned = [];
  const earn = (id) => {
    if (checkFeat(run, id)) featsEarned.push(FEATS.find((f) => f.id === id));
  };
  if (p.legIndex === 0 && p.legHits === 0) earn('firstflight');
  if (p.legCorn >= 100) earn('cornking');
  if (p.legIndex === 5 && run.ghostClean) earn('ghost');
  if (p.legGoldenTotal > 0 && p.legGoldenGot >= p.legGoldenTotal) earn('fulltable');
  if (p.legIndex === 6 && p.legHits === 0) earn('nightowl');
  run.legResults[p.legIndex] = {
    legIndex: p.legIndex, grade, score: legScore, corn: p.legCorn,
    hits: p.legHits, bestCombo: run.bestCombo, featsEarned,
  };
  // a clean leg rescues two poults, a rough one still brings one home —
  // the victory screen's POULTS SAVED card counts these
  run.poultsSaved += p.legHits === 0 ? 2 : 1;
  run.goldenCornTotal += p.legGoldenTotal;
  run.goldenCornGot += p.legGoldenGot;
  G.lastLegResult = run.legResults[p.legIndex];
  AudioBus.win();
  if (p.legIndex === 6) {
    // final feats
    if (!run.pardonUsed) checkFeat(run, 'pardonsaved');
    if (run.burstsUsed >= 10) checkFeat(run, 'featherstorm');
    if (run.slideMeters >= 500) checkFeat(run, 'gravyking');
    if (run.stunsUsed >= 8) checkFeat(run, 'stunmaster');
    const h = run.helpersUsed;
    if (h.waffles && h.bramble && h.daffodil) checkFeat(run, 'flockfriend');
    if (run.upgradesBought >= 6) checkFeat(run, 'shopsmart');
    if (overallGrade(run) === 'S') checkFeat(run, 'golden');
    G.screen = 'report';
  } else {
    G.screen = 'legResult';
  }
}

function goShop() {
  G.shopRefits = chooseRefits();
  G.screen = 'shop';
}

function buyUpgrade(id) {
  const run = G.run;
  const u = upgradeById(id);
  if (!u || run.upgrades.includes(id)) return false;
  if (run.corn < u.cost) return false;
  run.corn -= u.cost;
  run.upgrades.push(id);
  run.upgradesBought += 1;
  AudioBus.coin(false);
  return true;
}

function pickRefit(id) {
  const r = REFITS.find((x) => x.id === id);
  if (!r) return false;
  G.run.refits.push(r);
  startLeg(G.run.legIndex + 1);
  return true;
}

function saveToSlot(i) {
  G.saves[i] = saveSnapshot(G.run);
  storeSaves(G.saves);
  return true;
}

function loadSlot(i) {
  const s = G.saves[i];
  if (!s) return false;
  G.run = restoreSnapshot(s);
  G.screen = 'map';
  return true;
}

function handleButton(id) {
  if (id === 'slot0' || id === 'slot1' || id === 'slot2') {
    const i = Number(id.slice(4));
    if (G.saves[i]) loadSlot(i);
    else startLeg(0);
    return;
  }
  if (id === 'map') { G.screen = 'map'; return; }
  if (id === 'title') { G.screen = 'title'; return; }
  if (id === 'start') { startLeg(0); return; }
  if (id === 'runleg') { startLeg(G.run.legIndex + 1); return; }
  if (id === 'shop') { goShop(); return; }
  if (id === 'report') { G.screen = 'report'; return; }
  if (id === 'again') { G.run = freshRun(); startLeg(0); return; }
  if (id === 'retry') { G.run.hearts = 3; startLeg(G.run.legIndex); return; }
  if (id === 'restart') { G.run = freshRun(); startLeg(0); return; }
  if (id === 'save') { saveToSlot(0); return; }
  if (id.startsWith('buy:')) { buyUpgrade(id.slice(4)); return; }
  if (id.startsWith('refit:')) { pickRefit(id.slice(6)); return; }
  if (id.startsWith('leg')) {
    const n = Number(id.slice(3));
    if (n <= G.run.legIndex) startLeg(n);
    return;
  }
}

// The screens build their buttons with ids; map them to actions.
function wireButtons() {
  // title
  if (G.screen === 'title') {
    // buttons list built in drawTitle: slot0..2, then start + map
  }
}

function clickAt(x, y) {
  for (const b of G.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      const id = b.id;
      if (id === 'start') { startLeg(0); return true; }
      if (id === 'map') { G.screen = 'map'; return true; }
      if (id === 'title') { G.screen = 'title'; return true; }
      handleButton(id);
      return true;
    }
  }
  return false;
}

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (W / r.width);
  const y = (e.clientY - r.top) * (H / r.height);
  // sound toggle in the HUD (pill: x W-92..W-16, y 10..46)
  if (G.screen === 'play' && x > W - 92 && x < W - 16 && y > 10 && y < 46) {
    AudioBus.toggleMute();
    return;
  }
  clickAt(x, y);
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key;
  if (k === 'm' || k === 'M') { AudioBus.toggleMute(); return; }
  if (G.screen === 'play' && G.play) {
    if (k === ' ' || k === 'ArrowUp') { e.preventDefault(); doJump(G.play, G.run); }
    else if (k === 'ArrowDown') { doSlide(G.play); }
    else if (k === 'g' || k === 'G') { doGobble(G.play, G.run); }
    else if (k === 'f' || k === 'F') { doBurst(G.play, G.run); }
    else if (k === 'p' || k === 'P') { G.paused = !G.paused; }
  } else if (G.screen === 'title' && (k === 'Enter' || k === ' ')) {
    startLeg(0);
  } else if (G.screen === 'report' && (k === 'Enter' || k === ' ')) {
    G.run = freshRun();
    startLeg(0);
  } else if (G.screen === 'map' && k === 'Escape') {
    G.screen = 'title';
  }
});

let last = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  G.time += dt;
  G.buttons = [];
  ctx.clearRect(0, 0, W, H);
  if (G.screen === 'title') drawTitle(ctx, G);
  else if (G.screen === 'map') drawMap(ctx, G);
  else if (G.screen === 'shop') drawShop(ctx, G);
  else if (G.screen === 'legResult') drawLegResult(ctx, G);
  else if (G.screen === 'report') drawReport(ctx, G);
  else if (G.screen === 'caught') drawCaught(ctx, G);
  else if (G.screen === 'play' && G.play) {
    if (!G.paused) updateWorld(G.play, G.run, dt);
    drawPlay(ctx, G, dt);
    if (G.paused) {
      ctx.fillStyle = 'rgba(10,6,2,0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffe9b0';
      ctx.font = 'bold 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAUSED', W / 2, H / 2 - 20);
      ctx.font = '17px Georgia, serif';
      ctx.fillText('Press P to keep running — Hank waits for no turkey.', W / 2, H / 2 + 24);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
    if (G.play.finished) {
      if (G.play.caught) { G.screen = 'caught'; }
      else finishLeg();
    }
  }
  wireButtons();
}

// ---- debug + playtest API (also used by the shot stager) -------------------
window.__game = {
  G,
  startLeg,
  buyUpgrade,
  pickRefit,
  saveToSlot,
  loadSlot,
  goShop,
  finishLeg,
  state() {
    const p = G.play;
    return {
      screen: G.screen,
      legIndex: G.run.legIndex,
      corn: G.run.corn,
      score: G.run.score,
      hearts: G.run.hearts,
      upgrades: G.run.upgrades.slice(),
      feats: Object.keys(G.run.feats),
      pardonUsed: G.run.pardonUsed,
      play: p ? {
        dist: Math.round(p.dist), hankGap: Math.round(p.hankGap),
        comboTier: p.comboTier, comboStreak: p.comboStreak,
        goldTimer: Math.round(p.goldTimer * 10) / 10,
        burstCharges: p.burstCharges, stunCharges: p.stunCharges,
        rush: p.rush ? p.rush.name : null,
        scoutFlag: p.scoutFlag || null,
        legCorn: p.legCorn, legHits: p.legHits,
        finished: p.finished, caught: p.caught,
        hazards: p.hazards.length, corns: p.corns.length, puddles: p.puddles.length,
        headStart: Math.round(p.headStart * 10) / 10,
        pardonCine: Math.round(p.pardonCine * 10) / 10,
      } : null,
      errors: G.errors.slice(),
    };
  },
  // spawn a real hazard right in the player's lane (collision does the rest)
  spawnHazardAtPlayer(kind) {
    const p = G.play;
    if (!p) return false;
    const hz = spawnAhead(p, kind || 'knife', p.player.x + 30);
    if (kind === 'knife') { hz.y = GROUND_Y - 60; hz.vx = 0; }
    if (kind === 'apple') { hz.y = GROUND_Y - 60; hz.vy = 0; }
    return true;
  },
  // spawn a real gravy puddle in the player's lane, ahead of the player
  // (close enough that a slide started now reaches it while sliding)
  spawnPuddleAhead() {
    const p = G.play;
    if (!p) return false;
    return !!spawnPuddle(p, p.player.x + 320, 160);
  },
  addCorn(n) {
    const p = G.play;
    if (!p) return false;
    spawnCornArc(p, p.player.x + 60, false);
    return true;
  },
  slide() { return G.play ? doSlide(G.play) : false; },
  jump() { return G.play ? doJump(G.play, G.run) : false; },
  gobble() { return G.play ? doGobble(G.play, G.run) : false; },
  burst() { return G.play ? doBurst(G.play, G.run) : false; },
  setHearts(n) { G.run.hearts = n; return true; },
  setCombo(streak) {
    const p = G.play;
    if (!p) return false;
    p.comboStreak = streak;
    p.comboTier = streak >= 20 ? 5 : streak >= 15 ? 4 : streak >= 10 ? 3 : streak >= 5 ? 2 : 1;
    if (p.comboTier >= 5) p.goldTimer = p.goldTimerMax;
    return true;
  },
  setCorn(n) { G.run.corn = n; return true; },
  warpTo(dist) { if (G.play) { G.play.dist = dist; return true; } return false; },
  triggerRush(name) {
    const p = G.play;
    if (!p) return false;
    const r = p.leg.rushes.find((x) => x.name === name);
    if (!r) return false;
    p.rushDone[r.name] = true;
    p.rush = r;
    p.rushBannerT = 3.2;
    p.callout = { who: r.caller, text: r.line };
    p.calloutT = 3.2;
    if (name === 'THE GOLDEN GATE STAMPEDE') {
      p.cornRainT = 6; p.shake = 6;
      for (let i = 0; i < 7; i++) p.flock.push({ x: 120 + i * 130, y: 620, phase: i * 0.7 });
    }
    return true;
  },
  clickButton(id) {
    const b = G.buttons.find((x) => x.id === id);
    if (!b) return false;
    handleButton(id);
    return true;
  },
  clickAt,
  muted() { return AudioBus.muted; },
};

// Boot: title screen, or a staged shot (?shot=play|title|barn|shop|sanctuary|victory).
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  import('./shots.js').then((m) => {
    m.stageShot(shot, G, ctx);
    window.__shotReady = true;
  }).catch((e) => {
    G.errors.push('shot stage failed: ' + e.message);
    window.__shotReady = true;
  });
} else {
  requestAnimationFrame(loop);
}
