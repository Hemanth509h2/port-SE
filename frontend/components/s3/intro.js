// Entry animation: a covered walkway of steel arch frames assembles itself, then the camera flies down it
// and out through the far opening, where the page is revealed. `mountIntro` returns { ready, play, dispose }.
// The overlay component (Intro3D in Site3D.jsx) owns the timing hooks; this file only draws.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Timeline, seconds
export const BUILD = 2.1; // frames + purlins finished
export const FLY = 2.3; // camera starts its run down the walkway
export const EXIT = 3.5; // overlay starts to open (iris)
export const END = 4.45; // camera reaches the far opening (the iris is open by then)

export function mountIntro(el, { accent = '#E8590C', steel = '#c9ccd1', light = '#F5F2EC', dark = '#121417', onProgress, onExit } = {}) {
  const FRAMES = 10;
  const GAP = 2.3;
  const R = 1.9; // arch radius
  const COL = 1.5; // column height below the arch springing
  const len = (FRAMES - 1) * GAP;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0c0d0f, 10, 34);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 120);

  const size = () => {
    const w = el.clientWidth || window.innerWidth;
    const h = el.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  size();
  window.addEventListener('resize', size);

  const steelMat = new THREE.MeshStandardMaterial({ color: steel, metalness: 0.75, roughness: 0.32 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.3, roughness: 0.5, emissive: accent, emissiveIntensity: 0.25 });
  const hotMat = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.2, roughness: 0.4, emissive: accent, emissiveIntensity: 0.9 });

  const tube = (pts, r, segs, mat, closed = false) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0), segs, r, 6, closed);
    const m = new THREE.Mesh(g, mat);
    m.userData.count = g.index.count;
    g.setDrawRange(0, 0);
    return m;
  };
  const draw = (m, k) => m.geometry.setDrawRange(0, Math.floor((m.userData.count * clamp(k)) / 6) * 6);

  // Point on the frame outline at angle a (0 = right springing, PI = left springing), frame at depth z
  const archPt = (a, z) => V(R * Math.cos(a), COL + R * Math.sin(a), z);

  /* ---- portal frames: right column → arch → left column ---- */
  const root = new THREE.Group();
  const frames = [];
  for (let i = 0; i < FRAMES; i++) {
    const z = -i * GAP;
    const pts = [V(R, 0, z), V(R, COL * 0.5, z)];
    for (let j = 0; j <= 28; j++) pts.push(archPt((j / 28) * Math.PI, z));
    pts.push(V(-R, COL * 0.5, z), V(-R, 0, z));
    const f = tube(pts, 0.05, 160, i === 0 || i === FRAMES - 1 ? accentMat : steelMat);
    f.userData.i = i;
    f.userData.base = f.material;
    frames.push(f);
    root.add(f);

    // base plates
    for (const x of [-R, R]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.34), accentMat);
      p.position.set(x, 0.025, z);
      p.scale.setScalar(0.001);
      p.userData.i = i;
      root.add(p);
      frames.push(p);
    }
  }

  /* ---- purlins running the length of the walkway ---- */
  const purlins = [];
  [0.12, 0.3, 0.5, 0.7, 0.88].forEach((f, k) => {
    const a = f * Math.PI;
    const pts = [];
    for (let j = 0; j <= FRAMES; j++) pts.push(archPt(a, -j * ((len) / FRAMES)));
    const p = tube(pts, 0.022, 120, steelMat);
    p.userData.k = k;
    purlins.push(p);
    root.add(p);
  });
  // eaves beams
  for (const x of [-R, R]) {
    const p = tube([V(x, COL, 0), V(x, COL, -len / 2), V(x, COL, -len)], 0.035, 60, steelMat);
    p.userData.k = 2;
    purlins.push(p);
    root.add(p);
  }

  /* ---- polycarbonate sheet over the arches ---- */
  const shellGeo = new THREE.CylinderGeometry(R * 1.01, R * 1.01, len, 48, 1, true, -Math.PI / 2, Math.PI);
  shellGeo.rotateX(Math.PI / 2);
  shellGeo.rotateZ(Math.PI / 2);
  const shell = new THREE.Mesh(shellGeo, new THREE.MeshStandardMaterial({ color: '#f3efe6', transparent: true, opacity: 0, roughness: 0.15, metalness: 0, side: THREE.DoubleSide, depthWrite: false }));
  shell.position.set(0, COL, -len / 2);
  root.add(shell);

  /* ---- light at the end of the walkway (the page behind) ---- */
  const exitMat = new THREE.MeshBasicMaterial({ color: light, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false }); // exact page colours
  const exitGeo = new THREE.ShapeGeometry((() => {
    const s = new THREE.Shape();
    s.moveTo(R * 0.98, 0);
    s.lineTo(R * 0.98, COL);
    s.absarc(0, COL, R * 0.98, 0, Math.PI, false);
    s.lineTo(-R * 0.98, 0);
    s.lineTo(R * 0.98, 0);
    return s;
  })(), 32);
  const lightC = new THREE.Color(light);
  const darkC = new THREE.Color(dark);
  const exit = new THREE.Mesh(exitGeo, exitMat);
  exit.position.z = -len - 0.05;
  exit.renderOrder = 10; // drawn last so the grid behind it never shows through
  root.add(exit);

  scene.add(root);

  /* ---- ground: drawing grid + setting-out line ---- */
  const grid = new THREE.GridHelper(80, 80, 0x3a3e44, 0x24272c);
  grid.position.z = -len / 2;
  grid.material.transparent = true;
  grid.material.opacity = 0;
  scene.add(grid);
  const axis = tube([V(0, 0.002, 8), V(0, 0.002, -len - 2)], 0.012, 8, accentMat);
  scene.add(axis);

  /* ---- dust in the air, for depth while flying ---- */
  const DUST = 420;
  const dpos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 12;
    dpos[i * 3 + 1] = Math.random() * 5;
    dpos[i * 3 + 2] = 6 - Math.random() * (len + 14);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.03, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(dust);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1c20, 1.15));
  const sun = new THREE.DirectionalLight(0xffe2c4, 2.4);
  sun.position.set(5, 9, 6);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9fb4c8, 0.9);
  rim.position.set(-6, 3, -10);
  scene.add(rim);

  /* ---- pointer parallax ---- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  /* ---- camera path ---- */
  const start = camera.aspect < 0.9 ? V(1.9, 2.7, 13) : V(4.6, 2.9, 9.5); // three-quarter view of the entrance (closer to the axis on phones)
  const mouth = V(0, 1.9, 4.2); // lined up on the axis, just outside
  const through = V(0, 1.75, -len + 2.6); // close to the far opening, not into it
  const camPos = new THREE.Vector3();
  const look = new THREE.Vector3();

  let raf = 0;
  let prev = 0;
  let t = 0;
  let lastP = -1;
  let exited = false;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    // Animation clock, not wall clock: a frame that stalls (busy main thread) pauses the
    // timeline instead of making the camera and counter jump ahead.
    t += prev ? Math.min(0.05, (now - prev) / 1000) : 0;
    prev = now;

    // build: frames rise nearest-first, then purlins, sheets, grid
    for (const m of frames) {
      const k = ease((t - 0.1 - m.userData.i * 0.12) / 0.75);
      if (m.isMesh && m.userData.count) draw(m, k);
      else m.scale.setScalar(Math.max(0.001, k));
    }
    purlins.forEach((p) => draw(p, ease((t - 1.0 - p.userData.k * 0.07) / 0.85)));
    draw(axis, ease((t - 0.05) / 1.2));
    shell.material.opacity = 0.1 * ease((t - 1.6) / 0.7);
    grid.material.opacity = 0.75 * ease(t / 0.9);
    dust.material.opacity = 0.55 * ease((t - 0.4) / 1.2);

    // camera: slow drift around the entrance, swing onto the axis, then run the length
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const swing = ease((t - 1.2) / (FLY - 1.2 + 0.25));
    const run = easeIn((t - FLY) / (END - FLY));
    camPos.lerpVectors(start, mouth, swing);
    if (run > 0) camPos.lerp(through, run);
    camPos.x += pointer.x * 0.35 * (1 - run);
    camPos.y += -pointer.y * 0.2 * (1 - run);
    camera.position.copy(camPos);
    look.set(0, 1.5 + swing * 0.3, -len * (0.35 + 0.65 * swing));
    look.z = Math.min(look.z, camPos.z - 6); // always ahead of the camera, so the view never flips
    camera.lookAt(look);
    camera.rotation.z = Math.sin(t * 0.7) * 0.01 * (1 - run) + run * 0.05;
    const fov = 42 + run * 30;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

    // frames light up as the camera passes them
    frames.forEach((m) => {
      if (!m.userData.count) return;
      const z = -m.userData.i * GAP;
      m.material = run > 0 && camPos.z < z + 1.2 ? hotMat : m.userData.base;
    });
    exitMat.opacity = ease((t - FLY + 0.3) / 0.9);
    exitMat.color.lerpColors(lightC, darkC, clamp((run - 0.55) / 0.45)); // the glow settles to the hero's dark as the iris opens

    renderer.render(scene, camera);

    const p = Math.round(clamp(t / BUILD) * 100);
    if (p !== lastP) { lastP = p; onProgress?.(p, t); }
    if (!exited && t >= EXIT) { exited = true; onExit?.(); }
    if (t > END + 0.6) cancelAnimationFrame(raf);
  };

  // Compile every shader before the first frame (in parallel where the GPU driver allows), so the
  // timeline starts on a warm renderer.
  const ready = (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera)))
    .catch(() => {})
    .then(() => renderer.render(scene, camera));

  return {
    ready,
    play() { if (!raf) raf = requestAnimationFrame(frame); },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
      window.removeEventListener('pointermove', onMove);
      scene.traverse((o) => {
        o.geometry?.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m?.dispose());
      });
      [steelMat, accentMat, hotMat].forEach((m) => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
