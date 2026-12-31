/* =========================================================
   Abir Shaikh — portfolio interactions
   Fixed-pane, scroll-driven stage. No dependencies.
   ========================================================= */
(function () {
  'use strict';

  const doc = document.documentElement;
  const panes = Array.from(document.querySelectorAll('.pane'));
  const total = panes.length;
  const ids = panes.map((p) => p.id);
  const idToIndex = new Map(ids.map((id, i) => [id, i]));
  const labels = {
    cover: 'Cover',
    about: 'About',
    vayu: 'Vayu',
    'tortilla-cloud': 'Tortilla Cloud',
    finance: 'Finance Backend',
    'wrings-city': 'WringsCity',
    toolbox: 'Toolbox',
    journey: 'Journey',
    contact: 'Contact'
  };

  const indexItems = Array.from(document.querySelectorAll('.index__item'));
  const sheetRows = Array.from(document.querySelectorAll('.sheet__row'));
  const helloEls = Array.from(document.querySelectorAll('.hello'));
  const indexNav = document.getElementById('index');
  const sheet = document.getElementById('sheet');
  const veil = document.getElementById('veil');
  const menuBtn = document.getElementById('menu-btn');
  const loader = document.getElementById('loader');
  const live = document.getElementById('live');
  const reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const desktopQuery = window.matchMedia ? window.matchMedia('(min-width: 860px) and (orientation: landscape) and (min-height: 540px)') : { matches: false };
  const NAV_MS = reduceQuery.matches ? 260 : 940;
  const BOOT_AT = performance.now();

  const isReduce = () => reduceQuery.matches;

  /* ---------------------------------------------------------
     Split headings into words / letters for the cascade
     --------------------------------------------------------- */
  function splitText(el) {
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    const frag = document.createDocumentFragment();
    const words = text.split(' ');
    let d = 0;
    words.forEach((word, wi) => {
      const w = document.createElement('span');
      w.className = 'w';
      w.setAttribute('aria-hidden', 'true');
      Array.from(word).forEach((ch) => {
        const l = document.createElement('span');
        l.className = 'l';
        l.textContent = ch;
        l.style.setProperty('--d', String(d++));
        w.appendChild(l);
      });
      frag.appendChild(w);
      if (wi < words.length - 1) frag.appendChild(document.createTextNode(' '));
    });
    el.appendChild(frag);
  }
  document.querySelectorAll('.splitText').forEach(splitText);

  /* ---------------------------------------------------------
     Count-up stats
     --------------------------------------------------------- */
  const countState = new WeakMap();
  const countEls = Array.from(document.querySelectorAll('[data-count]'));
  function stopCount(el) {
    const st = countState.get(el);
    if (!st) return;
    clearTimeout(st.timer);
    cancelAnimationFrame(st.raf);
    countState.delete(el);
  }
  function finalCount(el) {
    const target = parseFloat(el.dataset.count) || 0;
    const suffix = el.dataset.suffix || '';
    el.textContent = String(target) + suffix;
  }
  function queueZero(el, delay) {
    stopCount(el);
    const suffix = el.dataset.suffix || '';
    if (!delay) { el.textContent = '0' + suffix; return; }
    const st = { timer: 0, raf: 0 };
    st.timer = setTimeout(() => {
      el.textContent = '0' + suffix;
      countState.delete(el);
    }, delay);
    countState.set(el, st);
  }
  function animateCount(el) {
    stopCount(el);
    const target = parseFloat(el.dataset.count) || 0;
    const suffix = el.dataset.suffix || '';
    if (isReduce()) { el.textContent = String(target) + suffix; return; }
    const st = { timer: 0, raf: 0 };
    countState.set(el, st);
    el.textContent = '0' + suffix;
    st.timer = setTimeout(() => {
      const t0 = performance.now();
      const dur = target > 10 ? 1000 : 760;
      function step(now) {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased)) + suffix;
        if (p < 1) {
          st.raf = requestAnimationFrame(step);
        } else {
          el.textContent = String(target) + suffix;
          countState.delete(el);
        }
      }
      st.raf = requestAnimationFrame(step);
    }, 520);
    st.raf = 0;
  }

  /* ---------------------------------------------------------
     Stage / pane controller
     --------------------------------------------------------- */
  const art = new Map();
  let field = null;
  if (window.PortfolioArt) {
    const fieldCanvas = document.getElementById('field');
    if (fieldCanvas) field = window.PortfolioArt.createField(fieldCanvas);
    panes.forEach((pane) => {
      const root = pane.querySelector('[data-art]');
      if (root) {
        try { art.set(pane.id, window.PortfolioArt.mount(root)); }
        catch (err) { console.warn('Art failed for', pane.id, err); }
      }
    });
  }

  let current = -1;
  let locked = true;
  let lockTimer = 0;
  let settleTimer = 0;

  function settleLeaving(exceptId) {
    panes.forEach((pane) => {
      if (pane.id !== exceptId && pane.classList.contains('is-leaving')) {
        pane.classList.remove('is-leaving');
        pane.classList.add('is-inert');
      }
    });
  }

  function setCurrentMarkers(idx) {
    const id = ids[idx];
    const all = indexItems.concat(sheetRows);
    all.forEach((btn) => {
      if (btn.dataset.goto === id) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
    });
  }

  function applyPane(idx, opts) {
    opts = opts || {};
    if (idx < 0 || idx >= total) return;
    if (idx === current) return;

    const prev = current;
    const next = panes[idx];
    const old = prev >= 0 ? panes[prev] : null;

    clearTimeout(settleTimer);
    settleLeaving(next.id);

    if (old) {
      old.classList.remove('is-active');
      old.classList.add('is-leaving');
      old.inert = true;
      old.setAttribute('aria-hidden', 'true');
      const oldArt = art.get(old.id);
      if (oldArt) oldArt.stop();
      old.querySelectorAll('[data-count]').forEach((el) => queueZero(el, 420));
      settleTimer = setTimeout(() => {
        if (!old.classList.contains('is-active')) old.classList.remove('is-leaving');
      }, NAV_MS + 60);
    }

    next.classList.remove('is-leaving');
    next.inert = false;
    next.removeAttribute('aria-hidden');
    next.classList.add('is-active');
    current = idx;

    const view = next.dataset.view || 'other';
    doc.dataset.view = view;

    setCurrentMarkers(idx);

    const isContact = next.id === 'contact';
    helloEls.forEach((el) => {
      if (isContact) {
        el.setAttribute('aria-disabled', 'true');
        el.tabIndex = -1;
      } else {
        el.removeAttribute('aria-disabled');
        el.removeAttribute('tabindex');
      }
    });

    const copy = next.querySelector('.copy');
    if (copy) copy.scrollTop = 0;

    if (field) field.setStop(idx);
    const nextArt = art.get(next.id);
    if (nextArt) nextArt.start();

    if (opts.initial) {
      next.querySelectorAll('[data-count]').forEach((el) => {
        if (isReduce()) finalCount(el); else queueZero(el, 0);
      });
    } else {
      next.querySelectorAll('[data-count]').forEach(animateCount);
    }

    if (opts.push !== false) {
      if (opts.push === 'replace') {
        try { history.replaceState({ stop: next.id }, '', '#' + next.id); }
        catch (err) { location.hash = next.id; }
      } else if (opts.push === true) {
        try { history.pushState({ stop: next.id }, '', '#' + next.id); }
        catch (err) { location.hash = next.id; }
      }
    }

    if (live && !opts.initial) {
      live.textContent = (labels[next.id] || next.id) + '. ' + (idx + 1) + ' of ' + total + '.';
    }

    locked = true;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => { locked = false; }, opts.initial ? 5000 : NAV_MS);
  }

  function goTo(idx, opts) {
    opts = opts || {};
    if (idx < 0 || idx >= total || idx === current) return;
    applyPane(idx, opts);
    wheelArmed = false;
    wheelAcc = 0;
  }

  function idFromHash() {
    const raw = (location.hash || '').replace(/^#/, '');
    if (!raw) return null;
    let decoded = raw;
    try { decoded = decodeURIComponent(raw); } catch (err) { /* keep raw */ }
    return idToIndex.has(decoded) ? decoded : null;
  }

  function syncFromLocation() {
    const id = idFromHash();
    const idx = id ? idToIndex.get(id) : 0;
    if (idx !== current) goTo(idx, { push: false });
  }

  window.addEventListener('popstate', syncFromLocation);
  window.addEventListener('hashchange', syncFromLocation);

  /* ---------------------------------------------------------
     Initial pane (before first paint paint of JS state)
     --------------------------------------------------------- */
  panes.forEach((pane) => {
    pane.classList.remove('is-active', 'is-leaving');
    pane.inert = true;
    pane.setAttribute('aria-hidden', 'true');
  });
  countEls.forEach((el) => queueZero(el, 0));
  const startId = idFromHash();
  applyPane(startId ? idToIndex.get(startId) : 0, { initial: true, push: false });
  if (startId) {
    try { history.replaceState({ stop: startId }, '', '#' + startId); } catch (err) { /* noop */ }
  }

  /* ---------------------------------------------------------
     Index, tags, menu, "Say hello" triggers
     --------------------------------------------------------- */
  function sheetOpen() { return sheet.hasAttribute('data-open'); }

  let sheetFocusBefore = null;
  function openSheet() {
    if (sheetOpen() || desktopQuery.matches) return;
    sheetFocusBefore = document.activeElement;
    sheet.removeAttribute('inert');
    sheet.setAttribute('aria-hidden', 'false');
    sheet.setAttribute('data-open', '');
    veil.setAttribute('data-open', '');
    veil.setAttribute('aria-hidden', 'false');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.textContent = 'Close';
    const targetRow = sheet.querySelector('[aria-current="true"]') || sheetRows[0];
    if (targetRow) targetRow.focus({ preventScroll: true });
  }

  function closeSheet(restoreFocus) {
    if (!sheetOpen()) return;
    sheet.removeAttribute('data-open');
    sheet.setAttribute('aria-hidden', 'true');
    sheet.setAttribute('inert', '');
    veil.removeAttribute('data-open');
    veil.setAttribute('aria-hidden', 'true');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.textContent = 'Menu';
    if (restoreFocus) {
      const target = menuBtn.offsetParent !== null ? menuBtn : null;
      if (target) target.focus({ preventScroll: true });
      else if (sheet.contains(document.activeElement)) document.activeElement.blur();
      sheetFocusBefore = null;
    } else if (sheet.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  menuBtn.addEventListener('click', () => {
    if (sheetOpen()) closeSheet(true); else openSheet();
  });
  veil.addEventListener('click', () => closeSheet(true));

  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeSheet(true);
      return;
    }
    if (e.key !== 'Tab' || sheetRows.length === 0) return;
    const first = sheetRows[0];
    const last = sheetRows[sheetRows.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !sheet.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      e.preventDefault();
      first.focus();
    }
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest ? e.target.closest('[data-goto]') : null;
    if (!trigger) return;
    if (trigger.classList.contains('hello') && trigger.getAttribute('aria-disabled') === 'true') {
      e.preventDefault();
      return;
    }
    const id = trigger.dataset.goto;
    if (!idToIndex.has(id)) return;
    e.preventDefault();
    const inSheet = !!trigger.closest('#sheet');
    if (sheetOpen()) closeSheet(inSheet);
    const idx = idToIndex.get(id);
    if (idx !== current) goTo(idx, { push: true });
  });

  /* Close the sheet when the layout becomes desktop or sheet is no longer visible */
  if (desktopQuery.addEventListener) {
    desktopQuery.addEventListener('change', (e) => { if (e.matches) closeSheet(false); });
  } else if (desktopQuery.addListener) {
    desktopQuery.addListener((e) => { if (e.matches) closeSheet(false); });
  }

  /* ---------------------------------------------------------
     Wheel / trackpad navigation
     --------------------------------------------------------- */
  let wheelAcc = 0;
  let wheelLast = 0;
  let wheelDir = 0;
  let wheelArmed = true;

  function copyCanScroll(target, dir) {
    const copy = target && target.closest ? target.closest('.copy') : null;
    if (!copy) return false;
    const max = copy.scrollHeight - copy.clientHeight;
    if (max <= 4) return false;
    if (dir > 0) return copy.scrollTop < max - 1;
    return copy.scrollTop > 1;
  }

  function deltaPixels(e) {
    let dy = e.deltaY || 0;
    if (e.deltaMode === 1) dy *= 16;
    else if (e.deltaMode === 2) dy *= window.innerHeight;
    return dy;
  }

  window.addEventListener('wheel', (e) => {
    if (sheetOpen()) return;
    if (e.ctrlKey) return;
    const dy = deltaPixels(e);
    if (Math.abs(dy) < Math.abs(e.deltaX || 0) * 1.05) return;
    if (!dy) return;
    const dir = dy > 0 ? 1 : -1;
    if (copyCanScroll(e.target, dir)) return;
    e.preventDefault();

    const now = performance.now();
    const gap = now - wheelLast;
    wheelLast = now;
    if (locked) {
      wheelAcc = 0;
      wheelArmed = false;
      return;
    }
    if (gap > 95) {
      wheelArmed = true;
      wheelAcc = 0;
    }
    if (!wheelArmed) return;
    if (dir !== wheelDir) { wheelAcc = 0; wheelDir = dir; }
    wheelAcc += dy;
    if (Math.abs(wheelAcc) >= 34) {
      wheelAcc = 0;
      goTo(current + dir, { push: true });
    }
  }, { passive: false });

  /* ---------------------------------------------------------
     Keyboard navigation
     --------------------------------------------------------- */
  function isTypingTarget(t) {
    if (!t || !t.closest) return false;
    return !!t.closest('input, textarea, select, [contenteditable="true"]');
  }
  function isButtonLike(t) {
    if (!t || !t.closest) return false;
    return !!t.closest('a, button, summary, [role="button"]');
  }

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (sheetOpen()) {
      if (e.key === 'Escape') { e.preventDefault(); closeSheet(true); }
      return;
    }
    if (e.key === 'Escape' || isTypingTarget(e.target)) return;
    const t = e.target;
    let dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
    else if (e.key === ' ' || e.key === 'Spacebar') {
      if (isButtonLike(t)) return;
      dir = e.shiftKey ? -1 : 1;
    } else if (e.key === 'Home' || e.key === 'End') {
      if (locked) { e.preventDefault(); return; }
      if (e.repeat) return;
      e.preventDefault();
      const target = e.key === 'Home' ? 0 : total - 1;
      if (current !== target) goTo(target, { push: true });
      return;
    } else {
      return;
    }
    if (e.repeat) return;
    if (locked) { e.preventDefault(); return; }
    if (copyCanScroll(t, dir)) return;
    e.preventDefault();
    goTo(current + dir, { push: true });
  });

  /* ---------------------------------------------------------
     Touch swipe navigation
     --------------------------------------------------------- */
  function isDraggableArt(target) {
    return !!(target && target.closest && target.closest('.art--globe'));
  }
  let touchStart = null;
  window.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || isDraggableArt(e.target)) { touchStart = null; return; }
    const t = e.touches[0];
    touchStart = { x: t.clientX, y: t.clientY, at: performance.now(), target: e.target };
  }, { passive: true });

  window.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });

  window.addEventListener('touchend', (e) => {
    const s = touchStart;
    touchStart = null;
    if (!s || sheetOpen() || isDraggableArt(s.target)) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dy) < 54 || Math.abs(dx) > Math.abs(dy) * 0.78) return;
    if (performance.now() - s.at > 900) return;
    const dir = dy < 0 ? 1 : -1;
    if (copyCanScroll(s.target, dir)) return;
    if (locked) return;
    goTo(current + dir, { push: true });
  }, { passive: true });


  /* ---------------------------------------------------------
     Loader → reveal
     --------------------------------------------------------- */
  let booted = false;
  function finishBoot() {
    if (booted) return;
    booted = true;
    doc.classList.remove('is-loading');
    locked = true;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => { locked = false; }, isReduce() ? 80 : 520);
    setTimeout(() => { if (loader) loader.setAttribute('aria-hidden', 'true'); }, 760);
    const pane = panes[current];
    if (pane) pane.querySelectorAll('[data-count]').forEach(animateCount);
  }

  function armBoot() {
    const wait = Math.max(0, (isReduce() ? 200 : 1120) - (performance.now() - BOOT_AT));
    setTimeout(finishBoot, wait);
  }
  function onLoaded() {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(armBoot, armBoot);
    } else {
      armBoot();
    }
  }
  if (document.readyState === 'complete') onLoaded();
  else window.addEventListener('load', onLoaded, { once: true });
  setTimeout(finishBoot, 3800);

  /* Re-evaluate reduced-motion preference for stat animations */
  if (reduceQuery.addEventListener) {
    reduceQuery.addEventListener('change', () => { /* art checks on each start; counts check on each run */ });
  }
})();
