// Section models: small three.js structures that assemble themselves when they scroll into view.
// They all draw through ONE shared WebGL canvas (fixed over the page, pointer-events: none): every frame
// each visible placeholder element gets its own viewport/scissor rectangle. This keeps the page to a
// single GL context however many models there are.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

/* ------------------------------------------------------------------ */
/* Shared renderer                                                     */
/* ------------------------------------------------------------------ */
let mgr = null;

function manager() {
  if (mgr) return mgr;
  document.querySelectorAll('canvas.x-views').forEach((c) => c.remove()); // stale canvas after a hot reload
  const canvas = document.createElement('canvas');
  canvas.className = 'x-views';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const views = new Set();
  const clock = new THREE.Clock();
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let raf = 0;
  let W = 0;
  let H = 0;

  const frame = () => {
    raf = 0;
    if (document.hidden) return;
    const w = document.documentElement.clientWidth;
    const h = window.innerHeight;
    if (w !== W || h !== H) {
      W = w;
      H = h;
      renderer.setSize(W, H, false);
    }
    const t = clock.getElapsedTime();
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    let busy = false;
    for (const v of views) {
      if (!v.visible) continue;
      const r = v.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H || r.width < 2 || r.height < 2) continue;
      busy = true;
      if (v.t0 == null) v.t0 = t;
      const x = r.left;
      const y = H - r.bottom;
      renderer.setViewport(x, y, r.width, r.height);
      renderer.setScissor(x, y, r.width, r.height);
      v.camera.aspect = r.width / r.height;
      v.camera.updateProjectionMatrix();
      const progress = clamp((H - r.top) / (H + r.height));
      v.update({ t, age: still ? 99 : t - v.t0, progress, pointer, still });
      renderer.render(v.scene, v.camera);
    }
    if (busy && !still) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const onMove = (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('visibilitychange', kick);

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target.__xview;
      if (v) v.visible = e.isIntersecting;
    }
    kick();
  }, { rootMargin: '80px 0px' });

  mgr = {
    add(v) {
      v.el.__xview = v;
      views.add(v);
      io.observe(v.el);
      kick();
    },
    remove(v) {
      io.unobserve(v.el);
      views.delete(v);
      delete v.el.__xview;
      v.scene.traverse((o) => {
        o.geometry?.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m?.dispose());
      });
      kick();
    },
  };
  return mgr;
}

