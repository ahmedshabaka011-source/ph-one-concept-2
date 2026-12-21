// Palm Hills One, concept 2: gallery page.
// Films: a big muted screen + playlist; play opens the player with sound (tall cut on portrait phones).
// Renders: filter chips + "Dawn to night" order, bento grid animated with View Transitions, viewer with keys / swipe / strip.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tall = matchMedia('(max-width: 700px) and (orientation: portrait)');

  const FILMS = [
    { id: '30s', title: 'In thirty seconds', line: 'The community at a glance', sec: 32 },
    { id: 'homes', title: 'Homes', line: 'Ten home types, four families', sec: 25 },
    { id: 'family', title: 'Family', line: 'Streets made for children', sec: 25 },
    { id: 'evening', title: 'Evening', line: 'When the lights come on', sec: 20 },
    { id: 'location', title: 'Location', line: 'Minutes from the city', sec: 20 },
  ];
  const CATS = { aerial: 'Aerial', architecture: 'Architecture', streets: 'Streets & gardens', living: 'Living', homes: 'Homes' };
  const HOURS = { dawn: 'Dawn', day: 'Day', golden: 'Golden hour', dusk: 'Dusk', night: 'Night' };
  const HOUR_ORDER = Object.keys(HOURS);
  // featured order mixes places and hours; feature = large tile
  const R = [
    { id: 'hill-golden', cat: 'aerial', tod: 'golden', title: 'The Hill at golden hour', feature: 1 },
    { id: 'architecture-detail', cat: 'architecture', tod: 'golden', title: 'Stone, glass and curve' },
    { id: 'coffee-pool', cat: 'living', tod: 'day', title: 'Morning coffee by the pool' },
    { id: 'street-stone-timber', cat: 'streets', tod: 'golden', title: 'Stone and timber streets' },
    { id: 'arched-villas', cat: 'architecture', tod: 'dusk', title: 'Arched villas at blue hour' },
    { id: 'home-villas', cat: 'homes', tod: 'golden', title: 'Villas' },
    { id: 'pool-sunset', cat: 'living', tod: 'dusk', title: 'Sunset at the pool', feature: 1 },
    { id: 'dawn-aerial', cat: 'aerial', tod: 'dawn', title: 'Dawn over the community' },
    { id: 'set-in-green', cat: 'streets', tod: 'golden', title: 'Set in green' },
    { id: 'villa-entrance', cat: 'architecture', tod: 'golden', title: 'Coming home' },
    { id: 'interior-reading', cat: 'living', tod: 'day', title: 'A quiet hour inside' },
    { id: 'home-single', cat: 'homes', tod: 'golden', title: 'Single storey villas' },
    { id: 'hill-night', cat: 'aerial', tod: 'night', title: 'The Hill at night', feature: 1 },
    { id: 'street-bikes', cat: 'streets', tod: 'golden', title: 'Afternoons on the street' },
    { id: 'terrace-dawn', cat: 'living', tod: 'dawn', title: 'Dawn on the terrace' },
    { id: 'poolside-bloom', cat: 'architecture', tod: 'golden', title: 'A villa in bloom' },
    { id: 'home-twin', cat: 'homes', tod: 'golden', title: 'Twin houses' },
    { id: 'masterplan-back', cat: 'aerial', tod: 'golden', title: 'The masterplan from above' },
    { id: 'park-arches', cat: 'streets', tod: 'golden', title: 'The park and the arches', feature: 1 },
    { id: 'dinner-candles', cat: 'living', tod: 'dusk', title: 'Dinner by candlelight' },
    { id: 'arrival', cat: 'streets', tod: 'day', title: 'Arrival' },
    { id: 'home-town', cat: 'homes', tod: 'golden', title: 'Town houses' },
    { id: 'connected', cat: 'aerial', tod: 'dusk', title: 'Lights across the city' },
    { id: 'palm-drive', cat: 'streets', tod: 'golden', title: 'A palm-lined drive' },
    { id: 'garden-walls', cat: 'streets', tod: 'golden', title: 'Garden walls in late sun' },
    { id: 'masterplan-side', cat: 'aerial', tod: 'golden', title: 'The masterplan, side view' },
  ];
  R.forEach((r, i) => (r.rank = i));
  const full = r => `gallery/img/${r.id}.jpg`, thumb = r => `gallery/img/t/${r.id}.jpg`;
  const hourVar = tod => `var(--${tod})`;
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const filmSrc = f => `gallery/film/${f.id}-${tall.matches ? 't' : 'w'}.mp4`;

  $$('[data-count=films]').forEach(b => (b.textContent = FILMS.length));
  $$('[data-count=renders]').forEach(b => (b.textContent = R.length));

  // header turns solid past the hero; section links light up
  const bar = $('.bar'), navLinks = $$('.bar-nav a');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('#films,#renders').forEach(s => io.observe(s));
  addEventListener('scroll', () => bar.classList.toggle('solid', scrollY > innerHeight * .6), { passive: true });

  // ---------- films ----------
  const preview = $('.preview'), playlist = $('.playlist');
  let cur = 0;
  playlist.innerHTML = FILMS.map((f, i) => `<li><button type="button" data-i="${i}">
      <img src="gallery/film/${f.id}-w.jpg" alt="" loading="lazy" width="112" height="63">
      <span><span class="p-t">${f.title}</span><span class="p-l">${f.line}</span></span>
      <span class="p-d num">${mmss(f.sec)}</span></button></li>`).join('');
  function pick(i, autoplay = true) {
    cur = (i + FILMS.length) % FILMS.length;
    const f = FILMS[cur];
    $$('button', playlist).forEach((b, k) => b.toggleAttribute('aria-current', k === cur));
    $('.s-title').textContent = f.title; $('.s-line').textContent = f.line;
    $('.play').setAttribute('aria-label', `Play “${f.title}” with sound`);
    preview.classList.add('swap');
    setTimeout(() => {
      preview.poster = `gallery/film/${f.id}-w.jpg`;
      preview.src = `gallery/film/${f.id}-w.mp4`;
      preview.classList.remove('swap');
      if (autoplay && !still) preview.play().catch(() => {});
    }, preview.src ? 250 : 0);
  }
  playlist.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
  playlist.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b && +b.dataset.i !== cur) pick(+b.dataset.i); });
  // the screen plays only while it is on screen
  new IntersectionObserver(([e]) => { if (still) return; e.isIntersecting ? preview.play().catch(() => {}) : preview.pause(); }, { threshold: .35 }).observe(preview);
  pick(0, false);

  const cinema = $('.cinema'), cv = $('video', cinema);
  function openFilm(i) {
    cur = (i + FILMS.length) % FILMS.length;
    const f = FILMS[cur];
    cv.poster = `gallery/film/${f.id}-${tall.matches ? 't' : 'w'}.jpg`;
    cv.src = filmSrc(f);
    $('.c-title', cinema).textContent = f.title;
    $('.c-n', cinema).textContent = `${cur + 1} / ${FILMS.length} · ${mmss(f.sec)}`;
    if (!cinema.open) { preview.pause(); cinema.showModal(); }
    cv.play().catch(() => {});
  }
  $('.play').addEventListener('click', () => openFilm(cur));
  $('.screen-frame').addEventListener('click', e => { if (!e.target.closest('.play')) openFilm(cur); });
  $$('[data-film]').forEach(b => b.addEventListener('click', () => openFilm(FILMS.findIndex(f => f.id === b.dataset.film))));
  $('.c-prev').addEventListener('click', () => openFilm(cur - 1));
  $('.c-next').addEventListener('click', () => openFilm(cur + 1));
  $('.c-close').addEventListener('click', () => cinema.close());
  cv.addEventListener('ended', () => openFilm(cur + 1));                 // runs on into the next film
  cinema.addEventListener('close', () => { cv.pause(); cv.removeAttribute('src'); cv.load(); pick(cur); });

  // ---------- renders ----------
  const sec = $('.g-renders'), grid = $('.grid'), chips = $('.chips');
  let cat = 'all', order = 'featured', shown = R;
  chips.innerHTML = [['all', 'All', R.length], ...Object.entries(CATS).map(([k, v]) => [k, v, R.filter(r => r.cat === k).length])]
    .map(([k, v, n]) => `<button type="button" data-cat="${k}" aria-pressed="${k === 'all'}">${v}<b class="num">${n}</b></button>`).join('');

  const tiles = new Map(R.map(r => {
    const li = document.createElement('li');
    li.className = 'tile pre';
    li.style.viewTransitionName = 'r-' + r.id;
    li.style.setProperty('--h', hourVar(r.tod));
    li.innerHTML = `<button type="button" aria-label="${r.title}, ${CATS[r.cat]}, ${HOURS[r.tod]}: open">
        <img src="${thumb(r)}" alt="" loading="lazy" decoding="async"></button>
      <div class="t-cap"><span class="t-title">${r.title}</span><span class="t-meta"><i></i>${HOURS[r.tod]} · ${CATS[r.cat]}</span></div>`;
    $('button', li).addEventListener('click', () => openView(shown.indexOf(r)));
    return [r.id, li];
  }));
  const reveal = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const t = e.target; reveal.unobserve(t);
    t.style.transitionDelay = `${(t.dataset.k % 3) * 70}ms`;
    t.classList.add('in'); t.classList.remove('pre');
    setTimeout(() => (t.style.transitionDelay = ''), 900);
  }), { rootMargin: '0px 0px -8% 0px' });

  function layout() {
    shown = R.filter(r => cat === 'all' || r.cat === cat);
    if (order === 'day') shown = [...shown].sort((a, b) => HOUR_ORDER.indexOf(a.tod) - HOUR_ORDER.indexOf(b.tod) || a.rank - b.rank);
    // big tiles: the marked ones in the full featured view; in a filter or the day order, the first of every six
    const feat = (r, i) => (cat === 'all' && order === 'featured') ? !!r.feature : i % 6 === 0 && shown.length > 3;
    grid.replaceChildren(...shown.map((r, i) => {
      const t = tiles.get(r.id); t.dataset.k = i; t.classList.toggle('feature', feat(r, i));
      if (t.classList.contains('pre')) reveal.observe(t);
      return t;
    }));
    sec.classList.toggle('by-day', order === 'day');
  }
  function relayout() {
    if (!still && document.startViewTransition) document.startViewTransition(layout); else layout();
  }
  chips.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.cat === cat) return;
    cat = b.dataset.cat; $$('button', chips).forEach(x => x.setAttribute('aria-pressed', x === b)); relayout();
  });
  $('.order').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.order === order) return;
    order = b.dataset.order; $$('.order button').forEach(x => x.setAttribute('aria-pressed', x === b)); relayout();
  });
  layout();

  // ---------- render viewer ----------
  const lb = $('.lb'), lbImg = $('.lb-stage img', lb), strip = $('.lb-strip', lb);
  let vi = 0;
  function show(i) {
    vi = (i + shown.length) % shown.length;
    const r = shown[vi];
    lbImg.classList.add('out');
    const pre = new Image(); pre.src = full(r);
    const swap = () => { lbImg.src = pre.src; lbImg.alt = r.title; lbImg.classList.remove('out'); };
    pre.decode ? pre.decode().then(swap, swap) : (pre.onload = swap);
    $('.lb-title', lb).textContent = r.title;
    const m = $('.lb-meta', lb); m.innerHTML = `<i></i>${HOURS[r.tod]} · ${CATS[r.cat]}`; m.style.setProperty('--h', hourVar(r.tod));
    $('.lb-n', lb).textContent = `${vi + 1} / ${shown.length}`;
    $$('button', strip).forEach((b, k) => b.toggleAttribute('aria-current', k === vi));
    $$('button', strip)[vi]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    [1, -1].forEach(d => { const n = shown[(vi + d + shown.length) % shown.length]; new Image().src = full(n); });
  }
  function openView(i) {
    strip.innerHTML = shown.map((r, k) => `<li><button type="button" data-k="${k}" aria-label="${r.title}"><img src="${thumb(r)}" alt="" loading="lazy"></button></li>`).join('');
    lb.showModal(); show(i);
  }
  strip.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.k); });
  $('.lb-prev').addEventListener('click', () => show(vi - 1));
  $('.lb-next').addEventListener('click', () => show(vi + 1));
  $('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('close', () => tiles.get(shown[vi].id)?.querySelector('button').focus({ preventScroll: true }));
  addEventListener('keydown', e => {
    if (lb.open) {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(vi + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(vi - 1); }
    } else if (cinema.open && e.target.tagName !== 'VIDEO') {
      if (e.key === 'ArrowRight' && e.shiftKey) openFilm(cur + 1);
      if (e.key === 'ArrowLeft' && e.shiftKey) openFilm(cur - 1);
    } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey) {
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    }
  });
  // swipe in the viewer
  let x0 = null;
  $('.lb-stage').addEventListener('pointerdown', e => (x0 = e.clientX));
  $('.lb-stage').addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(vi + (dx < 0 ? 1 : -1));
  });
  // a click on the dark around the picture closes
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-stage')) lb.close(); });
  cinema.addEventListener('click', e => { if (e.target === cinema) cinema.close(); });
})();
