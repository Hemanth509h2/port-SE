// Section openers: a full-screen, scroll-driven version of the entry animation for every section.
// Each opener is a tall wrapper with a sticky, screen-sized stage. While the stage is pinned, scrolling
// assembles the section's model (views.js) and flies the camera into it; then an iris (CSS, s3.css) opens
// onto the section's content, which has been scrolling up underneath.
//
// ONE WebGL renderer serves every opener: its canvas moves into whichever stage is on screen, so the page
// never holds more than one context for this however many sections there are.
import * as THREE from 'three';
import { buildModel } from './views';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.2);

// Progress thresholds (0 → 1 across the pinned scroll)
const BUILD_END = 0.5; // model fully assembled
const REVEAL = 0.66; // section content starts its entrance (as the iris opens)
const MODELS_ON = 0.88; // the section's own small models may draw again (iris wide open)

let rt = null;

function runtime() {
  if (rt) return rt;
  const canvas = document.createElement('canvas');
  canvas.className = 'x-cine-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  const stages = new Set();
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const clock = new THREE.Clock();
  let raf = 0;
  let W = 0;
  let H = 0;

  const frame = () => {
    raf = 0;
    if (document.hidden) return;
    const vh = window.innerHeight;
    const t = clock.getElapsedTime();
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    // Progress for every stage near the viewport; the one covering most of the screen gets the canvas.
    let active = null;
    let best = 0;
    for (const st of stages) {
      const r = st.wrap.getBoundingClientRect();
      // every stage, even far away: one jumped past (anchor link) must count as finished
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      st.setProgress(p);
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const s = st.stage.getBoundingClientRect();
      const cover = Math.max(0, Math.min(vh, s.bottom) - Math.max(0, s.top));
      if (cover > best) { best = cover; active = st; }
    }

    // While an opener fills the screen (iris still closed), floating buttons step aside (s3.css).
    document.documentElement.classList.toggle('x-cine-on', !!active && best > vh * 0.9 && active.progress() < 0.62);

    if (active) {
      if (canvas.parentNode !== active.stage) active.stage.prepend(canvas);
      const w = active.stage.clientWidth;
      const h = active.stage.clientHeight;
      if (w !== W || h !== H) {
        W = w;
        H = h;
        renderer.setSize(W, H, false);
      }
      active.render(renderer, t, pointer, W / Math.max(1, H));
      raf = requestAnimationFrame(frame); // keep the idle motion going while a stage is on screen
    }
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

  rt = {
    add(st) { stages.add(st); kick(); },
    remove(st) {
      stages.delete(st);
      if (canvas.parentNode === st.stage) canvas.remove();
      if (!stages.size) {
        cancelAnimationFrame(raf);
        window.removeEventListener('scroll', kick);
        window.removeEventListener('resize', kick);
        window.removeEventListener('pointermove', onMove);
        document.removeEventListener('visibilitychange', kick);
        document.documentElement.classList.remove('x-cine-on');
        renderer.dispose();
        rt = null;
      }
    },
    kick,
  };
  return rt;
}

// stage: the sticky screen-sized element; wrap: its tall wrapper; section: the .x-sec it opens.
export function mountCine(stage, wrap, { model, accent = '#E8590C' } = {}) {
  const built = buildModel(model, { dark: true, accent });
  if (!built) return () => {};
  const { scene, k, cfg } = built;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
  const section = wrap.closest('.x-sec');
  const count = stage.querySelector('[data-cine-count]');

  // Camera path, from the model's usual three-quarter view
  const look = cfg.look.clone();
  const off = cfg.cam.clone().sub(look);
  const dist0 = off.length();
  const th0 = Math.atan2(off.x, off.z);
  const el0 = Math.asin(off.y / dist0);

  let p = 0;
  let lastCount = -1;
  let revealed = false;
  let wait = null;
  const setWait = (on) => {
    if (on === wait) return;
    wait = on;
    section?.classList.toggle('x-cine-wait', on);
  };
  setWait(true);
  section?.classList.add('x-cine-hold'); // content entrances wait for the iris (released once, see REVEAL)

  const st = {
    stage,
    wrap,
    progress: () => p,
    setProgress(v) {
      p = v;
      stage.style.setProperty('--p', p.toFixed(4));
      const c = Math.round(clamp(p / BUILD_END) * 100);
      if (c !== lastCount && count) { lastCount = c; count.textContent = String(c).padStart(3, '0'); }
      setWait(p < MODELS_ON);
      if (!revealed && p >= REVEAL) {
        revealed = true;
        section?.classList.remove('x-cine-hold');
        section?.dispatchEvent(new CustomEvent('x-cine-open', { bubbles: true }));
      }
    },
    render(renderer, t, pointer, aspect) {
      k.apply(clamp(p / BUILD_END));
      const a = ease(p / 0.55); // swing round into the model's usual view
      const f = easeIn((p - 0.5) / 0.5); // then fly into it
      const th = th0 - 1.2 * (1 - a) + 0.35 * f + pointer.x * 0.15 * (1 - f) + Math.sin(t * 0.2) * 0.03;
      const el = el0 + 0.28 * (1 - a) - el0 * 0.85 * f - pointer.y * 0.06 * (1 - f);
      const fit = aspect < 1 ? Math.pow(1 / aspect, 0.75) : 1; // portrait screens: step back to fit the model
      const dist = dist0 * fit * (1.55 - 0.55 * a) * (1 - 0.86 * f);
      camera.position.set(
        look.x + dist * Math.cos(el) * Math.sin(th),
        look.y + dist * Math.sin(el),
        look.z + dist * Math.cos(el) * Math.cos(th),
      );
      camera.lookAt(look);
      camera.fov = 32 + f * 30;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      k.root.rotation.y = cfg.base + (cfg.spin ? t * cfg.spin * 0.5 : 0);
      renderer.render(scene, camera);
    },
  };

  const r = runtime();
  r.add(st);
  return () => {
    r.remove(st);
    section?.classList.remove('x-cine-wait', 'x-cine-hold');
    scene.traverse((o) => {
      o.geometry?.dispose();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m?.dispose());
    });
  };
}
