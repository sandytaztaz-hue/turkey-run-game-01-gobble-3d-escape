// Gobble Past Moonrise — real low-poly 3D renderer (Three.js, procedural).
// Every model is built from primitives (spheres, boxes, cones, capsules)
// with flat-shaded warm materials, a warm sun with soft shadows, cool
// ambient fill and orange point lights at the ovens and lantern. The 2D
// canvas stays on top for the HUD, speech bubbles and screen panels; this
// module paints the world behind it. Deterministic: no Math.random, no
// Date — positions come from fixed index hashes and the game's fixed clock.
import * as THREE from 'three';

// screen px -> world units (85 px per unit, ground line y=0 at px 596)
export const PX = 85;
export const wx = (px) => (px - 640) / PX;
export const wy = (pxY) => (596 - pxY) / PX;

let renderer = null;
let failed = false;
let scene = null;
let camera = null;

export function threeAvailable() {
  return !failed && ensureRenderer();
}

function ensureRenderer() {
  if (renderer) return true;
  if (failed) return false;
  try {
    const canvas = document.getElementById('gl');
    if (!canvas) { failed = true; return false; }
    // antialias on: the canvas is never composited (it is display:none and
    // blitted into the 2D canvas), so MSAA costs only the render itself.
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(1280, 720, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    // Orthographic diorama camera: a fixed side view with depth. The
    // lookAt height puts the ground line at ~640px and a 1.5-scale turkey's
    // head top at ~400px, clear of the HUD and the title panels.
    camera = new THREE.OrthographicCamera(-7.6, 7.6, 4.3, -4.3, 0.1, 100);
    camera.position.set(0, 7.06, 13.5);
    camera.lookAt(0, 3.46, -0.5);
    // debug hook: live render timing for the perf governor
    window.__threePerf = () => ({ renderCount, renderMsAvg: Math.round(renderMsAvg), lowPerf, slowBlit, blitMsAvg: Math.round(blitMsAvg) });
    return true;
  } catch (e) {
    failed = true;
    return false;
  }
}

// deterministic hash from an index (no Math.random anywhere)
export function prand(i) {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// ---- cached geometries / materials ---------------------------------------
const geoCache = new Map();
function geo(key, make) {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}
const boxG = (w, h, d) => geo('b' + w + ',' + h + ',' + d, () => new THREE.BoxGeometry(w, h, d));
const sphG = (r, a, b) => geo('s' + r + ',' + a + ',' + b, () => new THREE.SphereGeometry(r, a || 14, b || 10));
const cylG = (rt, rb, h, s) => geo('c' + rt + ',' + rb + ',' + h + ',' + s, () => new THREE.CylinderGeometry(rt, rb, h, s || 12));
const coneG = (r, h, s) => geo('k' + r + ',' + h + ',' + s, () => new THREE.ConeGeometry(r, h, s || 12));
const capG = (r, l, s) => geo('p' + r + ',' + l + ',' + s, () => new THREE.CapsuleGeometry(r, l, 4, s || 10));
const planeG = (w, h) => geo('pl' + w + ',' + h, () => new THREE.PlaneGeometry(w, h));

const matCache = new Map();
function mat(color, o) {
  o = o || {};
  const key = color + '|' + (o.emissive || 0) + '|' + (o.ei || 0) + '|' + (o.rough == null ? 0.85 : o.rough) + '|' + (o.metal || 0) + '|' + (o.flat === false ? 0 : 1) + '|' + (o.op == null ? 1 : o.op);
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, flatShading: o.flat !== false,
      roughness: o.rough == null ? 0.85 : o.rough,
      metalness: o.metal || 0,
      emissive: o.emissive || 0x000000,
      emissiveIntensity: o.ei || 0,
      transparent: o.op != null && o.op < 1,
      opacity: o.op == null ? 1 : o.op,
    });
    matCache.set(key, m);
  }
  return m;
}
function basic(color, o) {
  o = o || {};
  const key = 'basic' + color + '|' + (o.op == null ? 1 : o.op);
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, transparent: o.op != null && o.op < 1, opacity: o.op == null ? 1 : o.op, fog: o.fog !== false, side: o.side || THREE.FrontSide });
    matCache.set(key, m);
  }
  return m;
}

// mesh helper: geometry, material, position, rotation, scale, shadow flags
function mesh(g, m, x, y, z, o) {
  o = o || {};
  const q = new THREE.Mesh(g, m);
  q.position.set(x || 0, y || 0, z || 0);
  if (o.rx) q.rotation.x = o.rx;
  if (o.ry) q.rotation.y = o.ry;
  if (o.rz) q.rotation.z = o.rz;
  if (o.s) q.scale.set(o.s, o.s, o.s);
  else if (o.sx || o.sy || o.sz) q.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
  q.castShadow = o.cast !== false;
  q.receiveShadow = !!o.recv;
  return q;
}
function grp(children, x, y, z, o) {
  const g = new THREE.Group();
  for (const c of children) g.add(c);
  g.position.set(x || 0, y || 0, z || 0);
  if (o) {
    if (o.rx) g.rotation.x = o.rx;
    if (o.ry) g.rotation.y = o.ry;
    if (o.rz) g.rotation.z = o.rz;
    if (o.s) g.scale.set(o.s, o.s, o.s);
  }
  return g;
}

// ---- runtime canvas textures (deterministic, generated in-page) -----------
const texCache = new Map();
function canvasTex(key, w, h, draw) {
  let t = texCache.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}
function skyTexture(colors) {
  const key = 'sky' + colors.join(',');
  return canvasTex(key, 16, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, colors[0]);
    gr.addColorStop(0.55, colors[1]);
    gr.addColorStop(1, colors[2]);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
}
function tileTexture() {
  return canvasTex('tile', 256, 256, (g) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 ? '#c4966e' : '#f0debe';
      g.fillRect(x * 64, y * 64, 64, 64);
      g.fillStyle = 'rgba(120,80,40,0.5)';
      g.fillRect(x * 64, y * 64, 64, 3);
      g.fillRect(x * 64, y * 64, 3, 64);
    }
    g.fillStyle = 'rgba(255,170,60,0.10)';
    g.fillRect(0, 180, 256, 76);
  });
}
function woodTexture() {
  return canvasTex('wood', 256, 256, (g, w, h) => {
    g.fillStyle = '#6e4520';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) {
      g.fillStyle = y % 2 ? '#7d5226' : '#65401c';
      g.fillRect(0, y * 32, w, 30);
      g.strokeStyle = 'rgba(50,26,8,0.5)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(0, y * 32 + 16);
      g.bezierCurveTo(80, y * 32 + 19, 170, y * 32 + 13, 256, y * 32 + 17);
      g.stroke();
    }
  });
}

// ---- scene scaffold -------------------------------------------------------
function startScene(skyColors, opts) {
  opts = opts || {};
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color(skyColors[2]), 20, 46);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(58, 20, 14),
    new THREE.MeshBasicMaterial({ map: skyTexture(skyColors), side: THREE.BackSide, fog: false })
  );
  dome.position.set(0, 0, -6);
  scene.add(dome);
  const hemi = new THREE.HemisphereLight(
    new THREE.Color(opts.night ? 0x4a5a8a : 0xffd9a0),
    new THREE.Color(opts.night ? 0x1a1410 : 0x6e4a22),
    opts.night ? 0.55 : 0.85
  );
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(opts.night ? 0x9ab0ff : 0xffd9a0, opts.night ? 0.9 : 1.9);
  sun.position.set(7, 11, 7);
  sun.castShadow = !lowPerf;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -4;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 34;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  return scene;
}

