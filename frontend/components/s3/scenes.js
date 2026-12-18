// Plain three.js scenes for the public site. Each `mount*` function takes a container element and
// returns a cleanup function. Rendering pauses whenever the canvas is off-screen or the tab is hidden.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// `held`: build and compile now, but draw nothing until release() (used behind the entry animation).
function stage(el, { fov = 35, onFrame, held = false }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);

  const size = () => {
    const w = el.clientWidth || 1;
    const h = el.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  size();
  const ro = new ResizeObserver(size);
  ro.observe(el);

  let visible = true;
  let raf = 0;
  const clock = new THREE.Clock();
  const still = reducedMotion();
  let hold = held;
  const loop = () => {
    raf = 0;
    if (hold || !visible || document.hidden) return;
    onFrame(clock.getElapsedTime(), still);
    renderer.render(scene, camera);
    if (!still) raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
  io.observe(el);
  document.addEventListener('visibilitychange', kick);

  return {
    scene, camera, renderer, kick,
    // compile shaders while held, so starting later doesn't stall a frame
    prime() { if (hold) renderer.compile(scene, camera); },
    release() { if (!hold) return; hold = false; clock.start(); kick(); },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', kick);
      scene.traverse((o) => {
        o.geometry?.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m?.dispose());
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

// How far an element has travelled through the viewport: 0 when its top meets the bottom edge, 1 when its bottom leaves the top.
function scrollProgress(el) {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight || 1;
  return clamp((vh - r.top) / (vh + r.height));
}

/* ------------------------------------------------------------------ */
/* Ribbed polycarbonate dome. Ribs grow from the base ring, the rings  */
/* follow, then the sheets fade in. Scroll tilts the camera upward.    */
/* ------------------------------------------------------------------ */
export function mountDome(el, { accent = '#E8590C', steel = '#c9ccd1', held = false } = {}) {
  const RIBS = 16;
  const R = 3;
  const RISE = 0.92; // fraction of a hemisphere (slightly flattened dome)
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const root = new THREE.Group();

  const st = stage(el, {
    held,
    onFrame(t, still) {
      const a = still ? 10 : t; // reduced motion: show the finished dome
      // Assembly timeline (seconds)
      ribs.forEach((m, i) => {
        const k = ease((a - 0.2 - i * 0.045) / 1.1);
        m.geometry.setDrawRange(0, Math.floor(m.userData.count * k / 6) * 6);
      });
      rings.forEach((m, i) => {
        const k = ease((a - 1.3 - i * 0.12) / 0.8);
        m.geometry.setDrawRange(0, Math.floor(m.userData.count * k / 6) * 6);
      });
      shell.material.opacity = 0.16 * ease((a - 2.0) / 1.2);
      lantern.scale.setScalar(Math.max(0.001, ease((a - 2.2) / 0.6)));
      base.geometry.setDrawRange(0, Math.floor(base.userData.count * ease(a / 0.8) / 6) * 6);

      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      const sp = scrollProgress(el);
      root.rotation.y = (still ? 0.6 : t * 0.08) + pointer.x * 0.35;
      const lift = sp * 3.2;
      st.camera.position.set(0, 3.4 + lift + pointer.y * 0.6, 15 - sp * 2);
      st.camera.lookAt(0, 1.3 + lift * 0.2, 0);
    },
  });
  const { scene } = st;

  const steelMat = new THREE.MeshStandardMaterial({ color: steel, metalness: 0.75, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.3, roughness: 0.5 });
  const tube = (curve, r, segs, mat) => {
    const g = new THREE.TubeGeometry(curve, segs, r, 6, false);
    const m = new THREE.Mesh(g, mat);
    m.userData.count = g.index.count;
    return m;
  };
  const point = (theta, phi) => new THREE.Vector3(R * Math.sin(phi) * Math.cos(theta), R * Math.cos(phi), R * Math.sin(phi) * Math.sin(theta));
  const phiMax = (Math.PI / 2) * RISE + (Math.PI / 2) * (1 - RISE);
  const crown = 0.16;

  // Meridian ribs: from base ring up to the lantern
  const ribs = [];
  for (let i = 0; i < RIBS; i++) {
    const th = (i / RIBS) * Math.PI * 2;
    const pts = [];
    for (let j = 0; j <= 24; j++) pts.push(point(th, phiMax - (phiMax - crown) * (j / 24)));
    const m = tube(new THREE.CatmullRomCurve3(pts), 0.035, 48, steelMat);
    ribs.push(m);
    root.add(m);
  }
  // Latitude purlins
  const rings = [];
  [0.25, 0.5, 0.75].forEach((f) => {
    const phi = phiMax - (phiMax - crown) * f;
    const pts = [];
    for (let j = 0; j <= 64; j++) pts.push(point((j / 64) * Math.PI * 2, phi));
    const m = tube(new THREE.CatmullRomCurve3(pts, true), 0.022, 128, steelMat);
    rings.push(m);
    root.add(m);
  });
  // Base ring beam
  const basePts = [];
  for (let j = 0; j <= 64; j++) basePts.push(point((j / 64) * Math.PI * 2, phiMax));
  const base = tube(new THREE.CatmullRomCurve3(basePts, true), 0.07, 128, accentMat);
  root.add(base);

  // Polycarbonate shell
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(R * 0.995, 64, 32, 0, Math.PI * 2, crown, phiMax - crown),
    new THREE.MeshStandardMaterial({ color: '#f3efe6', transparent: true, opacity: 0, roughness: 0.15, metalness: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  root.add(shell);

  // Crown lantern
  const lantern = new THREE.Group();
  const top = R * Math.cos(crown);
  const lr = R * Math.sin(crown);
  const lc = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr, 0.32, 16, 1, true), new THREE.MeshStandardMaterial({ color: steel, metalness: 0.7, roughness: 0.4, wireframe: true }));
  lc.position.y = top + 0.16;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(lr * 1.25, 0.28, 16), steelMat);
  cap.position.y = top + 0.46;
  lantern.add(lc, cap);
  root.add(lantern);

  root.position.y = -R * Math.cos(phiMax);
  scene.add(root);

  // Ground: drawing grid + a ring of anchor bolts
  const grid = new THREE.GridHelper(30, 30, 0x3a3e44, 0x26292e);
  grid.position.y = 0;
  grid.material.transparent = true;
  grid.material.opacity = 0.7;
  scene.add(grid);
  const boltGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8);
  for (let i = 0; i < RIBS; i++) {
    const th = (i / RIBS) * Math.PI * 2;
    const b = new THREE.Mesh(boltGeo, accentMat);
    b.position.set(R * Math.sin(phiMax) * Math.cos(th) * 1.0, 0.06, R * Math.sin(phiMax) * Math.sin(th) * 1.0);
    scene.add(b);
  }

  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1c20, 1.1));
  const sun = new THREE.DirectionalLight(0xffe2c4, 2.4);
  sun.position.set(6, 9, 5);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9fb4c8, 0.8);
  rim.position.set(-6, 3, -6);
  scene.add(rim);

  const onMove = (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const onScroll = () => st.kick();
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  st.prime();
  st.kick();
  return Object.assign(() => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', onScroll);
    st.dispose();
  }, { release: st.release });
}

