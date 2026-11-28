// World: spawning, hazards, corn, puddles, rushes, collisions.
// Legs are distance-based; the world scrolls past a fixed player x.
import { GROUND_Y } from './config.js';
import { AudioBus } from './audio.js';

export function spawnAhead(p, kind, x) {
  const base = { kind, x, y: GROUND_Y, vx: 0, passed: false, hit: false };
  if (kind === 'knife') {
    base.y = GROUND_Y - 120 - p.rng() * 60;
    base.vx = -260 - p.rng() * 120;
    base.angle = 0.2;
  } else if (kind === 'trap') {
    base.y = GROUND_Y;
  } else if (kind === 'pumpkin') {
    base.y = GROUND_Y - 4;
    base.vx = -160 - p.rng() * 80;
    base.angle = 0;
    base.r = 26;
  } else if (kind === 'apple') {
    base.y = GROUND_Y - 300;
    base.vy = 0;
  } else if (kind === 'flame') {
    base.y = GROUND_Y - 40;
  }
  p.hazards.push(base);
  return base;
}

export function spawnCornArc(p, x, gold) {
  for (let i = 0; i < 5; i++) {
    p.corns.push({
      x: x + i * 44, y: GROUND_Y - 60 - Math.sin((i / 4) * Math.PI) * 70,
      gold: !!gold, taken: false,
    });
  }
  if (gold) p.legGoldenTotal += 5;
}

export function spawnPuddle(p, x, w) {
  const pud = { x, y: GROUND_Y + 18, w: w || 130 };
  p.puddles.push(pud);
  return pud;
}

export function spawnParticle(p, x, y, color, n, speed) {
  for (let i = 0; i < (n || 8); i++) {
    p.particles.push({
      x, y, vx: (p.rng() - 0.5) * (speed || 260), vy: -p.rng() * 220 - 40,
      life: 0.6 + p.rng() * 0.5, t: 0, color: color || '#e8a020', size: 3 + p.rng() * 4,
    });
  }
}

function legHazardKinds(p) {
  const li = p.legIndex;
  if (li === 3) return ['knife', 'flame', 'trap'];
  if (li === 2) return ['pumpkin', 'knife', 'trap'];
  if (li === 4) return ['apple', 'pumpkin', 'trap'];
  if (li === 5) return ['knife', 'trap'];
  if (li === 6) return ['knife', 'pumpkin', 'trap'];
  return ['knife', 'trap'];
}