function addSunMoon(leg, t) {
  const night = leg.time === 'night';
  const x = 6.4, y = night ? 6.6 : 6.2, z = -13;
  const glow = mesh(sphG(1.5, 16, 12), basic(night ? 0xc9d2f2 : 0xffe9a0, { op: 0.28, fog: false }), x, y, z, { cast: false });
  const disc = mesh(sphG(0.85, 16, 12), basic(night ? 0xeef1ff : 0xffdf8a, { fog: false }), x, y, z, { cast: false });
  scene.add(glow, disc);
  if (night) {
    scene.add(mesh(sphG(0.18, 8, 6), basic(0xd5dcf2, { fog: false }), x - 0.3, y - 0.15, z + 0.8, { cast: false }));
    scene.add(mesh(sphG(0.12, 8, 6), basic(0xd5dcf2, { fog: false }), x + 0.25, y + 0.3, z + 0.8, { cast: false }));
  }
  // stars on night legs, fixed positions
  if (night) {
    for (let i = 0; i < 46; i++) {
      const sx = -11 + prand(i * 3) * 22;
      const sy = 3.5 + prand(i * 3 + 1) * 6.5;
      const sz = -12 - prand(i * 3 + 2) * 4;
      scene.add(mesh(sphG(0.05, 6, 4), basic(0xffffff, { op: 0.55 + 0.4 * prand(i), fog: false }), sx, sy, sz, { cast: false }));
    }
  }
}

function addGround(color, opts) {
  opts = opts || {};
  const g = new THREE.Mesh(planeG(70, 34), mat(color, { rough: 0.95 }));
  g.rotation.x = -Math.PI / 2;
  g.position.set(0, 0, -4);
  g.receiveShadow = true;
  scene.add(g);
  // far hills: flattened dark mounds for depth
  for (let i = 0; i < 3; i++) {
    const hx = -9 + i * 9;
    const hill = mesh(sphG(5.5, 12, 8), mat(opts.hill || 0x5a3a1a, { rough: 1 }), hx, -0.4, -11, { sx: 1.4, sy: 0.35, sz: 0.8, cast: false });
    scene.add(hill);
  }
}

function addFence(z, x0, x1) {
  const g = new THREE.Group();
  const n = Math.floor((x1 - x0) / 1.3);
  for (let i = 0; i <= n; i++) {
    const px = x0 + i * 1.3;
    g.add(mesh(boxG(0.14, 1.0, 0.14), mat(0x4a2c12), px, 0.5, 0, {}));
  }
  for (const ry of [0.42, 0.78]) {
    g.add(mesh(boxG(x1 - x0, 0.09, 0.06), mat(0x5a3a1a), (x0 + x1) / 2, ry, 0, {}));
  }
  g.position.z = z;
  scene.add(g);
}

// ---- shared realistic eye ------------------------------------------------
// One low-poly eye, readable at screenshot scale: a white eyeball volume
// proud of the face, a coloured iris, a dark pupil, a bright specular
// highlight, an upper eyelid shell, and an optional brow ridge. The eye is
// built on the camera side of the head (mirrored to both sides only for
// Hank — see below): the far eye would sit inside the head silhouette and
// be occluded by the head, so it is skipped. Gaze is a +x
// (forward) offset of iris/pupil, so the eye looks along the run/lunge.
function makeEye(o) {
  const r = o.r;
  const gz = (o.gaze == null ? 0.3 : o.gaze) * r; // forward gaze, +x
  const parts = [];
  // Near side only by default: the far eye sits inside the head silhouette
  // and is occluded by the head, so drawing it only costs SwiftShader
  // frames. Only Hank gets both sides — his kitchen-tableau staging flips
  // him with rotation.y = PI, which swaps which side faces the camera.
  const sides = o.both ? [1, -1] : [1];
  for (const side of sides) {
    const z = o.z * side;
    const fz = side; // +1 toward camera on the near side, -1 on the far side
    // eyeball: white, slightly flattened, proud of the face surface
    parts.push(mesh(sphG(1, 14, 10), mat(0xffffff, { rough: 0.22 }), o.x, o.y, z,
      { sx: r, sy: r, sz: r * 0.72, cast: false }));
    // amber/dark ring behind the iris (birds + dog), peeking around it
    if (o.ring) {
      parts.push(mesh(sphG(1, 12, 8), mat(o.ring, { rough: 0.35 }), o.x + gz, o.y, z + fz * r * 0.52,
        { sx: r * 0.72, sy: r * 0.72, sz: r * 0.3, cast: false }));
    }
    // coloured iris, set into the front of the eyeball
    parts.push(mesh(sphG(1, 12, 8), mat(o.iris, { rough: 0.35 }), o.x + gz, o.y, z + fz * r * 0.58,
      { sx: r * 0.6, sy: r * 0.6, sz: r * 0.3, cast: false }));
    // dark pupil, proud of the iris
    parts.push(mesh(sphG(1, 10, 8), mat(0x140a04, { rough: 0.25 }), o.x + gz * 1.3, o.y, z + fz * r * 0.85,
      { sx: r * 0.32, sy: r * 0.32, sz: r * 0.3, cast: false }));
    // tiny bright specular highlight, up-forward on the pupil
    parts.push(mesh(sphG(1, 8, 6), mat(0xffffff, { emissive: 0xffffff, ei: 0.7, rough: 0.1 }),
      o.x + gz * 1.2 + r * 0.16, o.y + r * 0.34, z + fz * r * 0.98,
      { sx: r * 0.17, sy: r * 0.17, sz: r * 0.15, cast: false }));
    // upper eyelid: a feather/skin-coloured shell over the top of the
    // eyeball, behind the iris/pupil so they stay visible in front of it
    parts.push(mesh(sphG(1, 12, 8), mat(o.lid, { rough: 0.85 }), o.x, o.y + r * 0.85, z + fz * r * 0.08,
      { sx: r * 1.12, sy: r * 0.55, sz: r * 0.62, cast: false }));
    // brow ridge (Hank + Marge): a heavy angled bar above the lid
    if (o.brow) {
      parts.push(mesh(boxG(r * 2.3, r * 0.38, r * 0.5), mat(o.brow, { rough: 0.9 }),
        o.x + r * 0.1, o.y + r * 1.35, z + fz * r * 0.22, { rz: -0.18, cast: false }));
    }
  }
  return parts;
}