/* ------------------------------------------------------------------ */
/* Kit of parts: every part has an order; parts appear in that order   */
/* as the model's build value goes from 0 to 1.                        */
/* ------------------------------------------------------------------ */
function kit(scene, { dark, accent }) {
  const mats = {
    steel: new THREE.MeshStandardMaterial({ color: dark ? '#c9ccd1' : '#4a4f57', metalness: 0.7, roughness: 0.38 }),
    accent: new THREE.MeshStandardMaterial({ color: accent, metalness: 0.25, roughness: 0.55 }),
    concrete: new THREE.MeshStandardMaterial({ color: dark ? '#5a5d62' : '#bdb6a8', roughness: 0.95 }),
    sheet: new THREE.MeshStandardMaterial({
      color: dark ? '#eae5da' : '#8fb2bf', transparent: true, opacity: dark ? 0.2 : 0.34,
      roughness: 0.15, side: THREE.DoubleSide, depthWrite: false,
    }),
    metalSheet: new THREE.MeshStandardMaterial({ color: dark ? '#9aa0a8' : '#a9adb3', metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide }),
    line: new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.9 }),
  };
  const parts = [];
  let maxOrder = 0;
  const root = new THREE.Group();
  scene.add(root);

  const reg = (obj, order, mode) => {
    obj.userData.order = order;
    obj.userData.mode = mode;
    if (mode === 'fade') {
      obj.material = obj.material.clone();
      obj.userData.op = obj.material.opacity;
      obj.userData.y0 = obj.position.y;
    }
    if (mode === 'drop') obj.userData.y0 = obj.position.y;
    if (mode === 'draw') {
      const g = obj.geometry;
      obj.userData.count = g.index ? g.index.count : g.attributes.position.count;
      obj.userData.step = g.index || obj.isMesh ? 3 : 2;
    }
    maxOrder = Math.max(maxOrder, order);
    parts.push(obj);
    root.add(obj);
    return obj;
  };

  const api = {
    root,
    mats,
    // Straight member from a to b that grows out of a.
    member(a, b, r, order, mat = mats.steel, round = true) {
      const d = new THREE.Vector3().subVectors(b, a);
      const len = d.length();
      const g = round ? new THREE.CylinderGeometry(r, r, len, 8) : new THREE.BoxGeometry(r * 1.6, len, r * 1.6);
      g.translate(0, len / 2, 0);
      const m = new THREE.Mesh(g, mat);
      m.position.copy(a);
      m.quaternion.setFromUnitVectors(UP, d.normalize());
      return reg(m, order, 'grow');
    },
    // Curved member drawn progressively along its length.
    curve(points, r, order, mat = mats.steel, closed = false) {
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), Math.max(24, points.length * 4), r, 6, closed);
      return reg(new THREE.Mesh(g, mat), order, 'draw');
    },
    // A solid that drops into place (footings, plates).
    block(w, h, d, pos, order, mat = mats.concrete) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.copy(pos);
      return reg(m, order, 'drop');
    },
    // Sheeting that settles and fades in.
    sheet(geometry, order, mat = mats.sheet, transform) {
      const m = new THREE.Mesh(geometry, mat);
      transform?.(m);
      return reg(m, order, 'fade');
    },
    lines(geometry, order, mat = mats.line) {
      return reg(new THREE.LineSegments(geometry, mat), order, 'draw');
    },
    floor(size = 12, divisions = 12) {
      const grid = new THREE.GridHelper(size, divisions, dark ? 0x3a3e44 : 0xcdc6b8, dark ? 0x2a2d32 : 0xddd7cb);
      grid.material.transparent = true;
      grid.material.opacity = 0.8;
      scene.add(grid);
      return grid;
    },
    apply(build) {
      const span = maxOrder + 1;
      for (const o of parts) {
        const k = ease(build * span - o.userData.order);
        const on = k > 0.002;
        o.visible = on;
        if (!on) continue;
        switch (o.userData.mode) {
          case 'grow':
            o.scale.set(1, k, 1);
            break;
          case 'draw': {
            const { count, step } = o.userData;
            o.geometry.setDrawRange(0, Math.floor((count * k) / step) * step);
            break;
          }
          case 'drop':
            o.position.y = o.userData.y0 + (1 - k) * 1.2;
            break;
          case 'fade':
            o.material.opacity = o.userData.op * k;
            o.position.y = o.userData.y0 + (1 - k) * 0.6;
            break;
        }
      }
    },
  };

  scene.add(new THREE.HemisphereLight(0xffffff, dark ? 0x1a1c20 : 0x9c958a, dark ? 1.4 : 1.9));
  const sun = new THREE.DirectionalLight(0xffe6cc, dark ? 2.4 : 2.0);
  sun.position.set(6, 9, 6);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xa9bccc, 0.7);
  rim.position.set(-6, 4, -5);
  scene.add(rim);
  return api;
}

// Points on a circular arc in the XY plane, from angle a0 to a1 (radians, 0 = straight up).
const arc = (cx, cy, R, a0, a1, z, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return V(cx + R * Math.sin(a), cy + R * Math.cos(a), z);
  });

// Open cylinder segment lying along Z (for vaults and curved canopies), centred on (0, cy).
function vaultSheet(R, length, a0, a1, cy) {
  const g = new THREE.CylinderGeometry(R, R, length, 40, 1, true, a0, a1 - a0);
  g.rotateX(-Math.PI / 2);
  g.translate(0, cy, 0);
  return g;
}

