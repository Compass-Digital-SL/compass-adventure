// HARDPOINT helmet-camera scene. Bundled to assets/js/scene.bundle.js with `npm run build`.
// The page drives it with setU(u): u is the camera's place on the one line through the valley.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight,
  PointLight, PlaneGeometry, MeshStandardMaterial, Mesh, BufferAttribute, ConeGeometry,
  CylinderGeometry, BoxGeometry, InstancedMesh, Object3D, TubeGeometry, CatmullRomCurve3,
  MeshBasicMaterial, ShaderMaterial, DoubleSide, TextureLoader, SRGBColorSpace,
  ACESFilmicToneMapping, Vector3, Group, BufferGeometry, Points, PointsMaterial,
  LineSegments, LineBasicMaterial, Float32BufferAttribute, SphereGeometry, AdditiveBlending,
  MathUtils, Quaternion, Matrix4
} from 'three';
import {
  path, river, terrainHeight, BRIDGE, bridgeDeckY, FIRE, TOWER, LANDING_TOWER, FAR_TOWER,
  ABSEIL_ANCHOR, WATERFALL, FRAME_TARGETS, uNear, riverDist, corridorX
} from './world.js';

const RED = new Color('#E10600');
const DAY = new Color('#9DADB4');
const DUSK = new Color('#1F2A31');