// ---- characters -----------------------------------------------------------
export function makeTurkey(s, phase, sliding, ghost) {
  const body = mat(0xa8622a);
  const dark = mat(0x8a4a1a);
  const light = mat(0xc98a4a);
  const cream = mat(0xf2ead8);
  const parts = [];
  // tail fan: five flattened feathers fanning up behind the body, clear
  // of the body sphere so the fan reads from the side
  for (let i = 0; i < 5; i++) {
    const a = -0.6 + i * 0.3;
    const f = mesh(sphG(0.27, 10, 8), i % 2 ? mat(0xb06a2e) : dark,
      -0.88 - Math.abs(i - 2) * 0.04, 1.32 + Math.abs(i - 2) * -0.06, (i - 2) * 0.09,
      { sx: 0.5, sy: 1.35, sz: 0.2, rz: 0.85 + a * 0.4 });
    parts.push(f);
    const tip = mesh(sphG(0.1, 8, 6), cream,
      -1.06 - Math.abs(i - 2) * 0.03, 1.68 - Math.abs(i - 2) * 0.1, (i - 2) * 0.09,
      { sx: 1, sy: 1.2, sz: 0.5, rz: 0.85 + a * 0.4 });
    parts.push(tip);
  }
  // body + belly
  parts.push(mesh(sphG(0.55, 16, 12), body, 0, 0.95, 0, { sx: 1.15, sy: 0.95, sz: 0.8 }));
  parts.push(mesh(sphG(0.4, 12, 10), light, 0.14, 0.82, 0.06, { sx: 1, sy: 0.85, sz: 0.7 }));
  // wing on the camera side, mid-flap
  const flap = Math.sin(phase * 1.6) * 0.12;
  parts.push(mesh(sphG(0.3, 12, 10), dark, 0.02, 1.0, 0.4, { sx: 1.1, sy: 0.7, sz: 0.28, rz: -0.4 + flap }));
  parts.push(mesh(sphG(0.2, 10, 8), mat(0xc98a3a), 0.1, 1.02, 0.48, { sx: 1, sy: 0.6, sz: 0.2, rz: -0.4 + flap }));
  // neck + head
  parts.push(mesh(cylG(0.09, 0.12, 0.4, 8), body, 0.55, 1.38, 0, { rz: -0.35 }));
  parts.push(mesh(sphG(0.24, 14, 10), mat(0xb06a2e), 0.64, 1.64, 0, {}));
  // beak, wattle, snood
  parts.push(mesh(coneG(0.09, 0.32, 8), mat(0xe8a020), 0.95, 1.62, 0, { rz: -Math.PI / 2 }));
  parts.push(mesh(sphG(0.09, 8, 6), mat(0xd43d2a), 0.78, 1.44, 0, { sx: 0.7, sy: 1.3, sz: 0.7 }));
  parts.push(mesh(sphG(0.05, 8, 6), mat(0xd43d2a), 0.68, 1.86, 0, { sy: 1.4 }));
  // Gobble's eye: big amber-brown eye, gazing forward along the run
  parts.push(...makeEye({ x: 0.72, y: 1.7, z: 0.18, r: 0.115, iris: 0x9a6a1e, lid: 0xb06a2e, gaze: 0.35 }));
  // stride legs
  const l1 = Math.sin(phase) * 0.16;
  const l2 = Math.sin(phase + Math.PI) * 0.16;
  parts.push(mesh(cylG(0.045, 0.045, 0.5, 6), mat(0xe8a020), -0.08 + l1 * 0.5, 0.25, 0.12, { rz: l1 * 0.4 }));
  parts.push(mesh(cylG(0.045, 0.045, 0.5, 6), mat(0xe8a020), 0.16 + l2 * 0.5, 0.25, -0.1, { rz: l2 * 0.4 }));
  parts.push(mesh(boxG(0.22, 0.05, 0.12), mat(0xe8a020), -0.08 + l1, 0.03, 0.12, {}));
  parts.push(mesh(boxG(0.22, 0.05, 0.12), mat(0xe8a020), 0.16 + l2, 0.03, -0.1, {}));
  const g = grp(parts, 0, 0, 0, { s });
  g.rotation.z = sliding ? -0.3 : -0.1;
  if (ghost) {
    g.traverse((o) => { if (o.isMesh) { o.material = mat(0xf2ead8, { op: 0.45 }); o.castShadow = false; } });
  }
  return g;
}

export function makeHank(s, lunge) {
  const skin = mat(0xe8b98a);
  const parts = [];
  parts.push(mesh(cylG(0.09, 0.09, 0.75, 8), mat(0x3a2c1c), -0.14, 0.38, 0.1, { rz: 0.25 }));
  parts.push(mesh(cylG(0.09, 0.09, 0.75, 8), mat(0x3a2c1c), 0.16, 0.38, -0.1, { rz: -0.3 }));
  parts.push(mesh(capG(0.34, 0.5, 10), mat(0x4a6a9e), 0, 1.15, 0, {}));
  parts.push(mesh(sphG(0.36, 12, 10), mat(0xc94f38), 0, 1.58, 0, { sx: 1, sy: 0.7, sz: 0.9 }));
  // reaching arm forward
  parts.push(mesh(cylG(0.08, 0.08, 0.7, 8), mat(0xc94f38), 0.5, 1.55, 0.15, { rz: -1.25 }));
  parts.push(mesh(sphG(0.1, 8, 6), skin, 0.84, 1.68, 0.15, {}));
  // back arm pumping
  parts.push(mesh(cylG(0.08, 0.08, 0.6, 8), mat(0xc94f38), -0.42, 1.42, -0.12, { rz: 0.9 }));
  // head, beard, nose
  parts.push(mesh(sphG(0.26, 14, 10), skin, 0.08, 2.06, 0, {}));
  parts.push(mesh(sphG(0.18, 10, 8), mat(0x8a6a3a), 0.22, 1.88, 0.05, { sx: 1, sy: 0.7, sz: 0.9 }));
  parts.push(mesh(sphG(0.05, 8, 6), skin, 0.34, 2.06, 0, {}));
  // Hank's eye: steel-blue, brow ridge, gazing forward after Gobble
  parts.push(...makeEye({ x: 0.22, y: 2.13, z: 0.17, r: 0.105, iris: 0x4a6a8a, lid: 0xe8b98a, brow: 0x8a6a3a, gaze: 0.35, both: true }));
  // straw hat sliding off, tilted
  const hat = grp([
    mesh(cylG(0.46, 0.46, 0.05, 14), mat(0x6e4a1c), 0, 0, 0, {}),
    mesh(cylG(0.24, 0.26, 0.24, 12), mat(0x8a6a2a), 0, 0.13, 0, {}),
  ], 0.02, 2.3, 0, { rz: -0.28 });
  parts.push(hat);
  // sweat drop flying off
  parts.push(mesh(sphG(0.06, 8, 6), mat(0xbfe3ff, { rough: 0.2 }), 0.58, 2.38, 0.2, { cast: false }));
  const g = grp(parts, 0, 0, 0, { s });
  g.rotation.z = 0.1 + (lunge || 0);
  return g;
}

export function makeMarge(s, throwing) {
  const skin = mat(0xe8b98a);
  const parts = [];
  parts.push(mesh(cylG(0.32, 0.62, 1.35, 12), mat(0x7a4a8e), 0, 0.68, 0, {}));
  parts.push(mesh(boxG(0.5, 0.85, 0.06), mat(0xfff8ea, { rough: 0.9 }), 0.05, 0.82, 0.44, {}));
  parts.push(mesh(sphG(0.24, 14, 10), skin, 0, 1.64, 0, {}));
  // Marge's eye: warm brown, grey brow, looking toward the table
  parts.push(...makeEye({ x: 0.11, y: 1.7, z: 0.17, r: 0.1, iris: 0x6a4a22, lid: 0xe8b98a, brow: 0x8a8a8a, gaze: 0.3 }));
  parts.push(mesh(sphG(0.12, 8, 6), mat(0x8a8a8a), -0.14, 1.84, 0, {}));
  // tall chef hat: band + puffs
  parts.push(mesh(cylG(0.2, 0.22, 0.24, 12), mat(0xf2ead8, { rough: 0.9 }), 0, 1.9, 0, {}));
  parts.push(mesh(sphG(0.14, 10, 8), mat(0xffffff, { rough: 0.9 }), -0.1, 2.06, 0.08, {}));
  parts.push(mesh(sphG(0.14, 10, 8), mat(0xffffff, { rough: 0.9 }), 0.1, 2.08, -0.06, {}));
  parts.push(mesh(sphG(0.13, 10, 8), mat(0xffffff, { rough: 0.9 }), 0, 2.1, 0, {}));
  // arm: throwing up-forward, or stirring down
  if (throwing) {
    parts.push(mesh(cylG(0.07, 0.07, 0.65, 8), skin, 0.42, 1.42, 0.12, { rz: -0.95 }));
    parts.push(mesh(sphG(0.09, 8, 6), skin, 0.7, 1.66, 0.12, {}));
  } else {
    parts.push(mesh(cylG(0.07, 0.07, 0.6, 8), skin, 0.4, 1.2, 0.15, { rz: -0.5 }));
    parts.push(mesh(sphG(0.09, 8, 6), skin, 0.62, 0.95, 0.15, {}));
  }
  return grp(parts, 0, 0, 0, { s });
}

