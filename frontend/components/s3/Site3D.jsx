'use client';
// Public 3D website. Reads exactly the same { global, page } documents the admin portal edits;
// the admin keeps using components/site/SiteRenderer for its visual editor.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { T, Pic, L, Floats } from '../edit/primitives';
import { FontLink, themeVars } from '../site/SiteRenderer';
import { cx, img as toImg, stripTags } from '@/lib/path';
import './s3.css';

const pad2 = (n) => String(n).padStart(2, '0');
const PAD = { compact: '64px', normal: undefined, large: '170px' };

/* ---------------------------------------------------------------- */
/* Lazy three.js canvas                                              */
/* ---------------------------------------------------------------- */
function Scene({ kind, opts, className }) {
  const ref = useRef(null);
  // Built (and its shaders compiled) straight away, but held still behind the entry animation and
  // released as it opens, so the dome assembles in view without a stall at the hand-off.
  const entered = useContext(EntryCtx);
  const enteredRef = useRef(entered);
  enteredRef.current = entered;
  const handle = useRef(null);
  useEffect(() => {
    let off = () => {};
    let dead = false;
    const el = ref.current;
    if (!el) return;
    try {
      const c = document.createElement('canvas');
      if (!(c.getContext('webgl2') || c.getContext('webgl'))) return;
    } catch { return; }
    import('./scenes').then((m) => {
      if (dead) return;
      const o = { ...opts, held: !enteredRef.current };
      off = kind === 'truss' ? m.mountTruss(el, o) : m.mountDome(el, o);
      handle.current = off;
    });
    return () => { dead = true; handle.current = null; off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);
  useEffect(() => { if (entered) handle.current?.release?.(); }, [entered]);
  return <div ref={ref} className={cx('x-scene', className)} aria-hidden="true" />;
}

/* Section model drawn through the shared canvas (views.js) */
const AccentCtx = createContext('#E8590C');
const EntryCtx = createContext(true);
function View3D({ model, dark, driver, className }) {
  const ref = useRef(null);
  const accent = useContext(AccentCtx);
  useEffect(() => {
    let off = () => {};
    let dead = false;
    try {
      const c = document.createElement('canvas');
      if (!(c.getContext('webgl2') || c.getContext('webgl'))) return;
    } catch { return; }
    import('./views').then((m) => {
      if (!dead && ref.current) off = m.mountView(ref.current, { model, dark, driver, accent });
    });
    return () => { dead = true; off(); };
  }, [model, dark, driver, accent]);
  return <div ref={ref} className={cx('x-view', className)} aria-hidden="true" />;
}

/* Card that tilts toward the pointer */
function Tilt({ as: Tag = 'div', className, children, max = 7, ...rest }) {
  const ref = useRef(null);
  const move = (e) => {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`);
  };
  const leave = () => {
    ref.current?.style.setProperty('--rx', '0deg');
    ref.current?.style.setProperty('--ry', '0deg');
  };
  return (
    <Tag ref={ref} className={cx('x-tilt', className)} onPointerMove={move} onPointerLeave={leave} {...rest}>
      {children}
    </Tag>
  );
}

/* Section openers (cine.js): every section except the hero opens with its own scroll-driven version of the
   entry animation — its structure assembles full screen, the camera flies in, an iris opens onto the content. */
const CINE = { intro: 'canopy', features: 'pyramid', services: 'vault', applications: 'octagon', stats: 'truss', projects: 'carport', process: 'peb', gallery: 'ribdome', cta: 'geodome', contact: 'survey', textImage: 'spaceframe', richText: 'spaceframe' };
const CINE_NAMES = { canopy: 'Entrance canopy', pyramid: 'Pyramid skylight', vault: 'Covered walkway', octagon: 'Octagonal skylight', truss: 'Pratt truss', carport: 'Cantilever car porch', peb: 'Pre-engineered shed', ribdome: 'Ribbed dome', geodome: 'Geodesic dome', survey: 'Site survey', spaceframe: 'Space frame' };

function Cine({ s, model, pad }) {
  const wrap = useRef(null);
  const stage = useRef(null);
  const accent = useContext(AccentCtx);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    try {
      const c = document.createElement('canvas');
      if (!(c.getContext('webgl2') || c.getContext('webgl'))) return;
    } catch { return; }
    wrap.current?.closest('.x-sec')?.classList.add('x-cine-wait', 'x-cine-hold'); // hold the section until the iris opens
    setLive(true);
  }, []);
  useEffect(() => {
    if (!live) return;
    let off = () => {};
    let dead = false;
    import('./cine').then((m) => { if (!dead && stage.current) off = m.mountCine(stage.current, wrap.current, { model, accent }); });
    return () => { dead = true; off(); };
  }, [live, model, accent]);
  const title = s.title || s.label || s.formTitle || '';
  return (
    <div ref={wrap} className={cx('x-cine', live && 'is-live')} style={{ '--after': pad || 'clamp(84px, 11vw, 140px)' }} aria-hidden="true">
      <div ref={stage} className="x-cine-stage">
        <div className="x-cine-sheet">
          <span className="x-cine-c x-tl"><span className="x-cine-num" />{s.label ? ` · ${stripTags(s.label)}` : ''}</span>
          <span className="x-cine-c x-tr">{CINE_NAMES[model]} · assembly</span>
          <div className="x-cine-ticks">{['A', 'B', 'C', 'D', 'E', 'F'].map((c) => <span key={c}>{c}</span>)}</div>
        </div>
        <div className="x-cine-block">
          <div className="x-cine-title"><span dangerouslySetInnerHTML={{ __html: title }} /></div>
          <div className="x-cine-count">
            <b data-cine-count>000</b>
            <span>Assembling · {CINE_NAMES[model]}</span>
          </div>
          <div className="x-cine-bar"><i /></div>
          <span className="x-cine-hint">Scroll to build ↓</span>
        </div>
      </div>
    </div>
  );
}

function Sec({ s, p, className, dark, children }) {
  if (s.hidden) return null;
  const cine = CINE[s.type];
  const style = { background: s.bg || undefined, color: s.fg || undefined, paddingTop: cine ? undefined : PAD[s.pad], paddingBottom: PAD[s.pad] };
  return (
    <section className={cx('x-sec', `x-s-${s.type}`, dark && 'x-dark', cine && 'has-cine', className)} style={style}>
      {cine && <Cine s={s} model={cine} pad={PAD[s.pad]} />}
      {/* the anchor sits after the opener, so links like #contact land on the content */}
      {s.anchor && <span id={s.anchor} className="x-anchor" />}
      {children}
      <Floats p={`${p}.floats`} items={s.floats} />
    </section>
  );
}

function Head({ s, p, n, model, dark }) {
  return (
    <header className={cx('x-head', model && 'has-model')}>
      <div className="x-head-rule x-rv">
        <T as="span" className="x-label" p={`${p}.label`} v={s.label} />
        {n != null && <span className="x-count">{pad2(n)} items</span>}
      </div>
      <div className="x-head-body">
        <div className="x-rv">
          <T as="h2" className="x-h2" p={`${p}.title`} v={s.title} />
          <T as="p" className="x-lede" p={`${p}.text`} v={s.text} />
        </div>
        {model && <View3D model={model} dark={dark} className="x-head-model" />}
      </div>
    </header>
  );
}

/* ---------------------------------------------------------------- */
/* Sections                                                          */
/* ---------------------------------------------------------------- */
function Hero({ s, p, global }) {
  const accent = global.theme?.primary || '#E8590C';
  const im = toImg(s.image);
  return (
    <Sec s={s} p={p} dark>
      <div className="x-sheet">
        <div className="x-ticks x-ticks-top" aria-hidden="true">{['A', 'B', 'C', 'D', 'E', 'F'].map((c) => <span key={c}>{c}</span>)}</div>
        <div className="x-ticks x-ticks-side" aria-hidden="true">{[1, 2, 3, 4].map((c) => <span key={c}>{c}</span>)}</div>
        <div className="x-hero-eyebrow">
          <T p={`${p}.eyebrowLeft`} v={s.eyebrowLeft} />
          <T p={`${p}.eyebrowRight`} v={s.eyebrowRight} />
        </div>
        <div className="x-hero-grid">
          <div className="x-hero-copy">
            <T as="p" className="x-kicker" p={`${p}.kicker`} v={s.kicker} />
            <T as="h1" className="x-hero-title" p={`${p}.title`} v={s.title} />
            <T as="p" className="x-hero-text" p={`${p}.text`} v={s.text} />
            <div className="x-btns">
              <L p={`${p}.cta`} v={s.cta} className="x-btn x-btn-primary" />
              <L p={`${p}.secondary`} v={s.secondary} className="x-btn x-btn-line" />
            </div>
          </div>
          <div className="x-hero-model">
            <Scene kind="dome" opts={{ accent }} />
            <ul className="x-callouts" aria-hidden="true">
              <li style={{ top: '14%', left: '58%' }}>Crown lantern</li>
              <li style={{ top: '40%', left: '80%' }}>MS rib · ×16</li>
              <li style={{ top: '58%', left: '6%' }}>Polycarbonate sheet</li>
              <li style={{ top: '82%', left: '62%' }}>Ring beam</li>
            </ul>
            {im.src && (
              <figure className="x-hero-plate">
                <img src={im.src} alt={stripTags(im.alt)} loading="eager" />
                <figcaption>Site photo · {stripTags(im.alt) || 'recent work'}</figcaption>
              </figure>
            )}
          </div>
        </div>
        {!!s.stats?.length && (
          <dl className="x-titleblock">
            {s.stats.map((it, i) => (
              <div key={it.id || i}>
                <T as="dt" p={`${p}.stats.${i}.k`} v={it.k} />
                <T as="dd" p={`${p}.stats.${i}.v`} v={it.v} />
              </div>
            ))}
          </dl>
        )}
      </div>
    </Sec>
  );
}

function Intro({ s, p }) {
  return (
    <Sec s={s} p={p}>
      <div className="x-wrap x-intro">
        <div className="x-rv">
          <T as="p" className="x-label" p={`${p}.label`} v={s.label} />
          <T as="p" className="x-intro-lead" p={`${p}.lead`} v={s.lead} />
          <T as="div" className="x-intro-text x-rich" p={`${p}.text`} v={s.text} />
          <View3D model="canopy" className="x-intro-model" />
        </div>
        <figure className="x-intro-fig x-sp">
          <div className="x-intro-img x-io x-wipe"><Pic p={`${p}.image`} v={s.image} className="x-cover" /></div>
          <T as="figcaption" p={`${p}.caption`} v={s.caption} />
        </figure>
      </div>
    </Sec>
  );
}

function Features({ s, p }) {
  return (
    <Sec s={s} p={p}>
      <div className="x-wrap">
        <Head s={s} p={p} model="pyramid" />
        <div className="x-features">
          {(s.items || []).map((it, i) => (
            <Tilt as="article" key={it.id || i} className="x-feature x-rv" style={{ '--d': `${i * 70}ms` }}>
              <T as="span" className="x-feature-n" p={`${p}.items.${i}.num`} v={it.num} />
              <T as="h3" className="x-h3" p={`${p}.items.${i}.title`} v={it.title} />
              <T as="p" p={`${p}.items.${i}.text`} v={it.text} />
            </Tilt>
          ))}
        </div>
      </div>
    </Sec>
  );
}

function Services({ s, p }) {
  const n = s.items?.length || 0;
  return (
    <Sec s={s} p={p}>
      <div className="x-wrap">
        <Head s={s} p={p} n={n} model="vault" />
        <div className="x-services">
          {(s.items || []).map((it, i) => (
            <Tilt as="article" key={it.id || i} className="x-svc x-rv" style={{ '--d': `${(i % 3) * 80}ms` }} max={5}>
              <div className="x-svc-img x-io x-wipe">
                <Pic p={`${p}.items.${i}.image`} v={it.image} className="x-cover" />
                <span className="x-svc-n">{pad2(i + 1)}/{pad2(n)}</span>
              </div>
              <div className="x-svc-body">
                <T as="p" className="x-tag" p={`${p}.items.${i}.tag`} v={it.tag} />
                <T as="h3" className="x-h3" p={`${p}.items.${i}.title`} v={it.title} />
                <T as="p" p={`${p}.items.${i}.text`} v={it.text} />
                <T as="p" className="x-chips" p={`${p}.items.${i}.tags`} v={it.tags} />
              </div>
            </Tilt>
          ))}
        </div>
      </div>
    </Sec>
  );
}

function Applications({ s, p }) {
  const items = s.items || [];
  const [cur, setCur] = useState(0);
  const at = Math.min(cur, Math.max(0, items.length - 1));
  return (
    <Sec s={s} p={p}>
      <div className="x-wrap">
        <Head s={s} p={p} model="octagon" />
        <div className="x-apps">
          <ol className="x-apps-list x-io">
            {items.map((it, i) => (
              <li key={it.id || i} className={cx('x-app', i === at && 'on')}>
                <button type="button" onMouseEnter={() => setCur(i)} onFocus={() => setCur(i)} onClick={() => setCur(i)}>
                  <span className="x-app-n">{pad2(i + 1)}</span>
                  <T className="x-app-t" p={`${p}.items.${i}.title`} v={it.title} />
                  <span className="x-app-arrow" aria-hidden="true">→</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="x-apps-stage x-io x-wipe">
            {items[at] && (
              <div key={at} className="x-apps-card">
                <Pic p={`${p}.items.${at}.image`} v={items[at].image} className="x-cover" />
                <span className="x-apps-cap">{pad2(at + 1)} — <span dangerouslySetInnerHTML={{ __html: items[at].title || '' }} /></span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Sec>
  );
}

function CountUp({ html }) {
  const ref = useRef(null);
  const text = stripTags(html);
  const m = /^(\d+)(.*)$/s.exec(text);
  const [n, setN] = useState(m ? 0 : null);
  useEffect(() => {
    if (!m || !ref.current) return;
    const target = Number(m[1]);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return setN(target);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1400);
        setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  if (!m) return <div className="x-stat-v" dangerouslySetInnerHTML={{ __html: html || '' }} />;
  return <div ref={ref} className="x-stat-v" aria-label={text}>{n}<small>{m[2]}</small></div>;
}

function Stats({ s, p, global }) {
  return (
    <Sec s={s} p={p} dark>
      <div className="x-wrap">
        <Head s={s} p={p} />
      </div>
      <div className="x-truss"><Scene kind="truss" opts={{ accent: global.theme?.primary || '#E8590C' }} /></div>
      <div className="x-wrap">
        <div className="x-stats">
          {(s.items || []).map((it, i) => (
            <div key={it.id || i} className="x-stat x-rv" style={{ '--d': `${i * 90}ms` }}>
              <CountUp html={it.value} />
              <T as="p" p={`${p}.items.${i}.text`} v={it.text} />
            </div>
          ))}
        </div>
      </div>
    </Sec>
  );
}

function Projects({ s, p }) {
  return (
    <Sec s={s} p={p}>
      <div className="x-wrap">
        <Head s={s} p={p} n={s.items?.length} model="carport" />
        {(s.items?.length || 0) > 4 ? (
          <div className="x-projgrid">
            {s.items.map((it, i) => (
              <Tilt as="article" key={it.id || i} className="x-pcard x-rv" style={{ '--d': `${(i % 3) * 80}ms` }} max={5}>
                <figure className="x-pcard-img x-io x-wipe">
                  <Pic p={`${p}.items.${i}.image`} v={it.image} className="x-cover" />
                  <T as="figcaption" p={`${p}.items.${i}.fig`} v={it.fig} />
                </figure>
                <div className="x-pcard-body">
                  <div className="x-proj-top">
                    <T className="x-pill" p={`${p}.items.${i}.status`} v={it.status} />
                  </div>
                  <T as="h3" className="x-h3" p={`${p}.items.${i}.title`} v={it.title} />
                  <T as="p" className="x-pcard-text" p={`${p}.items.${i}.text`} v={it.text} />
                  {!!it.meta?.length && (
                    <dl className="x-meta">
                      {it.meta.map((m, j) => (
                        <div key={m.id || j}>
                          <T as="dt" p={`${p}.items.${i}.meta.${j}.k`} v={m.k} />
                          <T as="dd" p={`${p}.items.${i}.meta.${j}.v`} v={m.v} />
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </Tilt>
            ))}
          </div>
        ) : (
        <div className="x-projects">
          {(s.items || []).map((it, i) => (
            <article key={it.id || i} className={cx('x-proj', i % 2 && 'flip')}>
              <figure className="x-proj-img x-sp">
                <div className="x-proj-frame x-io x-wipe"><Pic p={`${p}.items.${i}.image`} v={it.image} className="x-cover" /></div>
                <T as="figcaption" p={`${p}.items.${i}.fig`} v={it.fig} />
              </figure>
              <div className="x-proj-body x-rv">
                <div className="x-proj-top">
                  <T className="x-pill" p={`${p}.items.${i}.status`} v={it.status} />
                  <T className="x-tag" p={`${p}.items.${i}.category`} v={it.category} />
                </div>
                <T as="h3" className="x-proj-title" p={`${p}.items.${i}.title`} v={it.title} />
                <T as="p" className="x-proj-text" p={`${p}.items.${i}.text`} v={it.text} />
                {!!it.meta?.length && (
                  <dl className="x-meta">
                    {it.meta.map((m, j) => (
                      <div key={m.id || j}>
                        <T as="dt" p={`${p}.items.${i}.meta.${j}.k`} v={m.k} />
                        <T as="dd" p={`${p}.items.${i}.meta.${j}.v`} v={m.v} />
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </article>
          ))}
        </div>
        )}
        <div className="x-center"><L p={`${p}.cta`} v={s.cta} className="x-btn x-btn-dark" /></div>
      </div>
    </Sec>
  );
}

function Process({ s, p }) {
  return (
    <Sec s={s} p={p}>
      <div className="x-wrap">
        <Head s={s} p={p} />
        <View3D model="peb" driver="scroll" className="x-process-model" />
        <ol className="x-steps x-sp">
          <span className="x-steps-line" aria-hidden="true" />
          {(s.items || []).map((it, i) => (
            <li key={it.id || i} className="x-step x-rv" style={{ '--d': `${i * 120}ms` }}>
              <span className="x-step-node" aria-hidden="true" />
              <T as="span" className="x-step-n" p={`${p}.items.${i}.num`} v={it.num} />
              <T as="h3" className="x-h3" p={`${p}.items.${i}.title`} v={it.title} />
              <T as="p" p={`${p}.items.${i}.text`} v={it.text} />
            </li>
          ))}
        </ol>
      </div>
    </Sec>
  );
}

/* Photos hung on one or two counter-rotating rings, like panels around a dome. Drag to turn, click to open. */
function Gallery({ s, p }) {
  const items = (s.items || []).filter((it) => toImg(it.image).src);
  const [open, setOpen] = useState(-1);
  const ref = useRef(null);
  const rows = items.length > 16 ? [items.slice(0, Math.ceil(items.length / 2)), items.slice(Math.ceil(items.length / 2))] : [items];
  const offset = rows[0].length;

  useEffect(() => {
    const el = ref.current;
    if (!el || !items.length) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let angle = 0, vel = still ? 0 : 0.06, drag = null, raf = 0, visible = false, moved = 0;
    const apply = () => el.style.setProperty('--turn', `${angle}deg`);
    const loop = () => {
      raf = 0;
      if (!drag) { angle += vel; vel += ((still ? 0 : 0.06) - vel) * 0.02; }
      apply();
      if (visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); });
    io.observe(el);
    const down = (e) => { drag = { x: e.clientX, a: angle, t: performance.now() }; moved = 0; };
    const move = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      moved = Math.max(moved, Math.abs(dx));
      const next = drag.a + dx * 0.18;
      vel = next - angle;
      angle = next;
    };
    const up = () => { drag = null; };
    const click = (e) => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    el.addEventListener('click', click, true);
    apply();
    return () => {
      io.disconnect(); cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      el.removeEventListener('click', click, true);
    };
  }, [items.length]);

  useEffect(() => {
    if (open < 0) return;
    const key = (e) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen((o) => (o + 1) % items.length);
      if (e.key === 'ArrowLeft') setOpen((o) => (o - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, items.length]);

  return (
    <Sec s={s} p={p}>
      <div className="x-wrap">
        <Head s={s} p={p} n={items.length} />
      </div>
      <div className={cx('x-ring-stage x-io', rows.length > 1 && 'two')} ref={ref}>
        {rows.map((row, r) => {
          const W = rows.length > 1 ? 240 : 320;
          const radius = Math.max(320, (row.length * (W + 18)) / (2 * Math.PI));
          return (
            <div key={r} className={cx('x-ring', r && 'rev')} style={{ '--r': `${radius}px`, '--w': `${W}px` }}>
              {row.map((it, i) => {
                const idx = i + (r ? offset : 0);
                const im = toImg(it.image);
                return (
                  <button
                    type="button"
                    key={it.id || idx}
                    className="x-panel"
                    style={{ '--a': `${(360 / row.length) * i}deg` }}
                    onClick={() => setOpen(idx)}
                    aria-label={`Open photo: ${stripTags(it.caption) || stripTags(im.alt) || idx + 1}`}
                  >
                    <img src={im.src} alt="" loading="lazy" draggable={false} />
                    <span dangerouslySetInnerHTML={{ __html: it.caption || '' }} />
                  </button>
                );
              })}
            </div>
          );
        })}
        <p className="x-ring-hint" aria-hidden="true">Drag to turn · click a photo to open</p>
      </div>
      <div className="x-wrap"><div className="x-center"><L p={`${p}.cta`} v={s.cta} className="x-btn x-btn-dark" /></div></div>
      {open >= 0 && items[open] && (
        <div className="x-lightbox" onClick={() => setOpen(-1)} role="dialog" aria-modal="true">
          <button className="x-lb x-lb-prev" aria-label="Previous" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + items.length) % items.length); }}>‹</button>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={toImg(items[open].image).src} alt={stripTags(toImg(items[open].image).alt)} />
            <figcaption>
              <span>{pad2(open + 1)} / {pad2(items.length)}</span>
              <span dangerouslySetInnerHTML={{ __html: items[open].caption || '' }} />
            </figcaption>
          </figure>
          <button className="x-lb x-lb-next" aria-label="Next" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % items.length); }}>›</button>
          <button className="x-lb x-lb-close" aria-label="Close" onClick={() => setOpen(-1)}>✕</button>
        </div>
      )}
    </Sec>
  );
}

function Cta({ s, p }) {
  return (
    <Sec s={s} p={p} dark>
      <div className="x-wrap x-cta">
        <View3D model="geodome" dark className="x-cta-model" />
        <T as="h2" className="x-cta-title x-rv" p={`${p}.title`} v={s.title} />
        <T as="p" className="x-lede x-rv" p={`${p}.text`} v={s.text} />
        <div className="x-btns x-rv">
          <L p={`${p}.cta`} v={s.cta} className="x-btn x-btn-primary" />
          <L p={`${p}.secondary`} v={s.secondary} className="x-btn x-btn-line" />
        </div>
      </div>
    </Sec>
  );
}

function ContactForm({ s }) {
  const [state, setState] = useState({ status: 'idle', error: '' });
  const services = stripTags(s.services || '').split(',').map((x) => x.trim()).filter(Boolean);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ status: 'sending', error: '' });
    try {
      const res = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not send, please try again');
      form.reset();
      setState({ status: 'sent', error: '' });
    } catch (err) {
      setState({ status: 'idle', error: err.message });
    }
  }
  if (state.status === 'sent') {
    return (
      <div className="x-form x-form-sent">
        <span className="x-tick">✓</span>
        <p dangerouslySetInnerHTML={{ __html: s.successText || 'Thank you!' }} />
        <button className="x-btn x-btn-dark" onClick={() => setState({ status: 'idle', error: '' })}>Send another</button>
      </div>
    );
  }
  return (
    <form className="x-form x-io" onSubmit={submit}>
      <div className="x-form-head">
        <h3 dangerouslySetInnerHTML={{ __html: s.formTitle || '' }} />
        <span>Form · enquiry</span>
      </div>
      <div className="x-row2">
        <label><span>Name *</span><input name="name" required maxLength={120} autoComplete="name" /></label>
        <label><span>Phone</span><input name="phone" maxLength={40} autoComplete="tel" inputMode="tel" /></label>
      </div>
      <label><span>Email</span><input name="email" type="email" maxLength={200} autoComplete="email" /></label>
      <label>
        <span>Service</span>
        <select name="service" defaultValue="">
          <option value="">Select a service…</option>
          {services.map((x) => <option key={x}>{x}</option>)}
        </select>
      </label>
      <label><span>Project details</span><textarea name="message" rows={4} maxLength={4000} placeholder="Site location, approximate size, what you'd like to build…" /></label>
      <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      {state.error && <p className="x-form-error">{state.error}</p>}
      <button className="x-btn x-btn-primary" disabled={state.status === 'sending'} type="submit">
        <span dangerouslySetInnerHTML={{ __html: state.status === 'sending' ? 'Sending…' : s.submitLabel || 'Send' }} />
      </button>
    </form>
  );
}

function Contact({ s, p, global }) {
  const c = global.contact || {};
  const rows = [['Phone', 'phone', c.phone, c.phone && `tel:${stripTags(c.phone).replace(/[^\d+]/g, '')}`], ['Email', 'email', c.email, c.email && `mailto:${stripTags(c.email)}`], ['Address', 'address', c.address], ['Hours', 'hours', c.hours]];
  return (
    <Sec s={s} p={p}>
      <div className="x-wrap x-contact">
        <div>
          <Head s={s} p={p} />
          <dl className="x-contact-list x-rv">
            {rows.filter((r) => r[2]).map(([k, key, v, href]) => (
              <div key={key}>
                <dt>{k}</dt>
                <dd>{href ? <a href={href} dangerouslySetInnerHTML={{ __html: v }} /> : <span dangerouslySetInnerHTML={{ __html: v }} />}</dd>
              </div>
            ))}
          </dl>
          <View3D model="survey" className="x-contact-model" />
        </div>
        <ContactForm s={s} />
      </div>
    </Sec>
  );
}

function PageHeader({ s, p, global }) {
  return (
    <Sec s={s} p={p} dark>
      <div className="x-sheet x-ph">
        <div className="x-ticks x-ticks-top" aria-hidden="true">{['A', 'B', 'C', 'D'].map((c) => <span key={c}>{c}</span>)}</div>
        <div className="x-ph-grid">
          <div className="x-ph-copy">
            <T as="p" className="x-label" p={`${p}.label`} v={s.label} />
            <T as="h1" className="x-ph-title" p={`${p}.title`} v={s.title} />
            <T as="p" className="x-hero-text" p={`${p}.text`} v={s.text} />
          </div>
          <div className="x-ph-model">
            <Scene kind="dome" opts={{ accent: global.theme?.primary || '#E8590C' }} />
          </div>
        </div>
        <div className="x-ph-img x-sp x-io x-wipe"><Pic p={`${p}.image`} v={s.image} className="x-cover" eager /></div>
      </div>
    </Sec>
  );
}

function TextImage({ s, p }) {
  return (
    <Sec s={s} p={p}>
      <div className={cx('x-wrap x-ti', s.variant === 'flip' && 'flip')}>
        <div className="x-rv">
          <T as="p" className="x-label" p={`${p}.label`} v={s.label} />
          <T as="h2" className="x-h2" p={`${p}.title`} v={s.title} />
          <T as="div" className="x-rich" p={`${p}.text`} v={s.text} />
          <div className="x-btns"><L p={`${p}.cta`} v={s.cta} className="x-btn x-btn-dark" /></div>
          <View3D model="spaceframe" className="x-ti-model" />
        </div>
        <div className="x-ti-img x-sp"><div className="x-proj-frame x-io x-wipe"><Pic p={`${p}.image`} v={s.image} className="x-cover" /></div></div>
      </div>
    </Sec>
  );
}

function RichText({ s, p }) {
  return (
    <Sec s={s} p={p}>
      <div className="x-wrap x-narrow x-rv">
        <View3D model="spaceframe" className="x-rt-model" />
        <T as="p" className="x-label" p={`${p}.label`} v={s.label} />
        <T as="h2" className="x-h2" p={`${p}.title`} v={s.title} />
        <T as="div" className="x-rich" p={`${p}.text`} v={s.text} />
      </div>
    </Sec>
  );
}

const SECTIONS = { hero: Hero, intro: Intro, features: Features, services: Services, applications: Applications, stats: Stats, projects: Projects, process: Process, gallery: Gallery, cta: Cta, contact: Contact, pageHeader: PageHeader, textImage: TextImage, richText: RichText };

/* ---------------------------------------------------------------- */
/* Chrome                                                            */
/* ---------------------------------------------------------------- */
function Header({ g }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const a = g.announcement || {};
  const logo = toImg(g.logo);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <>
      {a.show && (
        <div className="x-announce">
          <div className="x-wrap x-announce-in">
            <T className="x-announce-tag" v={a.tag} />
            <p><T as="b" v={a.title} /> <T v={a.text} /></p>
            <L v={a.cta} className="x-announce-cta" />
          </div>
        </div>
      )}
      <header className={cx('x-header', scrolled && 'scrolled', open && 'open')}>
        <div className="x-wrap x-header-in">
          <a href="/" className="x-brand" aria-label={stripTags(g.siteName)}>
            {logo.src && <img src={logo.src} alt="" className="x-logo" />}
            <span dangerouslySetInnerHTML={{ __html: g.brand || g.siteName || '' }} />
          </a>
          <nav className="x-nav" aria-label="Main">
            {(g.nav?.links || []).map((l, i) => (
              <L key={l.id || i} v={l} className="x-nav-link" />
            ))}
            <L v={g.nav?.cta} className="x-btn x-btn-primary x-btn-sm" />
          </nav>
          <button className="x-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /></button>
        </div>
      </header>
    </>
  );
}

function Footer({ g }) {
  const f = g.footer || {};
  const c = g.contact || {};
  return (
    <footer className="x-footer x-dark">
      <div className="x-wrap">
        <View3D model="skyline" dark className="x-footer-model" />
        <div className="x-footer-big x-io" aria-hidden="true" dangerouslySetInnerHTML={{ __html: g.brand || g.siteName || '' }} />
        <div className="x-footer-grid x-io">
          <div className="x-footer-about">
            <T as="p" v={f.about} />
            <T as="p" className="x-muted" v={f.cities} />
          </div>
          {(f.columns || []).map((col, i) => (
            <div key={col.id || i} className="x-footer-col">
              <T as="h4" v={col.title} />
              <ul>{(col.links || []).map((l, j) => <li key={l.id || j}><L v={l} /></li>)}</ul>
            </div>
          ))}
          <div className="x-footer-col">
            <h4>Contact</h4>
            <ul>
              {c.phone && <li dangerouslySetInnerHTML={{ __html: c.phone }} />}
              {c.email && <li dangerouslySetInnerHTML={{ __html: c.email }} />}
              {c.address && <li dangerouslySetInnerHTML={{ __html: c.address }} />}
            </ul>
          </div>
        </div>
        <div className="x-footer-bottom">
          <T v={f.bottom} />
          <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}

function FloatingCta({ g }) {
  const fc = g.floatingCta || {};
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    let dismissed = false;
    try { dismissed = sessionStorage.getItem('se_fc') === '1'; } catch {}
    if (dismissed) return;
    const on = () => setHidden(window.scrollY < window.innerHeight * 0.8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const wa = String(g.contact?.whatsapp || '').replace(/\D/g, '');
  return (
    <>
      {wa && (
        <a className="x-wa" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z" /></svg>
        </a>
      )}
      {fc.show && (
        <div className={cx('x-fcta', !hidden && 'on')} aria-hidden={hidden}>
          <button className="x-fcta-x" aria-label="Dismiss" tabIndex={hidden ? -1 : 0} onClick={() => { setHidden(true); try { sessionStorage.setItem('se_fc', '1'); } catch {} }}>✕</button>
          <b dangerouslySetInnerHTML={{ __html: fc.title || '' }} />
          <span dangerouslySetInnerHTML={{ __html: fc.text || '' }} />
          <L v={fc.cta} className="x-btn x-btn-primary x-btn-sm" />
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- */
/* Entry animation (intro.js). Plays every time the home page opens, */
/* and on other pages when they are the first page of the session.  */
/* ?intro=1 forces it anywhere.                                      */
/* ---------------------------------------------------------------- */
const INTRO_KEY = 'se_intro';
const NAV_KEY = 'se_nav';
// Runs while the HTML is parsed, before first paint, and picks what the overlay does:
//  - full intro: opening the home page (typed URL, refresh, bookmark), the first page of a session, or ?intro=1
//  - curtain (a quick iris): arriving from a link on this site (Site3D sets NAV_KEY as it leaves)
//  - nothing: reduced motion, links to an anchor (#contact), inner pages once the intro has been seen
const INTRO_GATE = `(function(){var e=document.getElementById('x-entry');if(!e)return;var m='off';try{var ss=sessionStorage,nav=ss.getItem('${NAV_KEY}')==='1';ss.removeItem('${NAV_KEY}');var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(/[?&]intro=1/.test(location.search))m='full';else if(rm)m='off';else if(nav)m='curtain';else if(location.hash.length>1||(location.pathname!=='/'&&ss.getItem('${INTRO_KEY}')==='1'))m='off';else m='full'}catch(_){}if(m==='off')e.setAttribute('data-off','');else if(m==='curtain')e.setAttribute('data-curtain','')})()`;
// Start fetching the 3D intro as soon as this module runs in the browser, not after hydration.
const introChunk = typeof window !== 'undefined' ? import('./intro') : null;

// Holds the "has the page been entered" state, so entering re-renders only what reads it (the hero
// scenes), not the whole page while the iris is opening.
function Entry({ g, children }) {
  const [entered, setEntered] = useState(false);
  return (
    <EntryCtx.Provider value={entered}>
      <Intro3D g={g} onEnter={() => setEntered(true)} />
      {children}
    </EntryCtx.Provider>
  );
}

function Intro3D({ g, onEnter }) {
  const ref = useRef(null);
  const host = useRef(null);
  const countRef = useRef(null);
  const noteRef = useRef(null);
  const barRef = useRef(null);
  const exitRef = useRef(() => {});
  const [phase, setPhase] = useState('wait'); // wait → play → exit → gone
  const accent = g.theme?.primary || '#E8590C';

  useEffect(() => {
    const el = ref.current;
    if (!el || el.hasAttribute('data-off')) {
      onEnter();
      setPhase('gone');
      return;
    }
    if (el.hasAttribute('data-curtain')) {
      // Arrived from a link on this site: the curtain's iris runs in CSS from first paint (s3.css).
      onEnter();
      const t = setTimeout(() => setPhase('gone'), 1100);
      return () => clearTimeout(t);
    }
    let dead = false;
    let started = false;
    let exiting = false;
    let dispose = () => {};
    let raf = 0;
    const timers = [];
    const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    window.scrollTo(0, 0);

    // Counter and bar are written straight to the DOM: no React render per frame.
    const progress = (p) => {
      if (countRef.current) countRef.current.textContent = String(p).padStart(3, '0');
      if (noteRef.current) noteRef.current.textContent = p < 100 ? 'Fabricating structure' : 'Structure complete';
      if (barRef.current) barRef.current.style.transform = `scaleX(${p / 100})`;
    };

    const exit = () => {
      if (exiting || dead) return;
      exiting = true;
      try { sessionStorage.setItem(INTRO_KEY, '1'); } catch {}
      html.style.overflow = prevOverflow;
      setPhase('exit');
      onEnter();
      later(() => { cancelAnimationFrame(raf); dispose(); dispose = () => {}; setPhase('gone'); }, 1300); // after the iris and the hero's arrival (s3.css)
    };
    exitRef.current = exit;

    // No WebGL (or three.js failed / too slow): a short 2D version, counter only
    const flat = () => {
      if (dead || started) return;
      started = true;
      setPhase('play');
      const t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / 1400);
        progress(Math.round(k * 100));
        if (k < 1) raf = requestAnimationFrame(tick);
        else later(exit, 250);
      };
      raf = requestAnimationFrame(tick);
    };

    let gl = false;
    try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch {}
    if (!gl || !introChunk) flat();
    else {
      // If the 3D chunk hasn't arrived within 4s, show the 2D version instead of a frozen counter.
      const slow = later(() => flat(), 4000);
      introChunk.then(async (m) => {
        if (dead || exiting || started) return;
        started = true;
        clearTimeout(slow);
        const st = m.mountIntro(host.current, {
          accent,
          light: g.theme?.light || '#F5F2EC',
          dark: g.theme?.dark || '#121417',
          onProgress: progress,
          onExit: exit, // fired from the animation's own clock, so a slow frame can't cut the run short
        });
        dispose = st.dispose;
        await st.ready; // shaders compiled before the clock starts
        if (dead || exiting) return;
        setPhase('play');
        st.play();
        later(exit, (m.EXIT + 3) * 1000); // safety net if frames stop entirely (e.g. tab hidden)
      }).catch(flat);
    }
    later(exit, 20000); // absolute failsafe

    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') exit(); };
    window.addEventListener('keydown', onKey);
    return () => {
      dead = true;
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      html.style.overflow = prevOverflow;
      dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'gone') return null;
  const brand = g.brand || g.siteName || '';
  return (
    <>
      <div
        ref={ref}
        id="x-entry"
        className={cx('x-entry', phase === 'play' && 'is-play', phase === 'exit' && 'is-exit')}
        style={themeVars(g.theme)}
        suppressHydrationWarning
      >
        <div ref={host} className="x-entry-gl" aria-hidden="true" />
        <div className="x-entry-sheet" aria-hidden="true">
          <span className="x-entry-c x-tl">{stripTags(g.siteName) || 'Site'} · DWG 000</span>
          <span className="x-entry-c x-tr">Entry · walkway elevation · 1:50</span>
          <div className="x-entry-ticks">{['A', 'B', 'C', 'D', 'E', 'F'].map((c) => <span key={c}>{c}</span>)}</div>
        </div>
        <div className="x-entry-block" aria-hidden="true">
          <div className="x-entry-brand"><span dangerouslySetInnerHTML={{ __html: brand }} /></div>
          <div className="x-entry-count">
            <b ref={countRef}>000</b>
            <span ref={noteRef}>Fabricating structure</span>
          </div>
          <div className="x-entry-bar"><i ref={barRef} /></div>
        </div>
        <button type="button" className="x-entry-skip" onClick={() => exitRef.current()}>Skip intro <span aria-hidden="true">→</span></button>
      </div>
      <script dangerouslySetInnerHTML={{ __html: INTRO_GATE }} />
    </>
  );
}

/* ---------------------------------------------------------------- */
/* Page                                                              */
/* ---------------------------------------------------------------- */
export default function Site3D({ global: g, page }) {
  const root = useRef(null);
  const sections = page.sections || [];

  // Reveal-on-scroll + scroll-linked 3D tilt (`--p`, 0 → 1 as an element crosses the viewport).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add('x-js');
    // .x-rv / .x-io elements get `in` as they scroll into view, sections get `in` as they arrive (s3.css
    // keys every entrance animation off these).
    const once = (margin) => {
      const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), o.unobserve(e.target))), { rootMargin: margin });
      return o;
    };
    // Elements under a section opener (.x-cine-hold) wait for its iris; cine.js fires x-cine-open then.
    const reveal = (n) => { n.classList.add('in'); io.unobserve(n); };
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && !e.target.closest('.x-cine-hold')) reveal(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    el.querySelectorAll('.x-rv, .x-io').forEach((n) => io.observe(n));
    const onOpen = (e) => {
      const vh = window.innerHeight;
      e.target.querySelectorAll('.x-rv:not(.in), .x-io:not(.in)').forEach((n) => {
        const r = n.getBoundingClientRect();
        if (r.top < vh * 0.92) reveal(n); // in view, or already scrolled past
      });
    };
    el.addEventListener('x-cine-open', onOpen);
    // Openers add height after hydration: if the page was opened at an anchor (#contact), go there again,
    // landing on the content past the opener.
    let hashTimer = 0;
    if (location.hash.length > 1) {
      const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (t) hashTimer = setTimeout(() => t.scrollIntoView({ behavior: 'instant' }), 300);
    }
    const secIo = once('0px 0px -18% 0px');
    el.querySelectorAll('.x-sec').forEach((n) => secIo.observe(n));

    const sp = [...el.querySelectorAll('.x-sp')];
    const secs = [...el.querySelectorAll('main > .x-sec:not(.x-s-hero)')];
    let pending = [...el.querySelectorAll('.x-rv, .x-io')];
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const n of sp) {
        const r = n.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const v = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        n.style.setProperty('--p', v.toFixed(3));
      }
      // Fallback for fast flicks the observer can miss: reveal anything in view or already passed.
      pending = pending.filter((n) => !n.classList.contains('in'));
      for (const n of pending) {
        if (n.getBoundingClientRect().top < vh * 0.92 && !n.closest('.x-cine-hold')) reveal(n);
      }
      // Sections in 3D space: --in goes 1 → 0 as a section comes up from depth, --out 0 → 1 as it tips away.
      for (const n of secs) {
        const r = n.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        const a = Math.min(1, Math.max(0, (r.top - vh * 0.22) / (vh * 0.62)));
        const b = Math.min(1, Math.max(0, (vh * 0.3 - r.bottom) / (vh * 0.62)));
        n.style.setProperty('--in', a.toFixed(3));
        n.style.setProperty('--out', b.toFixed(3));
      }
      const doc = document.documentElement;
      el.style.setProperty('--read', (window.scrollY / Math.max(1, doc.scrollHeight - vh)).toFixed(4));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { clearTimeout(hashTimer); io.disconnect(); secIo.disconnect(); el.removeEventListener('x-cine-open', onOpen); cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, [page]);

  // Page transitions: links to another page on this site drop a curtain first, then navigate; the next
  // page opens with a quick iris (the overlay's curtain mode). Back/forward from the cache lifts it again.
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || /^\/(admin|api)(\/|$)/.test(url.pathname)) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // same page: anchors scroll
      e.preventDefault();
      try { sessionStorage.setItem(NAV_KEY, '1'); } catch {}
      el.classList.add('x-leaving');
      clearTimeout(timer);
      timer = setTimeout(() => { location.href = url.href; }, 450);
    };
    const onShow = (e) => { if (e.persisted) el.classList.remove('x-leaving'); };
    document.addEventListener('click', onClick);
    window.addEventListener('pageshow', onShow);
    return () => { clearTimeout(timer); document.removeEventListener('click', onClick); window.removeEventListener('pageshow', onShow); };
  }, []);

  return (
    <>
      <FontLink theme={g.theme} />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap" precedence="default" />
      <AccentCtx.Provider value={g.theme?.primary || '#E8590C'}>
      <Entry g={g}>
      <div ref={root} id="top" className="x-site" style={themeVars(g.theme)}>
        <div className="x-progress" aria-hidden="true" />
        <Header g={g} />
        <main>
          {sections.map((s, i) => {
            const Comp = SECTIONS[s.type];
            return Comp ? <Comp key={s.id || i} s={s} p={`page.sections.${i}`} global={g} /> : null;
          })}
        </main>
        <Footer g={g} />
        <FloatingCta g={g} />
        <div className="x-leave" aria-hidden="true"><i /></div>
      </div>
      </Entry>
      </AccentCtx.Provider>
    </>
  );
}
