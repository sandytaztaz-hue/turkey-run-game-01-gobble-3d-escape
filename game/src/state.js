// Game state: the run, the player, the save slots and the feats ledger.
// Everything the screens and the play loop share lives here.
import { LEGS, UPGRADES, FEATS, SAVE_KEY, HANK_START_GAP } from './config.js';
import { mulberry32 } from './rng.js';

export function freshRun() {
  return {
    legIndex: 0,
    corn: 0,
    score: 0,
    hearts: 3,
    upgrades: [],
    refits: [],
    feats: {},
    legResults: [],
    pardonUsed: false,
    burstsUsed: 0,
    stunsUsed: 0,
    slideMeters: 0,
    helpersUsed: {},
    upgradesBought: 0,
    startTime: Date.now(),
    playSeconds: 0,
    bestCombo: 0,
    totalCorn: 0,
    goldenCornTotal: 0,
    goldenCornGot: 0,
    ghostClean: true,
    legHits: 0,
    legCorn: 0,
    closeCalls: 0,
    poultsSaved: 0,
  };
}

export function freshPlay(legIndex, run) {
  const leg = LEGS[legIndex];
  return {
    legIndex,
    leg,
    dist: 0,
    player: {
      x: 300, y: 0, vy: 0, jumping: false, sliding: false, slideT: 0,
      invuln: 0, runPhase: 0, speedBoost: 0,
    },
    hankGap: HANK_START_GAP,
    hankStun: 0,
    hankLunge: 0,
    burstCharges: 2 + (run.upgrades.includes('pouch') ? 1 : 0),
    stunCharges: 1,
    stunReady: true,
    comboStreak: 0,
    comboTier: 1,
    goldTimer: 0,
    goldTimerMax: run.upgrades.includes('gpouch') ? 16 : 8,
    hazards: [],
    corns: [],
    puddles: [],
    particles: [],
    decoys: [],
    rush: null,
    rushDone: {},
    rushBannerT: 0,
    callout: null,
    calloutT: 0,
    cornerWarned: false,
    slideCalloutT: 0,
    comboLostT: 0,
    pardonCine: 0,
    headStart: 0,
    legTime: 0,
    legCorn: 0,
    legHits: 0,
    legGoldenGot: 0,
    legGoldenTotal: 0,
    spawnCursor: 420,
    halfwayPileGiven: false,
    cornRainT: 0,
    shake: 0,
    coneSweep: 0,
    inConeT: 0,
    cloakFree: run.upgrades.includes('cloak'),
    finished: false,
    caught: false,
    rng: mulberry32(1234 + legIndex * 777),
    flock: [],
  };
}

export function loadSaves() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return [null, null, null];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [null, null, null];
    while (arr.length < 3) arr.push(null);
    return arr.slice(0, 3);
  } catch (e) { return [null, null, null]; }
}

export function storeSaves(slots) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(slots)); return true; }
  catch (e) { return false; }
}

export function saveSnapshot(run) {
  return {
    corn: run.corn,
    score: run.score,
    legIndex: run.legIndex,
    upgrades: run.upgrades.slice(),
    refits: run.refits.slice(),
    feats: Object.assign({}, run.feats),
    legResults: run.legResults.map((r) => Object.assign({}, r)),
    pardonUsed: run.pardonUsed,
    totalCorn: run.totalCorn,
    closeCalls: run.closeCalls || 0,
    poultsSaved: run.poultsSaved || 0,
    savedAt: new Date().toISOString(),
  };
}

export function restoreSnapshot(snap) {
  const run = freshRun();
  run.corn = snap.corn || 0;
  run.score = snap.score || 0;
  run.legIndex = snap.legIndex || 0;
  run.upgrades = (snap.upgrades || []).slice();
  run.refits = (snap.refits || []).slice();
  run.feats = Object.assign({}, snap.feats || {});
  run.legResults = (snap.legResults || []).map((r) => Object.assign({}, r));
  run.pardonUsed = !!snap.pardonUsed;
  run.totalCorn = snap.totalCorn || 0;
  run.closeCalls = snap.closeCalls || 0;
  run.poultsSaved = snap.poultsSaved || 0;
  return run;
}

export function gradeFor(legScore, hits, legIndex) {
  if (hits === 0 && legScore >= 900) return 'S';
  if (hits <= 1 && legScore >= 650) return 'A';
  if (legScore >= 400) return 'B';
  return 'C';
}

export function overallGrade(run) {
  const grades = run.legResults.map((r) => r.grade);
  if (grades.length < 7) return '—';
  if (grades.every((g) => g === 'S')) return 'S';
  const pts = { S: 4, A: 3, B: 2, C: 1 };
  const avg = grades.reduce((s, g) => s + pts[g], 0) / grades.length;
  if (avg >= 3.7) return 'S';
  if (avg >= 3) return 'A';
  if (avg >= 2) return 'B';
  return 'C';
}

export function checkFeat(run, id) {
  if (!run.feats[id]) {
    run.feats[id] = true;
    return true;
  }
  return false;
}

export function featById(id) {
  return FEATS.find((f) => f.id === id);
}

export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id);
}