export function makeChick(s, seed) {
  const fl = Math.sin(seed * 2.1) * 0.3;
  const parts = [];
  parts.push(mesh(sphG(0.22, 12, 10), mat(0xf2ead8), 0, 0.22, 0, { sx: 1, sy: 0.9, sz: 0.9 }));
  parts.push(mesh(sphG(0.13, 10, 8), mat(0xf2ead8), 0.16, 0.44, 0, {}));
  parts.push(mesh(sphG(0.05, 8, 6), mat(0xd43d2a), 0.16, 0.56, 0, { sx: 1, sy: 0.7, sz: 0.7 }));
  parts.push(mesh(coneG(0.045, 0.12, 6), mat(0xe8a020), 0.3, 0.44, 0, { rz: -Math.PI / 2 }));
  // chick's eye: dark brown with an amber ring
  parts.push(...makeEye({ x: 0.2, y: 0.47, z: 0.09, r: 0.06, iris: 0x4a2a12, ring: 0xb07a28, lid: 0xf2ead8, gaze: 0.3 }));
  // wings up, scattering
  parts.push(mesh(sphG(0.1, 8, 6), mat(0xe8dcc0), -0.16, 0.34, 0.12, { sx: 0.5, sy: 1.2, sz: 0.4, rz: -0.8 - fl }));
  parts.push(mesh(sphG(0.1, 8, 6), mat(0xe8dcc0), 0.02, 0.34, -0.14, { sx: 0.5, sy: 1.2, sz: 0.4, rz: 0.7 + fl }));
  return grp(parts, 0, 0, 0, { s });
}

export function makeDuck(s, t) {
  const flap = Math.sin(t * 16) * 0.35;
  const parts = [];
  parts.push(mesh(sphG(0.24, 12, 10), mat(0xf2d95c), -0.14, -0.06, 0.1, { sx: 1, sy: 0.7, sz: 0.3, rz: -0.5 - flap, ry: 0.4 }));
  parts.push(mesh(sphG(0.24, 12, 10), mat(0xf2d95c), -0.1, -0.14, -0.12, { sx: 1, sy: 0.7, sz: 0.3, rz: 0.5 + flap, ry: -0.4 }));
  parts.push(mesh(sphG(0.26, 12, 10), mat(0xf2d95c), 0, 0, 0, { sx: 1.2, sy: 0.9, sz: 0.8 }));
  parts.push(mesh(sphG(0.16, 10, 8), mat(0xf2d95c), 0.3, 0.3, 0, {}));
  parts.push(mesh(coneG(0.06, 0.18, 6), mat(0xe8912a), 0.5, 0.3, 0, { rz: -Math.PI / 2 }));
  // duck's eye: dark brown with an amber ring
  parts.push(...makeEye({ x: 0.35, y: 0.34, z: 0.11, r: 0.07, iris: 0x4a2a12, ring: 0xb07a28, lid: 0xf2d95c, gaze: 0.3 }));
  return grp(parts, 0, 0, 0, { s });
}

export function makeHen(s) {
  const parts = [];
  parts.push(mesh(sphG(0.3, 12, 10), mat(0xf2ead8), 0, 0.3, 0, { sx: 1, sy: 0.9, sz: 0.9 }));
  parts.push(mesh(sphG(0.16, 10, 8), mat(0xf2ead8), 0.24, 0.58, 0, {}));
  parts.push(mesh(sphG(0.07, 8, 6), mat(0xd43d2a), 0.24, 0.72, 0, { sx: 1, sy: 0.7, sz: 0.7 }));
  parts.push(mesh(coneG(0.05, 0.14, 6), mat(0xe8a020), 0.42, 0.58, 0, { rz: -Math.PI / 2 }));
  // hen's eye: dark brown with an amber ring
  parts.push(...makeEye({ x: 0.29, y: 0.62, z: 0.11, r: 0.065, iris: 0x4a2a12, ring: 0xb07a28, lid: 0xf2ead8, gaze: 0.3 }));
  parts.push(mesh(sphG(0.11, 8, 6), mat(0xe8dcc0), -0.2, 0.42, 0.14, { sx: 0.5, sy: 1.3, sz: 0.4, rz: -1.1 }));
  return grp(parts, 0, 0, 0, { s });
}

export function makeDog(s, t) {
  const tan = mat(0xd89a52);
  const parts = [];
  parts.push(mesh(sphG(0.3, 12, 10), tan, 0, 0.55, 0, { sx: 1.5, sy: 0.8, sz: 0.7, rz: -0.2 }));
  parts.push(mesh(sphG(0.22, 12, 10), tan, 0.48, 0.78, 0, {}));
  parts.push(mesh(boxG(0.16, 0.12, 0.14), mat(0xc98a4a), 0.66, 0.72, 0, {}));
  parts.push(mesh(coneG(0.09, 0.24, 6), mat(0x8a5a2a), 0.4, 0.98, 0.08, { rz: 0.5 }));
  // Biscuit's eye: dark brown with an amber ring, watching Gobble
  parts.push(...makeEye({ x: 0.55, y: 0.83, z: 0.16, r: 0.075, iris: 0x4a2a12, ring: 0x9a6a1e, lid: 0xd89a52, gaze: 0.3 }));
  parts.push(mesh(boxG(0.14, 0.05, 0.05), mat(0xe86a7a), 0.72, 0.66, 0, { rz: 0.3 }));
  for (const [lx, lz] of [[-0.3, 0.14], [-0.3, -0.14], [0.32, 0.14], [0.32, -0.14]]) {
    parts.push(mesh(cylG(0.06, 0.06, 0.34, 6), mat(0xc98a4a), lx, 0.2, lz, {}));
  }
  parts.push(mesh(cylG(0.05, 0.03, 0.4, 6), mat(0x8a5a2a), -0.5, 0.72, 0, { rz: 0.9 + Math.sin(t * 12) * 0.15 }));
  return grp(parts, 0, 0, 0, { s });
}

