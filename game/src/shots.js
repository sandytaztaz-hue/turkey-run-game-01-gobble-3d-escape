// Staged, deterministic screenshots. Each shot builds a fixed scene with a
// fixed RNG seed and a fixed clock, renders one frame, and stops. The same
// shot rendered twice is byte-identical.
import { W, H, LEGS, REFITS, UPGRADES } from './config.js';
import { freshRun, freshPlay } from './state.js';
import { drawPlay } from './play.js';
import { drawTitle, drawShop, drawReport } from './screens.js';
import { spawnCornArc, spawnPuddle, spawnAhead } from './world.js';
import { mulberry32 } from './rng.js';

function baseRun() {
  const run = freshRun();
  run.corn = 142;
  run.score = 18420;
  run.hearts = 3;
  run.upgrades = ['boots', 'magnet', 'lantern', 'cloak'];
  run.upgradesBought = 4;
  run.feats = { firstflight: true, cornking: true, ghost: true };
  run.totalCorn = 142;
  run.bestCombo = 12;
  run.closeCalls = 15;
  run.poultsSaved = 13;
  return run;
}

function seedWorld(p, rng) {
  // deterministic scenery: corn arcs, puddles, hazards, particles
  p.dist = 640;
  p.hazards = [];
  p.corns = [];
  p.puddles = [];
  p.particles = [];
  p.decoys = [];
}

