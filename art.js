/* Abir Shaikh portfolio — procedural art (engine + 8 objects). No dependencies. */

/* =========================================================
   Portfolio art engine
   Tiny dependency-free canvas toolkit: lifecycle, ASCII grid
   rendering, rotation helpers, ambient field and land mask.
   ========================================================= */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  const RAMP = '.:-=+*#%@';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const PA = (window.PortfolioArt = {
    objects: {},
    reduce: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    register(name, factory) { this.objects[name] = factory; }
  });

  /* ---------------- land mask (180 × 90, 2° cells, base64) ---------------- */
  const LAND_B64 = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf4AP/AAAAAAAAAAAAAAAAAAAAAAAABf/P///4AAAAAAAAEAAAAAAAAAAAAAGHfD///8AAPgAAAAAPAAAAAAAAAAAAwAnw////4AAIAAAAAAGAAAAAAAAAAAAOK/AB///AAAAAAMAB//AAdgAAAAAAA6It7AD//4AAAAADAA///7AAAAAgBgACfwz/AD/+gAAAwAEHf///+/8gBAA//v+cl2PAP/4AAAf8ADt///////98OD//////4fB/4AAAH/+v/3////////wMf/////9H4D8AeAA+ev///////////AA//////gDQHgAAAPn////////////8AH9////4B4AOAAAB+f//////////y8AAHgH///gHkAAAAAH4/////////+CIAAAEAH///gP4AAAAYLH/////////gDwAACAAH///5/4AAADgg/////////8AOAAAAAAf///n/wAAAbP///////////AgAAAAAA//////AAAAN///////////0AAAAAAABf///9GAAAAf///////////QAAAAAAAD////8EAAAB///////////5AAAAAAAAP////YAAAAH9/l8///////AAAAAAAAA////4AAAAH8Z8Dz//////4wAAAAAAAD////AAAAAPCb3/n/////+CAAAAAAAAP///wAAAAB8At/+f////4QIAAAAAAAAf///AAAAABh0D/5/////5jAAAAAAAAA///8AAAAAH+Ai///////E8AAAAAAAAB///AAAAAA/8AD//////8GAAAAAAAAAD//4AAAAAH/+9///////4AAAAAAAAAAD/AQAAAAAf////f/////gAAAAAAAAAAX4BAAAAAH///7+f////8AAAAAAAAAAAvgAAAAAAf///n9B////wAAAAAAAAAAAeAwAAAAD////f/B///8gAAAAAAAAAAB4YQAAAAf///+/4H/P8AAAAAAAAAAAADzAIAAAA////5/gPwfoAAAAAAAAAAAAD8AAAAAD////n4AeB/AgAAAAAAAAAAAA8AAAAAf////eABwB8CAAAAAAAAAAAAAwAAAAA////+gAHAH4IAAAAAAAAAAAABDwAAAD////8wAMATAIAAAAAAAAAAAACv8AAAH////+AAoBIAAAAAAAAAAAAAAB/4AAAP////4AAgAACAAAAAAAAAAAAAH/8AAAaH///AAAAsGAAAAAAAAAAAAAAf/4AAAAH//4AAABQ4AAAAAAAAAAAAAD//gAAAAf//AAAAGHoAAAAAAAAAAAAAP//gAAAD//4AAAAMeBgAAAAAAAAAAAA///wAAAH//AAAAAZ2K4AAAAAAAAAAAH///wAAAP/8AAAAAgEB4AAAAAAAAAAAP///gAAA//wAAAABwAHwgAAAAAAAAAAf//8AAAD//AAAAAAIgNAgAAAAAAAAAB///gAAAH/8AAAAAAAAAAAAAAAAAAAAD//+AAAA//wgAAAAABxAAAAAAAAAAAAP//4AAAD//CAAAAAA/GAEAAAAAAAAAAP//AAAAP/44AAAAAH+YAAAAAAAAAAAAf/8AAAA//DgAAAAAf/gAAAAAAAAAAAB//wAAAB/8MAAAAAP//gIAAAAAAAAAAH/8AAAAH/wwAAAAB//+AAAAAAAAAAAAf/AAAAAf+CAAAAAH//8AAAAAAAAAAAB/8AAAAA/wAAAAAAf//4AAAAAAAAAAAP/gAAAAD/AAAAAAB///gAAAAAAAAAAA/+AAAAAH4AAAAAAD//+AAAAAAAAAAAD/wAAAAAfAAAAAAAPB/wAAAAAAAAAAAP4AAAAAAAAAAAAAAgB+ACAAAAAAAAAB/wAAAAAAAAAAAAAAAD4AEAAAAAAAAAH4AAAAAAAAAAAAAAAAAAAYAAAAAAAAAegAAAAAAAAAAAAAAAAMADAAAAAAAAAA8AAAAAAAAAAAAAAAAAQAYAAAAAAAAAHgAAAAAAAAAAAAAAAAAADAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAACAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAeAAIP+f/gAAAAAAAAAAAAwAAAAAAAE//4f/////8AAAAAAAAAAAPgAAAAH/////P///////wAAAAAAAOEAPAAAB///////////////gAAAA//9P//wAAAf//////////////4AAAB/////+AAAB////////////////AAAE//////4ABw////////////////8AAAAP/////+AID////////////////AAAAH//////////////////////////gA/4A///////////////////////////D/////////////////////////////8P/////////////////////////////w';

  let LAND = null;
  function landBytes() {
    if (LAND) return LAND;
    const bin = atob(LAND_B64);
    LAND = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) LAND[i] = bin.charCodeAt(i);
    return LAND;
  }
  PA.isLand = function (lat, lon) {
    const bytes = landBytes();
    const c = clamp(Math.floor((lon + 180) / 2), 0, 179);
    const r = clamp(Math.floor((90 - lat) / 2), 0, 89);
    return (bytes[r * 23 + (c >> 3)] >> (7 - (c & 7))) & 1;
  };

  /* ---------------- tiny utilities ---------------- */
  PA.util = {
    TAU, MONO, RAMP, clamp, lerp,
    // rotation helpers (for low-count use; hot loops inline their own trig)
    rotX(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a); return [x, y * c - z * s, y * s + z * c]; },
    rotY(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, y, -x * s + z * c]; },
    rotZ(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c, z]; },
    inPoly(x, y, poly) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
        if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
      }
      return inside;
    },
    // place a pinned label so its top-left is derived from an anchor point in CSS px
    setPin(el, x, y, visible, offsetX, offsetY) {
      if (!el) return;
      const pw = el.offsetWidth || 86, ph = el.offsetHeight || 24;
      const left = x + (offsetX === undefined ? -pw / 2 : offsetX);
      const top = y + (offsetY === undefined ? -ph - 15 : offsetY);
      el.style.left = left + 'px';
      el.style.top = top + 'px';
      if (visible === false) el.setAttribute('data-off', 'true');
      else el.removeAttribute('data-off');
    }
  };

  /* ---------------- ASCII grid ---------------- */
  PA.makeAscii = function (w, h) {
    const cw = clamp(w / 46, 6.3, 10);
    const ch = cw * 1.34;
    const cols = Math.max(12, Math.floor(w / cw));
    const rows = Math.max(12, Math.floor(h / ch));
    const ox = (w - cols * cw) / 2;
    const oy = (h - rows * ch) / 2;
    return {
      cw, ch, cols, rows, ox, oy,
      font: Math.max(7.6, Math.min(12.5, cw * 1.26)),
      zbuf: new Float32Array(cols * rows),
      lum: new Float32Array(cols * rows),
      hit: new Uint8Array(cols * rows)
    };
  };
  PA.beginAscii = function (g) {
    g.hit.fill(0);
    g.zbuf.fill(-1e9);
  };
  PA.drawAscii = function (ctx, g) {
    const { cw, ch, cols, rows, ox, oy } = g;
    ctx.save();
    ctx.font = '500 ' + g.font.toFixed(1) + 'px ' + MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#151515';
    ctx.globalAlpha = 0.94;
    const n = RAMP.length - 1;
    for (let r = 0; r < rows; r++) {
      const py = oy + (r + 0.5) * ch + g.font * 0.045;
      const base = r * cols;
      for (let c = 0; c < cols; c++) {
        const i = base + c;
        if (!g.hit[i]) continue;
        let l = g.lum[i];
        if (l <= 0.025) continue;
        if (l > 1) l = 1;
        const ch2 = RAMP[Math.round(l * n)];
        if (ch2 !== ' ') ctx.fillText(ch2, ox + (c + 0.5) * cw, py);
      }
    }
    ctx.restore();
  };

  /* ---------------- canvas lifecycle ---------------- */
  PA.mount = function (root) {
    const factory = PA.objects[root.dataset.art];
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const r0 = root.getBoundingClientRect();
    const state = { root, canvas, ctx, w: Math.round(r0.width), h: Math.round(r0.height), dpr: 1, pins: {}, pointer: null, cloud: null, redraw() {} };
    root.querySelectorAll('[data-pin]').forEach((el) => { state.pins[el.dataset.pin] = el; });
    state.pointer = PA.trackPointer(state);
    let def = null;
    const reduce = PA.reduce;
    let running = false, raf = 0, elapsed = 0, last = 0, lastDraw = -1e9;

    function draw(t) {
      if (!def) return;
      ctx.clearRect(0, 0, state.w, state.h);
      def.frame(t || 0);
    }
    state.redraw = function () { draw(elapsed); };
    def = factory ? factory(state) : null;
    function resize() {
      const r = root.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      state.w = Math.round(r.width);
      state.h = Math.round(r.height);
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(state.w * state.dpr);
      canvas.height = Math.round(state.h * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      if (def && def.resize) def.resize();
      draw(elapsed);
    }
    function tick(now) {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      if (now - lastDraw < 1000 / 30) return;
      const dt = Math.min((now - last) / 1000, 0.08);
      last = now; lastDraw = now; elapsed += dt;
      draw(elapsed);
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(root);
    window.addEventListener('resize', resize);
    resize();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (def) draw(elapsed); });
    }

    const handle = {
      el: root,
      state,
      get cloud() { return state.cloud; },
      start() {
        if (running || !def) return;
        if (def.start) def.start();
        if (reduce) { draw(elapsed); return; }
        running = true; last = performance.now(); lastDraw = -1e9;
        raf = requestAnimationFrame(tick);
      },
      stop() { running = false; cancelAnimationFrame(raf); if (def && def.stop) def.stop(); },
      redraw() { draw(elapsed); }
    };
    PA.mounted.set(root, handle);
    return handle;
  };
  PA.mounted = new Map();

  /* ---------------- Particle Agent (adapted from particle-agent.tsx) ----------------
     A dependency-free take on the supplied ParticleAgent: every artwork is a point
     cloud on springs. It arrives from drifting dust, follows / parts around the
     pointer, takes a knock on click and recovers, and carries state-like glints.
     The portfolio stays light and editorial, so the dark-on-light dust is kept. */
  function rng32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  PA.rng32 = rng32;

  // Pointer over the pane, expressed in the artwork's own CSS pixels.
  PA.trackPointer = function (state) {
    const root = state.root, pane = root.parentElement || root;
    const ptr = { x: 0, y: 0, on: false, kickX: 0, kickY: 0, kickAt: 0, kickSeq: 0 };
    function read(e) {
      if (PA.reduce || e.pointerType === 'touch') return false;
      const r = root.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
      const mx = r.width * 0.3, my = r.height * 0.3;
      ptr.on = ptr.x >= -mx && ptr.x <= r.width + mx && ptr.y >= -my && ptr.y <= r.height + my;
      return true;
    }
    pane.addEventListener('pointermove', read, { passive: true });
    pane.addEventListener('pointerdown', (e) => {
      if (!read(e) || !ptr.on) return;
      ptr.kickX = ptr.x; ptr.kickY = ptr.y; ptr.kickAt = performance.now(); ptr.kickSeq++;
    }, { passive: true });
    pane.addEventListener('pointerleave', () => { ptr.on = false; }, { passive: true });
    pane.addEventListener('pointercancel', () => { ptr.on = false; }, { passive: true });
    return ptr;
  };

  PA.particleBudget = function (w, h) {
    const area = Math.max(1, (w || 480) * (h || 480));
    return clamp(Math.round(area / 74), 1700, 5200);
  };

  // Pick a deterministic random subset of a dense point cloud so every screen
  // size gets the right amount of dust.
  PA.sampleCloud = function (state, X, Y, Z, L, seed, opts) {
    opts = opts || {};
    const total = X.length;
    const max = opts.max || PA.particleBudget(state.w, state.h);
    let idx;
    if (total <= max) {
      idx = new Uint32Array(total);
      for (let i = 0; i < total; i++) idx[i] = i;
    } else {
      idx = new Uint32Array(total);
      for (let i = 0; i < total; i++) idx[i] = i;
      const rnd = rng32(seed || 7);
      for (let i = 0; i < max; i++) {
        const j = i + Math.floor(rnd() * (total - i));
        const tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp;
      }
      idx = idx.subarray(0, max);
    }
    const n = idx.length;
    const sx = new Float32Array(n), sy = new Float32Array(n), sz = new Float32Array(n), sl = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const j = idx[i];
      sx[i] = X[j]; sy[i] = Y[j]; sz[i] = Z[j]; sl[i] = L[j];
    }
    return { n, X: sx, Y: sy, Z: sz, L: sl, total };
  };

  PA.createCloud = function (state, count, opts) {
    opts = opts || {};
    const n = Math.max(1, count | 0);
    const TX = new Float32Array(n), TY = new Float32Array(n), TZ = new Float32Array(n);
    const OX = new Float32Array(n), OY = new Float32Array(n);
    const VX = new Float32Array(n), VY = new Float32Array(n);
    const LUM = new Float32Array(n), EN = new Float32Array(n), DELAY = new Float32Array(n);
    const rnd = rng32(opts.seed || 11);
    const STAGGER = opts.stagger === undefined ? 0.26 : opts.stagger;
    for (let i = 0; i < n; i++) DELAY[i] = rnd() * STAGGER;
    const pointer = state.pointer || { on: false, x: 0, y: 0, kickSeq: 0 };
    const root = state.root;
    root.classList.add('is-particle');
    root.dataset.particles = String(n);
    let lastT = null, introAt = null, dirtyScatter = true, needSnap = true;
    let presence = 0, lastKick = 0, arriving = false;
    const K = opts.stiffness === undefined ? 64 : opts.stiffness;
    const D = opts.damping === undefined ? 11 : opts.damping;
    const VMAX = 1700;
    const MAX_DELAY = STAGGER;
    const buckets = [[], [], [], [], []];

    const api = {
      n, tx: TX, ty: TY, tz: TZ, lum: LUM, ox: OX, oy: OY, vx: VX, vy: VY, energy: EN,
      get presence() { return presence; },
      reset() {
        if (PA.reduce) { needSnap = true; return; }
        needSnap = false; dirtyScatter = true; lastT = null; introAt = null;
        presence = 0; lastKick = pointer.kickSeq || 0;
        const w = state.w || 480, h = state.h || 480;
        const cx = w / 2, cy = h * 0.52;
        const R = Math.min(w, h) * (opts.scatter === undefined ? 0.5 : opts.scatter);
        for (let i = 0; i < n; i++) {
          const a = rnd() * TAU;
          const r = (0.16 + 0.84 * Math.sqrt(rnd())) * R;
          OX[i] = cx + Math.cos(a) * r * 1.08 + (rnd() - 0.5) * w * 0.05;
          OY[i] = cy + Math.sin(a) * r * 0.94 + (rnd() - 0.5) * w * 0.05;
          VX[i] = 0; VY[i] = 0; EN[i] = 0;
        }
        arriving = true;
        root.classList.add('is-arriving');
        root.classList.remove('has-arrived');
      },
      invalidate() { needSnap = true; dirtyScatter = true; lastT = null; arriving = false; root.classList.remove('is-arriving'); },
      simulate(t) {
        const w = state.w, h = state.h;
        if (w < 2 || h < 2) return;
        const active = !PA.reduce;
        const on = !!(pointer.on && active);
        let dt = 0;
        if (active && lastT !== null) dt = clamp(t - lastT, 0, 0.05);
        lastT = t;
        if (!active || needSnap) {
          for (let i = 0; i < n; i++) { OX[i] = 0; OY[i] = 0; VX[i] = 0; VY[i] = 0; EN[i] = 1; }
          dirtyScatter = false; needSnap = false; arriving = false; presence = on ? 1 : 0;
          root.classList.remove('is-arriving'); root.classList.add('has-arrived');
          return;
        }
        if (dirtyScatter) {
          for (let i = 0; i < n; i++) { OX[i] -= TX[i]; OY[i] -= TY[i]; VX[i] = 0; VY[i] = 0; EN[i] = 0; }
          dirtyScatter = false; lastKick = pointer.kickSeq || 0;
        }
        if (introAt === null) introAt = t;
        if (dt <= 0) return;
        const age = t - introAt;
        presence += ((on ? 1 : 0) - presence) * (1 - Math.exp(-dt * 10));

        // A click knocks nearby dust outward; the springs pull it home.
        const seq = pointer.kickSeq || 0;
        if (seq !== lastKick) {
          lastKick = seq;
          const kx = pointer.kickX, ky = pointer.kickY;
          const KR = Math.min(w, h) * 0.6, KR2 = KR * KR;
          for (let i = 0; i < n; i++) {
            const rx = TX[i] + OX[i] - kx, ry = TY[i] + OY[i] - ky;
            const d2 = rx * rx + ry * ry;
            if (d2 >= KR2) continue;
            const d = Math.sqrt(d2) || 0.001;
            const f = 1 - d / KR;
            const imp = f * 760;
            VX[i] += (rx / d) * imp;
            VY[i] += (ry / d) * imp - f * 70;
          }
        }

        const R = Math.min(w, h) * 0.3, R2 = R * R;
        const PUSH = Math.min(w, h) * 0.17, SWIRL = 0.24;
        const ppx = pointer.x, ppy = pointer.y;
        const usePush = presence > 0.012;
        for (let i = 0; i < n; i++) {
          if (age < DELAY[i]) { EN[i] = 0; continue; }
          let ox0 = 0, oy0 = 0;
          if (usePush) {
            const rx = TX[i] + OX[i] - ppx, ry = TY[i] + OY[i] - ppy;
            const d2 = rx * rx + ry * ry;
            if (d2 < R2) {
              const d = Math.sqrt(d2) || 0.001;
              const f = 1 - d / R;
              const g = f * f * PUSH * presence;
              ox0 = (rx / d) * g - (ry / d) * g * SWIRL;
              oy0 = (ry / d) * g + (rx / d) * g * SWIRL;
            }
          }
          const nvx = VX[i] + ((ox0 - OX[i]) * K - VX[i] * D) * dt;
          const nvy = VY[i] + ((oy0 - OY[i]) * K - VY[i] * D) * dt;
          const sp2 = nvx * nvx + nvy * nvy;
          let vx = nvx, vy = nvy;
          if (sp2 > VMAX * VMAX) { const s = VMAX / Math.sqrt(sp2); vx *= s; vy *= s; }
          VX[i] = vx; VY[i] = vy;
          OX[i] += vx * dt; OY[i] += vy * dt;
          EN[i] = clamp(1 - Math.sqrt(vx * vx + vy * vy) / 900, 0, 1);
        }
        if (arriving && age > MAX_DELAY + 1.05) {
          arriving = false;
          root.classList.remove('is-arriving');
          root.classList.add('has-arrived');
        }
      },
      draw(ctx, drawOpts) {
        drawOpts = drawOpts || {};
        const w = state.w, h = state.h;
        if (w < 2 || h < 2) return;
        const k = clamp(Math.min(w, h) / 470, 0.8, 1.16) * (drawOpts.size || 1);
        const radii = drawOpts.radii || [0.72, 0.98, 1.28, 1.62, 2.02];
        const alphas = drawOpts.alphas || [0.24, 0.40, 0.58, 0.78, 0.94];
        for (let b = 0; b < 5; b++) buckets[b].length = 0;
        const R = Math.min(w, h) * 0.24, R2 = R * R;
        const useGlow = presence > 0.03;
        const gain = drawOpts.glow === undefined ? 0.36 : drawOpts.glow;
        const ppx = pointer.x, ppy = pointer.y;
        const lmax = drawOpts.lum === undefined ? 1 : drawOpts.lum;
        for (let i = 0; i < n; i++) {
          const x = TX[i] + OX[i], y = TY[i] + OY[i];
          let l = LUM[i] * lmax;
          l *= 0.55 + 0.45 * EN[i];
          if (useGlow) {
            const rx = x - ppx, ry = y - ppy;
            const d2 = rx * rx + ry * ry;
            if (d2 < R2) {
              const f = 1 - Math.sqrt(d2) / R;
              l += f * f * gain * presence;
            }
          }
          let b = (l * 5) | 0;
          if (b > 4) b = 4; else if (b < 0) b = 0;
          buckets[b].push(x, y);
        }
        for (let b = 0; b < 5; b++) {
          const arr = buckets[b];
          if (!arr.length) continue;
          const r = radii[b] * k;
          ctx.beginPath();
          for (let i = 0; i < arr.length; i += 2) {
            ctx.moveTo(arr[i] + r, arr[i + 1]);
            ctx.arc(arr[i], arr[i + 1], r, 0, TAU);
          }
          ctx.fillStyle = 'rgba(15,15,16,' + alphas[b].toFixed(2) + ')';
          ctx.fill();
        }
      }
    };
    return api;
  };

  /* ---------------- ambient dot field ---------------- */
  // Each stop: 4 blobs [cx, cy, rx, ry, strength] in viewport fractions.
  const FIELD = [
    [[0.26, -0.02, 0.19, 0.22, 1.0], [0.84, 0.14, 0.21, 0.28, 0.95], [0.04, 0.84, 0.17, 0.24, 0.95], [0.70, 1.03, 0.24, 0.16, 0.85]],
    [[0.01, 0.18, 0.18, 0.27, 1.0], [0.97, 0.08, 0.16, 0.24, 0.9], [0.91, 0.93, 0.24, 0.2, 1.0], [0.36, -0.03, 0.2, 0.13, 0.85]],
    [[0.03, 0.12, 0.17, 0.28, 1.0], [0.91, 0.06, 0.2, 0.25, 0.9], [0.8, 0.97, 0.24, 0.19, 0.95], [0.0, 0.9, 0.16, 0.19, 0.85]],
    [[0.06, 0.08, 0.2, 0.25, 1.0], [0.94, 0.42, 0.19, 0.25, 0.9], [0.22, 0.99, 0.25, 0.17, 0.92], [0.9, 0.0, 0.15, 0.16, 0.82]],
    [[0.91, 0.12, 0.22, 0.28, 1.0], [0.05, 0.3, 0.17, 0.23, 0.9], [0.3, 0.99, 0.27, 0.17, 0.95], [0.99, 0.86, 0.13, 0.21, 0.8]],
    [[0.05, 0.06, 0.21, 0.23, 1.0], [0.85, 0.02, 0.21, 0.2, 0.9], [0.95, 0.72, 0.17, 0.28, 0.9], [0.44, 1.02, 0.22, 0.15, 0.85]],
    [[0.0, 0.4, 0.19, 0.28, 0.95], [0.93, 0.12, 0.23, 0.25, 1.0], [0.74, 0.98, 0.27, 0.2, 0.9], [0.27, -0.03, 0.18, 0.15, 0.85]],
    [[0.09, 0.05, 0.23, 0.21, 1.0], [0.95, 0.32, 0.19, 0.26, 0.9], [0.24, 0.99, 0.25, 0.19, 0.9], [0.9, 0.98, 0.17, 0.17, 0.85]],
    [[0.3, 0.02, 0.22, 0.2, 1.0], [0.9, 0.24, 0.22, 0.27, 0.92], [0.08, 0.88, 0.2, 0.22, 0.92], [0.68, 0.99, 0.24, 0.18, 0.85]]
  ];

  PA.createField = function (canvas) {
    const ctx = canvas.getContext('2d');
    const reduce = PA.reduce;
    let w = 0, h = 0, dpr = 1, stop = 0, t = 0, last = 0, lastDraw = -1e9, raf = 0;
    let cur = FIELD[0].map((b) => b.slice());

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const sp = w < 700 ? 12 : 14;
      const cols = Math.ceil(w / sp), rows = Math.ceil(h / sp);
      const cx = w / 2, cy = h / 2;
      const small = [], big = [];
      for (let iy = 0; iy < rows; iy++) {
        const y = iy * sp + sp / 2;
        for (let ix = 0; ix < cols; ix++) {
          const x = ix * sp + sp / 2;
          let f = 0;
          for (let k = 0; k < 4; k++) {
            const b = cur[k];
            const wx = x / w - b[0] - Math.sin(t * 0.07 + k * 1.7 + stop) * 0.016;
            const wy = y / h - b[1] - Math.cos(t * 0.06 + k * 1.1) * 0.016;
            const dx = wx / b[2], dy = wy / b[3];
            const q = dx * dx + dy * dy;
            if (q < 4.5) f += b[4] * Math.exp(-q * 1.25);
          }
          f += 0.075 * Math.sin(x * 0.011 + t * 0.22 + stop * 1.3) * Math.sin(y * 0.015 - t * 0.17);
          const hash = Math.abs(Math.sin(ix * 127.1 + iy * 311.7 + stop * 17.3) * 43758.5453) % 1;
          if (f > 0.5 + (hash - 0.5) * 0.2) {
            if (f > 0.8) big.push(x, y); else small.push(x, y);
          }
        }
      }
      function batch(arr, radius, style) {
        if (!arr.length) return;
        ctx.beginPath();
        for (let i = 0; i < arr.length; i += 2) {
          ctx.moveTo(arr[i] + radius, arr[i + 1]);
          ctx.arc(arr[i], arr[i + 1], radius, 0, TAU);
        }
        ctx.fillStyle = style;
        ctx.fill();
      }
      batch(small, 1.1, 'rgba(18,18,18,0.34)');
      batch(big, 1.45, 'rgba(18,18,18,0.42)');
    }

    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - lastDraw < 1000 / 24) return;
      const dt = Math.min((now - last) / 1000, 0.12);
      last = now; lastDraw = now; t += dt;
      const k = reduce ? 1 : 1 - Math.exp(-dt * 3.2);
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 5; j++) cur[i][j] = lerp(cur[i][j], FIELD[stop][i][j], k);
      }
      draw();
    }

    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }
    window.addEventListener('resize', resize);
    resize();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

    if (!reduce) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }

    return {
      setStop(i) {
        stop = clamp(i, 0, FIELD.length - 1);
        if (reduce) { cur = FIELD[stop].map((b) => b.slice()); draw(); }
      },
      stop() { cancelAnimationFrame(raf); }
    };
  };
})();

