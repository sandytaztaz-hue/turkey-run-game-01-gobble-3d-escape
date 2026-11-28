// Staged, deterministic screenshots. Each shot builds a fixed scene with a
// fixed RNG seed and a fixed clock, renders one frame, and stops. The same
// shot rendered twice is byte-identical.
import { W, H, LEGS, REFITS, UPGRADES } from './config.js';
import { freshRun, freshPlay } from './state.js';
import { drawPlay } from './play.js';
import { drawTitle, drawShop } from './screens.js';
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
    // Shot 1 — PLAY: Leg 6 Creek Crossing at MOONRISE.
    G.run = baseRun();
    G.run.legIndex = 5;
    const p = freshPlay(5, G.run);
    p.rng = mulberry32(606);
    G.play = p;
    G.screen = 'play';
    seedWorld(p, p.rng);
    p.dist = 640;
    p.comboStreak = 22;
    p.comboTier = 5;
    p.goldTimer = 6.4;
    p.goldTimerMax = 8;
    p.burstCharges = 2;
    p.stunCharges = 1;
    p.hankGap = 58;
    // golden corn ahead, a knife ahead flagged by Daffodil, gravy puddle
    spawnCornArc(p, 520, true);
    spawnCornArc(p, 780, true);
    const knife = spawnAhead(p, 'knife', 880);
    knife.y = 480;
    knife.vx = 0;
    spawnPuddle(p, 1050, 150);
    spawnPuddle(p, 420, 120);
    // Midnight Harvest rush live: lantern cone sweeping, fireflies
    p.rush = p.leg.rushes[0];
    p.rushDone[p.rush.name] = true;
    p.rushBannerT = 3.2;
    p.coneX = 700;
    p.inConeT = 0;
    p.callout = { who: 'Hank', text: 'My lantern will find you, bird!' };
    p.calloutT = 3.2;
    // Waffles on his plank, Daffodil flag handled by the renderer
    drawPlay(ctx, G, 0);
    return;
  }
  if (name === 'title') {
    // Shot 2 — TITLE: golden title screen with depth.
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
  if (name === 'barn') {
    // Shot 3 — BARN: The Old Barn, OVEN'S LAST CALL rush.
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
    // staged barn tableau: Gobble BIG at the centre of the table, feet on it
    p.tableau = true;
    p.player.x = 640;
    p.player.y = -91;
    // two knives mid-flight through clear air, one quivering in the wall
    const k1 = spawnAhead(p, 'knife', 430);
    k1.y = 450; k1.vx = 0;
    const k2 = spawnAhead(p, 'knife', 740);
    k2.y = 320; k2.vx = 0;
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
    // Shot 4 — SHOP: the market stall between legs.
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
