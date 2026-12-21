// Concept 2 example. One frame loop drives: smooth scroll, parallax, the sun gauge and the light of chapter 05.
// - Smooth scroll: wheel / keys / links set a target, the page eases toward it (frame-rate independent, speed cap).
//   Touch and the scrollbar stay native; the loop follows them.
// - Presenter keys: Down / Right / PageDown = next chapter, Up / Left / PageUp = previous, Space = one screen,
//   Home / End, F = full screen. Keys inside the viewer, the slider and the compare handle stay with them.
// - Parallax: [data-speed] moves at that fraction of the page speed, 0 when its chapter is centred.
// - Sun gauge: the page as one day; the sun travels from dawn (top) to night (bottom) with the scroll,
//   and takes the colour of the hour of the chapter on screen (data-time).
// - 06: golden hour -> dusk follows the scroll through the chapter, until the visitor drags or presses play.
//   Where the image is wider than the screen it pans with the scroll, so every pin comes into reach.
// - 04: family panels widen on hover / tap. 08: drag the line to compare. Every render opens full screen.
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const chapters = $$('.ch');
  const items = $$('[data-speed]').map(el => ({ el, speed: parseFloat(el.dataset.speed), ch: el.closest('.ch'), last: null }));
  const sun = $('.sun'), sunLinks = $$('.sun a'), keysHint = $('.keys'), bar = $('.bar'), backChip = $('.back-chip');
  let chipArmed = false, scrolledOnce = false;

  let vh = innerHeight, maxY = 0, panRange = 0; const geo = new Map();
  function measure() {
    vh = innerHeight;
    maxY = root.scrollHeight - vh;
    chapters.forEach(c => geo.set(c, { top: c.offsetTop, h: c.offsetHeight }));
    panRange = Math.max(0, stack.offsetWidth - innerWidth);
    for (const it of items) {          // a framed render is taller than its frame by its travel, so no edge shows
      if (it.el.tagName !== 'IMG' || !it.el.parentElement.matches('.pane,.cut')) continue;
      const box = it.el.parentElement.offsetHeight;
      const travel = still ? 0 : Math.ceil((vh + geo.get(it.ch).h) / 2 * Math.abs(1 - it.speed) * 1.15) + 2;
      it.el.style.top = `${-travel}px`;
      it.el.style.height = `${box + 2 * travel}px`;
    }
  }

  // ---------- smooth scroll ----------
  let target = scrollY, current = scrollY, lastWrite = scrollY, running = false, lastT = 0;
  const EASE = 6.5, VMAX = 3200;
  function go(y) {
    if (!running) target = current = scrollY;
    target = clamp(y, 0, maxY);
    if (still) { scrollTo(0, target); return; }
    if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(frame); }
  }
  const chapterTop = c => geo.get(c).top;
  function goChapter(dir) {
    const y = running ? target : scrollY;
    const tops = chapters.map(chapterTop);
    const next = dir > 0 ? tops.find(t => t > y + 4) : [...tops].reverse().find(t => t < y - 4);
    go(next ?? (dir > 0 ? maxY : 0));
  }
  function goTo(id) { const el = document.getElementById(id); if (el) go(id === 'top' ? 0 : chapterTop(el)); }

  if (!still) addEventListener('wheel', e => {
    if (e.ctrlKey || viewer.open) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? vh : 1;
    go((running ? target : scrollY) + e.deltaY * unit);
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (viewer.open) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); show(vi + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show(vi - 1); }
      return;                                                   // Esc closes the dialog natively
    }
    if (e.target.closest('input,textarea,select,[contenteditable],[role=slider]')) return;
    if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button,a')) return;
    const k = e.key;
    if (k === 'f' || k === 'F') { document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.(); return; }
    if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(k)) { e.preventDefault(); goChapter(1); }
    else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(k)) { e.preventDefault(); goChapter(-1); }
    else if (k === ' ') { e.preventDefault(); go((running ? target : scrollY) + (e.shiftKey ? -1 : 1) * vh * .9); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(maxY); }
    else return;
    keysHint?.classList.add('gone');
  });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); goTo(a.getAttribute('href').slice(1));
  }));
  // a pin jumps to its chapter; a chip then offers the one way back to the community
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { chipArmed = true; goTo(b.dataset.go); }));
  setTimeout(() => keysHint?.classList.add('gone'), 9000);

  function frame(t) {
    const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
    if (Math.abs(scrollY - lastWrite) > 2) target = current = scrollY;   // a native scroll moved the page
    const step = (target - current) * (1 - Math.exp(-EASE * dt));
    current += Math.sign(step) * Math.min(Math.abs(step), VMAX * dt);
    if (Math.abs(target - current) < 0.3) current = target;
    const y = Math.round(current * 100) / 100;
    if (y !== lastWrite) { scrollTo(0, y); lastWrite = scrollY; }
    paint(current);
    if (current !== target) requestAnimationFrame(frame); else running = false;
  }

  // ---------- 06: the light ----------
  const light = $('.light'), stack = $('.stack', light), range = $('.time input', light), playB = $('.play', light);
  let manual = false, playing = 0, tNow = -1;
  function setT(t) {
    t = clamp(t);
    if (Math.abs(t - tNow) < 0.0005) return;
    tNow = t;
    stack.style.setProperty('--t', t.toFixed(4));
    range.value = Math.round(t * 1000);
  }
  range.addEventListener('input', () => { stopPlay(); manual = true; setT(range.value / 1000); });
  range.addEventListener('pointerup', () => range.blur());           // hand the arrow keys back to the chapters
  function stopPlay() { cancelAnimationFrame(playing); playing = 0; playB.setAttribute('aria-pressed', 'false'); playB.querySelector('.ico').innerHTML = '&#9654;'; }
  playB.addEventListener('click', () => {
    if (playing) { stopPlay(); return; }
    manual = true; playB.setAttribute('aria-pressed', 'true'); playB.querySelector('.ico').innerHTML = '&#10074;&#10074;';
    const from = tNow >= 0.999 ? 0 : tNow, t0 = performance.now(), dur = 7000 * (1 - from) + 600;
    const step = now => {
      const k = clamp((now - t0) / dur), e = k * k * (3 - 2 * k);
      setT(from + (1 - from) * e);
      if (k < 1) playing = requestAnimationFrame(step); else stopPlay();
    };
    playing = requestAnimationFrame(step);
  });

  // ---------- paint: parallax, gauge, light, current chapter ----------
  let curChapter = -1;
  const HOURS = { dawn: ['#F3C98B', 'rgba(243,201,139,.55)'], day: ['#FBEFD2', 'rgba(251,239,210,.5)'], golden: ['#E3A15F', 'rgba(227,161,95,.55)'],
                  dusk: ['#D08A78', 'rgba(208,138,120,.5)'], night: ['#DCE3F2', 'rgba(190,205,240,.45)'] };
  function paint(y) {
    if (!still) for (const it of items) {
      const g = geo.get(it.ch), top = g.top - y;
      if (top + g.h < -vh * 0.5 || top > vh * 1.5) continue;
      const v = Math.round(-(top + g.h / 2 - vh / 2) * (it.speed - 1) * 10) / 10;
      if (v !== it.last) { it.el.style.transform = `translate3d(0,${v}px,0)`; it.last = v; }
    }
    const p = maxY ? clamp(y / maxY) : 0;
    sun.style.setProperty('--p', p.toFixed(4));
    // chapter 06: the scroll through its sticky screen is the time of day, unless the visitor took over
    const L = geo.get(light), into = (y - L.top) / (L.h - vh);
    if (into < -0.15 || into > 1.15) { if (manual) { manual = false; stopPlay(); } }
    else if (!manual) setT(into);
    if (panRange && into > -1 && into < 2) stack.style.setProperty('--sx', `${(-panRange * clamp(into)).toFixed(1)}px`);
    if (!scrolledOnce && y > 40) { scrolledOnce = true; document.body.classList.add('scrolled'); }
    let cur = 0;
    chapters.forEach((ch, i) => { if (geo.get(ch).top - y < vh * 0.5) cur = i; });
    if (cur !== curChapter) {
      curChapter = cur;
      sunLinks.forEach((a, i) => a.toggleAttribute('aria-current', i === cur));
      const cream = chapters[cur].classList.contains('split');
      sun.classList.toggle('on-cream', cream); bar.classList.toggle('on-cream', cream);
      if (chapters[cur] === light) { backChip.hidden = true; chipArmed = false; }
      else if (chipArmed) backChip.hidden = false;
      const [c, g] = HOURS[chapters[cur].dataset.time] || HOURS.day;
      sun.style.setProperty('--sun', c); sun.style.setProperty('--glow', g);
    }
  }

  let queued = false;
  addEventListener('scroll', () => {
    if (running || queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; current = target = lastWrite = scrollY; paint(scrollY); });
  }, { passive: true });
  addEventListener('resize', () => { measure(); paint(scrollY); });
  addEventListener('load', () => { measure(); paint(scrollY); });

  // ---------- 04: family panels ----------
  const fams = $$('.fam');
  fams.forEach(f => f.addEventListener('click', () => {
    if (f.getAttribute('aria-expanded') === 'true') { open(f.querySelector('img').dataset.view); return; }  // second tap: full screen
    fams.forEach(x => x.setAttribute('aria-expanded', x === f));
  }));

  // ---------- 07: map and list light each other up ----------
  const loc = $('.loc');
  $$('[data-n]', loc).forEach(e => ['mouseenter', 'mouseleave'].forEach(ev => e.addEventListener(ev, () =>
    $$(`[data-n="${e.dataset.n}"]`, loc).forEach(x => x.classList.toggle('hi', ev === 'mouseenter')))));

  // ---------- 08: compare ----------
  const wipe = $('.wipe'), handle = $('.handle', wipe);
  let wx = 50, dragging = false;
  function setX(x) { wx = clamp(x, 0, 100); wipe.style.setProperty('--x', wx.toFixed(2) + '%'); handle.setAttribute('aria-valuenow', Math.round(wx)); }
  const xAt = e => { const r = wipe.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
  wipe.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; dragging = true; wipe.setPointerCapture(e.pointerId); setX(xAt(e)); });
  wipe.addEventListener('pointermove', e => { if (dragging) setX(xAt(e)); });
  wipe.addEventListener('pointerup', () => { dragging = false; });
  handle.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setX(wx - 4); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setX(wx + 4); }
  });
  // first time it is seen, the line glides across once to show it can move
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (!e.isIntersecting || still) return; o.disconnect();
    const t0 = performance.now(), a = 82, b = 34;   // rests mostly on night: this is the night chapter
    const step = now => { const k = clamp((now - t0) / 1600), q = k * k * (3 - 2 * k); if (!dragging) setX(a + (b - a) * q); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.6 }).observe(wipe);

  // ---------- full-screen viewer ----------
  const viewer = $('.viewer'), vImg = $('img', viewer);
  const list = []; const seen = new Set();
  $$('[data-view]').forEach(im => { if (seen.has(im.dataset.view)) return; seen.add(im.dataset.view); list.push({ src: im.getAttribute('src'), title: im.dataset.view }); });
  let vi = 0;
  function show(i) {
    vi = (i + list.length) % list.length;
    vImg.src = list[vi].src; vImg.alt = list[vi].title;
    $('.v-title', viewer).textContent = list[vi].title;
    $('.v-n', viewer).textContent = `${String(vi + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  }
  function open(title) { show(Math.max(0, list.findIndex(x => x.title === title))); viewer.showModal(); }
  $$('[data-view]').forEach(im => {
    if (im.closest('.wipe,.stack,.fam')) return;               // interactive pictures open from their own control
    (im.closest('.pane,.cut') || im).addEventListener('click', e => { if (!e.target.closest('a,button')) open(im.dataset.view); });
  });
  $$('[data-view-open]').forEach(b => b.addEventListener('click', () => open(tNow > 0.5 ? 'The Hill at dusk' : b.dataset.viewOpen)));   // full screen shows the light on screen
  $('.v-prev', viewer).onclick = () => show(vi - 1);
  $('.v-next', viewer).onclick = () => show(vi + 1);
  $('.v-close', viewer).onclick = () => viewer.close();
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });

  measure(); setT(0); paint(scrollY);

  // copy rises in once its chapter is on screen
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.25 });
  $$('.reveal').forEach(el => io.observe(el));
})();
