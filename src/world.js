// The valley HARDPOINT's helmet camera rides through. Pure data and maths, no renderer,
// so tests/world.test.mjs can check that the ground never blocks the camera.
import { CatmullRomCurve3, Vector3 } from 'three';

const v = (x, y, z) => new Vector3(x, y, z);

// Camera path (helmet height). Chapters in order: launch platform, zipline, abseil,
// river rapid, climb to the canopy bridge, rope bridge, fire.
export const PATH_POINTS = [
  v(0, 62, 12), v(0, 61.6, 2), v(0.6, 58, -16), v(3, 48, -60), v(6, 39, -110),
  v(9, 33, -150), v(11, 30.4, -180), v(12, 30, -192),          // zip lands on the ledge
  v(12, 29.4, -198.6), v(12, 22, -202.6), v(12, 13, -203.4),   // abseil down the face
  v(12, 4.4, -204.6), v(11, 2, -214),                           // feet on the bank, into the raft
  v(6, 1.7, -248), v(-6, 1.7, -284), v(-10, 1.7, -314), v(-3, 1.7, -350),
  v(10, 1.7, -386), v(15, 2.2, -410),                           // the rapid
  v(19, 8, -432), v(21, 17, -448), v(22, 23.4, -462),           // climb the platform tower
  v(22, 22.6, -480), v(22, 22.1, -500), v(22, 22.6, -520), v(22, 23.4, -538), // rope bridge
  v(21, 17, -552), v(19.5, 8, -566), v(18.4, 3.4, -578), v(18, 3, -584)  // down to the fire
];

export const path = new CatmullRomCurve3(PATH_POINTS, false, 'centripetal', 0.5);

// River centre line and the canopy bridge deck, both world space.
export const RIVER_POINTS = [
  v(4, 0, -196), v(11, 0, -214), v(6, 0, -248), v(-6, 0, -284), v(-10, 0, -314),
  v(-3, 0, -350), v(10, 0, -386), v(18, 0, -414), v(26, 0, -450), v(30, 0, -500),
  v(26, 0, -560), v(14, 0, -640)
];
export const river = new CatmullRomCurve3(RIVER_POINTS, false, 'centripetal', 0.5);

export const BRIDGE = { x: 22, z0: -462, z1: -538, deckY: 21.9, sag: 1.3 };
export const FIRE = v(18, 0, -596);
export const TOWER = v(0, 0, 12);           // launch tower foot (deck at y 60.4)
export const LANDING_TOWER = v(22, 0, -458);
export const FAR_TOWER = v(22, 0, -542);
export const ABSEIL_ANCHOR = v(12, 27.2, -198.4);
export const WATERFALL = { x: 5, z: -200.6, top: 26, width: 4.2 };

// Where each photo frame hangs, given as the point on the camera path nearest to it.
export const FRAME_TARGETS = [
  v(6, 39, -110),     // clip 1, zipline
  v(12, 17, -203),    // clip 2, abseil
  v(-10, 1.7, -314),  // clip 3, rapid
  v(22, 22.1, -500),  // clip 4, canopy bridge
  v(18.6, 3.6, -575)  // clip 5, fire
];

const SAMPLES = 1600;
let cache = null;
function samples() {
  if (!cache) cache = path.getSpacedPoints(SAMPLES);
  return cache;
}

// Arc-length parameter (0..1) of the path point nearest to p.
export function uNear(p) {
  const pts = samples();
  let best = 0, bestD = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const d = pts[i].distanceToSquared(p);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best / SAMPLES;
}

let riverCache = null;
function riverSamples() {
  if (!riverCache) riverCache = river.getSpacedPoints(400);
  return riverCache;
}

// Horizontal distance to the river, and the nearest river point's x.
export function riverDist(x, z) {
  const pts = riverSamples();
  let bestD = Infinity;
  for (let i = 0; i < pts.length; i += 1) {
    const dx = pts[i].x - x, dz = pts[i].z - z;
    const d = dx * dx + dz * dz;
    if (d < bestD) bestD = d;
  }
  return Math.sqrt(bestD);
}

// Cheap value noise, deterministic.
function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
export function fbm(x, z) {
  let f = 0, amp = 0.5, fr = 1;
  for (let i = 0; i < 4; i++) { f += amp * noise(x * fr, z * fr); fr *= 2.03; amp *= 0.5; }
  return f;
}

const smooth = (a, b, t) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// Centre of the valley floor at depth z (follows the river past the ledge).
const corridorMemo = new Map();
export function corridorX(z) {
  if (z > -196) return 4;
  const key = Math.round(z * 2);
  if (corridorMemo.has(key)) return corridorMemo.get(key);
  const pts = riverSamples();
  let best = pts[0], bestD = Infinity;
  for (const p of pts) { const d = Math.abs(p.z - z); if (d < bestD) { bestD = d; best = p; } }
  corridorMemo.set(key, best.x);
  return best.x;
}

// Ground height at (x, z).
export function terrainHeight(x, z) {
  const cx = corridorX(z);
  const side = Math.abs(x - cx);
  const rough = fbm(x * 0.045, z * 0.045);
  // valley walls
  let h = smooth(34, 92, side) * (52 + rough * 30);
  // floor texture, calm near the corridor
  h += (rough - 0.5) * 3.2 * smooth(10, 30, side);
  // the launch hill behind the tower
  const hill = smooth(-46, 8, z) * smooth(70, 20, Math.abs(x));
  h = Math.max(h, hill * (56 + rough * 4));
  // the ledge the zipline lands on, a sheer face at z = -200
  const ledgeZ = smooth(-201.2, -198.8, z) * smooth(-150, -172, z);
  const ledgeX = smooth(-14, -4, x) * smooth(46, 34, x);
  h = Math.max(h, ledgeZ * ledgeX * (26.6 + rough * 1.2));
  // river channel
  if (z < -190) {
    const rd = riverDist(x, z);
    h -= (1 - smooth(3, 9, rd)) * 2.2;
  }
  return h;
}

// Deck height of the rope bridge at depth z (sags in the middle).
export function bridgeDeckY(z) {
  const t = (z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0);
  return BRIDGE.deckY - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * BRIDGE.sag;
}
