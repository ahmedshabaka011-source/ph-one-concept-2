// Palm Hills One, concept 2: the research page. Data comes from research-data.js (window.RD).
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const { plots, section, sources } = window.RD;

  // ---------- sources, reveals, altimeter ----------
  $('.sources ol').innerHTML = sources.map(([g, t, u], i) => `<li id="s${i + 1}"><span class="num">${i + 1}</span><b class="g ${g}">${g}</b><span>${t} ${u ? `<a href="${u}" target="_blank" rel="noopener noreferrer">${new URL(u).hostname.replace('www.', '')}</a>` : ''}</span></li>`).join('');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(e => io.observe(e));
  const secs = $$('[data-alt]'), needle = $('.alt-needle b'), track = $('.alt-track'), nav = $$('.bar-nav a'), bar = $('.bar');
  function climb() {
    const y = scrollY + innerHeight / 2;
    const p = secs.map(s => [s.offsetTop + Math.min(s.offsetHeight, innerHeight) / 2, +s.dataset.alt]);
    let m = p[0][1];
    for (let i = 0; i < p.length - 1; i++) if (y >= p[i][0]) m = lerp(p[i][1], p[i + 1][1], clamp((y - p[i][0]) / (p[i + 1][0] - p[i][0])));
    needle.textContent = Math.round(m); track.style.setProperty('--h', ((m - 22) / 172).toFixed(4));
    bar.classList.toggle('solid', scrollY > 60);
    const cur = $$('section[id]').filter(s => s.offsetTop <= y).pop()?.id;
    nav.forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + cur));
  }
  let q = 0; const tick = () => { if (!q) q = requestAnimationFrame(() => { q = 0; climb(); }); };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); climb();

  // ---------- the walk ----------
  (function () {
    const svg = $('.walk svg'), inp = $('.walk input'), K = section.km, Z = section.z, end = K.at(-1);
    const X = k => k / end * 1200, Y = m => 400 - m * 1.55;
    const pts = K.map((k, i) => `${X(k).toFixed(1)} ${Y(Z[i]).toFixed(1)}`).join('L');
    const pk = K[section.marks.pyramids], tip = 66 + 146.6, h0 = X(19.17), h1 = X(20.89);
    svg.innerHTML = `<defs><linearGradient id="gw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#B48C61" stop-opacity=".75"/><stop offset="1" stop-color="#1D3229" stop-opacity=".25"/></linearGradient>
      <clipPath id="cw"><rect x="0" y="0" width="0" height="430"/></clipPath></defs>
      <path d="M${pts}L1200 400L0 400Z" fill="#1D3229"/><g clip-path="url(#cw)"><path d="M${pts}L1200 400L0 400Z" fill="url(#gw)"/><path d="M${pts}" fill="none" stroke="#E3A15F" stroke-width="2.5"/></g>
      <path d="M${pts}" fill="none" stroke="#B48C61" stroke-opacity=".5"/>
      <path d="M${X(pk)} ${Y(tip)}H1200" stroke="#F0E9DE" stroke-opacity=".5" stroke-dasharray="3 7"/>
      <path d="M${X(pk - .115)} ${Y(66)}L${X(pk)} ${Y(tip)}L${X(pk + .115)} ${Y(66)}Z" fill="#F0E9DE"/>
      <text class="big" x="${X(pk) + 18}" y="${Y(tip) + 28}">Great Pyramid</text><text x="${X(pk) + 18}" y="${Y(tip) + 49}">213 m at its first tip</text>
      <rect x="${h0}" y="${Y(196)}" width="${h1 - h0}" height="${400 - Y(196)}" fill="#E3A15F" fill-opacity=".16"/>
      <text class="big" x="${(h0 + h1) / 2}" y="${Y(tip) - 34}" text-anchor="middle">The Hill</text><text x="${(h0 + h1) / 2}" y="${Y(tip) - 13}" text-anchor="middle">87 to 194 m</text>
      <text x="0" y="424">Nile valley</text><text x="1200" y="424" text-anchor="end">Sheikh Zayed side</text>
      <g class="me"><path d="M0 78V400" stroke="#F0E9DE" stroke-opacity=".6"/><circle r="8" fill="#FFD27A"/><circle r="16" fill="#FFD27A" fill-opacity=".25"/></g>`;
    const me = $('.me', svg), clip = $('#cw rect', svg), W = k => $(`[data-w=${k}]`);
    function at(t) {
      const k = t * end; let i = K.findIndex(v => v >= k); i = Math.max(1, i); const m = lerp(Z[i - 1], Z[i], (k - K[i - 1]) / (K[i] - K[i - 1]));
      me.setAttribute('transform', `translate(${X(k)} 0)`); $$('circle', me).forEach(c => c.setAttribute('cy', Y(m))); clip.setAttribute('width', X(k));
      W('m').textContent = Math.round(m); W('km').textContent = k.toFixed(1);
      W('at').textContent = k < 8.6 ? 'The Nile valley' : k < 10.6 ? 'The Giza plateau' : k < 19.1 ? 'Open desert, climbing' : k <= 20.9 ? 'The Hill' : 'Beyond The Hill';
      inp.value = t * 1000;
    }
    let touched = false; inp.addEventListener('input', () => { touched = true; at(inp.value / 1000); });
    const drag = e => { const r = svg.getBoundingClientRect(); touched = true; at(clamp((e.clientX - r.left) / r.width)); };
    svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); drag(e); svg.onpointermove = drag; });
    svg.addEventListener('pointerup', () => { svg.onpointermove = null; });
    at(still ? .88 : 0);
    new IntersectionObserver((es, o) => es.forEach(e => { if (!e.isIntersecting || still) return; o.disconnect(); const t0 = performance.now();
      const f = n => { if (touched) return; const k = clamp((n - t0) / 5200); at(.88 * (k * k * (3 - 2 * k))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }), { threshold: .5 }).observe(svg);
  })();

  // ---------- 573 plots ----------
  (function () {
    const N = ['Single storey villas', 'Villas', 'Twin houses', 'Town houses', 'Special Designs'], C = ['ss', 'vi', 'tw', 'to', 'sp'];
    const box = $('.swarm'), svg = $('svg', box), tip = $('.tip'), chips = $('.chips'), read = $('.swarm-read');
    const bin = 1, x0 = 84, n = 113, step = 1200 / n, r = 4.6, cnt = {}; let max = 0;
    const dots = plots.map(([f, h]) => { const b = Math.min(n - 1, Math.floor((h - x0) / bin)), k = cnt[b] = (cnt[b] || 0) + 1; max = Math.max(max, k); return { f, h, b, k }; });
    const H = max * (r * 2 + 1.2) + 20;
    svg.setAttribute('viewBox', `0 0 1200 ${H + 46}`);
    svg.innerHTML = dots.map((d, i) => `<circle data-i="${i}" cx="${(d.b + .5) * step}" cy="${H - (d.k - .5) * (r * 2 + 1.2)}" r="${r}" fill="var(--c-${C[d.f]})" style="transition-delay:${d.b * 8}ms"/>`).join('')
      + `<path d="M0 ${H + 4}H1200" stroke="#B48C61" stroke-opacity=".6"/>` + [90, 110, 130, 150, 170, 190].map(m => `<text x="${(m - x0) / bin * step}" y="${H + 32}" text-anchor="middle">${m} m</text>`).join('');
    const cs = $$('circle', svg); box.classList.add('wait');
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { box.classList.remove('wait'); o.disconnect(); setTimeout(() => cs.forEach(c => { c.style.transitionDelay = '0ms'; }), 1900); } }), { threshold: .2 }).observe(box);
    const med = a => { a = [...a].sort((p, q) => p - q); const m = a.length >> 1; return Math.round(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2); };
    chips.innerHTML = `<button class="chip" type="button" data-f="-1" aria-pressed="true">All plots</button>` + N.map((t, i) => `<button class="chip" type="button" data-f="${i}" aria-pressed="false" style="--c:var(--c-${C[i]})"><i></i>${t}</button>`).join('');
    function pick(f) {
      $$('.chip', chips).forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === f));
      cs.forEach((c, i) => { c.style.opacity = f < 0 || dots[i].f === f ? '' : .1; });
      const hs = dots.filter(d => f < 0 || d.f === f).map(d => d.h);
      read.textContent = f < 0 ? `Half of all plots stand above ${med(hs)} m. One in six stands above 180 m.` : `${hs.length} plots of ${N[f].toLowerCase()}, from ${Math.min(...hs)} to ${Math.max(...hs)} m. Half stand above ${med(hs)} m.`;
    }
    chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) pick(+b.dataset.f); });
    svg.addEventListener('pointerover', e => { const i = e.target.dataset?.i; if (i == null) { tip.hidden = true; return; } const d = dots[i], a = e.target.getBoundingClientRect(), b = box.getBoundingClientRect();
      tip.textContent = `${N[d.f].replace(/s$/, '')}, ${d.h} m`; tip.style.left = a.left - b.left + a.width / 2 + 'px'; tip.style.top = a.top - b.top + 'px'; tip.hidden = false; });
    box.addEventListener('pointerleave', () => { tip.hidden = true; });
    pick(-1);
  })();

  // ---------- the sun over the site ----------
  (function () {
    const LAT = 30.021, LON = 31.039, rad = Math.PI / 180, svg = $('.dome svg'), K = k => $(`#light [data-k=${k}]`), dayI = $('[data-in=day]'), timeI = $('[data-in=time]'), sky = $('.sky');
    const HI = [18.4, 20, 23.1, 27.6, 31.7, 34.1, 34.4, 34.1, 31.9, 29.6, 24.8, 20], LO = [5.7, 6.3, 8.8, 11.5, 15.4, 18.3, 20, 19.8, 18, 15.7, 12.2, 7.6];
    const lastDow = (y, m, dow) => { const d = new Date(Date.UTC(y, m + 1, 0)); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() - dow + 7) % 7); return d; };
    const Y = 2026, on = lastDow(Y, 3, 5), off = lastDow(Y, 9, 4);          // summer time: last Friday of April to last Thursday of October
    function solar(n) {
      const g = 2 * Math.PI / 365 * (n - 1);
      const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
      const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
      const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(LAT * rad) * Math.cos(dec)) - Math.tan(LAT * rad) * Math.tan(dec)) / rad;
      const d = new Date(Date.UTC(Y, 0, n)), tz = d >= on && d <= off ? 180 : 120, noon = 720 - 4 * LON - eq + tz;
      return { d, dec, noon, rise: noon - 4 * ha, set: noon + 4 * ha, alt: 90 - LAT + dec / rad };
    }
    const hm = m => { m = Math.round(m); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
    const altAt = (s, t) => Math.asin(Math.sin(LAT * rad) * Math.sin(s.dec) + Math.cos(LAT * rad) * Math.cos(s.dec) * Math.cos((t - s.noon) / 4 * rad)) / rad;
    const px = t => 40 + (t - 270) / (1230 - 270) * 620, py = a => 360 - a / 90 * 330;   // 04:30 to 20:30
    const path = s => { let p = ''; for (let i = 0; i <= 60; i++) { const t = lerp(s.rise, s.set, i / 60); p += (i ? 'L' : 'M') + px(t).toFixed(1) + ' ' + py(Math.max(0, altAt(s, t))).toFixed(1); } return p; };
    const J = solar(172), D = solar(355);
    svg.innerHTML = `<defs><radialGradient id="gs"><stop offset="0" stop-color="#FFE9B8"/><stop offset=".25" stop-color="#FFD27A" stop-opacity=".8"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient></defs>
      <path d="${path(J)}" fill="none" stroke="#F0E9DE" stroke-opacity=".4" stroke-dasharray="3 6"/><path d="${path(D)}" fill="none" stroke="#F0E9DE" stroke-opacity=".4" stroke-dasharray="3 6"/>
      <text x="${px(J.noon)}" y="${py(J.alt) - 10}" text-anchor="middle">21 June</text><text x="${px(D.noon)}" y="${py(D.alt) - 10}" text-anchor="middle">21 December</text>
      <path class="p" fill="none" stroke="#FFD27A" stroke-width="2.5"/>
      <path d="M0 360C120 356 220 352 300 336S430 292 520 286S640 300 700 304V430H0Z" fill="#12211B"/><path d="M0 360C120 356 220 352 300 336S430 292 520 286S640 300 700 304" fill="none" stroke="#B48C61"/>
      <circle class="halo" r="90" fill="url(#gs)"/><circle class="s" r="13" fill="#FFF3D6"/>`;
    const p = $('.p', svg), sun = $('.s', svg), halo = $('.halo', svg), mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
    function draw() {
      const s = solar(+dayI.value), t = lerp(s.rise - 40, s.set + 40, timeI.value / 1000), a = altAt(s, t), m = s.d.getUTCMonth();
      p.setAttribute('d', path(s)); for (const c of [sun, halo]) { c.setAttribute('cx', px(t)); c.setAttribute('cy', py(a)); }
      K('rise').textContent = hm(s.rise); K('set').textContent = hm(s.set); K('len').textContent = `${Math.floor((s.set - s.rise) / 60)} h ${Math.round((s.set - s.rise) % 60)} min`; K('alt').textContent = Math.round(s.alt) + '°';
      K('hi').textContent = HI[m] + ' °C'; K('lo').textContent = LO[m] + ' °C';
      K('day').textContent = s.d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }); K('time').textContent = hm(t);
      const u = clamp((a + 8) / 16), v = clamp((a - 8) / 40);
      sky.style.setProperty('--s1', mix(mix('#0F1C2B', '#3A3B4A', u), '#2F5A5C', v)); sky.style.setProperty('--s2', mix(mix('#1C2538', '#B06A44', u), '#8F7350', v));
    }
    let run = 0; const btn = $('[data-play-sky]');
    const stop = () => { cancelAnimationFrame(run); run = 0; btn.innerHTML = '&#9654;&ensp;Play the day'; };
    btn.addEventListener('click', () => { if (run) return stop(); btn.innerHTML = '&#10074;&#10074;&ensp;Pause'; let v = +timeI.value >= 995 ? 0 : +timeI.value, l = performance.now();
      const f = n => { v += (n - l) / 9; l = n; timeI.value = v; draw(); if (v < 1000) run = requestAnimationFrame(f); else stop(); }; run = requestAnimationFrame(f); });
    [dayI, timeI].forEach(i => i.addEventListener('input', () => { if (i === timeI) stop(); draw(); })); draw();
    window.__solar = n => { const s = solar(n); return [hm(s.rise), hm(s.set)]; };
  })();

  // ---------- the cabinet ----------
  (function () {
    const O = [
      ['arch', 'Arch', 'The arch', 'Old builders on the Nile raised vaults without any wooden frame to hold them up. Hassan Fathy brought the skill back in the 1940s, and later won the Right Livelihood Award.', [6, 10], 'Set the glass deep inside the arch. High summer sun stays out; low winter sun comes in.'],
      ['courtyard', 'Courtyard', 'The court', 'At Bayt al-Suhaymi in Cairo, begun in 1648, the rooms look inward to a planted court. The street sees a wall; the family sees a garden.', [7], 'Put a tree and still water at the centre, and let the main rooms open onto them.'],
      ['malqaf', 'Wind-catcher', 'The malqaf', 'A high scoop catches the breeze and drops it into the house, often over water. It moved air long before there was a switch to press.', [8, 5], 'Place a high opening on the north side, where the wind comes from for most of the year.'],
      ['mashrabiya', 'Lattice', 'The mashrabiya', 'A screen of small turned pieces lets air through and turns hard sun into pattern. Those inside look out; no one looks in.', [9], 'Use timber screens on the street side and on west-facing rooms.']];
    const cab = $('.cab'), stage = $('.cab-stage'), copy = $('.cab-copy'), tabs = $('.cab-tabs'); let cur = -1;
    stage.innerHTML = O.map(o => `<img src="research/img/${o[0]}.jpg" alt="Concept image: ${o[2].toLowerCase()}, carved in limestone" loading="lazy">`).join('');
    tabs.innerHTML = O.map(o => `<button type="button" role="tab"><img src="research/img/t/${o[0]}.jpg" alt="" loading="lazy"><span>${o[1]}</span></button>`).join('');
    const im = $$('img', stage), tb = $$('button', tabs);
    function show(i) {
      if (i === cur) return; const first = cur < 0; cur = (i + 4) % 4; const o = O[cur];
      im.forEach((e, k) => e.classList.toggle('on', k === cur)); tb.forEach((e, k) => { e.setAttribute('aria-selected', k === cur); e.tabIndex = k === cur ? 0 : -1; });
      const set = () => { $('.title', copy).textContent = o[2]; $('.statement', copy).innerHTML = o[3] + o[4].map(n => `<a class="src" href="#s${n}">${n}</a>`).join(''); $('.borrow span', copy).textContent = o[5]; copy.classList.remove('sw'); };
      if (first || still) set(); else { copy.classList.add('sw'); setTimeout(set, 330); }
    }
    tb.forEach((b, i) => b.addEventListener('click', () => show(i)));
    tabs.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show((cur + d + 4) % 4); tb[cur].focus(); } });
    cab.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = cab.getBoundingClientRect(); cab.style.setProperty('--mx', e.clientX - r.left + 'px'); cab.style.setProperty('--my', e.clientY - r.top + 'px'); });
    show(0);
  })();

  // ---------- the garden wheel ----------
  (function () {
    const P = [['Nile acacia', '#E8B93C', 'Golden yellow flowers. Native to Egypt.'], ['Desert date', '#B9C46A', 'Greenish yellow flowers. Grown in Egypt for over 4,000 years.'], ['Sycamore fig', '#7E9A5B', 'Known for its fruit, which comes all year round. Native to Egypt.'],
      ['Sidr', '#5F8C6A', 'Stands long dry spells. Native to Egypt.'], ['Doum palm', '#3F7A66', 'A branching palm that seeks out groundwater. Native to Egypt.'], ['Jacaranda', '#8C73C9', 'Violet flowers in spring and early summer. From South America.'],
      ['Bougainvillea', '#CF3F85', 'Pink to orange bracts. From South America.'], ['Oleander', '#E2788F', 'Pink, white or red flowers. Stands drought. Every part is poisonous, so keep it away from children and pets.'], ['Nile tamarisk', '#EDC3C6', 'White to pink flowers. Stands salty ground. Native to Egypt.'], ['Moringa', '#F3E3DC', 'White and pink flowers in spring and autumn. Grows wild in dry, rocky valleys.']];
    const svg = $('.wheel svg'), b = $('.wheel-read b'), s = $('.wheel-read span');
    svg.innerHTML = P.map((p, i) => `<g class="petal" tabindex="0" role="button" aria-label="${p[0]}" style="--r:${i * 36}deg"><path d="M0 -38C-34 -70 -34 -122 0 -150C34 -122 34 -70 0 -38Z" fill="${p[1]}"/></g>`).join('') + '<circle r="24" fill="#B48C61"/>';
    const g = $$('.petal', svg), show = i => { g.forEach((e, k) => e.classList.toggle('on', k === i)); b.textContent = P[i][0]; s.textContent = P[i][2]; };
    g.forEach((e, i) => ['pointerenter', 'focus', 'click'].forEach(v => e.addEventListener(v, () => show(i)))); show(6);
  })();
})();