export function createScene(canvas, { photos = [], onFrame } = {}) {
  const small = matchMedia('(max-width: 767px)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  scene.background = DAY.clone();
  scene.fog = new Fog(DAY.clone(), 50, 230);

  const camera = new PerspectiveCamera(72, 1, 0.08, 700);

  const hemi = new HemisphereLight(0xdfe7ea, 0x2c3a2e, 1.35);
  scene.add(hemi);
  const sun = new DirectionalLight(0xfff1dc, 2.1);
  sun.position.set(-80, 140, 30);
  scene.add(sun);

  // ---------- ground ----------
  const W = 220, L = 760, SX = small ? 90 : 140, SZ = small ? 300 : 460;
  const gGeo = new PlaneGeometry(W, L, SX, SZ);
  gGeo.rotateX(-Math.PI / 2);
  gGeo.translate(4, 0, -290);
  const pos = gGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new Color('#3C5236'), cMoss = new Color('#56693F'), cRock = new Color('#5B6468'),
    cBank = new Color('#6E6A5C'), tmp = new Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);
  }
  gGeo.computeVertexNormals();
  const nrm = gGeo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const steep = 1 - nrm.getY(i);
    tmp.copy(cGrass).lerp(cMoss, Math.min(1, y / 40));
    tmp.lerp(cRock, MathUtils.smoothstep(steep, 0.18, 0.45));
    if (z < -190 && riverDist(x, z) < 9) tmp.lerp(cBank, 0.7);
    const n = (Math.sin(x * 0.9) * Math.cos(z * 0.7)) * 0.04;
    colors[i * 3] = tmp.r + n; colors[i * 3 + 1] = tmp.g + n; colors[i * 3 + 2] = tmp.b + n;
  }
  gGeo.setAttribute('color', new BufferAttribute(colors, 3));
  const ground = new Mesh(gGeo, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  scene.add(ground);

  // ---------- river (shader ribbon with rapids) ----------
  const time = { value: 0 };
  const water = makeRibbon(river, 9, 0.35, 260);
  const waterMat = new ShaderMaterial({
    uniforms: { uTime: time, uFog: { value: scene.fog.color }, uFogNear: { value: 50 }, uFogFar: { value: 230 } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying float vDepth;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar;
      varying vec2 vUv; varying float vDepth;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vec2(vUv.x * 6.0, vUv.y * 160.0 - uTime * 3.2);
        float streak = n(p * vec2(1.0, 0.35)) * 0.6 + n(p * 2.3) * 0.4;
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float rapid = smoothstep(0.55, 0.9, streak) * (0.55 + 0.45 * sin(vUv.y * 40.0));
        vec3 deep = vec3(0.17, 0.25, 0.26), foam = vec3(0.86, 0.9, 0.9);
        vec3 col = mix(deep, foam, clamp(rapid + (1.0 - edge) * 0.55, 0.0, 1.0));
        float f = smoothstep(uFogNear, uFogFar, vDepth);
        gl_FragColor = vec4(mix(col, uFog, f), 1.0);
        #include <colorspace_fragment>
      }`
  });
  scene.add(new Mesh(water, waterMat));

  // waterfall beside the abseil face
  const fallMat = waterMat.clone();
  fallMat.uniforms = { uTime: time, uFog: { value: scene.fog.color }, uFogNear: { value: 50 }, uFogFar: { value: 230 } };
  fallMat.side = DoubleSide;
  const fall = new Mesh(new PlaneGeometry(WATERFALL.width, WATERFALL.top + 1, 1, 30), fallMat);
  fall.position.set(WATERFALL.x, WATERFALL.top / 2 - 0.4, WATERFALL.z);
  fall.geometry.attributes.uv.array.forEach((_, i, a) => { if (i % 2 === 1) a[i] = 1 - a[i]; });
  scene.add(fall);

  // ---------- trees ----------
  const dummy = new Object3D();
  const pathPts = path.getSpacedPoints(500);
  const blocked = (x, z, top) => {
    for (const p of pathPts) {
      const dx = p.x - x, dz = p.z - z;
      if (dx * dx + dz * dz < 49 && top > p.y - 3) return true;
    }
    return false;
  };
  const treeCount = small ? 900 : 1900;
  const coneGeo = new ConeGeometry(1, 1, 7);
  coneGeo.translate(0, 0.5, 0);
  const trees = new InstancedMesh(coneGeo, new MeshStandardMaterial({ color: '#2E4430', roughness: 1, flatShading: true }), treeCount + 260);
  let ti = 0, guard = 0;
  const rnd = mulberry(7);
  while (ti < treeCount && guard++ < treeCount * 12) {
    const z = 30 - rnd() * 700;
    const x = corridorX(z) + (rnd() < 0.5 ? -1 : 1) * (10 + rnd() * 85);
    const g = terrainHeight(x, z);
    const hgt = 4 + rnd() * 7;
    if (z < -190 && riverDist(x, z) < 8) continue;
    if (Math.abs(z + 200) < 3 && x > -14 && x < 46) continue; // keep the face clear
    if (blocked(x, z, g + hgt)) continue;
    dummy.position.set(x, g - 0.4, z);
    dummy.scale.set(hgt * 0.32, hgt, hgt * 0.32);
    dummy.rotation.y = rnd() * 6.28;
    dummy.updateMatrix();
    trees.setMatrixAt(ti++, dummy.matrix);
  }
  // tall canopy trees around the rope bridge
  guard = 0;
  let tall = 0;
  while (tall < 260 && guard++ < 4000) {
    const z = -430 - rnd() * 150, x = 22 + (rnd() - 0.5) * 70;
    const g = terrainHeight(x, z), hgt = 16 + rnd() * 12;
    if (riverDist(x, z) < 7) continue;
    if (blocked(x, z, g + hgt) && Math.abs(x - 22) < 5) continue;
    if (Math.abs(x - 22) < 4.5) continue;
    dummy.position.set(x, g - 0.4, z);
    dummy.scale.set(hgt * 0.22, hgt, hgt * 0.22);
    dummy.rotation.y = rnd() * 6.28;
    dummy.updateMatrix();
    trees.setMatrixAt(ti++, dummy.matrix);
    tall++;
  }
  trees.count = ti;
  scene.add(trees);

  // ---------- rigging: towers, zip cable, abseil rope, bridge ----------
  const steel = new MeshStandardMaterial({ color: '#3A4247', metalness: 0.7, roughness: 0.35 });
  const timber = new MeshStandardMaterial({ color: '#5A4632', roughness: 0.85 });
  const redMat = new MeshStandardMaterial({ color: RED, roughness: 0.55 });

  scene.add(tower(TOWER.x, TOWER.z, 60.4, 7, steel, redMat));
  scene.add(tower(LANDING_TOWER.x, LANDING_TOWER.z, BRIDGE.deckY, 4.5, timber, redMat));
  scene.add(tower(FAR_TOWER.x, FAR_TOWER.z, BRIDGE.deckY, 4.5, timber, redMat));

  // zip cable: rides 1.7 above the camera from the platform to the ledge
  const uLanding = uNear(new Vector3(12, 30, -192));
  const zipPts = [];
  for (let i = 0; i <= 60; i++) {
    const p = path.getPointAt((i / 60) * uLanding);
    zipPts.push(p.add(new Vector3(0, 1.7, 0)));
  }
  zipPts.push(new Vector3(12.2, 33, -199)); // anchor post on the ledge
  const zipCurve = new CatmullRomCurve3(zipPts);
  scene.add(new Mesh(new TubeGeometry(zipCurve, 300, 0.05, 6), steel));
  // red flags along the cable
  const beads = new InstancedMesh(new SphereGeometry(0.16, 8, 6), redMat, 24);
  for (let i = 0; i < 24; i++) {
    dummy.position.copy(zipCurve.getPointAt((i + 0.5) / 24));
    dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    beads.setMatrixAt(i, dummy.matrix);
  }
  scene.add(beads);
  const post = new Mesh(new CylinderGeometry(0.18, 0.22, 7, 8), steel);
  post.position.set(12.2, 29.8, -199);
  scene.add(post);

  // abseil rope: red, from the ledge anchor down past the camera
  const ropeCurve = new CatmullRomCurve3([
    ABSEIL_ANCHOR.clone(), new Vector3(12.25, 26, -199.6), new Vector3(12.35, 18, -202.2),
    new Vector3(12.4, 9, -203.2), new Vector3(12.4, 0.4, -204.2)
  ]);
  scene.add(new Mesh(new TubeGeometry(ropeCurve, 80, 0.06, 6), redMat));

  // rope bridge
  const bridge = new Group();
  const railPts = (dx, dy) => {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const z = MathUtils.lerp(BRIDGE.z0, BRIDGE.z1, i / 30);
      pts.push(new Vector3(BRIDGE.x + dx, bridgeDeckY(z) + dy, z));
    }
    return new CatmullRomCurve3(pts);
  };
  for (const dx of [-1.15, 1.15]) {
    bridge.add(new Mesh(new TubeGeometry(railPts(dx, 1.15), 120, 0.05, 6), redMat));
    bridge.add(new Mesh(new TubeGeometry(railPts(dx, 0.02), 120, 0.04, 6), steel));
  }
  const plankN = 120;
  const planks = new InstancedMesh(new BoxGeometry(2.2, 0.08, 0.42), timber, plankN);
  for (let i = 0; i < plankN; i++) {
    const z = MathUtils.lerp(BRIDGE.z0, BRIDGE.z1, (i + 0.5) / plankN);
    dummy.position.set(BRIDGE.x, bridgeDeckY(z), z);
    dummy.rotation.set((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.05);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    planks.setMatrixAt(i, dummy.matrix);
  }
  bridge.add(planks);
  // hangers between rail and deck
  const hangerPos = [];
  for (let i = 0; i <= 40; i++) {
    const z = MathUtils.lerp(BRIDGE.z0, BRIDGE.z1, i / 40), y = bridgeDeckY(z);
    for (const dx of [-1.15, 1.15]) hangerPos.push(BRIDGE.x + dx, y, z, BRIDGE.x + dx, y + 1.15, z);
  }
  const hg = new BufferGeometry();
  hg.setAttribute('position', new Float32BufferAttribute(hangerPos, 3));
  bridge.add(new LineSegments(hg, new LineBasicMaterial({ color: '#2A2F31' })));
  scene.add(bridge);

  // ---------- campfire ----------
  const fireGroup = new Group();
  fireGroup.position.set(FIRE.x, terrainHeight(FIRE.x, FIRE.z), FIRE.z);
  const logGeo = new CylinderGeometry(0.12, 0.14, 1.6, 6);
  for (let i = 0; i < 5; i++) {
    const log = new Mesh(logGeo, timber);
    log.rotation.set(Math.PI / 2 - 0.5, (i / 5) * Math.PI * 2, 0);
    log.position.y = 0.35;
    fireGroup.add(log);
  }
  const stones = new InstancedMesh(new SphereGeometry(0.22, 6, 5), new MeshStandardMaterial({ color: '#6A6F70', roughness: 1, flatShading: true }), 14);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.15, 0.08, Math.sin(a) * 1.15);
    dummy.scale.set(1, 0.7, 1); dummy.rotation.set(0, a, 0); dummy.updateMatrix();
    stones.setMatrixAt(i, dummy.matrix);
  }
  fireGroup.add(stones);
  const flame = new Mesh(new ConeGeometry(0.45, 1.4, 10, 1, true),
    new MeshBasicMaterial({ color: '#FF7A2B', transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }));
  flame.position.y = 0.95;
  fireGroup.add(flame);
  const fireLight = new PointLight('#FF7A2B', 0, 26, 1.6);
  fireLight.position.set(0, 1.4, 0);
  fireGroup.add(fireLight);
  // embers
  const EMB = 90;
  const emberPos = new Float32Array(EMB * 3);
  const emberSeed = new Float32Array(EMB);
  for (let i = 0; i < EMB; i++) { emberSeed[i] = Math.random(); }
  const emberGeo = new BufferGeometry();
  emberGeo.setAttribute('position', new BufferAttribute(emberPos, 3));
  const embers = new Points(emberGeo, new PointsMaterial({ color: '#FF9A4A', size: 0.09, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false }));
  fireGroup.add(embers);
  scene.add(fireGroup);
  // camp benches (logs)
  for (const a of [0.4, 2.3, 4.2]) {
    const bench = new Mesh(new CylinderGeometry(0.22, 0.24, 2.4, 8), timber);
    bench.rotation.set(0, a + Math.PI / 2, Math.PI / 2);
    bench.position.set(FIRE.x + Math.cos(a) * 2.6, fireGroup.position.y + 0.22, FIRE.z + Math.sin(a) * 2.6);
    scene.add(bench);
  }

  // ---------- photo frames on the line ----------
  const frames = [];
  const loader = new TextureLoader();
  loader.setCrossOrigin('anonymous');
  FRAME_TARGETS.forEach((t, i) => {
    const u = uNear(t);
    const p = path.getPointAt(u);
    const dir = lookDir(u, new Vector3());
    const g = new Group();
    g.position.copy(p);
    g.quaternion.setFromRotationMatrix(new Matrix4().lookAt(new Vector3(), dir, new Vector3(0, 1, 0)));
    const wFrame = 7.2, hFrame = 4.8;
    const mat = new MeshBasicMaterial({ color: '#26323A', transparent: true, opacity: 1, fog: false, toneMapped: false, side: DoubleSide });
    const plane = new Mesh(new PlaneGeometry(wFrame, hFrame), mat);
    g.add(plane);
    if (photos[i]) {
      loader.load(photos[i], (tex) => {
        tex.colorSpace = SRGBColorSpace;
        mat.map = tex; mat.color.set('#ffffff'); mat.needsUpdate = true;
        fitCover(tex, wFrame / hFrame);
      }, undefined, () => {});
    }
    // red corner brackets, the HUD's own crop marks
    const b = [], k = 0.9, x0 = wFrame / 2 + 0.25, y0 = hFrame / 2 + 0.25;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      b.push(sx * x0, sy * y0, 0.01, sx * (x0 - k), sy * y0, 0.01, sx * x0, sy * y0, 0.01, sx * x0, sy * (y0 - k), 0.01);
    }
    const bg = new BufferGeometry();
    bg.setAttribute('position', new Float32BufferAttribute(b, 3));
    const lineMat = new LineBasicMaterial({ color: RED, transparent: true, fog: false });
    g.add(new LineSegments(bg, lineMat));
    scene.add(g);
    frames.push({ u, group: g, mat, lineMat, normal: dir.clone() });
  });

  // ---------- camera rig ----------
  let targetU = 0, curU = 0, lastU = 0, speed = 0;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const camPos = new Vector3(), dirV = new Vector3(), headingPrev = new Vector3(0, 0, -1);
  let roll = 0;
  const q = new Quaternion(), qYaw = new Quaternion(), qPitch = new Quaternion();
  const up = new Vector3(0, 1, 0), right = new Vector3();

  function lookDir(u, out) {
    const a = path.getPointAt(Math.max(0, u - 0.012));
    const b = path.getPointAt(Math.min(1, u + 0.012));
    const t = path.getTangentAt(Math.min(0.9999, Math.max(0, u)));
    const heading = new Vector3(b.x - a.x, 0, b.z - a.z);
    if (heading.lengthSq() < 1e-4) heading.set(0, 0, -1);
    heading.normalize();
    // hold the horizon: look where the line goes, pitch only by how steeply it climbs or drops
    out.copy(heading).add(new Vector3(0, MathUtils.clamp(t.y, -0.9, 0.9) * 0.85 - 0.06, 0)).normalize();
    // at the end, look at the fire
    if (u > 0.965) {
      const toFire = new Vector3(FIRE.x, FIRE.y + 0.8, FIRE.z).sub(path.getPointAt(Math.min(u, 1))).normalize();
      out.lerp(toFire, MathUtils.smoothstep(u, 0.965, 1)).normalize();
    }
    return out;
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 84 : 72;
    camera.updateProjectionMatrix();
  }
  resize();

  let running = false, raf = 0, last = performance.now(), elapsed = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    time.value = elapsed;

    curU += (targetU - curU) * Math.min(1, dt * 5);
    const du = Math.abs(curU - lastU) / Math.max(dt, 1e-3);
    lastU = curU;
    speed += (du - speed) * Math.min(1, dt * 4);

    path.getPointAt(MathUtils.clamp(curU, 0, 1), camPos);
    // helmet bob: a little shake that grows with speed
    const shake = Math.min(1, speed * 6);
    camPos.x += Math.sin(elapsed * 17.3) * 0.035 * shake;
    camPos.y += Math.sin(elapsed * 11.1) * 0.05 * shake + Math.sin(elapsed * 1.3) * 0.03;
    camera.position.copy(camPos);

    lookDir(curU, dirV);
    // bank into turns
    const turn = headingPrev.x * dirV.z - headingPrev.z * dirV.x;
    headingPrev.copy(dirV).setY(0).normalize();
    roll += (MathUtils.clamp(turn * 18, -0.22, 0.22) - roll) * Math.min(1, dt * 3);

    camera.up.copy(up);
    camera.lookAt(camPos.clone().add(dirV));
    // pointer look-around
    look.x += (look.tx - look.x) * Math.min(1, dt * 4);
    look.y += (look.ty - look.y) * Math.min(1, dt * 4);
    qYaw.setFromAxisAngle(up, -look.x * 0.32);
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    qPitch.setFromAxisAngle(right, -look.y * 0.16);
    q.setFromAxisAngle(new Vector3(0, 0, 1), roll);
    camera.quaternion.premultiply(qYaw).premultiply(qPitch).multiply(q);

    // light: day to dusk over the last stretch
    const dusk = MathUtils.smoothstep(curU, 0.8, 0.99);
    scene.background.copy(DAY).lerp(DUSK, dusk);
    scene.fog.color.copy(scene.background);
    sun.intensity = 2.1 * (1 - dusk * 0.85);
    hemi.intensity = 1.35 * (1 - dusk * 0.7);
    const flick = 0.75 + Math.sin(elapsed * 13) * 0.12 + Math.sin(elapsed * 7.7) * 0.1;
    fireLight.intensity = (2 + dusk * 26) * flick;
    flame.scale.set(1, flick * 1.1, 1);
    for (let i = 0; i < EMB; i++) {
      const s = emberSeed[i], life = (elapsed * (0.25 + s * 0.3) + s) % 1;
      emberPos[i * 3] = Math.sin(s * 40 + elapsed) * 0.4 * life;
      emberPos[i * 3 + 1] = 0.6 + life * 3.6;
      emberPos[i * 3 + 2] = Math.cos(s * 31 + elapsed * 0.8) * 0.4 * life;
    }
    emberGeo.attributes.position.needsUpdate = true;

    // photo frames: fade out once the camera has gone through
    for (const f of frames) {
      const d = camPos.clone().sub(f.group.position).dot(f.normal);
      const passed = MathUtils.smoothstep(d, -0.2, 1.6);
      const far = 1 - MathUtils.smoothstep(camPos.distanceTo(f.group.position), 120, 170);
      const o = (1 - passed) * far;
      f.mat.opacity = o; f.lineMat.opacity = o;
      f.group.visible = o > 0.01;
    }

    renderer.render(scene, camera);
    if (onFrame) onFrame({ roll, speed, u: curU });
  }

  function start() {
    if (running) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    look.tx = (e.clientX / innerWidth) * 2 - 1;
    look.ty = (e.clientY / innerHeight) * 2 - 1;
  });
  document.documentElement.addEventListener('pointerleave', () => { look.tx = 0; look.ty = 0; });

  return {
    frameU: frames.map((f) => f.u),
    setU(u) { targetU = MathUtils.clamp(u, 0, 1); },
    jumpU(u) { targetU = curU = lastU = MathUtils.clamp(u, 0, 1); },
    setLook(x, y) { look.tx = x; look.ty = y; },
    resize, start, stop,
    dispose() { stop(); renderer.dispose(); }
  };
}

function makeRibbon(curve, width, y, segs) {
  const pts = curve.getSpacedPoints(segs);
  const posArr = [], uvArr = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const p = pts[i];
    const t = curve.getTangentAt(Math.min(i / segs, 0.9999));
    const side = new Vector3(-t.z, 0, t.x).normalize().multiplyScalar(width / 2);
    posArr.push(p.x - side.x, y, p.z - side.z, p.x + side.x, y, p.z + side.z);
    uvArr.push(0, i / segs, 1, i / segs);
    if (i < segs) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(posArr, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uvArr, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function tower(x, z, deckY, size, legMat, railMat) {
  const g = new Group();
  const ground = terrainHeight(x, z);
  const legH = deckY - ground + 0.6;
  const legGeo = new CylinderGeometry(0.16, 0.2, legH, 6);
  const s = size / 2 - 0.3;
  for (const [dx, dz] of [[-s, -s], [s, -s], [s, s], [-s, s]]) {
    const leg = new Mesh(legGeo, legMat);
    leg.position.set(x + dx, ground + legH / 2 - 0.6, z + dz);
    g.add(leg);
  }
  const deck = new Mesh(new BoxGeometry(size, 0.3, size), legMat);
  deck.position.set(x, deckY - 0.15, z);
  g.add(deck);
  const railGeo = new BoxGeometry(size, 0.08, 0.08);
  for (const dz of [-size / 2, size / 2]) {
    const r = new Mesh(railGeo, railMat);
    r.position.set(x, deckY + 1.05, z + dz);
    g.add(r);
  }
  return g;
}

function fitCover(tex, aspect) {
  const img = tex.image;
  if (!img || !img.width) return;
  const ia = img.width / img.height;
  if (ia > aspect) { tex.repeat.set(aspect / ia, 1); tex.offset.set((1 - aspect / ia) / 2, 0); }
  else { tex.repeat.set(1, ia / aspect); tex.offset.set(0, (1 - ia / aspect) / 2); }
}

function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