// ---- props ----------------------------------------------------------------
export function makeOven(s, flaring, t) {
  const steel = mat(0x9aa0a8, { metal: 0.55, rough: 0.4 });
  const parts = [];
  parts.push(mesh(boxG(1.9, 2.0, 1.0), steel, 0, 1.0, 0, {}));
  parts.push(mesh(boxG(1.9, 0.14, 1.02), mat(0x8a8a8a, { metal: 0.5, rough: 0.4 }), 0, 2.02, 0, {}));
  const doorMat = flaring
    ? mat(0x40200a, { emissive: 0xff6a10, ei: 2.4, rough: 0.4 })
    : mat(0x2a2a2a, { emissive: 0xff5a10, ei: 0.5, rough: 0.4 });
  parts.push(mesh(boxG(1.5, 1.1, 0.08), doorMat, 0, 0.95, 0.52, {}));
  parts.push(mesh(sphG(0.07, 8, 6), mat(0xffd94a, { emissive: 0xffd94a, ei: 0.8 }), 0.72, 1.95, 0.52, { cast: false }));
  if (flaring) {
    // small flames licking out of the oven mouth, in front of the door
    const f = 0.75 + 0.25 * Math.sin(t * 11);
    for (let i = -1; i <= 1; i++) {
      parts.push(mesh(coneG(0.13, 0.42 * f, 8), mat(0xff8a20, { emissive: 0xff6a10, ei: 2.2 }), i * 0.4, 0.85, 0.56, { cast: false }));
    }
    parts.push(mesh(sphG(0.07, 6, 4), mat(0xffd94a, { emissive: 0xffd94a, ei: 2 }), -0.2, 1.3, 0.58, { cast: false }));
  }
  const g = grp(parts, 0, 0, 0, { s });
  if (flaring) {
    const light = new THREE.PointLight(0xff7a20, 26, 10, 1.8);
    light.position.set(0, 1.4, 1.6);
    g.add(light);
  }
  return g;
}

export function makeBarn(s) {
  const red = mat(0xa83226);
  const parts = [];
  parts.push(mesh(boxG(3.2, 2.2, 2.4), red, 0, 1.1, 0, {}));
  parts.push(mesh(boxG(2.0, 0.14, 2.6), mat(0x6e3a1c), -0.8, 2.55, 0, { rz: 0.55 }));
  parts.push(mesh(boxG(2.0, 0.14, 2.6), mat(0x6e3a1c), 0.8, 2.55, 0, { rz: -0.55 }));
  parts.push(mesh(boxG(1.0, 1.4, 0.08), mat(0xf2ead8, { rough: 0.9 }), 0, 0.7, 1.22, {}));
  parts.push(mesh(boxG(0.08, 1.5, 0.04), mat(0x8a5a2a), 0, 0.7, 1.27, { rz: 0.6, cast: false }));
  parts.push(mesh(boxG(0.08, 1.5, 0.04), mat(0x8a5a2a), 0, 0.7, 1.27, { rz: -0.6, cast: false }));
  parts.push(mesh(boxG(0.5, 0.5, 0.06), mat(0xffe9a0, { emissive: 0xffd94a, ei: 0.4 }), 0, 1.9, 1.22, {}));
  const silo = grp([
    mesh(cylG(0.5, 0.5, 2.6, 12), mat(0x9aa0a8, { metal: 0.4, rough: 0.5 }), 0, 1.3, 0, {}),
    mesh(coneG(0.55, 0.6, 12), mat(0x7a7f86, { metal: 0.4, rough: 0.5 }), 0, 2.9, 0, {}),
  ], 2.3, 0, -0.4, {});
  parts.push(silo);
  return grp(parts, 0, 0, 0, { s });
}

export function makeTree(color, s) {
  return grp([
    mesh(cylG(0.16, 0.24, 1.5, 8), mat(0x4a2c12), 0, 0.75, 0, {}),
    mesh(sphG(0.95, 12, 10), mat(color), 0, 2.1, 0, {}),
    mesh(sphG(0.6, 10, 8), mat(color), -0.6, 1.7, 0.15, {}),
    mesh(sphG(0.6, 10, 8), mat(color), 0.62, 1.72, -0.1, {}),
  ], 0, 0, 0, { s });
}

export function makePumpkin(s) {
  return grp([
    mesh(sphG(0.45, 12, 10), mat(0xe8701a), 0, 0.38, 0, { sx: 1, sy: 0.85, sz: 1 }),
    mesh(sphG(0.2, 8, 6), mat(0xff9a3a, { emissive: 0xff8a20, ei: 0.2 }), -0.16, 0.48, 0.3, { cast: false }),
    mesh(cylG(0.05, 0.07, 0.22, 6), mat(0x4a7a2a), 0, 0.82, 0, { rz: 0.2 }),
  ], 0, 0, 0, { s });
}

export function makeCornStalk(s) {
  return grp([
    mesh(cylG(0.05, 0.06, 1.9, 6), mat(0x5a8a2a), 0, 0.95, 0, {}),
    mesh(sphG(0.16, 8, 6), mat(0xf2b63a), 0.12, 1.25, 0.05, { sx: 0.8, sy: 1.6, sz: 0.8 }),
    mesh(coneG(0.12, 0.7, 6), mat(0x4a7a2a), -0.18, 1.1, 0, { rz: 0.7 }),
    mesh(coneG(0.12, 0.7, 6), mat(0x6a9a32), 0.2, 0.9, 0, { rz: -0.7 }),
  ], 0, 0, 0, { s });
}

export function makeKnife(s, angle) {
  const g = grp([
    mesh(boxG(0.85, 0.14, 0.03), mat(0xd8dde2, { metal: 0.8, rough: 0.3, flat: false }), 0.2, 0, 0, {}),
    mesh(boxG(0.35, 0.12, 0.05), mat(0x5a3a1a), -0.4, 0, 0, {}),
    mesh(boxG(0.05, 0.12, 0.05), mat(0xffd94a), -0.2, 0, 0, {}),
  ], 0, 0, 0, { s });
  g.rotation.z = angle || 0;
  return g;
}

export function makeTable() {
  return grp([
    mesh(boxG(7.6, 0.18, 2.3), mat(0x7a4a22), 0, 1.07, 0, {}),
    mesh(boxG(7.6, 0.03, 0.55), mat(0xc94f38), 0, 1.17, 0, {}),
    mesh(boxG(0.22, 1.0, 0.22), mat(0x5a3a1a), -3.5, 0.5, 0.9, {}),
    mesh(boxG(0.22, 1.0, 0.22), mat(0x5a3a1a), 3.5, 0.5, 0.9, {}),
    mesh(boxG(0.22, 1.0, 0.22), mat(0x5a3a1a), -3.5, 0.5, -0.9, {}),
    mesh(boxG(0.22, 1.0, 0.22), mat(0x5a3a1a), 3.5, 0.5, -0.9, {}),
  ], 0, 0, 0, {});
}

export function makeShelf(y, z) {
  const parts = [mesh(boxG(3.6, 0.09, 0.55), mat(0x5a3a1a), 0, 0, 0, {})];
  const cols = [0xd97a3a, 0xc9a86a, 0xa85a5a, 0x7a9a4a];
  for (let i = 0; i < 6; i++) {
    parts.push(mesh(cylG(0.14, 0.14, 0.34, 10), mat(cols[i % 4], { rough: 0.4 }), -1.5 + i * 0.6, 0.21, 0, {}));
    parts.push(mesh(boxG(0.2, 0.06, 0.2), mat(0x3a2c1c), -1.5 + i * 0.6, 0.4, 0, {}));
  }
  return grp(parts, 0, y, z, {});
}

export function makeLantern(t) {
  const glow = 0.7 + 0.3 * Math.sin(t * 3);
  const g = grp([
    mesh(boxG(0.28, 0.4, 0.28), mat(0xffcf6a, { emissive: 0xffb020, ei: 1.6 * glow }), 0, 0, 0, { cast: false }),
    mesh(boxG(0.34, 0.06, 0.34), mat(0x2a2a2a), 0, 0.23, 0, {}),
    mesh(boxG(0.34, 0.06, 0.34), mat(0x2a2a2a), 0, -0.23, 0, {}),
  ], 0, 0, 0, {});
  const light = new THREE.PointLight(0xffcf6a, 14, 8, 1.8);
  light.position.set(0, 0, 0.4);
  g.add(light);
  return g;
}