export function stageShot(name, G, ctx) {
  G.time = 12.5; // fixed clock so every render matches
  if (name === 'play') {
    // Shot 1 — PLAY (COVER): leg-4 kitchen (450°F Roasting Kitchen) in the
    // new realistic style — the R12 barn tableau re-rendered: Gobble BIG
    // at the centre of the table, Marge big at left throwing a pie,
    // both ovens flaring, Hank lunging, Biscuit leaping, knives mid-flight.
    G.run = baseRun();
    G.run.legIndex = 3;
    const p = freshPlay(3, G.run);
    p.rng = mulberry32(404);
    G.play = p;
    G.screen = 'play';
    seedWorld(p, p.rng);
    p.dist = 820;
    p.comboStreak = 22;
    p.comboTier = 5;
    p.goldTimer = 6.4;
    p.goldTimerMax = 8;
    p.burstCharges = 2;
    p.stunCharges = 1;
    p.hankGap = 44;
    // staged barn tableau: Gobble BIG at the centre of the table, feet on it
    p.tableau = true;
    p.player.x = 640;
    p.player.y = -91;
    // two knives mid-flight through clear air, one quivering in the wall
    const k1 = spawnAhead(p, 'knife', 430);
    k1.y = 450; k1.vx = 0;
    const k2 = spawnAhead(p, 'knife', 820);
    k2.y = 340; k2.vx = 0;
    spawnCornArc(p, 380, false);
    spawnPuddle(p, 1150, 130);
    p.rush = p.leg.rushes[1]; // OVEN'S LAST CALL
    p.rushDone[p.rush.name] = true;
    p.rushBannerT = 3.2;
    p.callout = { who: 'Marge', text: 'INTO THE OVEN!' };
    p.calloutT = 3.2;
    // second staged bubble, high in clear wall space above the banner
    p.extraBubble = { text: 'NARROW ESCAPE! +175', x: 640, y: 110 };
    drawPlay(ctx, G, 0);
    return;
  }
  if (name === 'title') {
    // Shot 2 — TITLE: golden title screen with depth, Gobble BIG foreground.
    G.run = baseRun();
    G.run.legIndex = 2;
    G.saves = [
      { corn: 142, score: 18420, legIndex: 2, upgrades: ['boots'], refits: [], feats: {}, legResults: [], pardonUsed: false, totalCorn: 142, savedAt: '2026-11-28T03:00:00.000Z' },
      null,
      null,
    ];
    G.screen = 'title';
    G.buttons = [];
    drawTitle(ctx, G);
    return;
  }
  if (name === 'sanctuary') {
    // Shot 3 — SANCTUARY: leg-7 Golden Gate / Sanctuary Woods at golden
    // hour — sun rays through the trees, Gobble sprinting toward the Wild
    // Woods with the whole flock, Daffodil ahead, FREEDOM AHEAD banner.
    G.run = baseRun();
    G.run.legIndex = 6;
    const p = freshPlay(6, G.run);
    p.rng = mulberry32(707);
    G.play = p;
    G.screen = 'play';
    seedWorld(p, p.rng);
    p.sanctuaryGolden = true;
    p.dist = 1200;
    p.comboStreak = 22;
    p.comboTier = 5;
    p.goldTimer = 6.4;
    p.goldTimerMax = 8;
    p.burstCharges = 2;
    p.stunCharges = 1;
    p.hankGap = 70;
    p.player.x = 300;
    p.player.y = 0;
    spawnCornArc(p, 520, true);
    spawnCornArc(p, 780, true);
    spawnPuddle(p, 1050, 150);
    for (let i = 0; i < 7; i++) {
      p.flock.push({ x: 120 + i * 130, y: 620, phase: i * 0.7 });
    }
    p.rush = { name: 'FREEDOM AHEAD' };
    p.rushDone['FREEDOM AHEAD'] = true;
    p.rushBannerT = 3.2;
    p.bannerY = 400; // raised so the sign post clears the flock's heads
    p.bannerX = 880; // right of Daffodil, clear of her bubble
    p.callout = { who: 'Daffodil', text: 'The Wild Woods are open!' };
    p.calloutT = 3.2;
    drawPlay(ctx, G, 0);
    return;
  }
  if (name === 'victory') {
    // Shot 4 — VICTORY: "ESCAPED DINNER!" with Gobble big in the
    // sanctuary, Hank foiled, and the 4 stat cards + PLAY AGAIN.
    G.run = baseRun();
    G.run.legIndex = 6;
    G.run.score = 18420;
    G.run.playSeconds = 420;
    G.run.legResults = LEGS.map((l, i) => ({
      legIndex: i, grade: 'S', score: 2400 + i * 120, corn: 24, hits: 0,
      bestCombo: 12, featsEarned: [],
    }));
    G.run.feats = { firstflight: true, cornking: true, ghost: true, nightowl: true, golden: true };
    G.screen = 'report';
    G.buttons = [];
    drawReport(ctx, G);
    return;
  }
  if (name === 'barn') {
    // Kept hook: the Old Barn tableau (same staging as the play shot).
    G.run = baseRun();
    G.run.legIndex = 3;
    const p = freshPlay(3, G.run);
    p.rng = mulberry32(404);
    G.play = p;
    G.screen = 'play';
    seedWorld(p, p.rng);
    p.dist = 820;
    p.comboStreak = 8;
    p.comboTier = 2;
    p.burstCharges = 1;
    p.stunCharges = 0;
    p.hankGap = 44;
    p.tableau = true;
    p.player.x = 640;
    p.player.y = -91;
    const k1 = spawnAhead(p, 'knife', 430);
    k1.y = 450; k1.vx = 0;
    const k2 = spawnAhead(p, 'knife', 820);
    k2.y = 340; k2.vx = 0;
    spawnCornArc(p, 380, false);
    spawnPuddle(p, 1150, 130);
    p.rush = p.leg.rushes[1]; // OVEN'S LAST CALL
    p.rushDone[p.rush.name] = true;
    p.rushBannerT = 3.2;
    p.callout = { who: 'Marge', text: 'Into the oven, bird!' };
    p.calloutT = 3.2;
    drawPlay(ctx, G, 0);
    return;
  }
  if (name === 'shop') {
    // Kept hook: the market stall between legs.
    G.run = baseRun();
    G.run.corn = 187;
    G.run.legIndex = 3;
    G.run.upgrades = ['boots', 'magnet', 'clover'];
    G.shopRefits = [REFITS[1], REFITS[4], REFITS[7]]; // Oven Mitt (Rare), Creek Stone, Moon Moth
    G.screen = 'shop';
    G.buttons = [];
    drawShop(ctx, G);
    return;
  }
  throw new Error('unknown shot: ' + name);
}