/* ------------------------------------------------------------------ */
/* Pratt truss. Members drop into place one panel at a time as the     */
/* section scrolls through; the camera dollies along its length.       */
/* ------------------------------------------------------------------ */
export function mountTruss(el, { accent = '#E8590C', steel = '#c3c7cc', held = false } = {}) {
  const PANELS = 14;
  const L = 1.4; // panel length
  const H = 1.4; // depth
  const W = 1.1; // width between the two trusses
  const len = PANELS * L;
  const members = [];
  const root = new THREE.Group();

  const st = stage(el, {
    held,
    fov: 30,
    onFrame(t, still) {
      const sp = still ? 0.6 : scrollProgress(el);
      const build = still ? 1 : clamp(sp * 1.9 - 0.05);
      members.forEach((m) => {
        const k = ease((build * (PANELS + 2) - m.userData.panel) / 1.5);
        m.scale.set(1, Math.max(0.001, k), 1);
        m.material = k >= 0.999 ? m.userData.mat : m.userData.hot;
      });
      root.rotation.y = -0.5 + sp * 0.6 + (still ? 0 : Math.sin(t * 0.2) * 0.03);
      st.camera.position.set(-len * 0.2 + sp * len * 0.4, 1.6, 9.5);
      st.camera.lookAt(sp * len * 0.25 - len * 0.1, 0.4, 0);
    },
  });
  const { scene } = st;

  const steelMat = new THREE.MeshStandardMaterial({ color: steel, metalness: 0.8, roughness: 0.35 });
  const hotMat = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.2, roughness: 0.6 });
  const up = new THREE.Vector3(0, 1, 0);
  const member = (a, b, r, panel) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const g = new THREE.BoxGeometry(r, d.length(), r);
    g.translate(0, d.length() / 2, 0); // grow from `a`
    const m = new THREE.Mesh(g, steelMat);
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(up, d.normalize());
    m.userData = { panel, mat: steelMat, hot: hotMat };
    members.push(m);
    root.add(m);
  };

  for (const z of [-W / 2, W / 2]) {
    for (let i = 0; i < PANELS; i++) {
      const x0 = i * L - len / 2;
      const x1 = x0 + L;
      member(new THREE.Vector3(x0, 0, z), new THREE.Vector3(x1, 0, z), 0.09, i); // bottom chord
      member(new THREE.Vector3(x0, H, z), new THREE.Vector3(x1, H, z), 0.09, i); // top chord
      member(new THREE.Vector3(x0, 0, z), new THREE.Vector3(x0, H, z), 0.06, i); // vertical
      const toMid = i < PANELS / 2;
      member(toMid ? new THREE.Vector3(x0, H, z) : new THREE.Vector3(x1, H, z), toMid ? new THREE.Vector3(x1, 0, z) : new THREE.Vector3(x0, 0, z), 0.05, i); // diagonal
    }
    member(new THREE.Vector3(len / 2, 0, z), new THREE.Vector3(len / 2, H, z), 0.06, PANELS);
  }
  for (let i = 0; i <= PANELS; i++) {
    const x = i * L - len / 2;
    member(new THREE.Vector3(x, H, -W / 2), new THREE.Vector3(x, H, W / 2), 0.04, i); // top bracing
    member(new THREE.Vector3(x, 0, -W / 2), new THREE.Vector3(x, 0, W / 2), 0.04, i);
  }
  root.position.y = -0.4;
  scene.add(root);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3d42, 2.2));
  const key = new THREE.DirectionalLight(0xffe7cf, 3.2);
  key.position.set(4, 6, 6);
  scene.add(key);

  const onScroll = () => st.kick();
  window.addEventListener('scroll', onScroll, { passive: true });
  st.prime();
  st.kick();
  return Object.assign(() => {
    window.removeEventListener('scroll', onScroll);
    st.dispose();
  }, { release: st.release });
}