function makeFlame(t, x) {
  const f = 0.75 + 0.25 * Math.sin(t * 12 + x);
  return grp([
    mesh(coneG(0.32, 0.95 * f, 8), mat(0xff781e, { emissive: 0xff5a10, ei: 2.4 }), 0, 0.45, 0, { cast: false }),
    mesh(coneG(0.16, 0.5 * f, 8), mat(0xffd94a, { emissive: 0xffc020, ei: 2.4 }), 0, 0.3, 0, { cast: false }),
  ], x, 0, 0, {});
}

function makePuddle(w) {
  const r = Math.max(0.4, w / PX / 2);
  return mesh(cylG(r, r, 0.05, 16), mat(0x6e4420, { rough: 0.25, metal: 0.15 }), 0, 0.03, 0, { sx: 1, sy: 1, sz: 0.4, cast: false, recv: true });
}

function makeCornCob(gold) {
  return grp([
    mesh(sphG(0.14, 10, 8), mat(gold ? 0xffd94a : 0xf2b63a, gold ? { emissive: 0xffc020, ei: 0.9 } : {}), 0, 0, 0, { sx: 0.7, sy: 1.4, sz: 0.7 }),
    mesh(coneG(0.08, 0.3, 6), mat(0x5a8a2a), -0.1, 0.22, 0, { rz: 0.6 }),
    mesh(coneG(0.08, 0.3, 6), mat(0x5a8a2a), 0.1, 0.22, 0, { rz: -0.6 }),
  ], 0, 0, 0, {});
}

// ---- shared actor staging -------------------------------------------------
function stageActors(p, t, opts) {
  opts = opts || {};
  const pl = p.player;
  const gobbleY = -pl.y / PX + (opts.tableY || 0);
  const gobbleScale = opts.gobbleScale || 1.15;
  if (!opts.onlyItems) {
  const gobble = makeTurkey(gobbleScale, pl.runPhase, pl.sliding, false);
  gobble.position.set(wx(pl.x), gobbleY, 0);
  scene.add(gobble);
  // Hank chasing behind Gobble
  const hankX = pl.x - 190 - (p.hankGap - 50) * 2.4;
  const hank = makeHank(1.15, p.hankLunge);
  hank.position.set(wx(Math.max(60, hankX)), opts.tableY || 0, -0.4);
  scene.add(hank);
  const biscuit = makeDog(0.9, t);
  biscuit.position.set(wx(Math.max(120, hankX + 70)), 0.35 + (opts.tableY || 0), 0.5);
  scene.add(biscuit);
  // Daffodil scout flying ahead
  const dx = pl.x + 250 + Math.sin(t * 2) * 12;
  const dy = 596 - 210 + Math.sin(t * 3) * 10;
  const daff = makeDuck(1, t);
  daff.position.set(wx(dx), wy(dy), 0.8);
  scene.add(daff);
  } // end !onlyItems actor block
  // corn
  for (const c of p.corns) {
    const cob = makeCornCob(c.gold || p.comboTier >= 5);
    cob.position.set(wx(c.x), wy(c.y) + Math.sin(t * 4 + c.x * 0.1) * 0.04, 0.3);
    scene.add(cob);
  }
  // puddles
  for (const pud of p.puddles) {
    const pd = makePuddle(pud.w);
    pd.position.set(wx(pud.x), 0.03, 0.4);
    scene.add(pd);
  }
  // hazards
  for (const hz of p.hazards) {
    if (hz.kind === 'knife') {
      const k = makeKnife(1, hz.angle || 0.2);
      k.position.set(wx(hz.x), wy(hz.y), 0.4);
      scene.add(k);
    } else if (hz.kind === 'pumpkin') {
      const pk = makePumpkin(1);
      pk.position.set(wx(hz.x), 0, 0.3);
      pk.rotation.z = hz.angle || 0;
      scene.add(pk);
    } else if (hz.kind === 'apple') {
      const ap = mesh(sphG(0.2, 10, 8), mat(0xd43d2a), wx(hz.x), wy(hz.y), 0.3, {});
      scene.add(ap);
    } else if (hz.kind === 'flame') {
      scene.add(makeFlame(t, wx(hz.x)));
    } else if (hz.kind === 'trap') {
      const tr = grp([
        mesh(boxG(0.6, 0.1, 0.5), mat(0x3a2c1c), 0, 0.05, 0, {}),
        mesh(coneG(0.06, 0.3, 4), mat(0xc9c9c9, { metal: 0.7, rough: 0.35 }), -0.18, 0.2, 0, {}),
        mesh(coneG(0.06, 0.3, 4), mat(0xc9c9c9, { metal: 0.7, rough: 0.35 }), 0, 0.2, 0, {}),
        mesh(coneG(0.06, 0.3, 4), mat(0xc9c9c9, { metal: 0.7, rough: 0.35 }), 0.18, 0.2, 0, {}),
      ], wx(hz.x), 0, 0.3, {});
      scene.add(tr);
    }
  }
  if (!opts.onlyItems) {
  // stampede flock: behind Gobble (z -1.2) so he stays in front
  for (const f of p.flock || []) {
    const ft = makeTurkey(0.85, f.phase || 0, false, false);
    ft.position.set(wx(f.x), 0, -1.2 - prand(f.x) * 0.6);
    scene.add(ft);
  }
  // feather-burst decoys
  for (const d of p.decoys || []) {
    const dc = makeTurkey(0.9, t * 10, false, true);
    dc.position.set(wx(d.x), 0.6, -0.5);
    scene.add(dc);
  }
  }
  return { gobbleY };
}

function addNightExtras(p, t) {
  // fireflies: fixed positions, gentle bob
  for (let i = 0; i < 16; i++) {
    const fx = -8 + prand(i * 7) * 16;
    const fy = 2 + prand(i * 7 + 1) * 3.4;
    const fz = -5 + prand(i * 7 + 2) * 4;
    const a = 0.5 + 0.5 * Math.abs(Math.sin(t * 2 + i * 1.7));
    scene.add(mesh(sphG(0.06, 6, 4), mat(0xffe98a, { emissive: 0xffe98a, ei: 1.4 * a }), fx + Math.sin(t * 0.7 + i * 2.1) * 0.4, fy + Math.sin(t * 1.1 + i) * 0.2, fz, { cast: false }));
  }
  // lantern glow around Gobble
  const pl = p.player;
  const lan = makeLantern(t);
  lan.position.set(wx(pl.x) + 1.2, 1.6, 1.2);
  scene.add(lan);
}

// Copy the last rendered WebGL frame into the visible 2D canvas. Call in
// the same task as the render, so the drawing buffer is still valid.
// The WebGL canvas itself is display:none: it is never composited, which
// is what keeps headless SwiftShader at full frame rate (compositing a
// transparent 2D canvas over a visible WebGL canvas costs ~400 ms/frame).
// A drawImage right after a fresh render forces a flush + readback sync
// (~400 ms in SwiftShader); a drawImage of a settled buffer costs 0.2 ms.
// So the blit is timed: once it proves slow, new 3D frames are throttled
// to one per 1.5 s and the settled buffer is re-blitted in between.
let blitMsAvg = 0;
let slowBlit = false;
let lastRenderAt = 0;
export function blit3D(ctx) {
  if (!renderer) return;
  const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  ctx.drawImage(renderer.domElement, 0, 0, 1280, 720);
  const t1 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  blitMsAvg = blitMsAvg * 0.5 + (t1 - t0) * 0.5;
  if (blitMsAvg > 50) slowBlit = true;
}