/* =========================================================
   Art objects A — monogram "A", dot-matrix globe, leaf + wind
   ========================================================= */
(function () {
  'use strict';
  const PA = window.PortfolioArt;
  const { TAU, clamp, lerp, inPoly, setPin } = PA.util;
  const rng32 = PA.rng32;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  PA.mulberry32 = mulberry32;
  function fillDots(ctx, arr, radius, style) {
    if (!arr.length) return;
    ctx.beginPath();
    for (let i = 0; i < arr.length; i += 2) {
      ctx.moveTo(arr[i] + radius, arr[i + 1]);
      ctx.arc(arr[i], arr[i + 1], radius, 0, TAU);
    }
    ctx.fillStyle = style;
    ctx.fill();
  }

  /* =====================================================
     1 · Monogram A — extruded ASCII letter
     ===================================================== */
  PA.register('monogram', function (state) {
    const outer = [[-0.55, 0.62], [-0.16, -0.66], [0.16, -0.66], [0.55, 0.62], [0.34, 0.62], [0.25, 0.36], [-0.25, 0.36], [-0.34, 0.62]];
    const hole = [[-0.21, 0.25], [-0.035, -0.14], [0.035, -0.14], [0.21, 0.25]];
    const inside = (x, y) => inPoly(x, y, outer) && !inPoly(x, y, hole);
    const phase = state.root.dataset.variant === 'contact' ? 2.1 : 0;
    const pts = [];
    const T = 0.085, step = 0.0125, eps = step * 1.02;
    function add(x, y, z, lum) { pts.push(x, y, z, lum); }
    for (let y = -0.70; y <= 0.66; y += step) {
      for (let x = -0.60; x <= 0.60; x += step) {
        if (!inside(x, y)) continue;
        // front & back faces
        add(x, y, T, clamp(0.84 + 0.16 * (0.5 - x * 0.55), 0, 1));
        add(x, y, -T, 0.36);
        // boundary walls
        const L = !inside(x - eps, y), R = !inside(x + eps, y), U = !inside(x, y + eps), D = !inside(x, y - eps);
        if (L || R || U || D) {
          let wl = 0.38 + (L ? 0.34 : 0) + (R ? 0.06 : 0) + (U ? 0.2 : 0) + (D ? 0.04 : 0);
          wl = clamp(wl, 0.25, 0.95);
          for (let k = -2; k <= 2; k++) add(x, y, (k / 2) * T, clamp(wl * (0.82 + 0.12 * (k + 2) / 2), 0, 1));
        }
      }
    }
    const X = new Float32Array(pts.length / 4), Y = new Float32Array(pts.length / 4),
      Z = new Float32Array(pts.length / 4), L = new Float32Array(pts.length / 4);
    for (let i = 0, j = 0; i < pts.length; i += 4, j++) { X[j] = pts[i]; Y[j] = pts[i + 1]; Z[j] = pts[i + 2]; L[j] = pts[i + 3]; }
    // ParticleAgent: the monogram is a cloud that assembles from dust, looks
    // toward the pointer and lets clicks ripple through the letter.
    const S = PA.sampleCloud(state, X, Y, Z, L, 101);
    const n = S.n, WX = S.X, WY = S.Y, WZ = S.Z, WL = S.L;
    const cloud = PA.createCloud(state, n, { seed: 211, scatter: 0.56, stiffness: 66, damping: 11.5 });
    state.cloud = cloud;

    return {
      resize() { cloud.invalidate(); },
      start() { cloud.reset(); },
      frame(t) {
        const { ctx, w, h } = state, ptr = state.pointer;
        const gt = t + phase;
        const look = cloud.presence;
        const lx = clamp(ptr.x / w - 0.5, -0.65, 0.65), ly = clamp(ptr.y / h - 0.5, -0.65, 0.65);
        const yaw = 0.30 * Math.sin(gt * 0.4) + 0.035 * Math.sin(gt * 0.93) + 0.05 + lx * 1.05 * look;
        // Geometry is y-down (the same space the old ASCII grid used), so
        // screen y adds and the pointer-follow pitch term is negated.
        const pitch = 0.03 * Math.sin(gt * 0.3 + 0.6) + 0.015 - ly * 0.68 * look;
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const scale = Math.min(w / 1.26, h / 1.36);
        const cx = w / 2, c0 = h / 2 + h * 0.005;
        for (let i = 0; i < n; i++) {
          const x = WX[i], y = WY[i], z = WZ[i];
          const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
          const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
          cloud.tx[i] = cx + x1 * scale;
          cloud.ty[i] = c0 + y2 * scale;
          const d = clamp(z2 / 0.5 + 0.5, 0, 1);
          const glint = 0.5 + 0.5 * Math.sin(gt * 1.75 + x * 5.2 - y * 3.1 + z2 * 7.0);
          cloud.lum[i] = clamp(WL[i] * (0.68 + 0.32 * d) * (0.86 + 0.14 * glint), 0, 1);
        }
        cloud.simulate(t);
        cloud.draw(ctx, { size: 1.02 });
      }
    };
  });

  /* =====================================================
     2 · Dot-matrix globe
     ===================================================== */
  const globeData = (function () {
    const rnd = mulberry32(20240914);
    const land = [], grid = [];
    function vec(lat, lon) {
      const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
      return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
    }
    for (let r = 0; r < 90; r++) {
      for (let c = 0; c < 180; c++) {
        const lat = 90 - (r + 0.5) * 2, lon = -180 + (c + 0.5) * 2;
        if (lat < -58 || lat > 84) continue;
        if (!PA.isLand(lat, lon)) continue;
        if (rnd() < 0.14) continue;
        const v = vec(lat + (rnd() - 0.5) * 1.1, lon + (rnd() - 0.5) * 1.1);
        land.push(v[0], v[1], v[2]);
      }
    }
    for (let lat = -60; lat <= 60; lat += 20) {
      for (let lon = -180; lon < 180; lon += 4.5) {
        const v = vec(lat, lon); grid.push(v[0], v[1], v[2]);
      }
    }
    for (let lon = -180; lon < 180; lon += 20) {
      for (let lat = -76; lat <= 76; lat += 4.5) {
        const v = vec(lat, lon); grid.push(v[0], v[1], v[2]);
      }
    }
    const mark = vec(22.57, 88.36);
    return {
      land: new Float32Array(land),
      grid: new Float32Array(grid),
      mark: new Float32Array(mark)
    };
  })();

  PA.register('globe', function (state) {
    const YAW0 = -1.6, TILT0 = -0.15, SPIN = 0.17;
    const TILT_MIN = -1.05, TILT_MAX = 0.95;
    let yaw = YAW0, tilt = TILT0;
    let velYaw = PA.reduce ? 0 : SPIN, velTilt = 0;
    let lastT = null;
    let drag = null;
    const root = state.root, canvas = state.canvas;

    function radius() { return Math.max(Math.min(state.w, state.h) * 0.43, 1); }

    function onDown(e) {
      if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      velYaw = 0; velTilt = 0;
      root.classList.add('is-dragging');
    }

    function onMove(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const now = performance.now();
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!dx && !dy) return;
      const R = radius();
      const dyaw = dx / Math.max(R * 1.05, 100);
      const dtilt = dy / Math.max(R * 3.4, 320);
      yaw += dyaw;
      tilt = clamp(tilt + dtilt, TILT_MIN, TILT_MAX);
      const dt = clamp((now - drag.t) / 1000, 0.008, 0.2);
      if (!PA.reduce) {
        velYaw = lerp(velYaw, dyaw / dt, 0.6);
        velTilt = lerp(velTilt, dtilt / dt, 0.6);
      }
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
      if (!drag.moved) {
        drag.moved = true;
        root.classList.add('has-spun');
      }
      if (PA.reduce) state.redraw();
    }

    function onUp(e) {
      if (!drag || (e && e.pointerId !== undefined && drag.id !== e.pointerId)) return;
      const id = drag.id;
      const idle = performance.now() - drag.t > 150;
      drag = null;
      root.classList.remove('is-dragging');
      try { if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id); } catch (err) { /* ignore */ }
      if (PA.reduce) { velYaw = 0; velTilt = 0; state.redraw(); return; }
      if (idle) { velYaw = 0; velTilt = 0; }
      else {
        velYaw = clamp(velYaw, -8, 8);
        velTilt = clamp(velTilt, -2.6, 2.6);
      }
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('lostpointercapture', onUp);

    function project(v, i, cyw, syw, ct, st, R, ox, oy, out) {
      const x = v[i], y = v[i + 1], z = v[i + 2];
      const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
      const x2 = x1 * ct - y * st, y2 = x1 * st + y * ct;
      out.push(ox + x2 * R, oy - y2 * R, z1);
    }

    return {
      resize() {},
      frame(t) {
        const { ctx, w, h } = state;
        const dt = PA.reduce || lastT === null ? 0 : clamp(t - lastT, 0, 0.08);
        lastT = t;
        if (!drag && dt > 0) {
          yaw += velYaw * dt;
          tilt = clamp(tilt + velTilt * dt, TILT_MIN, TILT_MAX);
          velYaw = lerp(velYaw, SPIN, 1 - Math.exp(-dt * 1.15));
          velTilt = lerp(velTilt, 0, 1 - Math.exp(-dt * 2.4));
          tilt = lerp(tilt, TILT0, (1 - Math.exp(-dt * 0.5)) * 0.55);
        }
        const R = Math.min(w, h) * 0.43, cx = w / 2, c0 = h / 2 + h * 0.005;
        const cy = Math.cos(yaw), sy = Math.sin(yaw);
        const ct = Math.cos(tilt), st = Math.sin(tilt);
        const bLand = [], fLand = [], bGrid = [], fGrid = [];
        const tmp = [];
        for (let i = 0; i < globeData.land.length; i += 3) {
          tmp.length = 0; project(globeData.land, i, cy, sy, ct, st, R, cx, c0, tmp);
          if (tmp[2] > 0.02) fLand.push(tmp[0], tmp[1]);
          else if (tmp[2] > -0.45) bLand.push(tmp[0], tmp[1]);
        }
        for (let i = 0; i < globeData.grid.length; i += 3) {
          tmp.length = 0; project(globeData.grid, i, cy, sy, ct, st, R, cx, c0, tmp);
          if (tmp[2] > 0.02) fGrid.push(tmp[0], tmp[1]);
          else if (tmp[2] > -0.45) bGrid.push(tmp[0], tmp[1]);
        }
        const rd = clamp(R * 0.0074, 0.85, 1.6);
        fillDots(ctx, bGrid, rd * 0.6, 'rgba(18,18,18,0.13)');
        fillDots(ctx, bLand, rd * 0.8, 'rgba(18,18,18,0.2)');
        fillDots(ctx, fGrid, rd * 0.64, 'rgba(18,18,18,0.3)');
        fillDots(ctx, fLand, rd, 'rgba(18,18,18,0.86)');

        // Kolkata marker with expanding pulse rings
        tmp.length = 0; project(globeData.mark, 0, cy, sy, ct, st, R, cx, c0, tmp);
        const mx = tmp[0], my = tmp[1], mz = tmp[2];
        const show = mz > 0.14;
        setPin(state.pins.kolkata, mx, my, show);
        if (show) {
          const dot = clamp(R * 0.015, 2.9, 3.8);
          ctx.save();
          if (!PA.reduce) {
            for (let k = 0; k < 2; k++) {
              const u = (t * 0.55 + k * 0.5) % 1;
              const rr = dot + 3 + u * clamp(R * 0.13, 18, 30);
              ctx.globalAlpha = (1 - u) * (1 - u) * 0.55;
              ctx.strokeStyle = '#121212';
              ctx.lineWidth = 1.1;
              ctx.beginPath(); ctx.arc(mx, my, rr, 0, TAU); ctx.stroke();
            }
          } else {
            ctx.globalAlpha = 0.3;
            ctx.strokeStyle = '#121212';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(mx, my, dot + 4.5, 0, TAU); ctx.stroke();
          }
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(mx, my, dot + 1.7, 0, TAU); ctx.fill();
          ctx.fillStyle = '#111';
          ctx.beginPath(); ctx.arc(mx, my, dot, 0, TAU); ctx.fill();
          ctx.restore();
        }
      }
    };
  });

  /* =====================================================
     3 · Leaf + wind (Vayu)
     ===================================================== */
  PA.register('leaf', function (state) {
    const ANG = 0.72, ca = Math.cos(ANG), sa = Math.sin(ANG);
    const U0 = -0.80, U1 = 0.80;
    function halfW(u) {
      const s = clamp((u - U0) / (U1 - U0), 0, 1);
      return 0.43 * Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.86) * (1 - 0.16 * u);
    }
    const arr = []; // x, y, z, lum
    function pushPoint(u, v, vein) {
      const xr = u * ca - v * sa, yr = u * sa + v * ca;
      const hw = Math.max(halfW(u), 0.05);
      const vn = clamp(v / hw, -1, 1);
      const z = 0.105 * (1 - vn * vn) + 0.03 * Math.sin(u * 3.4);
      let lum = 0.80 - 0.34 * Math.pow(Math.abs(vn), 1.25) + 0.11 * Math.sin(u * 5.2 + 0.7) - 0.07 * vn;
      if (vein) lum = 0.94 + 0.05 * Math.sin(u * 13 + v * 18);
      arr.push(xr, yr, z, clamp(lum, 0.12, 1));
    }
    // An over-dense point cloud; the particle sampler thins it to the screen
    // budget. On a desktop the whole grid survives, so the leaf stays crisp.
    const du = 0.016;
    for (let u = U0; u <= U1 + 1e-6; u += du) {
      const hw = halfW(u);
      if (hw < 0.012) continue;
      const nv = Math.max(2, Math.round((2 * hw) / 0.0115));
      for (let j = 0; j <= nv; j++) {
        const v = -hw + (2 * hw * j) / nv;
        pushPoint(u, v);
      }
    }
    // midrib
    for (let u = U0 - 0.02; u <= U1 - 0.03; u += 0.014) pushPoint(u, 0, 1);
    // stem
    for (let u = -0.99; u <= U0 + 0.02; u += 0.014) { pushPoint(u, 0.008, 1); pushPoint(u, -0.008, 1); }
    // lateral veins
    [-0.5, -0.26, 0.02, 0.29, 0.54].forEach((uk) => {
      [-1, 1].forEach((side) => {
        const hw = halfW(uk);
        for (let q = 0.08; q <= 1; q += 0.085) {
          pushPoint(uk + 0.21 * q, side * hw * 0.92 * q, 1);
        }
      });
    });
    const rawN = arr.length / 4;
    const X0 = new Float32Array(rawN), Y0 = new Float32Array(rawN), Z0 = new Float32Array(rawN), L0 = new Float32Array(rawN);
    for (let i = 0, j = 0; i < arr.length; i += 4, j++) { X0[j] = arr[i]; Y0[j] = arr[i + 1]; Z0[j] = arr[i + 2]; L0[j] = arr[i + 3]; }
    const S = PA.sampleCloud(state, X0, Y0, Z0, L0, 307, { max: Math.round(PA.particleBudget(state.w, state.h) * 1.32) });
    const n = S.n, WX = S.X, WY = S.Y, WZ = S.Z, WL = S.L;
    const jr = rng32(99);
    for (let i = 0; i < n; i++) { WX[i] += (jr() - 0.5) * 0.011; WY[i] += (jr() - 0.5) * 0.011; }
    const phases = new Float32Array(n), pr = rng32(3115);
    for (let i = 0; i < n; i++) phases[i] = pr() * TAU;
    const cloud = PA.createCloud(state, n, { seed: 313, scatter: 0.58, stiffness: 60, damping: 10.5 });
    state.cloud = cloud;

    // wind streaks
    const rnd = mulberry32(771);
    function makeWind(count, front) {
      const out = [];
      for (let i = 0; i < count; i++) {
        const band = (i + 0.5) / count;
        out.push({
          y: (band - 0.5) * 1.42 + (rnd() - 0.5) * 0.08,
          amp: (0.025 + rnd() * 0.055) * (front ? 0.8 : 1),
          freq: 0.55 + rnd() * 0.8,
          phase: rnd() * TAU,
          speed: 12 + rnd() * 16,
          wave: 0.5 + rnd() * 0.5,
          alpha: front ? 0.26 + rnd() * 0.11 : 0.16 + rnd() * 0.15,
          width: front ? 1.15 : 0.95 + rnd() * 0.35,
          off: rnd() * 30,
          dir: rnd() > 0.84 ? -1 : 1
        });
      }
      return out;
    }
    const backWind = makeWind(10, false);
    const frontWind = makeWind(3, true);
    // loose dust riding the same wind
    const motes = [];
    for (let i = 0; i < 52; i++) {
      motes.push({
        lane: (rnd() - 0.5) * 1.34,
        off: rnd(),
        speed: 0.055 + rnd() * 0.085,
        amp: (0.012 + rnd() * 0.032) * (rnd() > 0.5 ? 1 : -1),
        freq: 0.7 + rnd() * 1.6,
        phase: rnd() * TAU,
        r: 0.55 + rnd() * 0.7,
        a: 0.22 + rnd() * 0.42,
        front: i % 3 === 0
      });
    }
    const backMotes = motes.filter((m) => !m.front), frontMotes = motes.filter((m) => m.front);

    function drawWind(lines, t) {
      const { ctx, w, h } = state;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let k = 0; k < lines.length; k++) {
        const l = lines[k];
        ctx.strokeStyle = 'rgba(18,18,18,' + l.alpha.toFixed(3) + ')';
        ctx.lineWidth = l.width;
        ctx.setLineDash([1.3, 7.4]);
        ctx.lineDashOffset = -l.off - t * l.speed * l.dir;
        ctx.beginPath();
        for (let s = 0; s <= 1.0001; s += 0.035) {
          const nx = (s - 0.5) * 1.16;
          const ny = l.y + l.amp * Math.sin(s * TAU * l.freq + l.phase + t * l.wave * 0.7) + 0.035 * Math.sin(t * 0.35 + l.phase);
          const px = w / 2 + nx * w, py = h / 2 + ny * h * 0.86;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    function drawMotes(list, t) {
      const { ctx, w, h } = state;
      const k = clamp(Math.min(w, h) / 470, 0.8, 1.12);
      ctx.save();
      ctx.fillStyle = '#111';
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        const s = (m.off + t * m.speed) % 1;
        const x = w / 2 + (s - 0.5) * 1.12 * w;
        const y = h / 2 + (m.lane + m.amp * Math.sin(s * TAU * m.freq + m.phase + t * 0.5)) * h * 0.86;
        const a = m.a * Math.pow(Math.sin(Math.PI * s), 0.7);
        if (a < 0.02) continue;
        ctx.globalAlpha = a;
        ctx.beginPath(); ctx.arc(x, y, m.r * k, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    return {
      resize() { cloud.invalidate(); },
      start() { cloud.reset(); },
      frame(t) {
        const { ctx, w, h } = state, ptr = state.pointer;
        drawWind(backWind, t);
        drawMotes(backMotes, t);
        const look = cloud.presence;
        const lx = clamp(ptr.x / w - 0.5, -0.62, 0.62), ly = clamp(ptr.y / h - 0.5, -0.62, 0.62);
        const yaw = 0.27 * Math.sin(t * 0.46) + 0.08 * Math.sin(t * 0.27 + 0.6) + lx * 0.9 * look;
        const pitch = 0.075 * Math.sin(t * 0.35 + 0.4) + ly * 0.55 * look;
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const scale = Math.min(w / 1.82, h / 1.72);
        const cx = w / 2, c0 = h / 2 + h * 0.01;
        for (let i = 0; i < n; i++) {
          const x = WX[i], y = WY[i];
          const z = WZ[i] + 0.05 * Math.sin(x * 4.2 - t * 1.6 + phases[i]) + 0.014 * Math.sin(y * 8 + t * 2.2 + phases[i]);
          const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
          const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
          cloud.tx[i] = cx + x1 * scale;
          cloud.ty[i] = c0 - y2 * scale;
          const d = clamp((z2 + 0.6) / 1.2, 0, 1);
          const glint = 0.5 + 0.5 * Math.sin(t * 1.9 + x * 5.8 + y * 4.4 - z * 6.0);
          cloud.lum[i] = clamp(WL[i] * (0.68 + 0.32 * d) * (0.86 + 0.14 * glint), 0, 1);
        }
        cloud.simulate(t);
        cloud.draw(ctx, { size: 1.08 });
        drawWind(frontWind, t);
        drawMotes(frontMotes, t);
      }
    };
  });
})();

/* =========================================================
   Art objects B — ledger discs, book stack, taco, gear, helix
   ========================================================= */
(function () {
  'use strict';
  const PA = window.PortfolioArt;
  const { TAU, clamp, lerp } = PA.util;
  const rng32 = PA.rng32, mulberry32 = PA.mulberry32;

  /* =====================================================
     4 · Ledger discs (Finance Backend)
     ===================================================== */
  PA.register('ledger', function (state) {
    const tiers = [{ y: -0.55, r: 0.62 }, { y: 0, r: 0.82 }, { y: 0.55, r: 1.0 }];
    const hh = 0.075;
    const arr = []; // x, y, z, lum
    tiers.forEach((tier, q) => {
      const r = tier.r, y = tier.y;
      const step = 0.027;
      for (let x = -r; x <= r; x += step) {
        for (let z = -r; z <= r; z += step) {
          const rr = Math.sqrt(x * x + z * z);
          if (rr > r) continue;
          let lum = 0.9 - 0.16 * (rr / r) + 0.05 * Math.sin(rr * 22 + q);
          arr.push(x, y + hh, z, clamp(lum, 0.25, 1));
        }
      }
      const steps = 96;
      for (let i = 0; i < steps; i++) {
        const th = (i / steps) * TAU, x = Math.cos(th) * r, z = Math.sin(th) * r;
        const base = 0.36 + 0.32 * Math.max(0, Math.sin(th + 2.3));
        for (let k = 0; k < 4; k++) {
          const yy = y - hh + (2 * hh * k) / 3;
          const lum = k === 3 ? 0.82 : base * (0.82 + 0.18 * k / 3);
          arr.push(x, yy, z, clamp(lum, 0.2, 1));
        }
      }
    });
    const rawN = arr.length / 4;
    const X0 = new Float32Array(rawN), Y0 = new Float32Array(rawN), Z0 = new Float32Array(rawN), L0 = new Float32Array(rawN);
    for (let i = 0, j = 0; i < arr.length; i += 4, j++) { X0[j] = arr[i]; Y0[j] = arr[i + 1]; Z0[j] = arr[i + 2]; L0[j] = arr[i + 3]; }
    const S = PA.sampleCloud(state, X0, Y0, Z0, L0, 404);
    const n = S.n, WX = S.X, WY = S.Y, WZ = S.Z, WL = S.L;
    const cloud = PA.createCloud(state, n, { seed: 409, scatter: 0.58, stiffness: 64, damping: 11 });
    state.cloud = cloud;

    function drawOrbits(ctx, w, h, t, pitch, scale, cy0, cx) {
      ctx.save();
      ctx.lineWidth = 1;
      ctx.setLineDash([1.6, 6.4]);
      tiers.forEach((tier, q) => {
        const R = tier.r * 1.15 + 0.07;
        const rx = R * scale, ry = R * Math.sin(pitch) * scale;
        const ec = cy0 - tier.y * Math.cos(pitch) * scale;
        ctx.strokeStyle = 'rgba(18,18,18,0.26)';
        ctx.lineDashOffset = -t * 15 - q * 4;
        ctx.beginPath(); ctx.ellipse(cx, ec, rx, ry, 0, 0, TAU); ctx.stroke();
        // two travelling beads on each ring
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(18,18,18,0.8)';
        for (let s = 0; s < 2; s++) {
          const phi = t * 0.55 + q * 1.25 + s * Math.PI;
          const bx = cx + Math.cos(phi) * rx;
          const by = ec + Math.sin(phi) * ry;
          ctx.beginPath(); ctx.arc(bx, by, 1.9, 0, TAU); ctx.fill();
        }
        ctx.setLineDash([1.6, 6.4]);
      });
      ctx.restore();
    }

    return {
      resize() { cloud.invalidate(); },
      start() { cloud.reset(); },
      frame(t) {
        const { ctx, w, h } = state, ptr = state.pointer;
        const look = cloud.presence;
        const lx = clamp(ptr.x / w - 0.5, -0.6, 0.6), ly = clamp(ptr.y / h - 0.5, -0.6, 0.6);
        const yaw = 0.24 * Math.sin(t * 0.45) + lx * 0.85 * look;
        const pitch = clamp(0.5 + 0.03 * Math.sin(t * 0.5) + ly * 0.5 * look, 0.14, 1.02);
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const scale = Math.min(w / 2.32, h / 2.26);
        const cx = w / 2, c0 = h / 2 + h * 0.005;
        drawOrbits(ctx, w, h, t, pitch, scale, c0, cx);
        for (let i = 0; i < n; i++) {
          const x = WX[i], y = WY[i], z = WZ[i];
          const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
          const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
          cloud.tx[i] = cx + x1 * scale;
          cloud.ty[i] = c0 - y2 * scale;
          cloud.tz[i] = z2;
          const d = clamp((z2 + 1.2) / 2.4, 0, 1);
          const glint = 0.5 + 0.5 * Math.sin(t * 1.8 + x * 3.6 - z * 3.0 + y * 2.4);
          cloud.lum[i] = clamp(WL[i] * (0.64 + 0.36 * d) * (0.87 + 0.13 * glint), 0, 1);
        }
        cloud.simulate(t);
        cloud.draw(ctx, { size: 1.06 });
      }
    };
  });

  /* =====================================================
     5 · Book stack (WringsCity)
     ===================================================== */
  PA.register('books', function (state) {
    const arr = []; // world-space stack coords: x, y, z, lum
    const HB = 0.2, GAP = 0.075;
    const cfg = [
      { w: 1.5, d: 1.04, r: -0.17, x: 0.05, z: 0.04 },
      { w: 1.32, d: 0.88, r: 0.1, x: -0.05, z: -0.04 },
      { w: 1.48, d: 1.02, r: -0.08, x: 0.04, z: 0.02 },
      { w: 1.3, d: 0.9, r: 0.14, x: -0.04, z: -0.03 },
      { w: 1.42, d: 0.98, r: -0.05, x: 0.01, z: 0 }
    ];
    function addBook(book, cy, topCover) {
      const { w: bw, d: bd, r: rotY, x: bx, z: bz } = book;
      const c = Math.cos(rotY), s = Math.sin(rotY), bh = HB;
      const push = (x, y, z, lum) => arr.push(x * c + z * s + bx, y + cy, -x * s + z * c + bz, lum);
      const step = 0.036;
      // top cover
      for (let x = -bw / 2; x <= bw / 2 + 1e-6; x += step) {
        for (let z = -bd / 2; z <= bd / 2 + 1e-6; z += step) {
          let lum = 0.93;
          if (topCover) {
            const px = Math.abs(x) / (bw / 2), pz = Math.abs(z) / (bd / 2);
            if (px < 0.44 && pz < 0.45) {
              lum = Math.sin(z * 36 + x * 10) > 0.12 ? 0.55 : 0.83;
              if (x * x * 1.1 + z * z < 0.022) lum = 0.34; // cover motif
            }
            if (px > 0.88 || pz > 0.9) lum = 0.82; // border
          }
          push(x, bh / 2, z, clamp(lum, 0.2, 1));
        }
      }
      const yRows = [-bh / 2, -bh / 6, bh / 6, bh / 2];
      // front (+z)
      for (let x = -bw / 2; x <= bw / 2 + 1e-6; x += step) {
        for (let k = 0; k < 4; k++) {
          const y = yRows[k];
          let lum = 0.6 + 0.12 * (y / bh + 0.5);
          if (Math.abs(x + bw * 0.4) < bw * 0.06) lum += 0.22; // spine band
          push(x, y, bd / 2, clamp(lum, 0.2, 1));
        }
      }
      // back (-z)
      for (let x = -bw / 2; x <= bw / 2 + 1e-6; x += step) {
        for (let k = 0; k < 4; k++) push(x, yRows[k], -bd / 2, 0.46);
      }
      // left (-x)
      for (let z = -bd / 2; z <= bd / 2 + 1e-6; z += step) {
        for (let k = 0; k < 4; k++) push(-bw / 2, yRows[k], z, clamp(0.74 + 0.14 * (yRows[k] / bh + 0.5), 0.2, 1));
      }
      // right (+x)
      for (let z = -bd / 2; z <= bd / 2 + 1e-6; z += step) {
        for (let k = 0; k < 4; k++) push(bw / 2, yRows[k], z, clamp(0.38 + 0.06 * (yRows[k] / bh + 0.5), 0.2, 1));
      }
    }
    cfg.forEach((book, i) => addBook(book, (i - 2) * (HB + GAP) + 0.02, i === 4));
    // bookmark ribbon on the top book
    (function ribbon() {
      const b = cfg[4], cy = 2 * (HB + GAP) + 0.02, c = Math.cos(b.r), s = Math.sin(b.r);
      const xr = b.w * 0.24;
      for (let i = 0; i <= 44; i++) {
        const q = i / 44;
        let ly, lz;
        if (q < 0.22) {
          const a = q / 0.22;
          ly = HB / 2 + 0.02 * Math.sin(a * Math.PI);
          lz = b.d / 2 - 0.08 + 0.12 * a;
        } else {
          const a = (q - 0.22) / 0.78;
          ly = HB / 2 - a * 0.46;
          lz = b.d / 2 + 0.04 + 0.015 * Math.sin(a * 5);
        }
        for (let k = -1; k <= 1; k++) {
          const lx = xr + k * 0.022;
          arr.push(lx * c + lz * s + b.x, ly + cy, -lx * s + lz * c + b.z, 0.95);
        }
      }
    })();

    const rawN = arr.length / 4;
    const X0 = new Float32Array(rawN), Y0 = new Float32Array(rawN), Z0 = new Float32Array(rawN), L0 = new Float32Array(rawN);
    for (let i = 0, j = 0; i < arr.length; i += 4, j++) { X0[j] = arr[i]; Y0[j] = arr[i + 1]; Z0[j] = arr[i + 2]; L0[j] = arr[i + 3]; }
    const S = PA.sampleCloud(state, X0, Y0, Z0, L0, 505);
    const n = S.n, WX = S.X, WY = S.Y, WZ = S.Z, WL = S.L;
    const cloud = PA.createCloud(state, n, { seed: 509, scatter: 0.58, stiffness: 64, damping: 11 });
    state.cloud = cloud;

    // slow paper dust
    const motes = [], mr = mulberry32(515);
    for (let i = 0; i < 30; i++) {
      motes.push({ x: mr() * 1.12 - 0.56, y: mr(), s: 0.022 + mr() * 0.036, sw: 0.018 + mr() * 0.045, f: 0.6 + mr() * 1.4, p: mr() * TAU, r: 0.5 + mr() * 0.55, a: 0.14 + mr() * 0.26 });
    }

    return {
      resize() { cloud.invalidate(); },
      start() { cloud.reset(); },
      frame(t) {
        const { ctx, w, h } = state, ptr = state.pointer;
        const look = cloud.presence;
        const lx = clamp(ptr.x / w - 0.5, -0.6, 0.6), ly = clamp(ptr.y / h - 0.5, -0.6, 0.6);
        const yaw = 0.38 + 0.16 * Math.sin(t * 0.42) + lx * 0.85 * look;
        const pitch = clamp(0.25 + 0.02 * Math.sin(t * 0.33 + 0.5) + ly * 0.42 * look, 0.08, 0.82);
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const scale = Math.min(w / 2.2, h / 1.95);
        const cx = w / 2, c0 = h / 2 + h * 0.015;
        for (let i = 0; i < n; i++) {
          const x = WX[i], y = WY[i] - 0.02, z = WZ[i];
          const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
          const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
          cloud.tx[i] = cx + x1 * scale;
          cloud.ty[i] = c0 - y2 * scale;
          cloud.tz[i] = z2;
          const d = clamp((z2 + 1.1) / 2.2, 0, 1);
          const glint = 0.5 + 0.5 * Math.sin(t * 1.7 + x * 3.8 - z * 3.4 + y * 4.2);
          cloud.lum[i] = clamp(WL[i] * (0.64 + 0.36 * d) * (0.88 + 0.12 * glint), 0, 1);
        }
        cloud.simulate(t);
        cloud.draw(ctx, { size: 1.04 });
        const k = clamp(Math.min(w, h) / 470, 0.8, 1.1);
        ctx.save();
        ctx.fillStyle = '#121212';
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          const s = (m.y + t * m.s) % 1;
          const x = cx + (m.x + m.sw * Math.sin(s * TAU * m.f + m.p + t * 0.35)) * w;
          const y = c0 + h * 0.46 - s * h * 0.94;
          const a = m.a * Math.pow(Math.sin(Math.PI * s), 0.8);
          if (a < 0.015) continue;
          ctx.globalAlpha = a;
          ctx.beginPath(); ctx.arc(x, y, m.r * k, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
    };
  });

  /* =====================================================
     6 · Taco (Tortilla Cloud)
     ===================================================== */
  PA.register('taco', function (state) {
    const arr = []; // world-space coords: x, y, z, lum
    const R = 0.6, HL = 0.72, PHI = 2.0;
    // folded tortilla shell — half cylinder, open at the top
    for (let x = -HL; x <= HL + 1e-6; x += 0.02) {
      const ex = x / HL;
      for (let phi = -PHI; phi <= PHI + 1e-6; phi += 0.028) {
        const wob = 0.022 * Math.sin(x * 11.5 + phi * 2.2) + 0.01 * Math.sin(x * 24 - phi * 5.1);
        const r = R + wob + 0.05 * ex * ex * Math.abs(Math.sin(phi * 2.2));
        const y = -r * Math.cos(phi) + 0.02;
        const z = r * Math.sin(phi);
        let lum = 0.34 + 0.18 * (0.5 + 0.5 * Math.sin(phi + 0.5));
        const blister = Math.sin(x * 13.5 + 1.9 * Math.sin(phi * 3.3)) * Math.sin(phi * 6.3 - x * 5.4 + 0.7);
        if (blister > 0.42) lum -= 0.12;
        else if (blister < -0.5) lum += 0.1;
        if (Math.abs(ex) > 0.86) lum = 0.78 + 0.1 * Math.sin(phi * 5 + ex); // crisp toasted ends
        const lipT = (Math.abs(phi) - (PHI - 0.16)) / 0.16;
        if (lipT > 0) lum = Math.max(lum, 0.62 + 0.32 * lipT); // bright open lip
        arr.push(x, y, z, clamp(lum, 0.16, 1));
      }
    }
    // thicker rim at both ends of the fold
    [-1, 1].forEach((side) => {
      for (let phi = -PHI; phi <= PHI + 1e-6; phi += 0.024) {
        for (let k = 0; k < 2; k++) {
          const r = R + 0.02 + k * 0.03;
          const y = -r * Math.cos(phi) + 0.02, z = r * Math.sin(phi);
          arr.push(side * (HL + k * 0.03), y, z, clamp(0.82 - k * 0.42 + 0.1 * Math.sin(phi * 3 + side), 0.15, 1));
        }
      }
    });
    // filling heap peeking over the rim: lettuce/cheese shreds
    for (let x = -0.62; x <= 0.62 + 1e-6; x += 0.022) {
      for (let z = -0.36; z <= 0.36 + 1e-6; z += 0.022) {
        const zz = z / 0.36, xx = x / 0.62;
        const edge = (1 - zz * zz) * (1 - 0.18 * xx * xx);
        if (edge <= 0.02) continue;
        const shred = Math.sin(x * 21 + z * 8.5) * Math.sin(z * 19 - x * 5.2);
        if (shred < -0.35) continue;
        const heap = 0.19 + 0.26 * Math.pow(edge, 0.55) * (0.86 + 0.1 * Math.sin(x * 8.2 + 0.3) + 0.05 * Math.sin(z * 11 + 1.1));
        const y = heap + 0.022 * Math.sin(x * 17 + z * 9) + 0.012 * shred;
        const lum = 0.56 + 0.36 * shred + 0.16 * Math.sin(x * 6.3 - z * 3.1 + 0.8);
        arr.push(x, y, z, clamp(lum, 0.2, 1));
      }
    }
    // chunky pieces (beans / peppers) poking above the heap
    let seed = 4711;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let k = 0; k < 26; k++) {
      const bx = (rnd() - 0.5) * 1.05, bz = (rnd() - 0.5) * 0.5;
      const by = 0.34 + rnd() * 0.1 + 0.08 * (1 - (bz / 0.36) * (bz / 0.36));
      for (let q = 0; q < 7; q++) {
        const a = rnd() * TAU, rr = rnd() * 0.036;
        arr.push(bx + Math.cos(a) * rr, by + (rnd() - 0.5) * 0.03, bz + Math.sin(a) * rr * 0.8, 0.45 + rnd() * 0.55);
      }
    }

    const rawN = arr.length / 4;
    const X0 = new Float32Array(rawN), Y0 = new Float32Array(rawN), Z0 = new Float32Array(rawN), L0 = new Float32Array(rawN);
    for (let i = 0, j = 0; i < arr.length; i += 4, j++) { X0[j] = arr[i]; Y0[j] = arr[i + 1]; Z0[j] = arr[i + 2]; L0[j] = arr[i + 3]; }
    const S = PA.sampleCloud(state, X0, Y0, Z0, L0, 606);
    const n = S.n, WX = S.X, WY = S.Y, WZ = S.Z, WL = S.L;
    const cloud = PA.createCloud(state, n, { seed: 609, scatter: 0.58, stiffness: 62, damping: 10.8 });
    state.cloud = cloud;

    // steam dust rising from the filling
    const steam = [], sr = mulberry32(611);
    for (let i = 0; i < 34; i++) {
      steam.push({ x: sr() * 0.72 - 0.36, p: sr(), s: 0.055 + sr() * 0.055, amp: 0.02 + sr() * 0.036, f: 0.8 + sr() * 1.3, ph: sr() * TAU, r: 0.55 + sr() * 0.6, a: 0.2 + sr() * 0.3 });
    }

    return {
      resize() { cloud.invalidate(); },
      start() { cloud.reset(); },
      frame(t) {
        const { ctx, w, h } = state, ptr = state.pointer;
        const cx = w / 2, c0 = h / 2 + h * 0.035;
        const scale = Math.min(w / 2.0, h / 1.12);
        const k = clamp(Math.min(w, h) / 470, 0.8, 1.12);

        // aroma dashes drifting up from the filling
        ctx.save();
        ctx.lineWidth = 1.05;
        ctx.setLineDash([1.6, 6.6]);
        ctx.strokeStyle = 'rgba(18,18,18,0.25)';
        for (let s = 0; s < 3; s++) {
          const dir = s === 1 ? -1 : 1;
          const baseX = cx + (s - 1) * w * 0.13;
          const phase = t * (0.34 + s * 0.05) * dir + s * 1.7;
          ctx.lineDashOffset = -t * (10 + s * 3);
          ctx.beginPath();
          for (let q = 0; q <= 1.0001; q += 0.04) {
            const py = c0 - h * 0.24 - q * h * 0.25 - s * h * 0.02;
            const px = baseX + Math.sin(q * 4.6 + phase) * w * (0.03 + 0.02 * q) * (1 + q * 0.4);
            if (q === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
        // hot dust motes
        ctx.save();
        ctx.fillStyle = '#121212';
        for (let i = 0; i < steam.length; i++) {
          const m = steam[i];
          const s = (m.p + t * m.s) % 1;
          const x = cx + (m.x + m.amp * Math.sin(s * TAU * m.f + m.ph + t * 0.6) * (0.35 + s)) * w * 1.25;
          const y = c0 - h * 0.2 - s * h * 0.42;
          const a = m.a * Math.pow(Math.sin(Math.PI * s), 0.9);
          if (a < 0.015) continue;
          ctx.globalAlpha = a;
          ctx.beginPath(); ctx.arc(x, y, m.r * k * (0.7 + 0.5 * s), 0, TAU); ctx.fill();
        }
        ctx.restore();

        const look = cloud.presence;
        const lx = clamp(ptr.x / w - 0.5, -0.6, 0.6), ly = clamp(ptr.y / h - 0.5, -0.6, 0.6);
        const yaw = 0.42 + 0.16 * Math.sin(t * 0.38) + lx * 0.85 * look;
        const pitch = clamp(0.24 + 0.03 * Math.sin(t * 0.31 + 0.8) + ly * 0.46 * look, 0.06, 0.82);
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        for (let i = 0; i < n; i++) {
          const x = WX[i], y = WY[i], z = WZ[i];
          const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
          const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
          cloud.tx[i] = cx + x1 * scale;
          cloud.ty[i] = c0 - y2 * scale;
          cloud.tz[i] = z2;
          const d = clamp((z2 + 0.75) / 1.5, 0, 1);
          const glint = 0.5 + 0.5 * Math.sin(t * 2.0 + x * 5.2 - z * 4.2 + y * 5.5);
          cloud.lum[i] = clamp(WL[i] * (0.64 + 0.36 * d) * (0.87 + 0.13 * glint), 0, 1);
        }
        cloud.simulate(t);
        cloud.draw(ctx, { size: 1.04 });
      }
    };
  });

  /* =====================================================
     7 · Gear / spark (Toolbox)
     ===================================================== */
  PA.register('gear', function (state) {
    const RR = 0.82, RO = 1.0, HUB = 0.3, RIM = 0.59, BORE = 0.1, TH = 0.13, TEETH = 8, SPOKES = 6, HALF = 0.07;
    function rOuter(th) {
      const c = Math.cos(TEETH * th);
      return RR + (RO - RR) * (c > 0 ? Math.pow(c, 0.55) : 0);
    }
    const arr = [];
    const step = 0.02;
    for (let x = -1.0; x <= 1.0; x += step) {
      for (let y = -1.0; y <= 1.0; y += step) {
        const r = Math.sqrt(x * x + y * y);
        if (r < BORE || r > 1.01) continue;
        const th = Math.atan2(y, x);
        let solid;
        if (r <= HUB) solid = true;
        else if (r >= RIM) solid = r <= rOuter(th);
        else solid = r * Math.abs(Math.sin(th * SPOKES / 2)) < HALF;
        if (!solid) continue;
        const front = 0.64 + 0.25 * Math.cos(th - 0.9) + 0.07 * Math.sin(r * 38 + th * 3);
        const back = 0.34 + 0.09 * Math.sin(r * 30 + th);
        arr.push(x, y, TH, clamp(front, 0.14, 1), x, y, -TH, clamp(back, 0.1, 1));
      }
    }
    // outer tooth contour and inner rims give the cog its depth when tilted
    const steps = 720;
    for (let i = 0; i < steps; i++) {
      const th = (i / steps) * TAU, rr = rOuter(th), x = Math.cos(th) * rr, y = Math.sin(th) * rr;
      const base = 0.36 + 0.22 * Math.max(0, Math.cos(th - 0.9));
      for (let k = -1; k <= 1; k++) arr.push(x, y, k * TH, clamp(base + (k === 1 ? 0.2 : k === 0 ? 0.06 : 0), 0.12, 1));
    }
    [[RIM, 0.31, 0.14], [HUB, 0.3, 0.12], [BORE, 0.27, 0.1]].forEach((ring) => {
      for (let i = 0; i < 360; i++) {
        const th = (i / 360) * TAU, x = Math.cos(th) * ring[0], y = Math.sin(th) * ring[0];
        for (let k = -1; k <= 1; k++) arr.push(x, y, k * TH, clamp(ring[1] + 0.14 * Math.max(0, Math.cos(th - 0.9)) + (k === 1 ? 0.08 : 0), 0.1, 1));
      }
    });
    // chunk arr (quads of face pairs) into flat arrays, then thin to dust
    const rawN = arr.length / 4;
    const X0 = new Float32Array(rawN), Y0 = new Float32Array(rawN), Z0 = new Float32Array(rawN), L0 = new Float32Array(rawN);
    for (let i = 0, j = 0; i < arr.length; i += 4, j++) { X0[j] = arr[i]; Y0[j] = arr[i + 1]; Z0[j] = arr[i + 2]; L0[j] = arr[i + 3]; }
    const S = PA.sampleCloud(state, X0, Y0, Z0, L0, 707);
    const n = S.n, WX = S.X, WY = S.Y, WZ = S.Z, WL = S.L;
    const cloud = PA.createCloud(state, n, { seed: 709, scatter: 0.56, stiffness: 64, damping: 11 });
    state.cloud = cloud;

    return {
      resize() { cloud.invalidate(); },
      start() { cloud.reset(); },
      frame(t) {
        const { ctx, w, h } = state, ptr = state.pointer;
        const cx = w / 2, c0 = h / 2 + h * 0.005;
        // dotted orbit rings behind the gear
        ctx.save();
        ctx.lineWidth = 1;
        ctx.setLineDash([1.7, 6.8]);
        ctx.strokeStyle = 'rgba(18,18,18,0.25)';
        [[0.47, 0.205, -0.36, 0], [0.385, 0.16, 0.52, 5]].forEach((o, i) => {
          ctx.lineDashOffset = -t * (14 + i * 5) - i * 7;
          ctx.beginPath(); ctx.ellipse(cx, c0, w * o[0], h * o[1], o[2], 0, TAU); ctx.stroke();
        });
        ctx.restore();

        const look = cloud.presence;
        const lx = clamp(ptr.x / w - 0.5, -0.6, 0.6), ly = clamp(ptr.y / h - 0.5, -0.6, 0.6);
        const spin = t * 0.42;
        const wob = 0.26 * Math.sin(t * 0.34) + lx * 0.8 * look;
        const tilt = clamp(0.46 + 0.025 * Math.sin(t * 0.4) - ly * 0.5 * look, 0.12, 0.96);
        const cs = Math.cos(spin), ss = Math.sin(spin), cw = Math.cos(wob), sw = Math.sin(wob);
        const ct = Math.cos(tilt), st = Math.sin(tilt);
        const scale = Math.min(w, h) * 0.445;
        for (let i = 0; i < n; i++) {
          const x = WX[i], y = WY[i], z = WZ[i];
          const x1 = x * cs - y * ss, y1 = x * ss + y * cs;
          const x2 = x1 * cw + z * sw, z2 = -x1 * sw + z * cw;
          const y3 = y1 * ct - z2 * st, z3 = y1 * st + z2 * ct;
          cloud.tx[i] = cx + x2 * scale;
          cloud.ty[i] = c0 - y3 * scale;
          cloud.tz[i] = z3;
          const d = clamp((z3 + 0.72) / 1.44, 0, 1);
          const glint = 0.5 + 0.5 * Math.sin(t * 2.1 + x * 4.5 + y * 3.8 - z * 4.4);
          cloud.lum[i] = clamp(WL[i] * (0.64 + 0.36 * d) * (0.87 + 0.13 * glint), 0, 1);
        }
        cloud.simulate(t);
        cloud.draw(ctx, { size: 1.04 });
      }
    };
  });

  /* =====================================================
     8 · Double helix (Journey)
     ===================================================== */
  PA.register('helix', function (state) {
    const TURNS = 1.05, K = TAU * TURNS, N = 360, PH = -2.7;
    const A = new Float32Array((N + 1) * 3), B = new Float32Array((N + 1) * 3);
    for (let i = 0; i <= N; i++) {
      const s = i / N;
      const y = -0.84 + 1.68 * s, r = 0.22 + 0.66 * s, th = PH + K * s;
      A[i * 3] = Math.cos(th) * r; A[i * 3 + 1] = y; A[i * 3 + 2] = Math.sin(th) * r;
      B[i * 3] = -A[i * 3]; B[i * 3 + 1] = y; B[i * 3 + 2] = -A[i * 3 + 2];
    }
    // Turn the two strands into tubes of dust: a dark core and a lighter halo.
    const arr = [], hr = mulberry32(808);
    function addStrand(S) {
      for (let i = 0; i <= N; i++) {
        const x = S[i * 3], y = S[i * 3 + 1], z = S[i * 3 + 2];
        for (let q = 0; q < 4; q++) {
          const core = q < 2;
          const rad = core ? Math.sqrt(hr()) * 0.012 : 0.018 + hr() * 0.026;
          const a = hr() * TAU;
          arr.push(
            x + Math.cos(a) * rad,
            y + (hr() - 0.5) * 0.03,
            z + Math.sin(a) * rad,
            core ? 0.9 + (hr() - 0.5) * 0.1 : 0.56 + (hr() - 0.5) * 0.12
          );
        }
      }
    }
    addStrand(A); addStrand(B);
    // rungs between the strands
    for (let i = 9; i < N; i += 9) {
      for (let q = 1; q <= 12; q++) {
        const f = q / 13;
        arr.push(
          A[i * 3] + (B[i * 3] - A[i * 3]) * f,
          A[i * 3 + 1],
          A[i * 3 + 2] + (B[i * 3 + 2] - A[i * 3 + 2]) * f,
          0.5 + 0.12 * Math.sin(q * 1.7 + i)
        );
      }
    }
    const rawN = arr.length / 4;
    const X0 = new Float32Array(rawN), Y0 = new Float32Array(rawN), Z0 = new Float32Array(rawN), L0 = new Float32Array(rawN);
    for (let i = 0, j = 0; i < arr.length; i += 4, j++) { X0[j] = arr[i]; Y0[j] = arr[i + 1]; Z0[j] = arr[i + 2]; L0[j] = arr[i + 3]; }
    const S = PA.sampleCloud(state, X0, Y0, Z0, L0, 805);
    const n = S.n, WX = S.X, WY = S.Y, WZ = S.Z, WL = S.L;
    const cloud = PA.createCloud(state, n, { seed: 809, scatter: 0.56, stiffness: 62, damping: 10.8 });
    state.cloud = cloud;
    const nodeIdx = [Math.round(0.08 * N), Math.round(0.52 * N), Math.round(0.96 * N)];
    const nodeKeys = ['year-2024', 'year-2025', 'year-2026'];
    // dust orbiting the helix
    const motes = [], mr = mulberry32(811);
    for (let i = 0; i < 36; i++) {
      motes.push({ y: mr() * 1.66 - 0.83, a: mr() * TAU, rad: 0.62 + mr() * 0.5, sp: (mr() > 0.5 ? 1 : -1) * (0.22 + mr() * 0.5), sz: 0.55 + mr() * 0.6, al: 0.16 + mr() * 0.34, ph: mr() * TAU });
    }

    return {
      resize() { cloud.invalidate(); },
      start() { cloud.reset(); },
      frame(t) {
        const { ctx, w, h } = state, ptr = state.pointer;
        const look = cloud.presence;
        const lx = clamp(ptr.x / w - 0.5, -0.6, 0.6), ly = clamp(ptr.y / h - 0.5, -0.6, 0.6);
        const yaw = 0.16 + 0.28 * Math.sin(t * 0.36) + lx * 0.85 * look;
        const pitch = clamp(0.17 + ly * 0.22 * look, 0.03, 0.46);
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const scale = Math.min(w / 2.24, h / 2.18);
        const cx = w / 2, c0 = h / 2 + h * 0.01;
        const k = clamp(Math.min(w, h) / 470, 0.8, 1.14);

        function proj(x, y, z, out) {
          const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
          const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
          out[0] = cx + x1 * scale; out[1] = c0 - y2 * scale; out[2] = z2;
        }
        const P = [0, 0, 0];

        // ground ring
        ctx.save();
        ctx.lineWidth = 1;
        ctx.setLineDash([1.5, 6.5]);
        ctx.lineDashOffset = -t * 12;
        ctx.strokeStyle = 'rgba(18,18,18,0.26)';
        const gr = 0.42;
        ctx.beginPath();
        ctx.ellipse(cx, c0 + (0.84 * cp) * scale, gr * scale, gr * sp * scale, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();

        for (let i = 0; i < n; i++) {
          proj(WX[i], WY[i], WZ[i], P);
          cloud.tx[i] = P[0]; cloud.ty[i] = P[1]; cloud.tz[i] = P[2];
          const d = clamp((P[2] + 0.9) / 1.8, 0, 1);
          const glint = 0.5 + 0.5 * Math.sin(t * 2.0 + WX[i] * 6.0 - WY[i] * 3.5 + WZ[i] * 4.0);
          cloud.lum[i] = clamp(WL[i] * (0.64 + 0.36 * d) * (0.87 + 0.13 * glint), 0, 1);
        }
        cloud.simulate(t);
        cloud.draw(ctx, { size: 1.05 });

        // orbiting dust
        ctx.save();
        ctx.fillStyle = '#121212';
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          const ang = m.a + t * m.sp;
          const my = m.y + 0.07 * Math.sin(t * 0.5 + m.ph);
          proj(Math.cos(ang) * m.rad, my, Math.sin(ang) * m.rad, P);
          const depth = clamp((P[2] + 1.0) / 2.0, 0.25, 1);
          const a = m.al * depth * (0.72 + 0.28 * Math.sin(t * 0.8 + m.ph));
          if (a < 0.02) continue;
          ctx.globalAlpha = a;
          ctx.beginPath(); ctx.arc(P[0], P[1], m.sz * k * 0.85, 0, TAU); ctx.fill();
        }
        ctx.restore();

        // year nodes + pinned labels
        for (let j = 0; j < 3; j++) {
          const i = nodeIdx[j];
          proj(A[i * 3], A[i * 3 + 1], A[i * 3 + 2], P);
          const px = P[0], py = P[1];
          ctx.save();
          ctx.strokeStyle = 'rgba(18,18,18,0.4)';
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(px, py, 7.4 * k + 1.5 * Math.sin(t * 2 + j), 0, TAU); ctx.stroke();
          ctx.fillStyle = '#111';
          ctx.beginPath(); ctx.arc(px, py, 3.6 * k, 0, TAU); ctx.fill();
          ctx.restore();
          const el = state.pins[nodeKeys[j]];
          if (el) {
            const pw = el.offsetWidth || 38, ph = el.offsetHeight || 22;
            el.style.left = clamp(px - pw / 2, 3, w - pw - 3) + 'px';
            el.style.top = clamp(py - ph - 14, 3, h - ph - 3) + 'px';
          }
        }
      }
    };
  });
})();