export function updateWorld(p, run, dt) {
  const leg = p.leg;
  const speed = leg.speed * (p.player.speedBoost > 0 ? 1.6 : 1);
  p.legTime += dt;
  p.player.runPhase += dt * 14;
  if (p.headStart > 0) p.headStart -= dt;
  if (p.player.speedBoost > 0) p.player.speedBoost -= dt;
  if (p.player.invuln > 0) p.player.invuln -= dt;
  if (p.hankStun > 0) p.hankStun -= dt;
  if (p.rushBannerT > 0) p.rushBannerT -= dt;
  if (p.calloutT > 0) p.calloutT -= dt;
  if (p.slideCalloutT > 0) p.slideCalloutT -= dt;
  if (p.comboLostT > 0) p.comboLostT -= dt;
  if (p.cornRainT > 0) p.cornRainT -= dt;
  if (p.shake > 0) p.shake -= dt;
  if (p.pardonCine > 0) p.pardonCine -= dt;

  // gold combo timer drains
  if (p.comboTier >= 5) {
    p.goldTimer -= dt;
    if (p.goldTimer <= 0) {
      p.comboTier = 4;
      p.comboStreak = 15;
      p.goldTimer = 0;
    }
  }

  // Hank closes in; slower when quiet steps, frozen when stunned or head start
  const closeRate = run.upgrades.includes('quiet') ? 0.7 : 1.2;
  if (p.hankStun <= 0 && p.headStart <= 0 && !p.finished) {
    p.hankGap -= closeRate * dt;
  }
  if (p.rush && p.rush.name === 'THE MIDNIGHT HARVEST' && p.inConeT > 0) {
    p.hankGap -= 6 * dt; // caught in the lantern cone: Hank closes in fast
  }
  p.hankLunge = Math.sin(p.legTime * 2.2) * 0.12;

  // distance + score
  p.dist += speed * dt;
  run.score += Math.round(speed * dt * 0.06);
  run.playSeconds += dt;

  // player vertical physics
  const pl = p.player;
  const jumpV = run.upgrades.includes('boots') ? 980 : 860;
  if (pl.jumping) {
    pl.vy += 2400 * dt;
    pl.y += pl.vy * dt;
    if (pl.y >= 0) { pl.y = 0; pl.vy = 0; pl.jumping = false; }
  }
  if (pl.sliding) {
    pl.slideT -= dt;
    if (pl.slideT <= 0) pl.sliding = false;
  }

  // spawn cursor: hazards, corn, puddles ahead
  p.spawnCursor -= speed * dt;
  while (p.spawnCursor < 900) {
    p.spawnCursor += 260 + p.rng() * 320;
    const roll = p.rng();
    const kinds = legHazardKinds(p);
    if (roll < 0.42) {
      spawnAhead(p, kinds[Math.floor(p.rng() * kinds.length)], 1280 + p.spawnCursor * 0.4);
    } else if (roll < 0.78) {
      spawnCornArc(p, 1280 + p.spawnCursor * 0.4, p.comboTier >= 5 || p.rng() < 0.08);
    } else {
      spawnPuddle(p, 1280 + p.spawnCursor * 0.4, 120 + p.rng() * 60);
    }
    // halfway corn pile refills the gobble stun
    if (!p.halfwayPileGiven && p.dist > leg.length * 0.5) {
      p.halfwayPileGiven = true;
      p.stunCharges = 1;
      p.stunReady = true;
      spawnCornArc(p, 1350, false);
      p.callout = { who: 'Henrietta', text: 'Halfway corn pile! Gobble is ready!' };
      p.calloutT = 2.5;
    }
  }

  // rushes trigger at their distance fraction
  for (const r of leg.rushes) {
    if (!p.rushDone[r.name] && p.dist >= leg.length * r.at) {
      p.rushDone[r.name] = true;
      p.rush = r;
      p.rushBannerT = 3.2;
      p.callout = { who: r.caller, text: r.line };
      p.calloutT = 3.2;
      AudioBus.rush();
      if (r.name === 'THE GOLDEN GATE STAMPEDE') {
        p.cornRainT = 6;
        p.shake = 6;
        for (let i = 0; i < 7; i++) {
          p.flock.push({ x: 120 + i * 130, y: GROUND_Y, phase: i * 0.7 });
        }
      }
      if (r.name === 'THE MIDNIGHT HARVEST') p.coneSweep = 1;
      if (r.name === 'THE GREAT GRAVY FLOOD') {
        for (let i = 0; i < 4; i++) spawnPuddle(p, 900 + i * 320, 150);
      }
    }
  }

  // corn rain during the stampede
  if (p.cornRainT > 0 && p.rng() < 0.3) {
    p.corns.push({ x: 200 + p.rng() * 1000, y: -20, vy: 260 + p.rng() * 120, gold: p.rng() < 0.4, taken: false, falling: true });
  }

  // move hazards / corn / puddles with the world
  const move = speed * dt;
  for (const hz of p.hazards) {
    hz.x -= move;
    if (hz.kind === 'knife') hz.x += hz.vx * dt;
    if (hz.kind === 'pumpkin') { hz.x += hz.vx * dt; hz.angle += dt * 3; }
    if (hz.kind === 'apple') { hz.vy += 1400 * dt; hz.y += hz.vy * dt; }
  }
  p.hazards = p.hazards.filter((hz) => hz.x > -120 && hz.y < GROUND_Y + 80);
  for (const c of p.corns) {
    c.x -= move;
    if (c.falling) c.y += (c.vy || 200) * dt;
    if (run.upgrades.includes('magnet') && Math.abs(c.x - pl.x) < 220 && Math.abs(c.y - (GROUND_Y + pl.y - 60)) < 140) {
      c.x += (pl.x - c.x) * dt * 6;
      c.y += ((GROUND_Y + pl.y - 60) - c.y) * dt * 6;
    }
  }
  p.corns = p.corns.filter((c) => c.x > -40 && !c.taken);
  for (const pud of p.puddles) pud.x -= move;
  p.puddles = p.puddles.filter((pud) => pud.x + pud.w / 2 > -80);

  // close calls: a hazard that whistles past Gobble without hitting him
  // is a narrow escape — +175, a bubble, and a tally for the victory screen
  for (const hz of p.hazards) {
    if (!hz.hit && !hz.passed && hz.x < pl.x - 40) {
      hz.passed = true;
      const hzY = hz.kind === 'knife' ? hz.y : hz.kind === 'apple' ? hz.y : GROUND_Y - 40;
      if (Math.abs(hzY - (GROUND_Y + pl.y - 60)) < 130 && p.calloutT <= 0) {
        run.score += 175;
        run.closeCalls = (run.closeCalls || 0) + 1;
        p.callout = { who: 'Gobble', text: 'NARROW ESCAPE! +175' };
        p.calloutT = 1.8;
        spawnParticle(p, pl.x + 30, GROUND_Y - 90, '#ffd94a', 8, 200);
      }
    }
  }
  // Hank closing in: warn once per approach, never spam the bubble
  if (p.hankGap < 28 && p.calloutT <= 0 && !p.cornerWarned && !p.finished) {
    p.cornerWarned = true;
    p.callout = { who: 'Hank', text: 'CORNER IT!' };
    p.calloutT = 1.6;
  }
  if (p.hankGap > 45) p.cornerWarned = false;

  // particles + decoys
  for (const pt of p.particles) {
    pt.t += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 500 * dt;
  }
  p.particles = p.particles.filter((pt) => pt.t < pt.life);
  for (const d of p.decoys) {
    d.t += dt;
    d.x -= move * 0.4;
    d.r += dt * 160;
  }
  p.decoys = p.decoys.filter((d) => d.t < 1.2);

  // flock (stampede) runs alongside
  for (const f of p.flock) {
    f.phase += dt * 14;
    f.x += 40 * dt;
  }

  // lantern cone sweep on leg 6 (night)
  if (p.legIndex === 5) {
    p.coneSweep += dt * 0.5;
    const coneX = 60 + ((Math.sin(p.coneSweep) * 0.5 + 0.5) * 900);
    const px = pl.x;
    const inCone = Math.abs(px - coneX) < 110 && p.rush && p.rush.name === 'THE MIDNIGHT HARVEST';
    if (inCone) {
      p.inConeT += dt;
      run.ghostClean = false;
    } else {
      p.inConeT = Math.max(0, p.inConeT - dt * 2);
    }
    p.coneX = coneX;
  }

  // slide distance tracking
  if (pl.sliding) run.slideMeters += speed * dt * 0.001;

  checkCollisions(p, run);
  checkLegEnd(p, run);
}