// Perf governor: SwiftShader (headless) renders a full shadowed scene at
// ~200 ms/frame, which stretches the game's real-time physics (jump air
// time, slide windows) past the playtest's sleeps. Time every render; once
// the rolling average exceeds 90 ms, drop shadows for later frames. A
// staged screenshot renders once per page load, so it keeps its shadows.
let renderMsAvg = 0;
let renderCount = 0;
let lowPerf = false;

function governedRender() {
  renderCount += 1;
  // Slow-blit throttle: when copying a fresh frame costs ~400 ms, render
  // a new 3D frame at most once per 1.5 s; the settled buffer is re-blitted
  // cheaply in between. The first frame of a page always renders (shots).
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (slowBlit && renderCount > 1 && now - lastRenderAt < 1500) return;
  lastRenderAt = now;
  const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  renderer.render(scene, camera);
  const t1 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  renderMsAvg = renderMsAvg * 0.8 + (t1 - t0) * 0.2;
  if (!lowPerf && renderCount >= 2 && renderMsAvg > 90) {
    lowPerf = true;
    renderer.shadowMap.enabled = false;
    scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  }
}

export function renderPlay3D(G) {
  if (!ensureRenderer()) return false;
  try {
    const p = G.play;
    const leg = p.leg;
    const t = G.time;
    const night = leg.time === 'night' && !p.sanctuaryGolden;
    if (p.sanctuaryGolden) {
      startScene(['#ffb347', '#f78d2e', '#8a4a3a'], {});
      addSunMoon({ time: 'golden' }, t);
      addGround(0x8a5a22, { hill: 0x7a4a22 });
      // sunlit path
      const path = new THREE.Mesh(planeG(3.0, 16), mat(0xc9a86a, { rough: 0.95 }));
      path.rotation.x = -Math.PI / 2;
      path.position.set(0, 0.02, -3);
      path.receiveShadow = true;
      scene.add(path);
      const cols = [0xc93d1e, 0xe07b12, 0xd9a012, 0xb83a1a, 0xe8912a];
      for (let i = 0; i < 6; i++) {
        const tr = makeTree(cols[i % cols.length], 1.25);
        tr.position.set(-7.5 + i * 3, 0, -4.5 - prand(i) * 2);
        scene.add(tr);
      }
      for (let i = 0; i < 5; i++) {
        const tr = makeTree(cols[(i + 2) % cols.length], 1.0);
        tr.position.set(-8 + i * 4, 0, -8.5 - prand(i + 9) * 2);
        scene.add(tr);
      }
      addFence(-3.2, -8.5, 8.5);
      stageActors(p, t, { gobbleScale: 1.15 });
      return (governedRender(), true);
    }
    startScene(leg.sky, { night });
    addSunMoon(leg, t);
    if (leg.id === 3) {
      // The Old Barn / 450-degree Roasting Kitchen interior
      const wall = new THREE.Mesh(planeG(32, 8), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.9 }));
      wall.position.set(0, 3.6, -7);
      wall.receiveShadow = true;
      scene.add(wall);
      const floor = new THREE.Mesh(planeG(70, 34), new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.6 }));
      floor.material.map.repeat.set(14, 7);
      floor.material.map.wrapS = THREE.RepeatWrapping;
      floor.material.map.wrapT = THREE.RepeatWrapping;
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(0, 0.01, -4);
      floor.receiveShadow = true;
      scene.add(floor);
      const flaring = !!(p.rush && p.rush.name === "OVEN'S LAST CALL");
      const ovL = makeOven(1.25, flaring, t);
      ovL.position.set(wx(100), 0, -5.2);
      scene.add(ovL);
      const ovR = makeOven(1.2, flaring, t);
      ovR.position.set(wx(1180), 0, -5.2);
      scene.add(ovR);
      const table = makeTable();
      table.position.set(0, 0, -0.6);
      scene.add(table);
      // steaming pot on the table
      const pot = grp([
        mesh(cylG(0.3, 0.26, 0.35, 12), mat(0x3a3a3a, { metal: 0.4, rough: 0.5 }), 0, 0.18, 0, {}),
        mesh(cylG(0.05, 0.05, 0.4, 6), mat(0x8a6a3a), 0.2, 0.4, 0, { rz: 0.5 }),
      ], wx(375), 1.16, -0.6, {});
      scene.add(pot);
      // shelves full of jars on the back wall, both sides of the room
      const sh1 = makeShelf(2.6, -6.6);
      sh1.position.x = 3.2;
      scene.add(sh1);
      const sh2 = makeShelf(3.4, -6.6);
      sh2.position.x = 3.2;
      scene.add(sh2);
      const sh3 = makeShelf(3.2, -6.6);
      sh3.position.x = -3.4;
      scene.add(sh3);
      // pie mid-air when Marge is throwing
      if (flaring) {
        const pie = grp([
          mesh(cylG(0.34, 0.3, 0.12, 12), mat(0xc98a3a), 0, 0, 0, {}),
          mesh(cylG(0.22, 0.22, 0.05, 12), mat(0x8a4a1a), 0, 0.08, 0, {}),
        ], wx(470), wy(405), -0.4, { rz: 0.3 });
        scene.add(pie);
      }
      // Marge big at left throwing, Hank lunging right, Biscuit leaping
      const marge = makeMarge(p.tableau ? 1.5 : 1.3, flaring);
      marge.position.set(wx(p.tableau ? 300 : 1010), 0, -0.8);
      scene.add(marge);
      // chickens scattering
      for (const [cx, cy, cs] of [[430, 596, 1.8], [760, 505, 1.7], [1120, 596, 1.8]]) {
        const ch = makeChick(cs, cx);
        ch.position.set(wx(cx), wy(cy), 0.4);
        scene.add(ch);
      }
      // pumpkins resting by the ovens
      const pk1 = makePumpkin(0.85);
      pk1.position.set(wx(150), 0, 0.6);
      scene.add(pk1);
      const pk2 = makePumpkin(1);
      pk2.position.set(wx(980), 0, 0.6);
      pk2.rotation.z = 0.4;
      scene.add(pk2);
      // Gobble BIG on the table in the tableau, Hank + Biscuit staged;
      // in live play the shared staging puts them on the kitchen floor
      if (p.tableau) {
        const gob = makeTurkey(1.5, p.player.runPhase, false, false);
        gob.position.set(wx(p.player.x), 1.16, -0.6);
        scene.add(gob);
        const hank = makeHank(1.2, 0.25);
        hank.position.set(wx(990), 0, -0.4);
        hank.rotation.y = Math.PI;
        scene.add(hank);
        const bis = makeDog(1.1, t);
        bis.position.set(wx(850), 1.5, 0.3);
        scene.add(bis);
        const daff = makeDuck(1, t);
        daff.position.set(wx(p.player.x + 250), wy(596 - 210), 0.8);
        scene.add(daff);
        stageActors(p, t, { onlyItems: true });
      } else {
        stageActors(p, t, {});
      }
      return (governedRender(), true);
    }
    // outdoor legs
    addGround(leg.ground, { hill: leg.far });
    addFence(-4.2, -8.5, 8.5);
    if (leg.id === 0 || leg.id === 3) {
      const barn = makeBarn(1.1);
      barn.position.set(5.2, 0, -8);
      scene.add(barn);
    }
    if (leg.id === 1) {
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 7; i++) {
          const st = makeCornStalk(0.9 + row * 0.12);
          st.position.set(-7.5 + i * 2.4 + row * 0.4, 0, -2.2 - row * 1.4);
          scene.add(st);
        }
      }
    }
    if (leg.id === 2) {
      for (let i = 0; i < 6; i++) {
        const pk = makePumpkin(0.9 + prand(i) * 0.4);
        pk.position.set(-7 + i * 2.8, 0, -2.5 - prand(i + 5) * 2);
        scene.add(pk);
      }
      const scare = grp([
        mesh(cylG(0.08, 0.08, 2.2, 6), mat(0x4a2c12), 0, 1.1, 0, {}),
        mesh(cylG(0.08, 0.08, 1.4, 6), mat(0x4a2c12), 0, 1.5, 0, { rz: Math.PI / 2 }),
        mesh(sphG(0.3, 10, 8), mat(0xe8701a), 0, 2.3, 0, {}),
        mesh(coneG(0.3, 0.4, 8), mat(0x6e4a1c), 0, 2.7, 0, {}),
      ], -5.5, 0, -5.5, {});
      scene.add(scare);
    }
    if (leg.id === 4) {
      for (let i = 0; i < 5; i++) {
        const tr = makeTree(0x3a6a2a, 1.2);
        tr.position.set(-7.5 + i * 3.6, 0, -3.5 - prand(i) * 2.5);
        scene.add(tr);
        for (let a = 0; a < 4; a++) {
          scene.add(mesh(sphG(0.14, 8, 6), mat(0xd43d2a), -7.5 + i * 3.6 + Math.cos(a * 1.7) * 0.8, 1.9 + Math.sin(a * 2.1) * 0.5, -3.2, { cast: false }));
        }
      }
      for (let i = 0; i < 3; i++) {
        const hay = mesh(cylG(0.5, 0.5, 0.8, 12), mat(0xd9b45a), -5 + i * 5, 0.5, -1.5, { rx: Math.PI / 2 });
        scene.add(hay);
      }
    }
    if (leg.id === 5) {
      // creek: dark water plane in front of the track + plank bridge
      const water = new THREE.Mesh(planeG(20, 4.5), mat(0x16264e, { rough: 0.15, metal: 0.3 }));
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.04, 2.6);
      water.receiveShadow = true;
      scene.add(water);
      for (let i = 0; i < 8; i++) {
        scene.add(mesh(boxG(1.1, 0.06, 0.7), mat(0x7a5230), -4 + i * 1.15, 0.1, 2.6, {}));
      }
      for (let i = 0; i < 5; i++) {
        const tr = makeTree(0x2a4a2a, 1.1);
        tr.position.set(-7 + i * 3.4, 0, -6 - prand(i + 3) * 2);
        scene.add(tr);
      }
    }
    if (leg.id === 6) {
      const cols = [0x8a3a1a, 0x6a4a1a, 0x4a3a2a];
      for (let i = 0; i < 8; i++) {
        const tr = makeTree(cols[i % 3], 1.2 + prand(i) * 0.4);
        tr.position.set(-8 + i * 2.3, 0, -4 - prand(i + 7) * 4);
        scene.add(tr);
      }
    }
    stageActors(p, t, {});
    if (night) addNightExtras(p, t);
    return (governedRender(), true);
  } catch (e) {
    failed = true;
    return false;
  }
}

