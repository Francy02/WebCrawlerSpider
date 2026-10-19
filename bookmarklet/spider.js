/* Neon spider bookmarklet. Standalone: no dependencies, no network.
   A procedural spider walks the real DOM: its feet land on links / words / numbers, the grabbed
   elements get transformed (and restored afterwards), and it spins a glowing web between them.
   Run it again (or press Esc) to recall it. */
(() => {
  const KEY = '__spiderBookmarklet';
  if (window[KEY]) { window[KEY].destroy(); return; }

  const IT = /^it/i.test(navigator.language || '');
  const HINT = IT ? '🕷  P pausa · F camera · + / − caos · Esc esci' : '🕷  P pause · F camera · + / − chaos · Esc quit';
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

  const CYAN = [0, 229, 255], VIOLET = [168, 85, 247], PINK = [255, 64, 160], MINT = [90, 255, 170], YELLOW = [255, 224, 20];
  const CORE = [CYAN, VIOLET, PINK];
  const HOST_ID = 'spider-bm-host';
  const GRAB = 'a[href],button,code,cite,abbr,kbd,mark,strong,b,em,i,h1,h2,h3,h4,th,summary,label,img';
  const NO_TEXT = 'script,style,textarea,input,select,noscript,svg,canvas,[contenteditable],[data-sbm]';
  const PROPS = ['transform', 'transition', 'display', 'color', 'text-shadow', 'position', 'z-index', 'background-color'];

  // ------------------------------------------------------------------ theme
  let dark = true;
  function detectDark() {
    const parse = (s) => {
      const m = /rgba?\(([^)]+)\)/.exec(s);
      if (!m) return null;
      const p = m[1].split(/[ ,/]+/).map(parseFloat);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    };
    for (const el of [document.body, document.documentElement]) {
      const c = el && parse(getComputedStyle(el).backgroundColor);
      if (c && c.a > 0.5) return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255 < 0.5;
    }
    return matchMedia('(prefers-color-scheme: dark)').matches;
  }
  // on light pages the neon is darkened so it still reads against white
  const rgba = (c, a) => { const k = dark ? 1 : 0.7; return `rgba(${(c[0] * k) | 0},${(c[1] * k) | 0},${(c[2] * k) | 0},${a})`; };

  // ------------------------------------------------------------------ overlay
  const host = document.createElement('div');
  host.id = HOST_ID;
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;';
  const root = host.attachShadow({ mode: 'open' });
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;';
  const hint = document.createElement('div');
  hint.textContent = HINT;
  hint.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);padding:8px 16px;border-radius:999px;font:600 13px system-ui,sans-serif;' +
    'color:#e8e6ff;background:rgba(20,16,40,.88);border:1px solid rgba(168,85,247,.7);box-shadow:0 0 24px rgba(168,85,247,.45);transition:opacity .8s;pointer-events:none;white-space:nowrap;';
  const quit = document.createElement('button');
  quit.textContent = '×';
  quit.title = IT ? 'Richiama il ragno' : 'Recall the spider';
  quit.setAttribute('aria-label', quit.title);
  quit.style.cssText = 'position:fixed;right:14px;bottom:14px;width:30px;height:30px;border-radius:50%;border:1px solid rgba(168,85,247,.7);cursor:pointer;' +
    'font:18px/1 system-ui;color:#e8e6ff;background:rgba(20,16,40,.88);pointer-events:auto;padding:0;';
  const fxLayer = document.createElement('div'); // torn-off text fragments live here, never in the page's own DOM
  fxLayer.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;';
  root.append(canvas, fxLayer, hint, quit);
  const ctx = canvas.getContext('2d');

  // ------------------------------------------------------------------ state
  const grips = new Map(); // element -> grip
  const anchors = []; // {x,y,col,t} in document coordinates
  const edges = []; // web threads between anchors
  const sparks = [];
  const trail = [];
  let paused = false, follow = true, destroyed = false, bias = 0;
  let time = 0, last = performance.now(), raf = 0;
  let chaos = 0.1;
  let stretch = 0; // max foot-to-hip distance / leg length since last stats() call; >= 1 means a dragged leg
  let expectedScrollY = null; // where our own camera last put the page: any other scroll is the user's
  let dropT = 0; // when the spider last dropped in on a thread
  let docH = 0, lastScrollByUser = -1e9, lastMeasure = -1e9, lastThemeCheck = -1e9;
  const mouse = { x: 0, y: 0, t: -1e9 };
  const timers = new Set();

  // ------------------------------------------------------------------ DOM probing (viewport -> element/word)
  function isVisible(el, r) {
    if (r.width < 8 || r.height < 8 || r.width * r.height > 45000 || r.width > 560) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.1;
  }

  function wordAt(vx, vy) {
    let node, off;
    if (document.caretPositionFromPoint) {
      const p = document.caretPositionFromPoint(vx, vy);
      if (!p) return null;
      node = p.offsetNode; off = p.offset;
    } else if (document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(vx, vy);
      if (!r) return null;
      node = r.startContainer; off = r.startOffset;
    } else return null;
    if (!node || node.nodeType !== 3) return null;
    const parent = node.parentElement;
    if (!parent || parent.closest(NO_TEXT) || host.contains(parent)) return null;
    const s = node.data;
    const isW = (ch) => /[\p{L}\p{N}_'’-]/u.test(ch);
    let a = Math.min(off, s.length), b = a;
    while (a > 0 && isW(s[a - 1])) a--;
    while (b < s.length && isW(s[b])) b++;
    if (b - a < 3 || b - a > 24) return null;
    const range = document.createRange();
    range.setStart(node, a); range.setEnd(node, b);
    const rect = range.getBoundingClientRect();
    if (rect.width < 6 || vx < rect.left - 2 || vx > rect.right + 2 || vy < rect.top - 2 || vy > rect.bottom + 2) return null;
    return { kind: 'word', node, a, b, text: s.slice(a, b), rect };
  }

  function probeAt(vx, vy, wordChance) {
    if (vx < 0 || vy < 0 || vx >= innerWidth || vy >= innerHeight) return null;
    const el = document.elementFromPoint(vx, vy);
    if (!el || el === document.documentElement || el === document.body) return null;
    if (Math.random() < wordChance) { const w = wordAt(vx, vy); if (w) return w; }
    const g = el.closest(GRAB);
    if (g && !host.contains(g) && !g.hasAttribute('data-sbm')) {
      const rect = g.getBoundingClientRect();
      if (isVisible(g, rect)) return { kind: 'el', el: g, rect };
    }
    return wordAt(vx, vy);
  }

  // looks for something grabbable around a document-space point; returns the hit + the exact foot spot
  function findGrab(x, y, radius) {
    const sx = scrollX, sy = scrollY;
    const wc = 0.3 + 0.25 * chaos;
    for (let i = 0; i < 6; i++) {
      const px = i ? x + rand(-radius, radius) : x, py = i ? y + rand(-radius, radius) : y;
      const hit = probeAt(px - sx, py - sy, wc);
      if (!hit) continue;
      const r = hit.rect;
      hit.point = { x: clamp(px - sx, r.left + 2, r.right - 2) + sx, y: clamp(py - sy, r.top + 2, r.bottom - 2) + sy };
      return hit;
    }
    return null;
  }

  // ------------------------------------------------------------------ grips: transforming + restoring real elements
  function wrapWord(w) {
    try {
      if (!w.node.isConnected || w.node.data.slice(w.a, w.b) !== w.text) return null;
      const r = document.createRange();
      r.setStart(w.node, w.a); r.setEnd(w.node, w.b);
      const span = document.createElement('span');
      span.setAttribute('data-sbm', '1');
      r.surroundContents(span);
      return span;
    } catch (e) { return null; }
  }
  function unwrap(span) {
    const p = span.parentNode;
    if (!p) return;
    p.replaceChild(document.createTextNode(span.textContent), span);
    p.normalize();
  }

  function restoreStyle(g) {
    const s = g.el.style;
    for (const p of PROPS) { const v = g.saved[p]; if (v) s.setProperty(p, v); else s.removeProperty(p); }
    if (!g.hadStyle && !g.el.getAttribute('style')) g.el.removeAttribute('style');
  }

  function release(g, instant) {
    if (g.released && !instant) return;
    g.released = true;
    const finish = () => {
      timers.delete(g.timer); clearTimeout(g.timer);
      restoreStyle(g);
      if (g.wrapped) unwrap(g.el);
      grips.delete(g.el);
    };
    if (instant) { finish(); return; }
    const s = g.el.style;
    s.setProperty('transform', g.saved.transform || 'none');
    s.setProperty('color', g.saved.color || '');
    s.setProperty('text-shadow', g.saved['text-shadow'] || 'none');
    g.timer = setTimeout(finish, 480);
    timers.add(g.timer);
  }

  function colorFor(hit, fallback) {
    if (hit.kind === 'word' && /\d/.test(hit.text)) return pick([YELLOW, MINT]);
    return chaos > 0.4 && Math.random() < 0.2 ? pick([MINT, YELLOW]) : fallback;
  }

  function grab(hit, point, col) {
    let el = hit.el, wrapped = false;
    if (hit.kind === 'word') { el = wrapWord(hit); if (!el) return; wrapped = true; }
    const existing = grips.get(el);
    if (existing) { if (!existing.released) existing.life = existing.max; return; }

    // keep the number of simultaneously transformed elements bounded by the chaos level
    const maxGrips = Math.round(3 + 10 * chaos);
    if ([...grips.values()].filter((g) => !g.released).length >= maxGrips) {
      const oldest = [...grips.values()].find((g) => !g.released);
      if (oldest) release(oldest);
    }

    const gcol = colorFor(hit, col);
    const s = el.style;
    const g = { el, kind: hit.kind, col: gcol, wrapped, released: false, born: time, max: 0, life: 0, saved: {}, hadStyle: el.hasAttribute('style'), phase: Math.random(), timer: 0 };
    g.max = g.life = lerp(3, 6, chaos) * rand(0.7, 1.3);
    for (const p of PROPS) g.saved[p] = s.getPropertyValue(p);
    const cs = getComputedStyle(el);
    if (cs.display === 'inline') s.setProperty('display', 'inline-block');
    if (cs.position === 'static') s.setProperty('position', 'relative');
    s.setProperty('z-index', '2147483000');
    s.setProperty('transition', 'transform .38s cubic-bezier(.2,1.9,.35,1), color .2s, text-shadow .25s');
    const c = rgba(gcol, 1);
    s.setProperty('color', c);
    s.setProperty('text-shadow', chaos > 0.45 && Math.random() < 0.3 ? `2px 0 ${rgba(CYAN, 0.9)}, -2px 0 ${rgba(PINK, 0.9)}` : `0 0 6px ${c}, 0 0 16px ${c}`);
    const sc = 1 + (0.1 + 0.4 * chaos) * Math.random();
    const rot = rand(-1, 1) * (3 + 16 * chaos);
    const sk = rand(-1, 1) * (2 + 10 * chaos);
    const dx = rand(-1, 1) * (2 + 18 * chaos), dy = rand(-1, 1) * (2 + 12 * chaos);
    s.setProperty('transform', `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) skewX(${sk.toFixed(1)}deg) scale(${sc.toFixed(2)})`);
    g.pad = 2 + 8 * chaos * Math.random();
    grips.set(el, g);

    burst(point.x, point.y, gcol);
    addAnchor(point.x, point.y, gcol);
  }

  // "Tearing": a clone of the element's text flies off, scaled up and glitching, while the original
  // is left as a solid colour block until its grip expires (and is then restored like any other grip).
  const frags = new Set();
  let nextTear = 0;
  function tear(g) {
    const el = g.el, r = el.getBoundingClientRect();
    const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 44);
    if (!txt || g.torn || r.bottom < 0 || r.top > innerHeight || r.width < 8 || frags.size >= 2 + Math.round(3 * chaos)) return;
    g.torn = true;
    const col = pick([PINK, CYAN, MINT, YELLOW, VIOLET]), solid = rgba(col, 1);
    const f = document.createElement('div');
    f.textContent = txt;
    const mono = Math.random() < 0.5, inverted = Math.random() < 0.5;
    f.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;white-space:nowrap;line-height:1.1;padding:.08em .25em;transform-origin:0 50%;` +
      `font-size:${getComputedStyle(el).fontSize};font-family:${mono ? 'ui-monospace,Menlo,Consolas,monospace' : getComputedStyle(el).fontFamily};` +
      (inverted ? `background:${solid};color:#000;` : `color:${solid};border:1px solid ${solid};background:${dark ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.85)'};`);
    fxLayer.append(f); frags.add(f);
    const s = rand(1.4, 1.8 + chaos), dir = r.left > innerWidth / 2 ? -1 : 1;
    const jx = rand(-30, 30), jy = rand(-30, 10), rot = Math.random() < 0.3 ? rand(-70, 70) : rand(-6, 6);
    const fly = f.animate([
      { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${jx}px,${jy}px) scale(${s}) rotate(${rot}deg)`, opacity: 1, offset: 0.12 },
      { opacity: 1, offset: 0.75 },
      { transform: `translate(${dir * rand(20, 160)}px,${rand(80, 320)}px) scale(${s}) rotate(${rand(-20, 20)}deg)`, opacity: 0 },
    ], { duration: rand(2800, 4500), easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    f.animate([ // slow stepped glitch (about 1 Hz), never a strobe
      { clipPath: 'inset(0 0 0 0)' },
      { clipPath: 'inset(0 0 55% 0)', marginLeft: '3px', offset: 0.2 },
      { clipPath: 'inset(40% 0 0 0)', marginLeft: '-2px', offset: 0.4 },
      { clipPath: 'inset(0 0 0 0)', marginLeft: '0px', offset: 0.6 },
      { clipPath: 'inset(0 0 0 0)' },
    ], { duration: 900, iterations: Infinity, easing: 'steps(2)' });
    fly.onfinish = () => { f.remove(); frags.delete(f); };
    const s2 = el.style;
    s2.setProperty('background-color', solid);
    s2.setProperty('color', 'transparent');
    s2.setProperty('text-shadow', 'none');
    g.life = Math.min(g.life, 1.6);
  }

  // ------------------------------------------------------------------ web
  function addAnchor(x, y, col) {
    const a = { x, y, col, t: time };
    const links = 1 + Math.floor(1.5 * chaos + Math.random() * 0.6);
    for (let i = 1; i <= links && anchors.length - i >= 0; i++) {
      const b = anchors[anchors.length - i];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 900) edges.push({ a: b, b: a, t: time, sag: rand(0.4, 1.4), col: pick(CORE) });
    }
    anchors.push(a);
    if (anchors.length > 80) anchors.shift();
    while (edges.length > 170) edges.shift();
  }
  function burst(x, y, col) {
    for (let i = 0; i < 7; i++) {
      const a = rand(0, TAU), v = rand(40, 170);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.35, 0.8), age: 0, col });
    }
    sparks.push({ x, y, vx: 0, vy: 0, life: 0.5, age: 0, col, ring: true });
    if (sparks.length > 220) sparks.splice(0, sparks.length - 220);
  }

  // ------------------------------------------------------------------ the spider
  const LEG_ANGLES = [0.5, 1.05, 1.8, 2.5];
  const spider = {
    x: 0, y: 0, vx: 0, vy: 0, heading: Math.PI / 2, size: 1.25, maxSpeed: 300, goal: null, goalAt: 0, dir: 1,
    legs: [],
  };
  for (let side = 0; side < 2; side++) {
    for (let k = 0; k < 4; k++) {
      spider.legs.push({ a: (side ? -1 : 1) * LEG_ANGLES[k], group: (k + side) % 2, foot: { x: 0, y: 0 }, from: null, to: null, target: null, t: 1, stepping: false, col: CORE[(k + side * 2) % 3] });
    }
  }
  const reach = () => 52 * spider.size;
  const legLen = () => 70 * spider.size; // thigh 30 + shin 40
  function hipOf(leg) {
    const d = spider.heading + leg.a * 0.55;
    return { x: spider.x + Math.cos(d) * 8 * spider.size, y: spider.y + Math.sin(d) * 8 * spider.size };
  }
  function startStep(leg, lead) {
    const dest = restPoint(leg, lead * 1.2);
    const h = hipOf(leg);
    let hit = findGrab(dest.x, dest.y, 34 * spider.size);
    // never reach for something the leg can't actually get to (that is what made legs look stretched/broken)
    if (hit && Math.hypot(hit.point.x - h.x, hit.point.y - h.y) > legLen() * 0.85) hit = null;
    leg.stepping = true; leg.t = 0; leg.from = leg.foot;
    leg.to = hit ? hit.point : dest;
    leg.target = hit;
  }
  function restPoint(leg, lead) {
    const d = spider.heading + leg.a, r = reach() * (0.85 + 0.13 * Math.abs(Math.sin(leg.a * 2)));
    return { x: spider.x + Math.cos(d) * r + Math.cos(spider.heading) * lead, y: spider.y + Math.sin(d) * r + Math.sin(spider.heading) * lead };
  }
  function resetFeet() { for (const l of spider.legs) l.foot = restPoint(l, 0); }

  function updateSpider(dt) {
    const S = spider;
    let wx = 0, wy = 0;
    if (S.goal) {
      const dx = S.goal.x - S.x, dy = S.goal.y - S.y, dist = Math.hypot(dx, dy);
      const sp = S.maxSpeed * clamp(dist / 140, 0, 1) ** 0.75;
      if (dist > 0.5) { wx = (dx / dist) * sp; wy = (dy / dist) * sp; }
    }
    const k = Math.min(1, dt * 5);
    S.vx = lerp(S.vx, wx, k); S.vy = lerp(S.vy, wy, k);
    S.x += S.vx * dt; S.y += S.vy * dt;
    const speed = Math.hypot(S.vx, S.vy);
    if (speed > 14) S.heading += angDiff(S.heading, Math.atan2(S.vy, S.vx)) * Math.min(1, dt * 7);

    const stepDur = clamp(0.17 - speed / 3200, 0.065, 0.17);
    const lead = clamp(speed * 0.12, 0, 22 * S.size);
    const threshold = reach() * 0.32;
    for (const leg of S.legs) {
      if (!leg.stepping) continue;
      // the body kept moving during the step: if the landing spot drifted out of reach, land closer instead
      const h = hipOf(leg);
      if (Math.hypot(leg.to.x - h.x, leg.to.y - h.y) > legLen() * 0.88) { leg.to = restPoint(leg, lead); leg.target = null; }
      leg.t += dt / stepDur;
      if (leg.t >= 1) {
        leg.t = 1; leg.stepping = false; leg.foot = leg.to;
        if (leg.target) { grab(leg.target, leg.to, leg.col); leg.target = null; }
      } else {
        const e = leg.t * leg.t * (3 - 2 * leg.t);
        leg.foot = { x: lerp(leg.from.x, leg.to.x, e), y: lerp(leg.from.y, leg.to.y, e) };
      }
    }
    // Gait: the legs that drifted furthest from their rest spot go first, a group steps while the other is
    // planted, and an overstretched leg always steps right away, so no foot is ever dragged behind the body.
    const errOf = (leg) => { const r = restPoint(leg, lead); return Math.hypot(r.x - leg.foot.x, r.y - leg.foot.y); };
    const otherStepping = (g) => S.legs.some((o) => o.stepping && o.group !== g);
    const want = [];
    for (const leg of S.legs) {
      if (leg.stepping) continue;
      const h = hipOf(leg), err = errOf(leg);
      const over = Math.hypot(leg.foot.x - h.x, leg.foot.y - h.y) > legLen() * 0.9;
      if (err > threshold || over) want.push({ leg, err, over });
    }
    want.sort((a, b) => b.err - a.err);
    for (const { leg, over } of want) if (over || !otherStepping(leg.group)) startStep(leg, lead);
    // group mates that are already a bit off join the step that just started, keeping the two groups in sync
    for (const g of [0, 1]) {
      if (otherStepping(g) || !S.legs.some((l) => l.stepping && l.group === g && l.t < 0.2)) continue;
      for (const leg of S.legs) if (!leg.stepping && leg.group === g && errOf(leg) > threshold * 0.45) startStep(leg, lead);
    }
    for (const leg of S.legs) { const h = hipOf(leg); stretch = Math.max(stretch, Math.hypot(leg.foot.x - h.x, leg.foot.y - h.y) / legLen()); }
  }

  function ik(hip, foot) {
    const s = spider.size, L1 = 30 * s, L2 = 40 * s;
    let dx = foot.x - hip.x, dy = foot.y - hip.y, d = Math.hypot(dx, dy) || 0.001;
    const maxD = L1 + L2 - 0.5;
    if (d > maxD) { foot = { x: hip.x + (dx / d) * maxD, y: hip.y + (dy / d) * maxD }; dx = foot.x - hip.x; dy = foot.y - hip.y; d = maxD; }
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const bx = hip.x + (dx / d) * a, by = hip.y + (dy / d) * a, px = -dy / d, py = dx / d;
    const c1 = { x: bx + px * h, y: by + py * h }, c2 = { x: bx - px * h, y: by - py * h };
    const far = (c) => Math.hypot(c.x - spider.x, c.y - spider.y);
    return { knee: far(c1) > far(c2) ? c1 : c2, foot };
  }

  // ------------------------------------------------------------------ drawing
  function glowPath(build, col, w, a = 1) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); build(); ctx.lineWidth = w * 4.5; ctx.strokeStyle = rgba(col, 0.13 * a); ctx.stroke();
    ctx.beginPath(); build(); ctx.lineWidth = w; ctx.strokeStyle = rgba(col, 0.95 * a); ctx.stroke();
  }

  // The spider is drawn opaque (source-over), every stroke as glow + dark outline + solid core, with dark-filled
  // body parts: it stays readable on top of its own glowing boxes and threads.
  const INK = () => (dark ? 'rgba(6,4,18,.92)' : 'rgba(12,10,28,.8)');
  const BODY = 'rgba(12,9,30,.94)';
  function inkPath(build, col, w) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); build();
    ctx.lineWidth = w * 4.2; ctx.strokeStyle = rgba(col, 0.2); ctx.stroke();
    ctx.lineWidth = w + 3; ctx.strokeStyle = INK(); ctx.stroke();
    ctx.lineWidth = w; ctx.strokeStyle = rgba(col, 1); ctx.stroke();
  }

  function drawSpider(now) {
    const S = spider, s = S.size;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const pose = S.legs.map((leg) => {
      const hip = hipOf(leg);
      const lift = leg.stepping ? Math.sin(leg.t * Math.PI) : 0;
      const { knee, foot } = ik(hip, { x: leg.foot.x, y: leg.foot.y - lift * 8 * s });
      return { leg, hip, kn: { x: knee.x, y: knee.y - lift * 6 * s }, foot };
    });
    for (const p of pose) inkPath(() => { ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(p.kn.x, p.kn.y); ctx.lineTo(p.foot.x, p.foot.y); }, p.leg.col, 2.1);
    // joints: dark ring, coloured disc, white centre
    for (const p of pose) {
      for (const [j, r] of [[p.kn, 3.3], [p.foot, 2.8]]) {
        ctx.beginPath(); ctx.arc(j.x, j.y, r + 1.7, 0, TAU); ctx.fillStyle = INK(); ctx.fill();
        ctx.beginPath(); ctx.arc(j.x, j.y, r, 0, TAU); ctx.fillStyle = rgba(p.leg.col, 1); ctx.fill();
        ctx.beginPath(); ctx.arc(j.x, j.y, r * 0.45, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
      }
    }
    ctx.translate(S.x, S.y); ctx.rotate(S.heading);
    const shape = (cx, rx, ry, col, w) => {
      ctx.beginPath(); ctx.ellipse(cx, 0, rx, ry, 0, 0, TAU); ctx.fillStyle = BODY; ctx.fill();
      inkPath(() => ctx.ellipse(cx, 0, rx, ry, 0, 0, TAU), col, w);
    };
    const thin = (build, col, a) => { ctx.beginPath(); build(); ctx.lineWidth = 1; ctx.strokeStyle = rgba(col, a); ctx.stroke(); };
    // abdomen with ribs
    shape(-16 * s, 15 * s, 10.5 * s, VIOLET, 2);
    thin(() => { ctx.ellipse(-16 * s, 0, 9 * s, 10 * s, 0, 0, TAU); ctx.moveTo(-12 * s, 0); ctx.ellipse(-16 * s, 0, 4 * s, 10 * s, 0, 0, TAU); }, VIOLET, 0.75);
    thin(() => { ctx.moveTo(-30 * s, 0); ctx.lineTo(-2 * s, 0); }, VIOLET, 0.6);
    // thorax + head
    shape(3 * s, 8.5 * s, 7.5 * s, CYAN, 2);
    thin(() => { ctx.moveTo(-4 * s, -5 * s); ctx.lineTo(10 * s, 5 * s); ctx.moveTo(-4 * s, 5 * s); ctx.lineTo(10 * s, -5 * s); }, CYAN, 0.6);
    shape(14 * s, 5 * s, 4.6 * s, PINK, 1.8);
    // fangs and eyes
    inkPath(() => { ctx.moveTo(18 * s, -2 * s); ctx.lineTo(24 * s, -3.4 * s); ctx.moveTo(18 * s, 2 * s); ctx.lineTo(24 * s, 3.4 * s); }, PINK, 1.6);
    const pulse = 0.65 + 0.35 * Math.sin(now / 260);
    for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(16 * s, e * 2.2 * s, 1.5 * s * pulse + 0.6, 0, TAU); ctx.fillStyle = rgba(YELLOW, 1); ctx.fill(); }
    // glowing core in the abdomen
    ctx.beginPath(); ctx.arc(-16 * s, 0, (3 + 1.5 * pulse) * s, 0, TAU); ctx.fillStyle = rgba(PINK, 0.35 * pulse + 0.15); ctx.fill();
    ctx.restore();
  }

  function drawWeb(now) {
    // silk wake behind the abdomen
    if (trail.length > 2) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i], f = i / trail.length;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.lineWidth = 1.1; ctx.strokeStyle = rgba(f > 0.5 ? PINK : CYAN, f * 0.55); ctx.stroke();
      }
    }
    for (const e of edges) {
      const age = time - e.t, life = 11 + 8 * chaos;
      const alpha = clamp((life - age) / 3, 0, 1) * clamp(age / 0.25, 0, 1);
      if (alpha <= 0) continue;
      const { a, b } = e, len = Math.hypot(b.x - a.x, b.y - a.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 10 + len * 0.1 * e.sag;
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, rgba(a.col, 0.95 * alpha)); grad.addColorStop(1, rgba(b.col, 0.95 * alpha));
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.lineWidth = 4; ctx.strokeStyle = rgba(e.col, 0.08 * alpha); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = grad; ctx.stroke();
    }
    for (const a of anchors) {
      const age = time - a.t;
      if (age > 16) continue;
      ctx.beginPath(); ctx.arc(a.x, a.y, 2.2, 0, TAU); ctx.fillStyle = rgba(a.col, clamp((16 - age) / 4, 0, 1) * 0.9); ctx.fill();
    }
    // dragline from the abdomen to the latest anchor; on arrival, a thread from the top of the page
    const lastA = anchors[anchors.length - 1];
    if (lastA) {
      const ab = { x: spider.x - Math.cos(spider.heading) * 28 * spider.size, y: spider.y - Math.sin(spider.heading) * 28 * spider.size };
      ctx.beginPath(); ctx.moveTo(ab.x, ab.y); ctx.lineTo(lastA.x, lastA.y);
      ctx.lineWidth = 0.8; ctx.strokeStyle = rgba(CYAN, 0.45); ctx.stroke();
    }
    const sinceDrop = time - dropT;
    if (sinceDrop < 2.6) {
      const a = clamp((2.6 - sinceDrop) / 1.2, 0, 1);
      glowPath(() => { ctx.moveTo(spider.x, scrollY - 20); ctx.lineTo(spider.x - Math.cos(spider.heading) * 28 * spider.size, spider.y - Math.sin(spider.heading) * 28 * spider.size); }, PINK, 1, a);
    }
  }

  function drawSparks() {
    for (const p of sparks) {
      const f = 1 - p.age / p.life;
      if (f <= 0) continue;
      if (p.ring) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 6 + (1 - f) * 30, 0, TAU);
        ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(p.col, f * 0.8); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        ctx.lineWidth = 1.6; ctx.strokeStyle = rgba(p.col, f); ctx.stroke();
      }
    }
  }

  // fluorescent rectangles over every gripped element (viewport space, they follow the transformed element)
  function drawRects(now) {
    for (const g of grips.values()) {
      if (g.released) continue;
      const r = g.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      const fade = clamp(g.life / 0.8, 0, 1) * clamp((time - g.born) / 0.12, 0, 1);
      const x = r.left - g.pad, y = r.top - g.pad * 0.6, w = r.width + g.pad * 2, h = r.height + g.pad * 1.2;
      ctx.fillStyle = rgba(g.col, (dark ? 0.12 : 0.1) * fade); ctx.fillRect(x, y, w, h);
      ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(g.col, 0.75 * fade); ctx.strokeRect(x, y, w, h);
      // corner brackets
      const t = Math.min(8, w / 3, h / 3);
      ctx.beginPath();
      for (const [cx, cy, sx, sy] of [[x - 3, y - 3, 1, 1], [x + w + 3, y - 3, -1, 1], [x - 3, y + h + 3, 1, -1], [x + w + 3, y + h + 3, -1, -1]]) {
        ctx.moveTo(cx + sx * t, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * t);
      }
      ctx.lineWidth = 2; ctx.strokeStyle = rgba(g.col, fade); ctx.stroke();
      // scan line sweeping through the box
      const sy = y + ((now / 900 + g.phase) % 1) * h;
      ctx.beginPath(); ctx.moveTo(x, sy); ctx.lineTo(x + w, sy); ctx.lineWidth = 1; ctx.strokeStyle = rgba(g.col, 0.6 * fade); ctx.stroke();
      // at high chaos, a second, offset "ghost" box (quantized so it never strobes)
      if (chaos > 0.45) {
        const q = Math.floor(now / 280 + g.phase * 7), ox = ((q * 7) % 9) - 4, oy = ((q * 5) % 7) - 3;
        ctx.setLineDash([5, 4]); ctx.lineWidth = 1; ctx.strokeStyle = rgba(g.col, 0.55 * fade);
        ctx.strokeRect(x - 6 + ox, y - 5 + oy, w + 12, h + 10); ctx.setLineDash([]);
      }
    }
  }

  function draw(now) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    drawRects(now);
    ctx.save();
    ctx.translate(-scrollX, -scrollY);
    drawWeb(now);
    drawSpider(now);
    drawSparks();
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  // ------------------------------------------------------------------ brain: where to go, camera, chaos
  function pickGoal(now) {
    const S = spider;
    const margin = 50;
    let gx, gy;
    if (now - mouse.t < 1800) {
      gx = mouse.x + scrollX + rand(-40, 40); gy = mouse.y + scrollY + rand(-30, 30);
    } else {
      gy = S.y + S.dir * rand(60, 170);
      gx = clamp(S.x + rand(-200, 200), margin, innerWidth - margin);
      if (gy > docH - 60) { S.dir = -1; gy = docH - 60; }
      if (gy < 40) { S.dir = 1; gy = 40; }
      if (!follow || now - lastScrollByUser < 3000) gy = clamp(gy, scrollY + margin, scrollY + innerHeight - margin);
      // prefer a spot with something to grab: try nearby first, then anywhere along this row (skips empty margins)
      let hit = findGrab(gx, gy, 90);
      for (let i = 0; i < 8 && !hit; i++) hit = findGrab(rand(margin, innerWidth - margin), gy + rand(-50, 50), 30);
      if (hit) { gx = hit.point.x; gy = hit.point.y; }
    }
    S.goal = { x: clamp(gx, margin, innerWidth - margin), y: Math.max(20, gy) };
    S.goalAt = now;
  }

  function update(dt, now) {
    time += dt;
    // slow build-up: about 90 s to reach the default ceiling (0.6); + / − shifts it
    chaos = clamp(0.08 + 0.52 * Math.min(1, time / 90) + bias, 0, 1);
    spider.size = lerp(spider.size, 1.3 + 0.3 * chaos, Math.min(1, dt));
    spider.maxSpeed = 110 + 90 * chaos;

    if (now - lastMeasure > 500) {
      lastMeasure = now;
      docH = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
    }
    if (now - lastThemeCheck > 3000) { lastThemeCheck = now; dark = detectDark(); }

    // The user went somewhere else on the page: instead of dragging the page back, the spider follows them.
    // It hurries if the user is close, and drops in on a thread from the screen edge if they are far away.
    const vTop = scrollY, vBot = scrollY + innerHeight;
    spider.chasing = (now - lastScrollByUser < 3000 || !follow) && (spider.y < vTop - 40 || spider.y > vBot + 40);
    if (spider.chasing) {
      const far = innerHeight * 1.2;
      if (spider.y < vTop - far || spider.y > vBot + far) {
        const fromAbove = spider.y < vTop;
        spider.x = clamp(spider.x, scrollX + 80, scrollX + innerWidth - 80);
        spider.y = fromAbove ? vTop - 70 : vBot + 70;
        spider.heading = fromAbove ? Math.PI / 2 : -Math.PI / 2;
        spider.vx = spider.vy = 0;
        resetFeet();
        if (fromAbove) dropT = time;
      }
      spider.goal = { x: clamp(spider.x, 80, innerWidth - 80), y: spider.y < vTop ? vTop + innerHeight * 0.3 : vBot - innerHeight * 0.3 };
      spider.goalAt = now; spider.restUntil = 0;
      spider.maxSpeed = 300;
    } else {
      // on arrival it lingers a moment on what it reached before moving on
      const atGoal = spider.goal && Math.hypot(spider.goal.x - spider.x, spider.goal.y - spider.y) < 30;
      if (atGoal && !spider.restUntil) spider.restUntil = now + rand(400, 1400);
      if (!spider.goal || now - spider.goalAt > 4500 || (spider.restUntil && now > spider.restUntil)) { spider.restUntil = 0; pickGoal(now); }
    }
    updateSpider(dt);

    if (chaos > 0.3 && now > nextTear) {
      nextTear = now + rand(2600, 5200) / (0.6 + chaos);
      const candidates = [...grips.values()].filter((g) => !g.released && !g.torn && time - g.born > 0.4);
      if (candidates.length) tear(pick(candidates));
    }

    for (const g of [...grips.values()]) {
      if (g.released) continue;
      g.life -= dt;
      if (g.life <= 0 || !g.el.isConnected) release(g, !g.el.isConnected);
    }

    if (follow && now - lastScrollByUser > 3000 && !spider.chasing) {
      const target = clamp(spider.y - innerHeight * 0.45, 0, Math.max(0, docH - innerHeight));
      const d = (target - scrollY) * Math.min(1, dt * 1.4);
      if (Math.abs(d) > 0.4) { scrollTo({ top: scrollY + d, left: scrollX, behavior: 'instant' }); expectedScrollY = scrollY; }
    }

    if (!trail.length || Math.hypot(trail[trail.length - 1].x - spider.x, trail[trail.length - 1].y - spider.y) > 9) {
      trail.push({ x: spider.x - Math.cos(spider.heading) * 28 * spider.size, y: spider.y - Math.sin(spider.heading) * 28 * spider.size });
      if (trail.length > 38) trail.shift();
    }
    for (const p of sparks) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; }
    while (sparks.length && sparks[0].age >= sparks[0].life) sparks.shift();
    while (edges.length && time - edges[0].t > 20) edges.shift();
  }

  function frame(now) {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) update(dt, now);
    draw(now);
    raf = requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ input + lifecycle
  const typing = (e) => { const t = e.target; return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); };
  const onKey = (e) => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') destroy();
    else if (e.key === 'p' || e.key === 'P') paused = !paused;
    else if (e.key === 'f' || e.key === 'F') follow = !follow;
    else if (e.key === '+' || e.key === '=') bias = clamp(bias + 0.15, -0.5, 0.9);
    else if (e.key === '-' || e.key === '_') bias = clamp(bias - 0.15, -0.5, 0.9);
    else if (/^(PageUp|PageDown|Home|End| )$/.test(e.key) || e.key.startsWith('Arrow')) lastScrollByUser = performance.now();
  };
  const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = performance.now(); };
  const onUserScroll = () => { lastScrollByUser = performance.now(); };
  // catches every other way of scrolling (scrollbar drag, find-in-page, anchors…): anything we did not do ourselves
  const onScroll = () => { if (expectedScrollY === null || Math.abs(scrollY - expectedScrollY) > 3) lastScrollByUser = performance.now(); };
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
  };

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(raf);
    for (const t of timers) clearTimeout(t);
    for (const g of [...grips.values()]) release(g, true); // put every touched element back exactly as it was
    removeEventListener('keydown', onKey, true);
    removeEventListener('mousemove', onMove, true);
    removeEventListener('wheel', onUserScroll, true);
    removeEventListener('touchmove', onUserScroll, true);
    removeEventListener('scroll', onScroll, true);
    removeEventListener('resize', resize);
    host.remove();
    delete window[KEY];
  }

  quit.addEventListener('click', destroy);
  addEventListener('keydown', onKey, true);
  addEventListener('mousemove', onMove, { capture: true, passive: true });
  addEventListener('wheel', onUserScroll, { capture: true, passive: true });
  addEventListener('touchmove', onUserScroll, { capture: true, passive: true });
  addEventListener('scroll', onScroll, { capture: true, passive: true });
  addEventListener('resize', resize);

  window[KEY] = { destroy, stats: () => { const r = { stretch, chaos, x: spider.x, y: spider.y }; stretch = 0; return r; } };
  dark = detectDark();
  docH = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
  (document.body || document.documentElement).append(host);
  resize();
  // drops in from the top of the viewport on a thread
  spider.x = scrollX + innerWidth * (0.3 + Math.random() * 0.2);
  spider.y = scrollY - 70;
  spider.heading = Math.PI / 2;
  resetFeet();
  setTimeout(() => { hint.style.opacity = '0'; }, 5500);
  raf = requestAnimationFrame((t) => { last = t; frame(t); });
})();