function playerBox(p) {
  const pl = p.player;
  return {
    x: pl.x - 34, y: GROUND_Y + pl.y - (pl.sliding ? 40 : 92),
    w: 68, h: pl.sliding ? 40 : 92,
  };
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function checkCollisions(p, run) {
  const pl = p.player;
  const box = playerBox(p);
  // corn pickups
  for (const c of p.corns) {
    if (c.taken) continue;
    const cb = { x: c.x - 12, y: c.y - 16, w: 24, h: 30 };
    if (overlap(box, cb)) {
      c.taken = true;
      const gold = c.gold || p.comboTier >= 5;
      const value = gold ? 2 : 1;
      run.corn += value;
      run.totalCorn += value;
      p.legCorn += value;
      if (gold) p.legGoldenGot += value;
      p.comboStreak += 1;
      const tier = p.comboStreak >= 20 ? 5 : p.comboStreak >= 15 ? 4 : p.comboStreak >= 10 ? 3 : p.comboStreak >= 5 ? 2 : 1;
      if (tier > p.comboTier && tier === 5) {
        p.goldTimer = p.goldTimerMax;
        p.callout = { who: 'Gobble', text: 'GOLDEN COMBO x5!' };
        p.calloutT = 2;
      }
      p.comboTier = tier;
      if (tier >= 5) p.goldTimer = p.goldTimerMax;
      run.score += 10 * p.comboTier * (gold ? 2 : 1) + (run.upgrades.includes('clover') ? 2 : 0);
      if (p.comboStreak > run.bestCombo) run.bestCombo = p.comboStreak;
      p.hankGap = Math.min(95, p.hankGap + 0.4);
      AudioBus.coin(gold);
      spawnParticle(p, c.x, c.y, gold ? '#ffd94a' : '#f2b63a', 4, 140);
      if (p.legCorn >= 100) { /* Corn King checked at leg end */ }
    }
  }
  // gravy puddles: sliding through = speed burst; running through = slip
  for (const pud of p.puddles) {
    if (Math.abs(pl.x - pud.x) < pud.w / 2 && pl.y === 0 && !pud.used) {
      pud.used = true;
      if (pl.sliding) {
        pl.speedBoost = 2;
        p.slideCalloutT = 1.6;
        run.score += 60;
        p.hankGap = Math.min(95, p.hankGap + 8);
        AudioBus.slide();
        spawnParticle(p, pl.x, GROUND_Y - 10, '#8a5a2a', 10, 200);
      } else {
        pl.speedBoost = -0.001; // brief slip handled by slowdown flag below
        p.slipT = 0.7;
        p.callout = { who: 'Gobble', text: 'Slippery gravy!' };
        p.calloutT = 1.2;
      }
    }
  }
  if (p.slipT > 0) p.slipT -= 1 / 60;
  // hazards
  if (pl.invuln <= 0) {
    for (const hz of p.hazards) {
      if (hz.hit) continue;
      let hb;
      if (hz.kind === 'knife') hb = { x: hz.x - 30, y: hz.y - 8, w: 60, h: 16 };
      else if (hz.kind === 'trap') hb = { x: hz.x - 22, y: GROUND_Y - 26, w: 44, h: 26 };
      else if (hz.kind === 'pumpkin') hb = { x: hz.x - 26, y: GROUND_Y - 52, w: 52, h: 52 };
      else if (hz.kind === 'apple') hb = { x: hz.x - 12, y: hz.y - 12, w: 24, h: 24 };
      else hb = { x: hz.x - 24, y: GROUND_Y - 70, w: 48, h: 70 };
      if (overlap(box, hb)) {
        hz.hit = true;
        takeHit(p, run, hz.kind);
        break;
      }
    }
  }
  // Hank catches up
  if (p.hankGap <= 0 && !p.finished) {
    p.hankGap = HANK_START_GAP;
    takeHit(p, run, 'caught');
  }
}

export function takeHit(p, run, kind) {
  const pl = p.player;
  // Feather Cloak: one free hit per leg
  if (p.cloakFree) {
    p.cloakFree = false;
    p.callout = { who: 'Gobble', text: 'Feather Cloak saved you!' };
    p.calloutT = 2;
    pl.invuln = 1.5;
    spawnParticle(p, pl.x, GROUND_Y - 60, '#f2ead8', 12, 220);
    return;
  }
  run.hearts -= 1;
  p.legHits += 1;
  p.comboStreak = 0;
  p.comboTier = 1;
  p.goldTimer = 0;
  p.comboLostT = 1.4;
  pl.invuln = run.upgrades.includes('legs') ? 1 : 1.8;
  p.hankGap = Math.max(18, p.hankGap - 22);
  AudioBus.hit();
  spawnParticle(p, pl.x, GROUND_Y - 60, '#d43d2a', 10, 240);
  if (run.hearts <= 0) {
    if (!run.pardonUsed) {
      // MOONRISE PARDON: once per run, moonlight burst + 5s head start
      run.pardonUsed = true;
      run.hearts = 1;
      p.pardonCine = 2.6;
      p.headStart = run.refits.some((r) => r.id === 'moon2') ? 8 : 5;
      p.hankGap = 95;
      p.hankStun = 3;
      p.callout = { who: 'Moonrise Gate', text: 'THE MOONRISE PARDON — run, Gobble!' };
      p.calloutT = 3;
      AudioBus.pardon();
      spawnParticle(p, pl.x, GROUND_Y - 80, '#eef1ff', 26, 420);
      spawnParticle(p, pl.x, GROUND_Y - 80, '#ffd94a', 18, 320);
    } else {
      p.caught = true;
      p.finished = true;
    }
  }
}

function checkLegEnd(p, run) {
  if (p.dist >= p.leg.length && !p.finished) {
    p.finished = true;
    const legScore = Math.round(p.dist * 0.5) + p.legCorn * 10 + (3 - p.legHits) * 120;
    p.legScore = legScore;
  }
}

export function doJump(p, run) {
  const pl = p.player;
  if (pl.sliding || pl.jumping) return false;
  pl.jumping = true;
  pl.vy = -(run.upgrades.includes('boots') ? 980 : 860);
  AudioBus.jump();
  return true;
}

export function doSlide(p) {
  const pl = p.player;
  if (pl.jumping || pl.sliding) return false;
  pl.sliding = true;
  pl.slideT = 0.85;
  return true;
}

export function doGobble(p, run) {
  if (p.stunCharges <= 0) return false;
  p.stunCharges -= 1;
  p.stunReady = p.stunCharges > 0;
  p.hankStun = run.upgrades.includes('horn') ? 3 : 2;
  run.stunsUsed += 1;
  AudioBus.gobble();
  p.callout = { who: 'Gobble', text: 'GOBBLE! Hank is stunned!' };
  p.calloutT = 1.6;
  spawnParticle(p, p.player.x + 40, GROUND_Y - 90, '#ffe9b0', 10, 200);
  return true;
}

export function doBurst(p, run) {
  if (p.burstCharges <= 0) return false;
  p.burstCharges -= 1;
  run.burstsUsed += 1;
  p.hankGap = Math.min(98, p.hankGap + 28);
  p.hankStun = Math.max(p.hankStun, 2.5);
  p.decoys.push({ x: p.player.x + 30, y: GROUND_Y - 130, r: 10, t: 0 });
  AudioBus.burst();
  spawnParticle(p, p.player.x + 30, GROUND_Y - 110, '#a8622a', 16, 340);
  spawnParticle(p, p.player.x + 30, GROUND_Y - 110, '#e8a020', 10, 260);
  p.callout = { who: 'Gobble', text: 'FEATHER BURST! Hank chases the decoy!' };
  p.calloutT = 1.8;
  return true;
}