export function renderTitle3D(G) {
  if (!ensureRenderer()) return false;
  try {
    const t = G.time;
    startScene(['#f0603a', '#e8833a', '#8a2a3a'], {});
    addSunMoon({ time: 'golden' }, t);
    addGround(0x8a5a2b, { hill: 0x7a4a22 });
    const path = new THREE.Mesh(planeG(3.0, 15), mat(0xc9a86a, { rough: 0.95 }));
    path.rotation.x = -Math.PI / 2;
    path.position.set(-2.5, 0.02, 1);
    path.receiveShadow = true;
    scene.add(path);
    const barn = makeBarn(1.6);
    barn.position.set(-4.6, 0, -7.5);
    scene.add(barn);
    addFence(-4.2, -8.5, 8.5);
    for (let i = 0; i < 4; i++) {
      const tr = makeTree([0xe07b12, 0xd9a012, 0xc93d1e, 0xe8912a][i], 1.0);
      tr.position.set(2.0 + i * 3.0, 0, -5.5 - prand(i + 2) * 2);
      scene.add(tr);
    }
    const hank = makeHank(0.85, 0.1);
    hank.position.set(wx(95), 0, 1.2);
    scene.add(hank);
    const gob = makeTurkey(1.38, t * 14, false, false);
    gob.position.set(wx(132), 0, 0);
    scene.add(gob);
    const bis = makeDog(0.95, t);
    bis.position.set(wx(290), 0.3, 0.5);
    scene.add(bis);
    const chick = makeChick(0.85, 2);
    chick.position.set(wx(360), 0, 0.4);
    scene.add(chick);
    const pk = makePumpkin(0.9);
    pk.position.set(wx(1080), 0, 0.6);
    pk.rotation.z = -0.15;
    scene.add(pk);
    const hen = makeHen(1.1);
    hen.position.set(wx(1000), 0, -0.6);
    scene.add(hen);
    const daff = makeDuck(1.2, t);
    daff.position.set(wx(1150), wy(430), 0.8);
    scene.add(daff);
    const ch2 = makeChick(1, 2);
    ch2.position.set(wx(1180), 0, 0.4);
    scene.add(ch2);
    const ch3 = makeChick(0.9, 5);
    ch3.position.set(wx(1240), 0, 0.3);
    scene.add(ch3);
    return (governedRender(), true);
  } catch (e) {
    failed = true;
    return false;
  }
}

export function renderVictory3D(G) {
  if (!ensureRenderer()) return false;
  try {
    const t = G.time;
    startScene(['#ffb347', '#f78d2e', '#8a4a3a'], {});
    addSunMoon({ time: 'golden' }, t);
    addGround(0x8a5a22, { hill: 0x7a4a22 });
    const path = new THREE.Mesh(planeG(3.0, 16), mat(0xc9a86a, { rough: 0.95 }));
    path.rotation.x = -Math.PI / 2;
    path.position.set(-1, 0.02, -3);
    path.receiveShadow = true;
    scene.add(path);
    const cols = [0xc93d1e, 0xe07b12, 0xd9a012, 0xb83a1a, 0xe8912a];
    for (let i = 0; i < 6; i++) {
      const tr = makeTree(cols[i % cols.length], 1.25);
      tr.position.set(-7.5 + i * 3, 0, -4.5 - prand(i) * 2);
      scene.add(tr);
    }
    addFence(-3.2, -8.5, 8.5);
    const hank = makeHank(1.0, -0.1);
    hank.position.set(wx(110), 0, -0.4);
    scene.add(hank);
    const gob = makeTurkey(1.9, t * 6, false, false);
    gob.position.set(wx(330), 0, 0);
    scene.add(gob);
    for (const [cx, cs, sd] of [[235, 0.9, 3], [300, 0.85, 7], [365, 0.9, 11], [425, 0.8, 5]]) {
      const ch = makeChick(cs, sd);
      ch.position.set(wx(cx), 0, 0.5);
      scene.add(ch);
    }
    const daff = makeDuck(1.1, t);
    daff.position.set(wx(560), wy(430), 0.8);
    scene.add(daff);
    return (governedRender(), true);
  } catch (e) {
    failed = true;
    return false;
  }
}
