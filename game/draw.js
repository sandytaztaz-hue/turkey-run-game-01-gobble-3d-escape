// draw.js — hand-drawn 2.5D canvas painters for Gobble Into the Golden Hour.
// Every figure is drawn with canvas paths, gradient shading and long shadows.
// No emoji anywhere. All figures are drawn MID-ACTION with a clear verb.
(function () {
  'use strict';
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function grad(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const o of stops) g.addColorStop(o[0], o[1]);
    return g;
  }
  function ell(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
  function poly(c, pts, fill, stroke) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  }
  function circle(c, x, y, r, fill, stroke) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  }
  function rrect(c, x, y, w, h, r, fill, stroke) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  }
  function line(c, x0, y0, x1, y1, col, w) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = col; c.lineWidth = w || 2; c.stroke(); }
  function text(c, s, x, y, size, col, align, bold) {
    c.font = (bold ? 'bold ' : '') + size + 'px Georgia, serif';
    c.textAlign = align || 'left'; c.textBaseline = 'middle';
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function pill(c, x, y, w, h, label, size, fg, bg) {
    rrect(c, x, y, w, h, h / 2, bg || 'rgba(20,10,4,0.88)', '#f7c873');
    text(c, label, x + w / 2, y + h / 2 + 1, size || 15, fg || '#ffe9b0', 'center', true);
  }
  function shadow(c, x, y, rx, ry, a) { ell(c, x, y, rx, ry, 'rgba(30,12,0,' + (a == null ? 0.28 : a) + ')'); }
  function feather(c, x, y, ang, len, col) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.ellipse(0, 0, len, len * 0.32, 0, 0, Math.PI * 2); c.fillStyle = col; c.fill();
    line(c, -len, 0, len, 0, 'rgba(60,30,5,0.7)', 1); c.restore();
  }
  function speedLines(c, x, y, n, len, col) {
    c.save(); c.strokeStyle = col || 'rgba(255,255,255,0.75)'; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const yy = y + (i - n / 2) * 11; c.beginPath(); c.moveTo(x - len, yy); c.lineTo(x, yy); c.stroke(); }
    c.restore();
  }
  function dust(c, x, y, r, n, seed) {
    const R = rng(seed || 7);
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, d = R() * r;
      ell(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, 4 + R() * 7, 3 + R() * 4, 'rgba(214,178,120,0.55)');
    }
  }
  // ---- characters, all mid-action ----
  // Gobble sprinting: lean forward, one leg bent under, one stretched back, wings tucked, tail streaming.
  function turkey(c, x, y, s, dir, opts) {
    opts = opts || {}; const lean = opts.lean == null ? 0.35 : opts.lean;
    c.save(); c.translate(x, y); c.scale(dir || 1, 1); c.rotate(lean * 0.35);
    shadow(c, 0, 34 * s, 34 * s, 7 * s, 0.3);
    // tail feathers streaming behind
    for (let i = 0; i < 5; i++) {
      c.save(); c.translate(-26 * s, -6 * s - i * 3 * s); c.rotate(-0.5 - i * 0.22);
      c.beginPath(); c.ellipse(-14 * s, 0, 16 * s, 5 * s, 0, 0, Math.PI * 2);
      c.fillStyle = i % 2 ? '#7a4a1e' : '#8f5a24'; c.fill(); c.restore();
    }
    // legs mid-stride
    line(c, -4 * s, 18 * s, -16 * s, 34 * s, '#e8a33d', 4 * s);
    line(c, 6 * s, 18 * s, 20 * s, 32 * s, '#d18a24', 4 * s);
    // body with gradient volume
    const bg = grad(c, -20 * s, -24 * s, 24 * s, 20 * s, [[0, '#a06a2e'], [0.55, '#7c4a18'], [1, '#5d3410']]);
    c.beginPath(); c.ellipse(0, 0, 26 * s, 21 * s, 0, 0, Math.PI * 2); c.fillStyle = bg; c.fill();
    // wing tucked back
    c.beginPath(); c.ellipse(-8 * s, -2 * s, 16 * s, 9 * s, -0.5, 0, Math.PI * 2); c.fillStyle = '#5d3410'; c.fill();
    c.beginPath(); c.ellipse(-8 * s, -4 * s, 13 * s, 6 * s, -0.5, 0, Math.PI * 2); c.fillStyle = '#8f5a24'; c.fill();
    // neck + head
    c.beginPath(); c.ellipse(20 * s, -22 * s, 7 * s, 14 * s, 0.35, 0, Math.PI * 2); c.fillStyle = '#c96a3a'; c.fill();
    circle(c, 26 * s, -34 * s, 10 * s, '#b85a30');
    // beak + wattle + eye, determined
    poly(c, [[33 * s, -36 * s], [44 * s, -32 * s], [33 * s, -29 * s]], '#f2b705');
    ell(c, 30 * s, -27 * s, 3 * s, 5 * s, '#d43d2a');
    circle(c, 28 * s, -37 * s, 2.2 * s, '#1a0d02');
    // fanned crest feathers
    for (let i = 0; i < 3; i++) feather(c, 14 * s - i * 4 * s, -18 * s - i * 2 * s, -1.2 - i * 0.3, 9 * s, '#e8c07a');
    // loose feathers flying off
    feather(c, -38 * s, -18 * s, 0.8, 8 * s, '#e8c07a');
    feather(c, -48 * s, 4 * s, 2.2, 7 * s, '#c98f4a');
    c.restore();
  }
  // Hank lunging: one leg driving, arm reaching, hat sliding off, sweat flying.
  function farmer(c, x, y, s, dir, opts) {
    opts = opts || {}; c.save(); c.translate(x, y); c.scale(dir || 1, 1);
    shadow(c, 6 * s, 62 * s, 40 * s, 8 * s, 0.32);
    // legs: driving forward / pushing off
    line(c, -6 * s, 18 * s, -26 * s, 60 * s, '#3a2a1a', 7 * s);
    line(c, 8 * s, 18 * s, 30 * s, 58 * s, '#2c1f12', 7 * s);
    ell(c, -28 * s, 60 * s, 12 * s, 4 * s, '#4a2c12'); ell(c, 32 * s, 58 * s, 12 * s, 4 * s, '#4a2c12');
    speedLines(c, -34 * s, 52 * s, 3, 26, 'rgba(255,240,200,0.8)');
    // overalls + shirt, shaded
    const bg = grad(c, -18 * s, -30 * s, 18 * s, 24 * s, [[0, '#7a9cc4'], [1, '#3d5a80']]);
    rrect(c, -17 * s, -28 * s, 34 * s, 48 * s, 8 * s, bg, '#24344a');
    rrect(c, -17 * s, -28 * s, 34 * s, 16 * s, 8 * s, '#c96a3a');
    // reaching arm toward Gobble, fingers spread
    line(c, 12 * s, -18 * s, 46 * s, -34 * s, '#e8b98a', 7 * s);
    for (let i = 0; i < 3; i++) line(c, 46 * s, -34 * s, 54 * s, -40 * s + i * 6 * s, '#e8b98a', 2.5 * s);
    // pumping back arm
    line(c, -14 * s, -16 * s, -34 * s, 6 * s, '#e8b98a', 7 * s);
    // head, shouting
    circle(c, 2 * s, -44 * s, 15 * s, '#e8b98a');
    circle(c, -6 * s, -44 * s, 2.4 * s, '#1a0d02'); circle(c, 8 * s, -44 * s, 2.4 * s, '#1a0d02');
    c.beginPath(); c.ellipse(4 * s, -34 * s, 6 * s, 4 * s, 0, 0, Math.PI * 2); c.fillStyle = '#5a1a08'; c.fill();
    // beard
    c.beginPath(); c.ellipse(2 * s, -32 * s, 11 * s, 7 * s, 0, 0, Math.PI); c.fillStyle = '#8a6a3a'; c.fill();
    // hat sliding off, tilted
    c.save(); c.translate(-2 * s, -58 * s); c.rotate(-0.45);
    ell(c, 0, 0, 20 * s, 5 * s, '#6a4a1e'); rrect(c, -11 * s, -12 * s, 22 * s, 12 * s, 4 * s, '#7a5a24');
    c.restore();
    // sweat drops flying
    circle(c, 22 * s, -52 * s, 3 * s, 'rgba(180,220,255,0.9)');
    circle(c, 30 * s, -44 * s, 2.2 * s, 'rgba(180,220,255,0.9)');
    c.restore();
  }
  // Biscuit leaping mid-air, ears flying, mouth open mid-bark.
  function dog(c, x, y, s, dir) {
    c.save(); c.translate(x, y); c.scale(dir || 1, 1); c.rotate(-0.12);
    shadow(c, 0, 40 * s, 30 * s, 6 * s, 0.22);
    // legs tucked / stretched in a jump
    line(c, -12 * s, 6 * s, -26 * s, 22 * s, '#8a5a2a', 5 * s);
    line(c, -6 * s, 8 * s, -18 * s, 26 * s, '#7a4a1e', 5 * s);
    line(c, 12 * s, 6 * s, 26 * s, 20 * s, '#8a5a2a', 5 * s);
    line(c, 16 * s, 8 * s, 30 * s, 24 * s, '#7a4a1e', 5 * s);
    const bg = grad(c, -24 * s, -14 * s, 24 * s, 12 * s, [[0, '#b98a4a'], [1, '#7a4a1e']]);
    c.beginPath(); c.ellipse(0, 0, 26 * s, 13 * s, 0, 0, Math.PI * 2); c.fillStyle = bg; c.fill();
    // tail wagging up
    line(c, -24 * s, -6 * s, -36 * s, -22 * s, '#7a4a1e', 5 * s);
    // head + flying ears + open barking mouth
    circle(c, 28 * s, -8 * s, 11 * s, '#a87a3a');
    c.beginPath(); c.ellipse(20 * s, -16 * s, 9 * s, 4 * s, -0.9, 0, Math.PI * 2); c.fillStyle = '#6a3a12'; c.fill();
    poly(c, [[36 * s, -6 * s], [46 * s, -2 * s], [36 * s, 2 * s]], '#8a5a2a');
    c.beginPath(); c.ellipse(38 * s, 2 * s, 6 * s, 4 * s, 0, 0, Math.PI * 2); c.fillStyle = '#7a2410'; c.fill();
    circle(c, 30 * s, -11 * s, 2 * s, '#1a0d02');
    speedLines(c, -40 * s, 0, 3, 24, 'rgba(255,240,200,0.7)');
    c.restore();
  }
  // Chicken scattering: wings UP, feathers in the air, feet off the ground.
  function chicken(c, x, y, s, dir, col) {
    c.save(); c.translate(x, y); c.scale(dir || 1, 1); c.rotate(-0.15);
    shadow(c, 0, 22 * s, 16 * s, 4 * s, 0.2);
    // wings up flapping
    c.beginPath(); c.ellipse(-4 * s, -18 * s, 13 * s, 6 * s, -1.1, 0, Math.PI * 2); c.fillStyle = col || '#e8d8b0'; c.fill();
    c.beginPath(); c.ellipse(6 * s, -20 * s, 13 * s, 6 * s, -0.6, 0, Math.PI * 2); c.fillStyle = col || '#d8c090'; c.fill();
    ell(c, 0, 0, 14 * s, 11 * s, col || '#e8d8b0');
    // legs kicked out mid-flap
    line(c, -4 * s, 10 * s, -10 * s, 20 * s, '#e8a33d', 3 * s);
    line(c, 5 * s, 10 * s, 12 * s, 18 * s, '#e8a33d', 3 * s);
    circle(c, 10 * s, -12 * s, 8 * s, col || '#e8d8b0');
    poly(c, [[17 * s, -13 * s], [24 * s, -10 * s], [17 * s, -8 * s]], '#f2a007');
    circle(c, 12 * s, -14 * s, 1.8 * s, '#1a0d02');
    poly(c, [[8 * s, -19 * s], [11 * s, -26 * s], [14 * s, -19 * s]], '#d43d2a');
    feather(c, -16 * s, -22 * s, 1.4, 6 * s, '#fff4d0');
    feather(c, 18 * s, -26 * s, -0.6, 6 * s, '#fff4d0');
    c.restore();
  }
  window.GDRAW = window.GDRAW || {};
  Object.assign(window.GDRAW, { rng, grad, ell, poly, circle, rrect, line, text, pill, shadow, feather, speedLines, dust, turkey, farmer, dog, chicken });
})();
// draw.js part 2 — more mid-action figures and barn props.
(function () {
  'use strict';
  const G = window.GDRAW;
  const { ell, poly, circle, rrect, line, grad, feather, speedLines, shadow, text } = G;
  // Marge stirring fast: ladle mid-scoop, steam billowing, pot bubbling over.
  function cook(c, x, y, s, dir) {
    c.save(); c.translate(x, y); c.scale(dir || 1, 1);
    shadow(c, 0, 66 * s, 34 * s, 7 * s, 0.3);
    // skirt + apron, shaded
    const bg = grad(c, -22 * s, -20 * s, 22 * s, 66 * s, [[0, '#e8e0d0'], [0.5, '#c9b896'], [1, '#8a7a5a']]);
    poly(c, [[-20 * s, -18 * s], [20 * s, -18 * s], [28 * s, 66 * s], [-28 * s, 66 * s]], bg);
    rrect(c, -16 * s, -18 * s, 32 * s, 40 * s, 6 * s, '#7a5a80');
    // stirring arm circling with ladle mid-scoop
    line(c, 14 * s, -8 * s, 38 * s, 14 * s, '#e8b98a', 6 * s);
    line(c, 38 * s, 14 * s, 48 * s, 26 * s, '#8a6a3a', 4 * s);
    ell(c, 50 * s, 28 * s, 7 * s, 4 * s, '#a08a5a');
    // other arm holding a pot lid up
    line(c, -14 * s, -8 * s, -34 * s, -22 * s, '#e8b98a', 6 * s);
    ell(c, -38 * s, -26 * s, 10 * s, 3 * s, '#b8b0a0');
    // head + bun + determined face
    circle(c, 0, -36 * s, 14 * s, '#e8b98a');
    circle(c, 0, -50 * s, 8 * s, '#9a8a7a');
    circle(c, -5 * s, -37 * s, 2 * s, '#1a0d02'); circle(c, 6 * s, -37 * s, 2 * s, '#1a0d02');
    c.beginPath(); c.ellipse(1 * s, -29 * s, 5 * s, 3 * s, 0, 0, Math.PI * 2); c.fillStyle = '#5a1a08'; c.fill();
    // steam curls billowing from the pot below her ladle
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.arc(52 * s + i * 4 * s, 8 * s - i * 10 * s, 7 * s + i * 2 * s, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,250,235,' + (0.5 - i * 0.09) + ')'; c.fill();
    }
    c.restore();
  }
  // Henrietta waving a lantern, mouth open shouting.
  function hen(c, x, y, s, dir) {
    c.save(); c.translate(x, y); c.scale(dir || 1, 1);
    shadow(c, 0, 30 * s, 18 * s, 4 * s, 0.28);
    ell(c, 0, 0, 15 * s, 13 * s, '#c98a4a');
    c.beginPath(); c.ellipse(-6 * s, -20 * s, 12 * s, 5 * s, -1.2, 0, Math.PI * 2); c.fillStyle = '#a86a2e'; c.fill();
    circle(c, 10 * s, -14 * s, 9 * s, '#c98a4a');
    poly(c, [[18 * s, -15 * s], [26 * s, -12 * s], [18 * s, -9 * s]], '#f2a007');
    c.beginPath(); c.ellipse(12 * s, -6 * s, 5 * s, 4 * s, 0, 0, Math.PI * 2); c.fillStyle = '#7a1a08'; c.fill();
    circle(c, 12 * s, -17 * s, 2 * s, '#1a0d02');
    // wing raised high waving the lantern
    line(c, 10 * s, -4 * s, 26 * s, -26 * s, '#a86a2e', 5 * s);
    lantern(c, 30 * s, -34 * s, s * 0.9, true);
    c.restore();
  }
  function lantern(c, x, y, s, lit) {
    c.save(); c.translate(x, y);
    rrect(c, -8 * s, -12 * s, 16 * s, 24 * s, 4 * s, lit ? '#ffb830' : '#6a5a3a', '#2a1a08');
    rrect(c, -6 * s, -9 * s, 12 * s, 18 * s, 3 * s, lit ? '#ffe9a0' : '#4a3a22');
    line(c, 0, -16 * s, 0, -12 * s, '#2a1a08', 3 * s);
    if (lit) {
      const g = c.createRadialGradient(0, 0, 2, 0, 0, 34 * s);
      g.addColorStop(0, 'rgba(255,200,80,0.55)'); g.addColorStop(1, 'rgba(255,200,80,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 34 * s, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  // Gus hauling a hay bale on his shoulder, straining.
  function goose(c, x, y, s, dir) {
    c.save(); c.translate(x, y); c.scale(dir || 1, 1); c.rotate(0.12);
    shadow(c, 0, 34 * s, 26 * s, 6 * s, 0.3);
    // hay bale on shoulder
    rrect(c, -26 * s, -44 * s, 44 * s, 22 * s, 6 * s, grad(c, -26 * s, -44 * s, 18 * s, -22 * s, [[0, '#e8c860'], [1, '#b89030']]), '#7a5a18');
    for (let i = 0; i < 5; i++) line(c, -22 * s + i * 9 * s, -44 * s, -20 * s + i * 9 * s, -22 * s, '#8a6a20', 1.5);
    // body leaning under the load, neck stretched, beak open honking
    ell(c, 0, 0, 20 * s, 13 * s, '#f0ead8');
    c.beginPath(); c.ellipse(14 * s, -18 * s, 6 * s, 16 * s, 0.4, 0, Math.PI * 2); c.fillStyle = '#f0ead8'; c.fill();
    circle(c, 20 * s, -32 * s, 9 * s, '#f0ead8');
    poly(c, [[27 * s, -33 * s], [38 * s, -29 * s], [27 * s, -26 * s]], '#f28c13');
    c.beginPath(); c.ellipse(30 * s, -24 * s, 5 * s, 3 * s, 0, 0, Math.PI * 2); c.fillStyle = '#7a1a08'; c.fill();
    circle(c, 22 * s, -35 * s, 2 * s, '#1a0d02');
    // legs straining forward
    line(c, -6 * s, 10 * s, -14 * s, 32 * s, '#f28c13', 4 * s);
    line(c, 6 * s, 10 * s, 16 * s, 32 * s, '#e07a08', 4 * s);
    // wing flapping for balance
    c.beginPath(); c.ellipse(-8 * s, -8 * s, 14 * s, 6 * s, -0.9, 0, Math.PI * 2); c.fillStyle = '#d8d0b8'; c.fill();
    c.restore();
  }
  // Daffodil peeking from behind a sack, eyes wide.
  function duckPeek(c, x, y, s) {
    c.save(); c.translate(x, y);
    circle(c, 0, -14 * s, 11 * s, '#f2e8b0');
    poly(c, [[9 * s, -15 * s], [20 * s, -12 * s], [9 * s, -9 * s]], '#f28c13');
    circle(c, -2 * s, -17 * s, 3 * s, '#fff'); circle(c, -2 * s, -17 * s, 1.6 * s, '#1a0d02');
    circle(c, 5 * s, -17 * s, 3 * s, '#fff'); circle(c, 5 * s, -17 * s, 1.6 * s, '#1a0d02');
    c.beginPath(); c.ellipse(-2 * s, -24 * s, 5 * s, 3 * s, 0, 0, Math.PI * 2); c.fillStyle = '#c9a83a'; c.fill();
    c.restore();
  }
  // Percy tripping over a pumpkin, arms windmilling.
  function pig(c, x, y, s, dir) {
    c.save(); c.translate(x, y); c.scale(dir || 1, 1); c.rotate(0.28);
    shadow(c, 0, 26 * s, 26 * s, 6 * s, 0.3);
    ell(c, 0, 0, 26 * s, 17 * s, '#e8a8b8');
    // windmilling front legs
    line(c, 18 * s, -6 * s, 34 * s, -22 * s, '#e8a8b8', 6 * s);
    line(c, 16 * s, 4 * s, 32 * s, 14 * s, '#d88a9a', 6 * s);
    line(c, -18 * s, 8 * s, -28 * s, 24 * s, '#d88a9a', 6 * s);
    circle(c, 26 * s, -8 * s, 12 * s, '#e8a8b8');
    ell(c, 36 * s, -6 * s, 6 * s, 5 * s, '#d87a8a');
    circle(c, 34 * s, -8 * s, 1.4 * s, '#1a0d02'); circle(c, 38 * s, -8 * s, 1.4 * s, '#1a0d02');
    circle(c, 28 * s, -14 * s, 2.4 * s, '#fff'); circle(c, 28 * s, -14 * s, 1.2 * s, '#1a0d02');
    poly(c, [[14 * s, -16 * s], [20 * s, -26 * s], [24 * s, -14 * s]], '#d88a9a');
    // dust puff where snout nearly hit the dirt
    G.dust(c, 44 * s, 18 * s, 16, 6, 21);
    c.restore();
  }
  // Bramble the goat leaping a fence, hay flying.
  function goat(c, x, y, s, dir) {
    c.save(); c.translate(x, y); c.scale(dir || 1, 1); c.rotate(-0.15);
    shadow(c, 0, 34 * s, 26 * s, 5 * s, 0.22);
    line(c, -14 * s, 6 * s, -28 * s, 24 * s, '#d8d0c0', 5 * s);
    line(c, 14 * s, 6 * s, 28 * s, 22 * s, '#c9c0b0', 5 * s);
    ell(c, 0, 0, 24 * s, 13 * s, '#e8e0d0');
    circle(c, 26 * s, -8 * s, 10 * s, '#e8e0d0');
    poly(c, [[22 * s, -16 * s], [26 * s, -26 * s], [30 * s, -15 * s]], '#8a7a5a');
    poly(c, [[30 * s, -14 * s], [34 * s, -24 * s], [37 * s, -13 * s]], '#8a7a5a');
    circle(c, 28 * s, -10 * s, 2 * s, '#1a0d02');
    c.beginPath(); c.ellipse(34 * s, -2 * s, 4 * s, 3 * s, 0, 0, Math.PI * 2); c.fillStyle = '#5a1a08'; c.fill();
    feather(c, -30 * s, -18 * s, 0.9, 7 * s, '#e8c860');
    c.restore();
  }
  // Waffles the duck surfing a plank.
  function duckSurf(c, x, y, s, dir) {
    c.save(); c.translate(x, y); c.scale(dir || 1, 1); c.rotate(-0.1);
    rrect(c, -26 * s, 14 * s, 52 * s, 7 * s, 3 * s, '#a86a2e', '#5d3410');
    ell(c, 0, 2 * s, 15 * s, 11 * s, '#f2e8b0');
    circle(c, 12 * s, -12 * s, 9 * s, '#f2e8b0');
    poly(c, [[20 * s, -13 * s], [29 * s, -10 * s], [20 * s, -7 * s]], '#f28c13');
    circle(c, 14 * s, -14 * s, 2 * s, '#1a0d02');
    c.beginPath(); c.ellipse(-2 * s, -8 * s, 11 * s, 5 * s, -0.8, 0, Math.PI * 2); c.fillStyle = '#d8c88a'; c.fill();
    c.restore();
  }
  function pumpkin(c, x, y, s, roll) {
    c.save(); c.translate(x, y); if (roll) c.rotate(roll);
    const g = grad(c, -20 * s, -18 * s, 20 * s, 18 * s, [[0, '#f28c13'], [0.6, '#d86a08'], [1, '#a84a02']]);
    ell(c, 0, 0, 22 * s, 17 * s, g);
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(i * 8 * s, 0, 7 * s, 16 * s, 0, 0, Math.PI * 2); c.strokeStyle = 'rgba(120,50,0,0.5)'; c.lineWidth = 1.5; c.stroke(); }
    line(c, 0, -16 * s, 3 * s, -24 * s, '#4a6a1a', 4 * s);
    c.restore();
  }
  function hayBale(c, x, y, s, ang) {
    c.save(); c.translate(x, y); c.rotate(ang || 0);
    rrect(c, -24 * s, -14 * s, 48 * s, 28 * s, 6 * s, grad(c, -24 * s, -14 * s, 24 * s, 14 * s, [[0, '#e8c860'], [1, '#b89030']]), '#7a5a18');
    for (let i = 0; i < 6; i++) line(c, -20 * s + i * 8 * s, -13 * s, -18 * s + i * 8 * s, 13 * s, '#8a6a20', 1.5);
    c.restore();
  }
  // Carving knife mid-flight with motion trail, or quivering stuck in wood.
  function knifeFly(c, x, y, ang, s) {
    c.save(); c.translate(x, y); c.rotate(ang);
    speedLines(c, -34 * s, 0, 3, 30, 'rgba(255,255,255,0.85)');
    poly(c, [[0, -4 * s], [26 * s, 0], [0, 4 * s]], '#d8e0e8');
    line(c, 0, 0, 26 * s, 0, '#fff', 1.5);
    rrect(c, -16 * s, -4 * s, 16 * s, 8 * s, 3 * s, '#3a2410');
    c.restore();
  }
  function knifeStuck(c, x, y, s, t) {
    const wob = Math.sin(t * 14) * 2.5;
    c.save(); c.translate(x + wob, y); c.rotate(0.5 + Math.sin(t * 14) * 0.05);
    poly(c, [[0, -5 * s], [24 * s, 0], [0, 5 * s]], '#d8e0e8');
    rrect(c, -14 * s, -5 * s, 14 * s, 10 * s, 3 * s, '#3a2410');
    line(c, -20 * s, -8 * s, -20 * s, 8 * s, 'rgba(255,255,255,0.7)', 2);
    line(c, -26 * s, -6 * s, -26 * s, 6 * s, 'rgba(255,255,255,0.5)', 2);
    c.restore();
  }
  Object.assign(window.GDRAW, { cook, hen, lantern, goose, duckPeek, pig, goat, duckSurf, pumpkin, hayBale, knifeFly, knifeStuck });
})();
// draw.js part 3 — the staged scenes: crowded barn (shot 3, REVISION-8) and gravy flood (shot 1).
(function () {
  'use strict';
  const G = window.GDRAW;
  const { ell, poly, circle, rrect, line, grad, text, pill, shadow, feather, speedLines, dust, rng } = G;
  function wallPlanks(c, x0, y0, x1, y1, base, dark) {
    c.fillStyle = base; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let y = y0; y < y1; y += 34) {
      c.fillStyle = dark; c.fillRect(x0, y, x1 - x0, 2);
      c.fillStyle = 'rgba(255,220,160,0.08)'; c.fillRect(x0, y + 2, x1 - x0, 3);
    }
    for (let x = x0 + 60; x < x1; x += 130) { c.fillStyle = 'rgba(60,30,5,0.35)'; c.fillRect(x, y0, 2, y1 - y0); }
  }
  function floorBoards(c, y0) {
    const g = grad(c, 0, y0, 0, 720, [[0, '#8a5a28'], [1, '#5d3410']]);
    c.fillStyle = g; c.fillRect(0, y0, 1280, 720 - y0);
    for (let i = 0; i < 9; i++) {
      const x = i * 150 - 40;
      line(c, x, y0, x - 90, 720, 'rgba(40,20,4,0.5)', 3);
      line(c, x + 6, y0, x - 84, 720, 'rgba(255,210,140,0.18)', 2);
    }
    c.fillStyle = 'rgba(255,190,90,0.10)'; c.fillRect(0, y0, 1280, 10);
  }
  function oven(c, x, y, w, h, t) {
    // big stone oven, two glowing doors, flames licking, sparks rising, glow spilling
    const glow = c.createRadialGradient(x + w / 2, y + h * 0.6, 10, x + w / 2, y + h * 0.6, w);
    glow.addColorStop(0, 'rgba(255,150,40,0.5)'); glow.addColorStop(1, 'rgba(255,150,40,0)');
    c.fillStyle = glow; c.beginPath(); c.arc(x + w / 2, y + h * 0.6, w, 0, Math.PI * 2); c.fill();
    rrect(c, x, y, w, h, 10, grad(c, x, y, x + w, y + h, [[0, '#7a6a5a'], [1, '#4a3a28']]), '#241608');
    rrect(c, x + 8, y + 8, w - 16, 34, 6, '#3a2c1c');
    text(c, 'OLD BARN OVEN', x + w / 2, y + 26, 15, '#e8c07a', 'center', true);
    for (let d = 0; d < 2; d++) {
      const dx = x + 22 + d * (w / 2 + 4), dy = y + 56, dw = w / 2 - 26, dh = h - 130;
      rrect(c, dx, dy, dw, dh, 8, '#1a0d02', '#f28c13');
      const fg = grad(c, dx, dy + dh, dx, dy, [[0, '#ff7a10'], [0.6, '#ffb830'], [1, '#fff0a0']]);
      rrect(c, dx + 6, dy + 6, dw - 12, dh - 12, 6, fg);
      // flames licking inside the door
      for (let f = 0; f < 4; f++) {
        const fx = dx + 14 + f * ((dw - 28) / 3), fh = 26 + Math.sin(t * 9 + f * 2 + d) * 10;
        c.beginPath(); c.ellipse(fx, dy + dh - 10, 9, fh / 2, 0, 0, Math.PI * 2);
        c.fillStyle = f % 2 ? 'rgba(255,240,160,0.9)' : 'rgba(255,120,20,0.85)'; c.fill();
      }
      circle(c, dx + dw - 12, dy + 12, 4, '#3a2c1c');
    }
    // heat shimmer waves above the doors
    c.strokeStyle = 'rgba(255,220,160,0.35)'; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(x + 40 + i * 70, y - 6);
      c.bezierCurveTo(x + 50 + i * 70, y - 26 - Math.sin(t * 6 + i) * 6, x + 30 + i * 70, y - 44, x + 44 + i * 70, y - 62);
      c.stroke();
    }
    // sparks and embers rising
    const R = rng(11);
    for (let i = 0; i < 12; i++) {
      const sx = x + R() * w, sy = y - ((t * 30 + i * 23) % 140);
      circle(c, sx, sy, 2 + R() * 2, 'rgba(255,' + (140 + Math.floor(R() * 80)) + ',30,0.9)');
    }
    // warm glow spilling onto the floorboards
    const spill = grad(c, x, y + h, x, y + h + 90, [[0, 'rgba(255,150,40,0.45)'], [1, 'rgba(255,150,40,0)']]);
    c.fillStyle = spill; c.fillRect(x - 20, y + h, w + 80, 90);
  }
  // ---- SHOT 3: the barn kitchen, PACKED (REVISION-8) ----
  // Window bounds: x 1000..1245, y 95..285. Banner: x 380..780, y 78..112 — ends 220 px clear of the window.
  function sceneBarn(c, S, t) {
    wallPlanks(c, 0, 0, 1280, 440, '#7a4a22', 'rgba(50,24,4,0.55)');
    // window top-right with sunset + light shaft + dust motes
    const winX = 1000, winY = 95, winW = 245, winH = 190;
    rrect(c, winX - 10, winY - 10, winW + 20, winH + 20, 8, '#3a2410', '#1a0d02');
    const sky = grad(c, winX, winY, winX, winY + winH, [[0, '#ff9a3d'], [0.55, '#e86a5a'], [1, '#7a3a6a']]);
    c.fillStyle = sky; c.fillRect(winX, winY, winW, winH);
    circle(c, winX + 170, winY + 52, 30, '#fff0b0');
    circle(c, winX + 170, winY + 52, 38, 'rgba(255,240,170,0.25)');
    ell(c, winX + 60, winY + 60, 46, 12, 'rgba(255,220,180,0.7)');
    ell(c, winX + 130, winY + 120, 60, 12, 'rgba(255,200,160,0.6)');
    poly(c, [[winX + 40, winY + winH - 8], [winX + 120, winY + winH - 8], [winX + 80, winY + 150]], '#4a2a1a');
    line(c, winX + winW / 2, winY, winX + winW / 2, winY + winH, '#3a2410', 6);
    line(c, winX, winY + winH / 2, winX + winW, winY + winH / 2, '#3a2410', 6);
    // sunset shaft across the floor
    const shaft = grad(c, winX, winY + winH, 700, 720, [[0, 'rgba(255,190,90,0.35)'], [1, 'rgba(255,190,90,0)']]);
    c.fillStyle = shaft; poly(c, [[winX + 20, winY + winH], [winX + winW, winY + winH], [860, 720], [560, 720]], shaft);
    const R = rng(5);
    for (let i = 0; i < 14; i++) circle(c, 820 + R() * 300, 320 + R() * 300, 1.5 + R() * 2, 'rgba(255,240,190,0.7)');
    floorBoards(c, 440);
    // hay bales stacked on BOTH sides + feed sacks + barrels + crates + pumpkin pile + corn sacks
    G.hayBale(c, 90, 480, 1.1, 0.08); G.hayBale(c, 96, 520, 1.0, -0.05); G.hayBale(c, 200, 500, 0.9, 0.2);
    G.hayBale(c, 1190, 480, 1.1, -0.08); G.hayBale(c, 1185, 520, 1.0, 0.06); G.hayBale(c, 1090, 505, 0.9, -0.15);
    // feed sacks left and right
    for (const sx of [300, 330, 1010, 1045]) {
      rrect(c, sx - 26, 470, 52, 46, 8, '#c9b896', '#7a6a48');
      line(c, sx - 20, 486, sx + 20, 486, '#8a7a58', 2); line(c, sx - 20, 500, sx + 20, 500, '#8a7a58', 2);
    }
    // barrels and crates
    for (const bx of [360, 420]) { rrect(c, bx, 452, 44, 62, 6, '#8a5a28', '#4a2c10'); line(c, bx, 470, bx + 44, 470, '#4a2c10', 3); line(c, bx, 496, bx + 44, 496, '#4a2c10', 3); }
    rrect(c, 960, 470, 56, 44, 4, '#a8763a', '#5d3410'); line(c, 960, 492, 1016, 492, '#5d3410', 3);
    // pumpkin pile right of table
    G.pumpkin(c, 1050, 620, 0.9, 0); G.pumpkin(c, 1095, 640, 0.7, 0.4); G.pumpkin(c, 1075, 585, 0.6, 0);
    // wall shelves with jars, pies and preserves (fills the middle wall band)
    for (const sy of [150, 246]) {
      rrect(c, 360, sy, 600, 12, 3, '#5d3410', '#2c1a06');
      const r2 = rng(sy);
      for (let i = 0; i < 9; i++) {
        const jx = 375 + i * 64, jw = 30 + r2() * 14, jh = 26 + r2() * 18;
        const jc = ['#c96a3a', '#7a9c3a', '#d8a030', '#a84a6a', '#e8c860'][i % 5];
        rrect(c, jx, sy - jh, jw, jh, 5, jc, '#2c1a06');
        rrect(c, jx + 4, sy - jh - 6, jw - 8, 7, 3, '#e8d8b0');
      }
      // a pie on each shelf
      ell(c, 420 + (sy === 150 ? 430 : 90), sy - 8, 26, 9, '#d8a030');
      ell(c, 420 + (sy === 150 ? 430 : 90), sy - 12, 20, 7, '#b87a20');
    }
    // hanging pitchfork, coiled rope, dried herbs, TWO glowing lanterns
    line(c, 380, 300, 380, 390, '#8a6a3a', 5);
    line(c, 368, 330, 392, 330, '#8a6a3a', 4); line(c, 368, 352, 392, 352, '#8a6a3a', 4);
    line(c, 366, 372, 394, 372, '#8a6a3a', 4);
    circle(c, 940, 330, 22, '#c9a860'); circle(c, 940, 330, 13, '#7a4a22');
    for (const hx of [430, 470]) { poly(c, [[hx, 300], [hx + 14, 300], [hx + 10, 350], [hx + 4, 350]], '#4a6a1a'); line(c, hx + 7, 300, hx + 7, 292, '#3a2c1a', 3); }
    G.lantern(c, 700, 330, 1.15, true); G.lantern(c, 880, 320, 1.05, true);
    // oven on the left, alive
    oven(c, 40, 180, 290, 340, t);
    // OVEN: HOT pill ON the oven itself, solid dark bar with padding
    pill(c, 92, 282, 130, 30, 'OVEN: HOT', 15, '#ffd0a0', 'rgba(20,8,2,0.92)');
    // big table centre-bottom, PACKED
    const tx = 380, ty = 480, tw = 600, th = 26;
    rrect(c, tx, ty, tw, th, 6, grad(c, tx, ty, tx, ty + th, [[0, '#a8763a'], [1, '#6a4218']]), '#3a2410');
    for (let i = 0; i < 4; i++) rrect(c, tx + 60 + i * 140, ty + th, 16, 150, 4, '#5d3410');
    // table items: pumpkin dish, corn platter, steaming pie, rolling pin mid-roll, flour puffs, kernels, tipped jug, spoon mid-bounce
    ell(c, 460, ty - 6, 42, 12, '#e8e0d0'); G.pumpkin(c, 460, ty - 18, 0.55, 0.2);
    ell(c, 560, ty - 4, 48, 10, '#c9a860');
    for (let i = 0; i < 8; i++) ell(c, 530 + i * 8, ty - 10 - (i % 3) * 4, 5, 7, i % 2 ? '#f2c230' : '#e8a820');
    ell(c, 680, ty - 8, 40, 12, '#d8a030'); ell(c, 680, ty - 13, 30, 9, '#b87a20');
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(680 + i * 6, ty - 34 - i * 10, 8 + i * 2, 0, Math.PI * 2); c.fillStyle = 'rgba(255,250,235,0.55)'; c.fill(); }
    // rolling pin MID-ROLL with flour puffs
    c.save(); c.translate(800, ty - 14); c.rotate(0.15 + Math.sin(t * 8) * 0.06);
    rrect(c, -34, -7, 68, 14, 7, '#d8b88a', '#7a5a28'); circle(c, -38, 0, 5, '#8a6a3a'); circle(c, 38, 0, 5, '#8a6a3a'); c.restore();
    dust(c, 800, ty - 26, 30, 6, 31); dust(c, 760, ty - 20, 18, 4, 33);
    // scattered corn kernels + tipped jug spilling + spoon mid-bounce
    for (let i = 0; i < 10; i++) ell(c, 520 + i * 34, ty - 2 + (i % 2) * 5, 4, 5, '#f2c230');
    c.save(); c.translate(920, ty - 10); c.rotate(1.2);
    rrect(c, -10, -22, 20, 44, 6, '#7a9cc4', '#24344a'); c.restore();
    ell(c, 940, ty + 2, 22, 5, 'rgba(240,220,160,0.85)'); ell(c, 962, ty + 4, 14, 4, 'rgba(240,220,160,0.7)');
    c.save(); c.translate(620, ty - 34 - Math.abs(Math.sin(t * 6)) * 10); c.rotate(0.7);
    line(c, -14, 0, 14, 0, '#c9c0b0', 4); ell(c, 16, 0, 6, 4, '#c9c0b0'); c.restore();
    // ---- figures, ALL mid-action ----
    // Marge stirring faster at the table, pot bubbling over
    G.cook(c, 430, 415, 1.2, 1);
    ell(c, 500, ty - 6, 34, 10, '#2a2a2a'); ell(c, 500, ty - 10, 28, 8, '#c96a3a');
    for (let i = 0; i < 5; i++) circle(c, 486 + i * 7, ty - 18 - (i % 2) * 5, 4, '#e86a2a');
    // Gobble SPRINTING across the tabletop
    G.turkey(c, 690, ty - 26, 0.85, 1, { lean: 0.5 });
    // Biscuit LEAPING over the table
    G.dog(c, 560, ty - 90, 0.9, 1);
    // Hank LUNGING across the table, hat sliding off
    G.farmer(c, 1010, 400, 1.0, -1);
    // THREE chickens scattering wings-up in different directions
    G.chicken(c, 250, 560, 0.9, -1, '#e8d8b0');
    G.chicken(c, 1150, 420, 0.85, 1, '#d8c090');
    G.chicken(c, 340, 640, 0.8, 1, '#fff0c0');
    // Daffodil peeking from behind a feed sack
    rrect(c, 150, 560, 70, 60, 8, '#c9b896', '#7a6a48');
    G.duckPeek(c, 205, 566, 1.1);
    // Percy tripping over a pumpkin
    G.pumpkin(c, 1130, 660, 0.8, 0.3); G.pig(c, 1150, 610, 0.9, -1);
    // Gus hauling a hay bale on his shoulder
    G.goose(c, 120, 430, 1.0, 1);
    // Henrietta waving a lit lantern from the doorway (right wall, below the window)
    rrect(c, 1150, 300, 90, 140, 6, '#4a2c10', '#1a0d02');
    rrect(c, 1162, 312, 66, 128, 4, '#2c1a06');
    G.hen(c, 1195, 380, 1.0, -1);
    text(c, '"HONK! THE BARN!"', 1195, 300, 13, '#ffe9b0', 'center', true);
    // Marge speech + Hank shout
    pill(c, 330, 350, 150, 28, '"The oven\'s hot!"', 13, '#ffe9b0', 'rgba(20,10,4,0.88)');
    pill(c, 900, 330, 150, 28, '"COME BACK!"', 13, '#ffe9b0', 'rgba(20,10,4,0.88)');
    // TWO knives mid-flight with motion trails + one quivering stuck in the wall
    G.knifeFly(c, 760, 220, -0.5 + Math.sin(t * 5) * 0.08, 1.1);
    G.knifeFly(c, 560, 300, 0.7, 1.0);
    G.knifeStuck(c, 880, 200, 1.0, t);
    // floor lived-in: straw, kernels, feathers, skid marks, rolling pumpkin, feed trail
    for (let i = 0; i < 16; i++) line(c, 300 + i * 52, 660 + (i % 3) * 14, 330 + i * 52, 664 + (i % 3) * 14, '#e8c860', 2);
    for (let i = 0; i < 12; i++) ell(c, 420 + i * 60, 690 - (i % 2) * 8, 4, 5, '#f2c230');
    feather(c, 480, 640, 0.7, 8, '#fff4d0'); feather(c, 820, 670, 2.1, 8, '#e8c07a'); feather(c, 980, 630, 1.2, 7, '#fff4d0');
    line(c, 640, 640, 760, 660, 'rgba(40,20,4,0.45)', 5); line(c, 650, 656, 770, 674, 'rgba(40,20,4,0.35)', 4);
    G.pumpkin(c, 300 + Math.sin(t * 2) * 12, 690, 0.5, t * 0.8);
    for (let i = 0; i < 8; i++) ell(c, 240 + i * 12, 620 + i * 4, 4, 3, '#c9a860');
    // BANNER — shortened, centred in clear wall space LEFT of the window (window starts x1000; banner ends x780)
    rrect(c, 380, 78, 400, 34, 8, '#3a2410', '#f7c873');
    text(c, 'THE OLD BARN — LEG 4', 580, 96, 20, '#ffe9b0', 'center', true);
    // rush name on a solid dark pill in the clear wall gap between the shelves (never over the jars)
    pill(c, 395, 172, 170, 28, 'FEED-TIME RUSH', 14, '#ffb830', 'rgba(20,10,4,0.92)');
  }
  Object.assign(window.GDRAW, { sceneBarn, wallPlanks, floorBoards, oven });
})();
// draw.js part 4 — shot 1 gravy flood, title, shop, run, map, results, caught, escaped.
(function () {
  'use strict';
  const G = window.GDRAW;
  const { ell, poly, circle, rrect, line, grad, text, pill, shadow, feather, speedLines, dust, rng } = G;
  // SHOT 1: THE GREAT GRAVY FLOOD, Leg 3 Pumpkin Patch Dash, deeper dusk, LOW close camera.
  function scenePlay(c, S, t) {
    // dusk sky band (<=15%), moon rising, lantern glow
    const sky = grad(c, 0, 0, 0, 150, [[0, '#3a2050'], [0.5, '#8a3a5a'], [1, '#e86a3a']]);
    c.fillStyle = sky; c.fillRect(0, 0, 1280, 150);
    circle(c, 1080, 70, 34, '#fff0b0'); circle(c, 1080, 70, 46, 'rgba(255,240,170,0.25)');
    ell(c, 200, 60, 70, 14, 'rgba(255,200,160,0.55)'); ell(c, 620, 40, 90, 12, 'rgba(255,190,150,0.45)');
    ell(c, 900, 100, 60, 10, 'rgba(255,210,170,0.4)');
    // pumpkin patch ground, low side angle
    const gnd = grad(c, 0, 140, 0, 720, [[0, '#6a3a1a'], [0.5, '#4a2410'], [1, '#2c1408']]);
    c.fillStyle = gnd; c.fillRect(0, 140, 1280, 580);
    // pumpkin vines: short curling strokes hugging the ground, never long scribbles
    const RV = rng(31);
    for (let i = 0; i < 26; i++) {
      const vx = RV() * 1280, vy = 420 + RV() * 260, vl = 26 + RV() * 30;
      c.strokeStyle = 'rgba(110,180,70,0.55)'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(vx, vy); c.quadraticCurveTo(vx + vl / 2, vy - 12, vx + vl, vy + 4); c.stroke();
      ell(c, vx + vl / 2, vy - 6, 7, 4, 'rgba(90,160,50,0.6)');
    }
    // fence line + lantern posts
    for (let x = 60; x < 1280; x += 150) { rrect(c, x, 150, 14, 90, 3, '#5d3410', '#2c1a06'); }
    line(c, 0, 170, 1280, 165, '#7a4a22', 8); line(c, 0, 205, 1280, 200, '#6a3a1a', 8);
    for (const lx of [220, 700, 1120]) { line(c, lx, 130, lx, 210, '#3a2410', 6); G.lantern(c, lx, 118, 1.2, true); }
    // pumpkins rolling everywhere
    G.pumpkin(c, 180, 300, 1.0, t * 0.5); G.pumpkin(c, 420, 620, 1.2, -t * 0.4); G.pumpkin(c, 900, 260, 0.9, t * 0.6);
    G.pumpkin(c, 1150, 560, 1.1, t * 0.3); G.pumpkin(c, 640, 420, 0.8, -t * 0.5); G.pumpkin(c, 80, 480, 0.9, t * 0.4);
    // THE GRAVY WAVE sweeping the middle of the frame
    const wave = grad(c, 0, 330, 0, 520, [[0, 'rgba(160,90,20,0.95)'], [0.5, '#a85a10'], [1, 'rgba(120,60,8,0.95)']]);
    c.fillStyle = wave;
    c.beginPath(); c.moveTo(0, 380);
    for (let x = 0; x <= 1280; x += 64) c.lineTo(x, 360 + Math.sin(x / 180 + t * 3) * 26);
    c.lineTo(1280, 520); c.lineTo(0, 520); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,220,140,0.35)';
    for (let x = 0; x < 1280; x += 90) ell(c, x + 30, 372 + Math.sin(x / 150 + t * 3) * 22, 26, 7, 'rgba(255,220,140,0.4)');
    // gravy splashes + spray
    const RS = rng(41);
    for (let i = 0; i < 10; i++) circle(c, RS() * 1280, 380 + RS() * 120, 3 + RS() * 6, 'rgba(200,120,30,0.8)');
    // Gobble LARGE in lower frame, GRAVY SLIDING low and leaning, feathers streaming, gravy spraying
    c.save(); c.translate(560, 560); c.rotate(0.18);
    G.turkey(c, 0, 0, 1.5, 1, { lean: 0.55 }); c.restore();
    speedLines(c, 380, 560, 4, 90, 'rgba(255,240,200,0.9)');
    dust(c, 480, 620, 40, 8, 51);
    ell(c, 560, 640, 120, 14, 'rgba(255,210,120,0.4)'); // slide sheen
    text(c, 'GRAVY SLIDE!', 560, 480, 22, '#ffe9b0', 'center', true);
    // Hank waist-deep in the gravy behind Gobble, lunging, knife glinting
    c.save(); c.translate(300, 470); c.scale(1.15, 1);
    ell(c, 0, 60, 60, 18, 'rgba(120,60,8,0.9)');
    G.farmer(c, 0, -20, 1.15, 1); c.restore();
    line(c, 420, 380, 470, 350, '#fff', 3); // knife glint
    G.knifeFly(c, 460, 360, -0.4, 1.0);
    // Biscuit leaping through the wave, water flying
    G.dog(c, 820, 420, 1.1, 1);
    circle(c, 860, 380, 4, 'rgba(200,220,255,0.9)'); circle(c, 880, 400, 3, 'rgba(200,220,255,0.9)');
    // Waffles surfing a loose plank on the gravy
    G.duckSurf(c, 980, 460, 1.1, 1);
    // Bramble leaping the fence with hay flying
    G.goat(c, 180, 220, 1.0, 1);
    // chickens scattering wings-up
    G.chicken(c, 1080, 320, 0.9, -1, '#e8d8b0'); G.chicken(c, 1200, 640, 0.85, 1, '#fff0c0'); G.chicken(c, 120, 620, 0.8, 1, '#d8c090');
    // Henrietta waving a lantern from the fence
    G.hen(c, 700, 180, 1.0, 1);
    // labels on solid dark bars, clear of bursts and meters
    pill(c, 60, 160, 120, 30, 'DECOY', 15, '#ffe9b0', 'rgba(20,10,4,0.9)');
    pill(c, 1080, 160, 140, 30, 'HANK: CLOSE!', 14, '#ffd0a0', 'rgba(20,10,4,0.9)');
    // rush banner on a wooden sign in the field
    rrect(c, 440, 210, 400, 40, 8, '#3a2410', '#f7c873');
    text(c, 'THE GREAT GRAVY FLOOD', 640, 231, 22, '#ffe9b0', 'center', true);
    // corn kernels and feathers flying
    const RK = rng(91);
    for (let i = 0; i < 14; i++) ell(c, 200 + RK() * 900, 240 + RK() * 300, 5, 6, '#f2c230');
    feather(c, 700, 500, 0.8, 9, '#fff4d0'); feather(c, 420, 480, 2.0, 8, '#e8c07a'); feather(c, 950, 380, 1.1, 8, '#fff4d0');
  }
  // SHOT 2: title — whole flock running in a chase line receding into depth, golden cornfield.
  function sceneTitle(c, S, t) {
    const sky = grad(c, 0, 0, 0, 180, [[0, '#ffd98a'], [0.6, '#f7b85a'], [1, '#e88a3a']]);
    c.fillStyle = sky; c.fillRect(0, 0, 1280, 180);
    circle(c, 640, 58, 38, '#fff0b0'); circle(c, 640, 58, 52, 'rgba(255,240,170,0.3)');
    ell(c, 180, 60, 80, 14, 'rgba(255,250,230,0.8)'); ell(c, 1080, 50, 90, 13, 'rgba(255,250,230,0.75)');
    for (let i = 0; i < 5; i++) { const bx = 300 + i * 140; poly(c, [[bx, 62], [bx + 14, 48], [bx + 28, 62]], '#3a2a1a'); }
    // far hills + barn + farmhouse
    ell(c, 200, 190, 320, 60, '#8a9a4a'); ell(c, 1080, 190, 340, 70, '#7a8a3a');
    rrect(c, 90, 110, 130, 80, 6, '#8a3a22', '#3a1a08'); poly(c, [[80, 112], [155, 60], [230, 112]], '#5d2410');
    rrect(c, 1060, 120, 120, 70, 6, '#c9a860', '#5d3410'); poly(c, [[1050, 122], [1120, 78], [1190, 122]], '#7a3a22');
    // golden cornfield road receding to the vanishing point
    const gnd = grad(c, 0, 180, 0, 720, [[0, '#e8b85a'], [1, '#8a5a1a']]);
    c.fillStyle = gnd; c.fillRect(0, 180, 1280, 540);
    poly(c, [[540, 180], [740, 180], [900, 720], [380, 720]], '#c98a3a');
    for (let i = 0; i < 8; i++) { const y = 200 + i * 60; circle(c, 640, y, 4, '#f7e8b0'); }
    // corn rows through the whole middle
    for (let x = 40; x < 1280; x += 90) {
      for (let y = 200; y < 700; y += 70) {
        const h = 30 + (y - 180) / 12;
        line(c, x, y, x - 6, y - h, '#4a7a1a', 4); line(c, x + 10, y, x + 16, y - h, '#5a8a22', 4);
        ell(c, x + 4, y - h - 6, 5, 9, '#f2c230');
      }
    }
    // chase line receding into depth: Gobble front, then chickens, dog, Hank, Marge, Percy
    G.turkey(c, 640, 300, 1.15, 1, { lean: 0.45 });
    G.chicken(c, 560, 360, 0.9, 1, '#e8d8b0'); G.chicken(c, 730, 370, 0.9, -1, '#fff0c0');
    G.dog(c, 620, 470, 1.1, 1); G.farmer(c, 700, 560, 1.25, 1);
    G.cook(c, 480, 560, 1.0, 1); G.pig(c, 830, 600, 0.9, -1);
    feather(c, 600, 260, 0.9, 9, '#fff4d0'); feather(c, 700, 330, 2.0, 8, '#e8c07a');
    speedLines(c, 480, 300, 3, 60, 'rgba(255,255,255,0.8)');
    // big title above the action (kept high so the chase line below stays visible)
    rrect(c, 240, 100, 800, 96, 12, 'rgba(30,14,2,0.72)', '#f7c873');
    text(c, 'GOBBLE INTO THE GOLDEN HOUR', 640, 138, 40, '#ffe9b0', 'center', true);
    text(c, "A Turkey's Seven-Fence 3D Escape From the Thanksgiving Table", 640, 174, 18, '#ffd98a', 'center');
    // 7 legs on a wooden signpost, save slots + controls on fence boards
    rrect(c, 40, 380, 260, 250, 8, 'rgba(58,36,16,0.92)', '#f7c873');
    text(c, 'SEVEN FENCES', 170, 402, 17, '#ffe9b0', 'center', true);
    const legs = ['1. Barnyard Breakout', '2. Cornfield Maze', '3. Pumpkin Patch Dash', '4. The Old Barn', '5. Orchard Sprint', '6. Creek Crossing', '7. Golden Gate'];
    legs.forEach((L, i) => text(c, L, 56, 428 + i * 26, 15, i === 0 ? '#ffb830' : '#f7e8c0', 'left'));
    rrect(c, 980, 380, 260, 120, 8, 'rgba(58,36,16,0.92)', '#f7c873');
    text(c, 'SAVE SLOTS', 1110, 402, 16, '#ffe9b0', 'center', true);
    text(c, 'Slot 1 — empty    Slot 2 — empty', 1110, 432, 13, '#f7e8c0', 'center');
    text(c, 'Slot 3 — empty', 1110, 458, 13, '#f7e8c0', 'center');
    rrect(c, 980, 516, 260, 114, 8, 'rgba(58,36,16,0.92)', '#f7c873');
    text(c, 'CONTROLS', 1110, 538, 16, '#ffe9b0', 'center', true);
    text(c, 'Arrows / WASD run & jump', 1110, 566, 13, '#f7e8c0', 'center');
    text(c, 'Space gobble  Shift feather burst', 1110, 590, 13, '#f7e8c0', 'center');
    text(c, 'PRESS ENTER TO RUN', 640, 655, 22, '#fff', 'center', true);
    pill(c, 40, 640, 220, 30, '"Not today, Hank!"', 14, '#ffe9b0', 'rgba(20,10,4,0.88)');
  }
  Object.assign(window.GDRAW, { scenePlay, sceneTitle });
})();
// draw.js part 5 — shop, generic run, map, results, caught, escaped.
(function () {
  'use strict';
  const G = window.GDRAW;
  const { ell, poly, circle, rrect, line, grad, text, pill, feather, rng } = G;
  function sceneShop(c, S, t) {
    // market-stall shop in perspective, packed
    const sky = grad(c, 0, 0, 0, 200, [[0, '#ffd98a'], [1, '#f7a85a']]);
    c.fillStyle = sky; c.fillRect(0, 0, 1280, 200);
    circle(c, 1100, 70, 40, '#fff0b0');
    ell(c, 200, 60, 80, 13, 'rgba(255,250,230,0.85)'); ell(c, 600, 40, 70, 12, 'rgba(255,250,230,0.8)');
    const gnd = grad(c, 0, 190, 0, 720, [[0, '#c98a3a'], [1, '#7a4a1a']]);
    c.fillStyle = gnd; c.fillRect(0, 190, 1280, 530);
    // stall awning in perspective
    poly(c, [[120, 130], [1160, 130], [1100, 210], [180, 210]], '#c93a2a');
    for (let i = 0; i < 9; i++) poly(c, [[120 + i * 116, 130], [236 + i * 116, 130], [228 + i * 102, 210], [180 + i * 102, 210]], i % 2 ? '#f7e8c0' : '#c93a2a');
    line(c, 120, 130, 180, 210, '#7a1a10', 4); line(c, 1160, 130, 1100, 210, '#7a1a10', 4);
    // stall counter
    rrect(c, 90, 430, 1100, 40, 6, '#8a5a28', '#3a2410');
    rrect(c, 90, 470, 1100, 180, 6, '#6a4218', '#3a2410');
    // 8 upgrades in a row on the counter
    const ups = S.UPGRADES;
    ups.forEach((u, i) => {
      const x = 110 + i * 132, y = 240;
      const owned = S.upgrades[u.id];
      rrect(c, x, y, 118, 170, 8, owned ? '#2c5a2c' : 'rgba(58,36,16,0.95)', owned ? '#7ac87a' : '#f7c873');
      text(c, u.icon, x + 59, y + 30, 19, '#ffe9b0', 'center', true);
      text(c, u.name, x + 59, y + 62, 13, '#ffe9b0', 'center', true);
      const words = u.effect.split(' ');
      let l1 = '', l2 = '';
      words.forEach(w => { if ((l1 + ' ' + w).trim().length < 15) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); });
      text(c, l1, x + 59, y + 88, 11, '#f7e8c0', 'center');
      text(c, l2, x + 59, y + 106, 11, '#f7e8c0', 'center');
      text(c, owned ? 'OWNED' : u.price + ' corn', x + 59, y + 138, 14, owned ? '#a0e8a0' : '#ffb830', 'center', true);
      text(c, '[' + (i + 1) + ']', x + 59, y + 158, 11, '#d8c090', 'center');
    });
    // pick-1-of-3 refit cards
    text(c, 'PICK ONE REFIT CARD', 640, 500, 18, '#ffe9b0', 'center', true);
    S.refitOffer.forEach((rf, i) => {
      const x = 380 + i * 170, y = 520;
      rrect(c, x, y, 150, 120, 8, rf.rarity === 'Rare' ? '#3a2c5a' : 'rgba(58,36,16,0.95)', rf.rarity === 'Rare' ? '#b090ff' : '#f7c873');
      text(c, rf.rarity.toUpperCase(), x + 75, y + 20, 11, rf.rarity === 'Rare' ? '#d0b0ff' : '#d8c090', 'center', true);
      text(c, rf.name, x + 75, y + 46, 14, '#ffe9b0', 'center', true);
      text(c, rf.set, x + 75, y + 70, 11, '#ffd98a', 'center');
      text(c, rf.effect, x + 75, y + 92, 11, '#f7e8c0', 'center');
      text(c, 'press ' + (i + 1), x + 75, y + 112, 11, '#d8c090', 'center');
    });
    // Marge mid-counting coins, coins mid-toss (kept left of the upgrade cards)
    G.cook(c, 55, 400, 0.8, 1);
    circle(c, 60, 300 + Math.sin(t * 5) * 8, 8, '#f2c230'); circle(c, 80, 282, 7, '#f2c230'); circle(c, 40, 318, 7, '#e8a820');
    // flock advice mid-gesture: Henrietta pointing at the refit cards from the clear right side
    G.hen(c, 1150, 590, 0.9, -1);
    pill(c, 1020, 540, 220, 30, '"Wing Boots first!"', 13, '#ffe9b0', 'rgba(20,10,4,0.88)');
    G.goose(c, 60, 600, 0.9, 1);
    pill(c, 60, 540, 180, 30, '"HONK! Knife!"', 13, '#ffe9b0', 'rgba(20,10,4,0.88)');
    // route map strip + corn balance + save slots
    rrect(c, 90, 660, 700, 44, 8, 'rgba(30,14,2,0.8)', '#f7c873');
    text(c, 'ROUTE: 1 Barnyard > 2 Cornfield > 3 Pumpkin > 4 Barn > 5 Orchard > 6 Creek > 7 Golden Gate', 440, 683, 13, '#f7e8c0', 'center');
    pill(c, 820, 660, 180, 44, 'CORN: ' + S.corn, 16, '#ffe9b0', 'rgba(20,10,4,0.9)');
    pill(c, 1020, 660, 170, 44, 'SAVE [S]  MAP [M]', 13, '#ffe9b0', 'rgba(20,10,4,0.9)');
    // stall title on a solid dark bar above the awning (never over the stripes)
    rrect(c, 440, 92, 400, 34, 8, 'rgba(30,14,2,0.85)', '#f7c873');
    text(c, 'MARKET STALL — BETWEEN LEGS', 640, 110, 19, '#ffe9b0', 'center', true);
  }
  // Generic pseudo-3D chase run (legs 1,2,5,6,7): road receding, parallax, Gobble away from camera.
  function sceneRun(c, S, t) {
    const leg = S.LEGS[S.legIndex];
    const sky = grad(c, 0, 0, 0, 170, [[0, leg.sky[0]], [1, leg.sky[1]]]);
    c.fillStyle = sky; c.fillRect(0, 0, 1280, 170);
    circle(c, 1020, 70, 38, '#fff0b0'); circle(c, 1020, 70, 54, 'rgba(255,240,170,0.28)');
    ell(c, 180, 60, 80, 13, 'rgba(255,250,230,0.8)'); ell(c, 560, 45, 70, 11, 'rgba(255,250,230,0.7)');
    for (let i = 0; i < 4; i++) { const bx = 300 + i * 150; poly(c, [[bx, 110], [bx + 12, 98], [bx + 24, 110]], '#3a2a1a'); }
    ell(c, 220, 180, 300, 55, leg.hill); ell(c, 1060, 180, 320, 60, leg.hill);
    // mid farm buildings
    rrect(c, 80, 110, 120, 70, 6, '#8a3a22', '#3a1a08'); poly(c, [[70, 112], [140, 62], [210, 112]], '#5d2410');
    rrect(c, 1080, 120, 110, 60, 6, '#c9a860', '#5d3410');
    // perspective ground + road + dotted route line
    const gnd = grad(c, 0, 170, 0, 720, [[0, leg.ground[0]], [1, leg.ground[1]]]);
    c.fillStyle = gnd; c.fillRect(0, 170, 1280, 550);
    poly(c, [[560, 170], [720, 170], [920, 720], [360, 720]], leg.road);
    for (let i = 0; i < 10; i++) { const y = 190 + i * 55; circle(c, 640, y, 4, '#f7e8b0'); }
    // fences + grass whipping past in the foreground
    const RG = rng(71);
    for (let x = 40; x < 1280; x += 170) { rrect(c, x, 300 + (x % 300), 12, 80, 3, '#5d3410'); }
    for (let i = 0; i < 24; i++) { const gx = RG() * 1280, gy = 420 + RG() * 280; line(c, gx, gy, gx - 5, gy - 22 - RG() * 14, '#4a7a1a', 3); }
    // hazards + pickups scattered in depth
    S.world.pickups.forEach(p => {
      const s = p.z; ell(c, p.x, p.y, 7 * s, 8 * s, p.kind === 'gold' ? '#ffd700' : '#f2c230');
      if (p.kind === 'gold') circle(c, p.x, p.y, 12 * s, 'rgba(255,215,0,0.3)');
    });
    S.world.hazards.forEach(h => {
      if (h.kind === 'fence') { rrect(c, h.x - 30 * h.z, h.y - 40 * h.z, 60 * h.z, 40 * h.z, 4, '#7a4a22', '#3a2410'); }
      else if (h.kind === 'hay') G.hayBale(c, h.x, h.y, h.z, 0.2);
      else if (h.kind === 'trap') { poly(c, [[h.x - 20 * h.z, h.y], [h.x, h.y - 16 * h.z], [h.x + 20 * h.z, h.y]], '#8a8a8a'); }
      else if (h.kind === 'knife') G.knifeFly(c, h.x, h.y, -0.5, h.z);
      else if (h.kind === 'oven') { rrect(c, h.x - 26 * h.z, h.y - 30 * h.z, 52 * h.z, 30 * h.z, 4, '#ff7a10', '#7a1a08'); }
    });
    // gravy puddles with sheen + slide lines
    S.world.puddles.forEach(p => {
      ell(c, p.x, p.y, 46 * p.z, 13 * p.z, 'rgba(160,90,20,0.9)');
      ell(c, p.x, p.y - 2, 38 * p.z, 9 * p.z, 'rgba(255,210,120,0.5)');
      if (S.sliding) { line(c, p.x - 60, p.y, p.x + 60, p.y, 'rgba(255,240,200,0.8)', 3); }
    });
    // feather burst decoy + explosion
    if (S.burstFx > 0) {
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; feather(c, 640 + Math.cos(a) * 60, 380 + Math.sin(a) * 40, a, 10, '#fff4d0'); }
      circle(c, 640, 380, 30 + (1 - S.burstFx) * 40, 'rgba(255,240,200,0.25)');
      G.turkey(c, 700, 380, 0.7, 1, { lean: 0.2 });
      pill(c, 560, 300, 160, 30, 'FEATHER BURST!', 15, '#ffe9b0', 'rgba(20,10,4,0.9)');
    }
    // Gobble sprinting away into the screen, Hank + Biscuit looming behind (bigger, closer to camera)
    const gx = 640 + S.lane * 150;
    G.turkey(c, gx, 470, 1.15, 1, { lean: 0.45 });
    if (S.sliding) { text(c, 'GRAVY SLIDE!', gx, 380, 20, '#ffe9b0', 'center', true); speedLines(c, gx - 90, 470, 3, 70, 'rgba(255,240,200,0.9)'); }
    G.farmer(c, 300, 600, 1.5, 1);
    G.dog(c, 980, 590, 1.2, 1);
    // rush banner on a fence board in the world
    if (S.rush) {
      rrect(c, 420, 200, 440, 38, 8, '#3a2410', '#f7c873');
      text(c, S.rush.name, 640, 220, 20, '#ffe9b0', 'center', true);
      text(c, S.rush.line, 640, 252, 13, '#ffd98a', 'center');
    }
    // leg label + distance on a wooden sign
    pill(c, 24, 640, 300, 34, leg.name.toUpperCase() + '  •  ' + Math.floor(S.distance) + 'm', 14, '#ffe9b0', 'rgba(20,10,4,0.88)');
  }
  function sceneMap(c, S, t) {
    const sky = grad(c, 0, 0, 0, 200, [[0, '#ffd98a'], [1, '#f7a85a']]);
    c.fillStyle = sky; c.fillRect(0, 0, 1280, 200);
    const gnd = grad(c, 0, 190, 0, 720, [[0, '#c9a85a'], [1, '#7a5a1a']]);
    c.fillStyle = gnd; c.fillRect(0, 190, 1280, 530);
    text(c, 'THE FARM ROUTE — SEVEN FENCES TO FREEDOM', 640, 90, 30, '#3a1a08', 'center', true);
    // route path with 7 fence markers
    c.strokeStyle = '#7a4a22'; c.lineWidth = 6; c.setLineDash([10, 8]);
    c.beginPath(); c.moveTo(120, 600);
    S.LEGS.forEach((L, i) => { const x = 140 + i * 170, y = 520 - (i % 2) * 120; c.lineTo(x, y); });
    c.stroke(); c.setLineDash([]);
    S.LEGS.forEach((L, i) => {
      const x = 140 + i * 170, y = 520 - (i % 2) * 120;
      const done = S.legsCleared.includes(i);
      circle(c, x, y, 34, done ? '#2c7a2c' : (i === S.nextLeg ? '#ffb830' : '#8a5a28'), '#3a2410');
      text(c, done ? 'DONE' : String(i + 1), x, y, 15, '#fff', 'center', true);
      text(c, L.name, x, y + 52, 13, '#3a1a08', 'center', true);
      text(c, '[' + (i + 1) + ']', x, y + 70, 11, '#5d3410', 'center');
    });
    G.turkey(c, 140 + S.nextLeg * 170, 440 - (S.nextLeg % 2) * 120, 0.9, 1, { lean: 0.4 });
    // flock portraits + quotes
    const quotes = [['Henrietta', '"Flap like you mean it!"'], ['Gus', '"HONK! Knife!"'], ['Daffodil', '"Follow the logs!"'], ['Percy', '"I will block him!"']];
    quotes.forEach((q, i) => {
      const x = 120 + i * 300, y = 300;
      rrect(c, x, y, 260, 56, 8, 'rgba(58,36,16,0.92)', '#f7c873');
      text(c, q[0] + '  ' + q[1], x + 130, y + 29, 14, '#ffe9b0', 'center', true);
    });
    pill(c, 40, 640, 260, 36, 'CORN: ' + S.corn + '   SCORE: ' + S.score, 14, '#ffe9b0', 'rgba(20,10,4,0.88)');
    pill(c, 940, 640, 300, 36, 'SHOP [B]   SAVE [S]   MUTE [M]', 14, '#ffe9b0', 'rgba(20,10,4,0.88)');
    text(c, 'Press a leg number to run it — or ENTER for the next leg', 640, 690, 16, '#3a1a08', 'center', true);
  }
  function sceneResults(c, S, t) {
    c.fillStyle = '#2c1a08'; c.fillRect(0, 0, 1280, 720);
    const gnd = grad(c, 0, 300, 0, 720, [[0, '#c98a3a'], [1, '#7a4a1a']]);
    c.fillStyle = gnd; c.fillRect(0, 300, 1280, 420);
    G.turkey(c, 640, 300, 1.3, 1, { lean: 0.2 });
    G.chicken(c, 480, 340, 0.9, 1, '#e8d8b0'); G.chicken(c, 800, 340, 0.9, -1, '#fff0c0');
    G.dog(c, 380, 420, 1.0, 1); G.goose(c, 900, 420, 1.0, -1);
    const RF = rng(61);
    for (let i = 0; i < 20; i++) feather(c, RF() * 1280, 60 + RF() * 240, RF() * 3, 8, '#fff4d0');
    text(c, 'LEG COMPLETE!', 640, 90, 40, '#ffe9b0', 'center', true);
    text(c, 'GRADE ' + S.lastGrade + '    SCORE ' + S.score + '    CORN ' + S.corn + '    BEST COMBO x' + S.bestCombo, 640, 140, 20, '#ffd98a', 'center', true);
    // score-by-leg bar chart
    rrect(c, 240, 420, 800, 200, 10, 'rgba(58,36,16,0.95)', '#f7c873');
    text(c, 'SCORE BY LEG', 640, 446, 16, '#ffe9b0', 'center', true);
    S.LEGS.forEach((L, i) => {
      const v = S.legScores[i] || 0, h = Math.min(110, v / 12);
      const x = 280 + i * 108;
      c.fillStyle = S.legsCleared.includes(i) ? '#ffb830' : '#5d4a2a';
      c.fillRect(x, 560 - h, 60, h);
      text(c, String(i + 1), x + 30, 580, 13, '#f7e8c0', 'center');
      if (v) text(c, String(v), x + 30, 556 - h, 12, '#ffe9b0', 'center');
    });
    text(c, 'RUSHES ' + S.rushesDone + '/6    FEATS: ' + (S.feats.length ? S.feats.join(', ') : 'none yet'), 640, 650, 15, '#f7e8c0', 'center', true);
    text(c, 'ENTER — next leg    M — map    B — shop', 640, 684, 15, '#ffe9b0', 'center', true);
  }
  function sceneCaught(c, S, t) {
    c.fillStyle = '#1a0d02'; c.fillRect(0, 0, 1280, 720);
    G.oven(c, 80, 150, 320, 360, t);
    G.farmer(c, 700, 420, 1.5, 1);
    G.turkey(c, 640, 480, 1.0, 1, { lean: 0.1 });
    G.cook(c, 1000, 420, 1.1, -1);
    text(c, 'ON THE MENU…', 640, 90, 44, '#ffb830', 'center', true);
    text(c, 'Hank got you! ' + S.caughtReason, 640, 140, 20, '#ffe9b0', 'center', true);
    text(c, 'Score ' + S.score + '   Corn ' + S.corn + '   Legs cleared ' + S.legsCleared.length + '/7', 640, 180, 18, '#f7e8c0', 'center', true);
    text(c, 'R — retry the leg    M — back to map    ENTER — restart', 640, 660, 18, '#ffe9b0', 'center', true);
  }
  function sceneEscaped(c, S, t) {
    const sky = grad(c, 0, 0, 0, 300, [[0, '#ffd98a'], [0.6, '#f7a85a'], [1, '#c96a3a']]);
    c.fillStyle = sky; c.fillRect(0, 0, 1280, 300);
    circle(c, 640, 130, 52, '#fff0b0');
    const gnd = grad(c, 0, 290, 0, 720, [[0, '#7a9a4a'], [1, '#3a5a1a']]);
    c.fillStyle = gnd; c.fillRect(0, 290, 1280, 430);
    // golden gate
    rrect(c, 480, 220, 26, 220, 6, '#7a4a22', '#3a2410'); rrect(c, 774, 220, 26, 220, 6, '#7a4a22', '#3a2410');
    rrect(c, 460, 210, 360, 30, 8, '#ffb830', '#7a4a22');
    text(c, 'GOLDEN GATE', 640, 226, 20, '#3a1a08', 'center', true);
    G.turkey(c, 640, 420, 1.4, 1, { lean: 0.3 });
    G.chicken(c, 460, 480, 0.9, 1, '#e8d8b0'); G.chicken(c, 820, 480, 0.9, -1, '#fff0c0');
    G.dog(c, 380, 560, 1.0, 1); G.goose(c, 900, 560, 1.0, -1);
    const RF2 = rng(81);
    for (let i = 0; i < 16; i++) feather(c, RF2() * 1280, 80 + RF2() * 260, RF2() * 3, 8, '#fff4d0');
    text(c, 'FREE! The Wild Woods welcome you.', 640, 90, 36, '#3a1a08', 'center', true);
    text(c, 'FINAL GRADE ' + S.lastGrade + '   FINAL SCORE ' + S.score + '   RUSHES ' + S.rushesDone + '/6', 640, 150, 19, '#3a1a08', 'center', true);
    text(c, 'ENTER — run again    M — map', 640, 680, 18, '#3a1a08', 'center', true);
  }
  Object.assign(window.GDRAW, { sceneShop, sceneRun, sceneMap, sceneResults, sceneCaught, sceneEscaped });
})();