/* ------------------------------------------------------------------ */
/* Models                                                              */
/* ------------------------------------------------------------------ */
const MODELS = {
  // Curved entrance canopy on two rows of circular columns.
  canopy(k) {
    const H = 2.2;
    const half = 2.6;
    const rise = 1.0;
    const R = (half * half + rise * rise) / (2 * rise);
    const cy = H + rise - R;
    const a = Math.asin(half / R);
    const zs = [-3.6, -1.8, 0, 1.8, 3.6];
    zs.forEach((z, i) => {
      for (const x of [-half, half]) {
        k.block(0.5, 0.2, 0.5, V(x, 0.1, z), i * 0.4);
        k.member(V(x, 0.2, z), V(x, H, z), 0.07, 1 + i * 0.4);
      }
      k.curve(arc(0, cy, R, -a, a, z), 0.055, 3 + i * 0.4);
    });
    [-0.7, -0.35, 0, 0.35, 0.7].forEach((f, j) => {
      const ang = f * a;
      const p = (z) => V(R * Math.sin(ang), cy + R * Math.cos(ang), z);
      k.member(p(-3.6), p(3.6), 0.03, 5 + j * 0.25);
    });
    k.sheet(vaultSheet(R + 0.03, 8.2, -a - 0.04, a + 0.04, cy), 7);
    k.floor(14, 14);
    return { cam: V(7.5, 5.2, 9), look: V(0, 1.4, 0), base: -0.35 };
  },

  // Pyramid skylight on a low upstand.
  pyramid(k) {
    const s = 1.6;
    const base = 0.45;
    const apex = V(0, base + 1.55, 0);
    const c = [V(-s, base, -s), V(s, base, -s), V(s, base, s), V(-s, base, s)];
    k.block(2 * s + 0.4, base, 0.25, V(0, base / 2, -s), 0);
    k.block(2 * s + 0.4, base, 0.25, V(0, base / 2, s), 0.3);
    k.block(0.25, base, 2 * s, V(-s, base / 2, 0), 0.6);
    k.block(0.25, base, 2 * s, V(s, base / 2, 0), 0.9);
    c.forEach((p, i) => k.member(p, c[(i + 1) % 4], 0.045, 2 + i * 0.25, k.mats.steel, false));
    c.forEach((p, i) => k.member(p, apex, 0.045, 3.2 + i * 0.25));
    c.forEach((p, i) => {
      const q = c[(i + 1) % 4];
      [1 / 3, 2 / 3].forEach((f, j) => k.member(p.clone().lerp(q, f), apex, 0.025, 4.4 + i * 0.2 + j * 0.1));
    });
    const cone = new THREE.ConeGeometry(s * Math.SQRT2, apex.y - base, 4, 1, true);
    cone.rotateY(Math.PI / 4);
    k.sheet(cone, 6, k.mats.sheet, (m) => (m.position.y = base + (apex.y - base) / 2));
    k.member(apex, apex.clone().add(V(0, 0.2, 0)), 0.06, 6.5, k.mats.accent);
    k.floor(10, 10);
    return { cam: V(5.2, 4.4, 6.2), look: V(0, 0.9, 0), base: 0.3 };
  },

  // Covered walkway: arched frames on posts, purlins, a polycarbonate barrel.
  vault(k) {
    const r = 1.35;
    const H = 1.35;
    const L = 9;
    const n = 9;
    k.block(2 * r + 0.8, 0.08, L + 0.6, V(0, 0.04, 0), 0, k.mats.concrete);
    for (let i = 0; i < n; i++) {
      const z = -L / 2 + (L / (n - 1)) * i;
      for (const x of [-r, r]) k.member(V(x, 0.08, z), V(x, H, z), 0.045, 1 + i * 0.22, k.mats.steel, false);
      k.curve(arc(0, H, r, -Math.PI / 2, Math.PI / 2, z, 28), 0.04, 2.4 + i * 0.22);
    }
    [-1.2, -0.6, 0, 0.6, 1.2].forEach((ang, j) => {
      const p = (z) => V(r * Math.sin(ang), H + r * Math.cos(ang), z);
      k.member(p(-L / 2), p(L / 2), 0.025, 5 + j * 0.2);
    });
    for (const x of [-r, r]) k.member(V(x, H, -L / 2), V(x, H, L / 2), 0.035, 5.2, k.mats.accent, false);
    k.sheet(vaultSheet(r + 0.03, L + 0.2, -Math.PI / 2, Math.PI / 2, H), 6.4);
    k.floor(14, 14);
    return { cam: V(8.4, 5.4, 11), look: V(0, 1, 0), base: -0.55 };
  },

  // Octagonal faceted skylight with a lantern.
  octagon(k) {
    const R = 2;
    const n = 8;
    const ring = (rad, y) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + Math.PI / 8;
      return V(rad * Math.cos(a), y, rad * Math.sin(a));
    });
    const b = ring(R, 0.35);
    const m = ring(R * 0.62, 1.15);
    const t = ring(0.42, 1.65);
    b.forEach((p, i) => k.block(0.3, 0.35, 0.3, V(p.x, 0.175, p.z), i * 0.12));
    b.forEach((p, i) => k.member(p, b[(i + 1) % n], 0.05, 1.2 + i * 0.12, k.mats.accent, false));
    b.forEach((p, i) => {
      k.member(p, m[i], 0.04, 2.4 + i * 0.12);
      k.member(m[i], t[i], 0.04, 3 + i * 0.12);
    });
    m.forEach((p, i) => k.member(p, m[(i + 1) % n], 0.03, 4.2 + i * 0.08));
    t.forEach((p, i) => k.member(p, t[(i + 1) % n], 0.03, 4.6 + i * 0.05));
    const lower = new THREE.CylinderGeometry(R * 0.62, R, 0.8, n, 1, true, Math.PI / 8 - Math.PI / 2);
    k.sheet(lower, 5.6, k.mats.sheet, (o) => (o.position.y = 0.75));
    const upper = new THREE.CylinderGeometry(0.42, R * 0.62, 0.5, n, 1, true, Math.PI / 8 - Math.PI / 2);
    k.sheet(upper, 6, k.mats.sheet, (o) => (o.position.y = 1.4));
    const cap = new THREE.ConeGeometry(0.55, 0.3, n);
    k.sheet(cap, 6.4, k.mats.metalSheet, (o) => (o.position.y = 1.95));
    k.floor(10, 10);
    return { cam: V(4.4, 4.6, 5.6), look: V(0, 0.8, 0), base: 0 };
  },

  // Cantilever car porch: back columns, tapered arms, sloping sheet.
  carport(k) {
    const zs = [-3, -1, 1, 3];
    const colX = -1.6;
    const tipX = 2.4;
    zs.forEach((z, i) => {
      k.block(0.5, 0.25, 0.5, V(colX, 0.125, z), i * 0.3);
      k.member(V(colX, 0.25, z), V(colX, 2.5, z), 0.08, 1 + i * 0.3, k.mats.steel, false);
      k.member(V(colX, 2.5, z), V(tipX, 2.75, z), 0.06, 2.2 + i * 0.3, k.mats.steel, false);
      k.member(V(colX, 1.7, z), V(colX + 1.6, 2.58, z), 0.03, 3.2 + i * 0.3);
    });
    [colX, -0.3, 1.0, tipX].forEach((x, j) => {
      const y = 2.5 + ((x - colX) / (tipX - colX)) * 0.25 + 0.06;
      k.member(V(x, y, -3.1), V(x, y, 3.1), 0.03, 4.6 + j * 0.2, j === 3 ? k.mats.accent : k.mats.steel, false);
    });
    const slope = Math.atan2(0.25, tipX - colX);
    k.sheet(new THREE.PlaneGeometry(tipX - colX + 0.2, 6.4), 6, k.mats.sheet, (o) => {
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), slope));
      o.position.set((colX + tipX) / 2, 2.72, 0);
    });
    k.floor(14, 14);
    return { cam: V(8.6, 5.6, 10.4), look: V(0.4, 1.3, 0), base: -0.4 };
  },

  // Pre-engineered building, built in the order of the work: footings, setting-out, frames, purlins, roof.
  peb(k) {
    const span = 3;
    const eave = 2.3;
    const ridge = 3.0;
    const zs = [-4.4, -2.2, 0, 2.2, 4.4];
    zs.forEach((z, i) => {
      for (const x of [-span, span]) k.block(0.55, 0.25, 0.55, V(x, 0.125, z), i * 0.15);
    });
    const outline = new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * span, 0.01, 8.8));
    k.lines(outline, 1.2).position.y = 0.02;
    zs.forEach((z, i) => {
      for (const x of [-span, span]) k.member(V(x, 0.25, z), V(x, eave, z), 0.09, 2 + i * 0.2, k.mats.steel, false);
      k.member(V(-span, eave, z), V(0, ridge, z), 0.075, 2.5 + i * 0.2, k.mats.steel, false);
      k.member(V(span, eave, z), V(0, ridge, z), 0.075, 2.5 + i * 0.2, k.mats.steel, false);
    });
    for (const x of [-span, span]) {
      k.member(V(x, eave, -4.4), V(x, eave, 4.4), 0.045, 3.8, k.mats.accent, false);
      k.member(V(x, 0.3, -4.4), V(x, eave - 0.05, -2.2), 0.02, 4);
      k.member(V(x, 0.3, -2.2), V(x, eave - 0.05, -4.4), 0.02, 4);
    }
    [0.25, 0.5, 0.75].forEach((f, j) => {
      for (const sgn of [-1, 1]) {
        const x = sgn * span * (1 - f);
        const y = eave + (ridge - eave) * f + 0.06;
        k.member(V(x, y, -4.5), V(x, y, 4.5), 0.03, 4.6 + j * 0.2, k.mats.steel, false);
      }
    });
    k.member(V(0, ridge + 0.06, -4.5), V(0, ridge + 0.06, 4.5), 0.035, 5.2, k.mats.steel, false);
    const slopeLen = Math.hypot(span, ridge - eave);
    const pitch = Math.atan2(ridge - eave, span);
    k.sheet(new THREE.PlaneGeometry(slopeLen, 9.2), 6, k.mats.metalSheet, (o) => {
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -pitch));
      o.position.set(span / 2, (eave + ridge) / 2 + 0.1, 0);
    });
    k.sheet(new THREE.PlaneGeometry(slopeLen, 9.2), 6.6, k.mats.sheet, (o) => {
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), pitch));
      o.position.set(-span / 2, (eave + ridge) / 2 + 0.1, 0);
    });
    k.floor(16, 16);
    return { cam: V(8.6, 6, 9.4), look: V(0, 1.2, 0), base: -0.5 };
  },

  // Geodesic hemisphere in thin orange line-work.
  geodome(k) {
    const ico = new THREE.IcosahedronGeometry(2.4, 2);
    const edges = new THREE.EdgesGeometry(ico, 1);
    const pos = edges.attributes.position;
    const keep = [];
    for (let i = 0; i < pos.count; i += 2) {
      const y1 = pos.getY(i);
      const y2 = pos.getY(i + 1);
      if (y1 > -0.02 && y2 > -0.02) keep.push(pos.getX(i), y1, pos.getZ(i), pos.getX(i + 1), y2, pos.getZ(i + 1));
    }
    // Sort bottom-up so the dome draws from the ground ring to the crown.
    const segs = [];
    for (let i = 0; i < keep.length; i += 6) segs.push(keep.slice(i, i + 6));
    segs.sort((a, b) => Math.min(a[1], a[4]) - Math.min(b[1], b[4]));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(segs.flat(), 3));
    k.lines(g, 0);
    const steelLine = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.18 });
    const ring = new THREE.EdgesGeometry(new THREE.CircleGeometry(3.4, 48));
    ring.rotateX(-Math.PI / 2);
    k.lines(ring, 0.6, steelLine);
    return { cam: V(0, 3.2, 10), look: V(0, 0.9, 0), base: 0, spin: 0.12 };
  },
};

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */
// driver 'time': assembles over ~3 s once visible. driver 'scroll': build follows scroll position.
export function mountView(el, { model, dark = false, accent = '#E8590C', driver = 'time' } = {}) {
  const make = MODELS[model];
  if (!make) return () => {};
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const k = kit(scene, { dark, accent });
  const cfg = make(k);
  const target = cfg.look;

  const view = {
    el,
    scene,
    camera,
    visible: false,
    t0: null,
    update({ t, age, progress, pointer, still }) {
      const build = driver === 'scroll' ? clamp((progress - 0.18) / 0.5) : clamp((age - 0.15) / 3);
      k.apply(still ? 1 : build);
      const spin = still ? 0 : cfg.spin ? t * cfg.spin : Math.sin(t * 0.25) * 0.08;
      k.root.rotation.y = cfg.base + spin + (progress - 0.5) * 0.5 + pointer.x * 0.12;
      camera.position.copy(cfg.cam);
      camera.position.y += pointer.y * 0.4 + (0.5 - progress) * 0.8;
      camera.lookAt(target);
    },
  };
  // Ground grid rotates with the model.
  scene.children.filter((o) => o.isGridHelper).forEach((gr) => { scene.remove(gr); k.root.add(gr); });
  manager().add(view);
  return () => manager().remove(view);
}
