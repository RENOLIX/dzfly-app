/* Couche « application » DZ FLY : barre d'onglets avec sélection en verre liquide, et transitions. */
(() => {
  'use strict';
  if (window.__dzShell) return;
  window.__dzShell = true;

  const doc = document.documentElement;
  const isHome = !!document.querySelector('#search-form');
  const appMode = !!document.getElementById('dz-app'); // nouvelle application (écrans de réservation)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsPageVT = 'PageRevealEvent' in window || 'onpagereveal' in window;

  const LABELS = {
    fr: { explore: 'Explorer', profile: 'Profil', flights: 'Vols', stays: 'Hébergement', trips: 'Voyages', help: 'Aide', account: 'Mon compte', nav: 'Navigation' },
    en: { explore: 'Explore', profile: 'Profile', flights: 'Flights', stays: 'Stays', trips: 'Trips', help: 'Help', account: 'My account', nav: 'Navigation' },
    ar: { explore: 'استكشاف', profile: 'حسابي', flights: 'رحلات', stays: 'إقامة', trips: 'رحلاتي', help: 'مساعدة', account: 'حسابي', nav: 'التنقل' }
  };
  const ICONS = {
    explore: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    flights: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    stays: '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/>',
    trips: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    help: '<path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"/><path d="M21 16v2a4 4 0 0 1-4 4h-5"/>',
    account: '<circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/>'
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  const TABS = ['explore', 'trips', 'help', 'profile'];
  const lang = () => {
    const l = (doc.lang || '').slice(0, 2);
    if (LABELS[l]) return l;
    try { const s = JSON.parse(localStorage.getItem('dzfly-language')); if (LABELS[s]) return s; } catch (e) {}
    return 'fr';
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  if (!supportsPageVT && !reduce) {
    doc.classList.add('dz-fade');
    setTimeout(() => doc.classList.remove('dz-fade'), 520);
  }

  function build() {
    /* Bouton Compte dans l'en-tête (accueil) */
    const actions = document.querySelector('.header .header-actions');
    if (actions && !actions.querySelector('.dz-account')) {
      const a = document.createElement('a');
      a.className = 'glass-button round dz-account';
      a.href = 'connexion.html';
      a.innerHTML = svg('account');
      actions.appendChild(a);
    }

    /* ---------- Barre d'onglets ---------- */
    const bar = document.createElement('nav');
    bar.className = 'dz-tabbar';
    bar.setAttribute('role', 'tablist');
    bar.innerHTML =
      '<div class="dz-lens-pos" aria-hidden="true">' +
        '<div class="dz-pill"></div>' +
        '<div class="dz-glass"><span class="dz-glass-tint"></span><span class="dz-glass-spec"></span></div>' +
      '</div>' +
      TABS.map((t) =>
        `<button class="dz-tab" type="button" role="tab" data-tab="${t}" aria-selected="false">${svg(t)}<span></span>${t === 'trips' ? '<b class="dz-badge" hidden></b>' : ''}</button>`
      ).join('');
    document.body.appendChild(bar);
    const pos = bar.querySelector('.dz-lens-pos');
    const pill = bar.querySelector('.dz-pill');
    const glassEl = bar.querySelector('.dz-glass');
    /* Verre GlassSurface (NStore) en mode lentille : bord bombé qui courbe le contour de la barre
       et le décompose en arc-en-ciel (rouge / vert / bleu déviés différemment), centre plat et net.
       Taille fixe : la carte est calculée une seule fois. */
    /* Le bord du verre montre la page qui est derrière (ciel, blanc, photos…) et la courbe.
       La dispersion reste faible pour que les couleurs viennent du décor et non d'une bande ajoutée. */
    const LENS = { depth: 4.6, depthX: 3.4, bevel: 16, power: 2, dispersion: 0.06 };
    const glass = window.DZGlass
      ? window.DZGlass.create(glassEl, { borderRadius: 999, displace: 0.2, backgroundOpacity: 0, saturation: 1.4, lens: LENS })
      : null;
    const tabs = [...bar.querySelectorAll('.dz-tab')];
    const tabEl = (name) => tabs.find((b) => b.dataset.tab === name);

    function translate() {
      const L = LABELS[lang()];
      tabs.forEach((b) => { b.querySelector('span').textContent = L[b.dataset.tab]; b.setAttribute('aria-label', L[b.dataset.tab]); });
      bar.setAttribute('aria-label', L.nav);
      const acc = document.querySelector('.dz-account');
      if (acc) acc.setAttribute('aria-label', L.account);
    }

    /* ---------- Moteur à ressort (fluide, 60 i/s, transformations GPU uniquement) ---------- */
    const S = {
      x: 0, v: 0, target: 0,          // position horizontale de la pilule
      g: 0, gv: 0,                     // gonflement du verre (0 = pilule plate, 1 = verre liquide)
      holding: false, pulseUntil: 0, raf: 0, last: 0, width: 0, visible: false
    };
    /* Au repos, la pilule est centrée sur son onglet avec 2 px de marge de chaque côté,
       pour ne pas toucher l'onglet voisin. */
    const PILL_GAP = 2;
    const geom = (b) => {
      /* mesures au dixième de pixel pour centrer la pilule */
      const br = bar.getBoundingClientRect();
      const tr = b.getBoundingClientRect();
      return { w: tr.width - PILL_GAP * 2, x: tr.left - br.left - bar.clientLeft + PILL_GAP };
    };
    function render() {
      const stretch = clamp(Math.abs(S.v) / 1500, 0, 0.42);   // étirement selon la vitesse
      const dir = Math.sign(S.v) || 1;
      pos.style.transform = `translate3d(${S.x}px,0,0)`;
      const g = clamp(S.g, -0.2, 1.25);
      /* La pilule s'efface quand le verre apparaît, pour qu'on ne la voie pas à travers. */
      pill.style.opacity = String(clamp(1 - g * 2.2, 0, 1));
      pill.style.transform = `scale(${1 + stretch * 0.6}, ${1 - stretch * 0.25})`;
      /* Le verre part exactement de la taille de la pilule et gonfle jusqu'à déborder de la barre. */
      const sx0 = S.width / (S.gw || 1), sy0 = (S.ph || 1) / (S.gh || 1);
      const sx = sx0 + (1 - sx0) * g, sy = sy0 + (1 - sy0) * g;
      const on = g > 0.01;
      const op = String(clamp(g * 2.2, 0, 1));
      const tf = `translateX(${-dir * stretch * 10}px) scale(${sx * (1 + stretch)}, ${sy * (1 - stretch * 0.38)})`;
      glassEl.style.visibility = on ? 'visible' : 'hidden';
      glassEl.style.opacity = op;
      glassEl.style.transform = tf;
      bar.classList.toggle('is-liquid', g > 0.08);
    }
    /* accès de test (réglage visuel) */
    bar.__dz = { S, render, glass, LENS, jump: (n) => { current = null; select(n, false); } };
    function step(t) {
      const dt = Math.min(0.034, (t - (S.last || t)) / 1000) || 0.016;
      S.last = t;
      /* position : ressort légèrement sous-amorti (petit rebond) */
      /* doigt sur la barre : ressort très raide, la bulle colle au doigt ; tap : glissé souple avec léger rebond */
      const k = S.dragging ? 900 : 260, c = 2 * Math.sqrt(k) * (S.dragging ? 0.85 : 0.62);
      S.v += (k * (S.target - S.x) - c * S.v) * dt;
      S.x += S.v * dt;
      /* gonflement : reste gonflé tant qu'on touche, qu'elle bouge, ou pendant l'impulsion */
      const moving = Math.abs(S.target - S.x) > 3 || Math.abs(S.v) > 40;
      const want = S.holding || moving || t < S.pulseUntil ? 1 : 0;
      const kg = want ? 420 : 260, cg = 2 * Math.sqrt(kg) * (want ? 0.52 : 0.8);
      S.gv += (kg * (want - S.g) - cg * S.gv) * dt;
      S.g += S.gv * dt;
      render();
      const settled = !moving && !S.holding && t >= S.pulseUntil && Math.abs(S.g) < 0.004 && Math.abs(S.gv) < 0.02;
      if (settled) { S.x = S.target; S.v = 0; S.g = 0; S.gv = 0; render(); S.raf = 0; S.last = 0; return; }
      S.raf = requestAnimationFrame(step);
    }
    const kick = () => { if (!S.raf) { S.last = 0; S.raf = requestAnimationFrame(step); } };
    function sizeLens() {
      const w = geom(tabs[0]).w;
      if (w !== S.width) { S.width = w; pos.style.width = w + 'px'; }
      /* tailles mises en cache : on ne mesure rien pendant l'animation */
      S.gw = glassEl.offsetWidth; S.gh = glassEl.offsetHeight; S.ph = pos.offsetHeight;
    }
    function moveLens(name, animate = true) {
      const b = tabEl(name);
      if (!b) { pos.style.opacity = '0'; S.visible = false; return; }
      sizeLens();
      const { x } = geom(b);
      S.target = x;
      if (!S.visible || !animate || reduce) {
        S.visible = true; pos.style.opacity = '1';
        S.x = x; S.v = 0; render();
        return;
      }
      S.pulseUntil = performance.now() + 260;
      kick();
    }

    let current = null;
    function select(name, animate = true) {
      if (current === name) return;
      current = name;
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
      moveLens(name, animate);
    }

    /* ---------- Actions des onglets ---------- */
    function serviceNow() {
      const active = document.querySelector('.desktop-nav .is-active, .service-tabs .active');
      return active ? active.dataset.service : 'flights';
    }
    function goHome(intent) {
      try { sessionStorage.setItem('dz-intent', intent); } catch (e) {}
      navigate('index.html');
    }
    function activate(name) {
      if (appMode) { select(name); if (window.DZApp) window.DZApp.tab(name); return; }
      if (name === 'profile') { select(name); navigate('connexion.html'); return; }
      if (!isHome) { goHome(name); return; }
      if (name === 'explore') { select(name); if (window.scrollY > 4) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
      if (name === 'flights' || name === 'stays') {
        if (serviceNow() !== name) {
          const s = document.querySelector('.search-area');
          if (s) { s.classList.remove('dz-switching'); void s.offsetWidth; s.classList.add('dz-switching'); setTimeout(() => s.classList.remove('dz-switching'), 560); }
          const btn = document.querySelector(`.desktop-nav [data-service="${name}"]`);
          btn && btn.click();
        }
        select(name);
        if (window.scrollY > 4) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        return;
      }
      select(name);
      const btn = document.querySelector(name === 'trips' ? '.header [data-action="trips"]' : '.help-fab, [data-action="help"]');
      btn && btn.click();
    }

    /* ---------- Toucher et glissement du doigt ---------- */
    let drag = null;
    const nearest = (clientX) => {
      let best = tabs[0], dist = Infinity;
      tabs.forEach((b) => {
        const r = b.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - clientX);
        if (d < dist) { dist = d; best = b; }
      });
      return best;
    };
    bar.addEventListener('pointerdown', (e) => {
      drag = { id: e.pointerId, startX: e.clientX, moved: false, tab: e.target.closest('.dz-tab') };
      if (S.visible) { S.holding = true; kick(); }   // le verre gonfle dès qu'on pose le doigt
      try { bar.setPointerCapture(e.pointerId); } catch (err) {}
    });
    bar.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moved && Math.abs(e.clientX - drag.startX) < 8) return;
      if (!drag.moved) { drag.moved = true; S.dragging = true; bar.classList.add('is-dragging'); }
      if (!S.visible) { S.visible = true; pos.style.opacity = '1'; sizeLens(); }
      S.holding = true;
      /* la bulle suit le doigt, entre le premier et le dernier onglet */
      const left = bar.getBoundingClientRect().left + bar.clientLeft;
      S.target = clamp(e.clientX - left - S.width / 2, geom(tabs[0]).x, geom(tabs[tabs.length - 1]).x);
      const near = nearest(e.clientX);
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b === near)));
      kick();
    });
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const target = drag.moved ? nearest(e.clientX) : drag.tab;
      const wasDrag = drag.moved;
      drag = null;
      bar.classList.remove('is-dragging');
      S.holding = false;
      S.dragging = false;
      S.pulseUntil = performance.now() + 180;
      kick();
      if (!target) { if (current) moveLens(current); return; }
      if (wasDrag) { const n = target.dataset.tab; current = null; select(n); activate(n); }
      else activate(target.dataset.tab);
    };
    bar.addEventListener('pointerup', release);
    bar.addEventListener('pointercancel', () => {
      if (!drag) return;
      drag = null; S.holding = false; S.dragging = false; bar.classList.remove('is-dragging');
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === current)));
      if (current) moveLens(current);
      kick();
    });
    bar.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { const t = e.target.closest('.dz-tab'); if (t) { e.preventDefault(); activate(t.dataset.tab); } }
    });

    /* ---------- Synchronisation avec le site ---------- */
    if (isHome) {
      const count = document.querySelector('.trip-count');
      const badge = bar.querySelector('.dz-badge');
      const syncBadge = () => { if (count) { badge.textContent = count.textContent; badge.hidden = count.hidden || count.textContent === '0'; } };
      if (count) new MutationObserver(syncBadge).observe(count, { childList: true, characterData: true, subtree: true, attributes: true });
      syncBadge();

      const nav = document.querySelector('.desktop-nav');
      if (nav) new MutationObserver(() => { if (current === 'flights' || current === 'stays') select('explore'); })
        .observe(nav, { attributes: true, subtree: true, attributeFilter: ['class'] });

      const dlg = document.querySelector('#dialog');
      if (dlg) new MutationObserver(() => { if (!dlg.open && (current === 'trips' || current === 'help')) select('explore'); })
        .observe(dlg, { attributes: true, attributeFilter: ['open'] });

      let intent = null;
      try { intent = sessionStorage.getItem('dz-intent'); sessionStorage.removeItem('dz-intent'); } catch (e) {}
      select('explore', false);
      if (intent) setTimeout(() => activate(intent), 350);
    } else if (appMode) {
      let intent = null;
      try { intent = sessionStorage.getItem('dz-intent'); sessionStorage.removeItem('dz-intent'); } catch (e) {}
      select('explore', false);
      if (intent) setTimeout(() => activate(intent), 500);
    } else {
      pos.style.opacity = '0';
    }

    /* Commandes utilisées par les écrans de réservation */
    window.DZTabbar = {
      select: (name) => { if (name && name !== current) select(name); },
      hide: (v) => bar.classList.toggle('dz-tabbar--hidden', Boolean(v)),
      badge: (n) => { const b = bar.querySelector('.dz-badge'); if (b) { b.textContent = String(n); b.hidden = !n; } }
    };

    new MutationObserver(() => { translate(); if (current) { S.visible = false; moveLens(current, false); } })
      .observe(doc, { attributes: true, attributeFilter: ['lang', 'dir'] });
    addEventListener('resize', () => { if (current) { S.visible = false; moveLens(current, false); } });
    translate();
    requestAnimationFrame(() => { if (current) { S.visible = false; moveLens(current, false); } });
  }

  /* ---------- Navigation entre pages avec fondu ---------- */
  function navigate(url) {
    if (supportsPageVT || reduce) { location.href = url; return; }
    doc.classList.add('dz-leaving');
    setTimeout(() => { location.href = url; }, 230);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || supportsPageVT || reduce || e.defaultPrevented) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    navigate(url.href);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) doc.classList.remove('dz-leaving'); });

  /* ---------- Œil pour afficher le mot de passe ----------
     Un <span role="button"> plutôt qu'un <button> : il reste utilisable même dans un fieldset désactivé. */
  const EYE = '<svg class="pw-eye-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg>' +
    '<svg class="pw-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.73 5.08a10.74 10.74 0 0 1 11.21 6.57 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-1.44 2.49"/><path d="M14.08 14.16a3 3 0 0 1-4.24-4.24"/><path d="M17.48 17.5a10.75 10.75 0 0 1-15.42-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14"/><path d="m2 2 20 20"/></svg>';
  function passwordEyes(root) {
    root.querySelectorAll('input[type="password"]:not([data-eye])').forEach((input) => {
      input.dataset.eye = '1';
      const wrap = document.createElement('span');
      wrap.className = 'pw-wrap';
      input.replaceWith(wrap);
      const eye = document.createElement('span');
      eye.className = 'pw-eye';
      eye.setAttribute('role', 'button');
      eye.tabIndex = 0;
      eye.setAttribute('aria-pressed', 'false');
      eye.setAttribute('aria-label', 'Afficher le mot de passe');
      if (input.id) eye.setAttribute('aria-controls', input.id);
      eye.innerHTML = EYE;
      wrap.append(input, eye);
    });
  }
  passwordEyes(document);
  // Écoute globale : marche aussi pour le formulaire remplacé lors du passage Connexion / Inscription
  function flipEye(eye) {
    const input = eye.parentElement.querySelector('input');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    eye.setAttribute('aria-pressed', String(show));
    eye.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
  }
  document.addEventListener('pointerdown', (e) => { if (e.target.closest('.pw-eye')) e.preventDefault(); }); // garde le clavier ouvert
  document.addEventListener('click', (e) => { const eye = e.target.closest('.pw-eye'); if (eye) flipEye(eye); });
  document.addEventListener('keydown', (e) => { const eye = e.target.closest?.('.pw-eye'); if (eye && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flipEye(eye); } });

  /* ---------- Connexion / Inscription sans rechargement ----------
     Les deux pages ne diffèrent que par le formulaire : on garde la page, la pastille glisse tout de suite
     et seul le contenu change. L'autre page est chargée en avance pour que l'échange soit instantané. */
  function accountSwap() {
    const tabs = document.querySelector('.account-tabs');
    let lang = 'fr'; try { lang = JSON.parse(localStorage.getItem('dzfly-language')) || 'fr'; } catch (e) { /* rien */ }
    if (!tabs || lang !== 'fr') return; // traductions : on garde la navigation normale
    const inner = tabs.parentElement;
    const pageOf = (href) => new URL(href, location.href).pathname.split('/').pop().replace('.html', '');
    const cache = new Map();
    const load = (href) => {
      const key = pageOf(href);
      if (!cache.has(key)) {
        cache.set(key, fetch(href).then((r) => r.text()).then((t) => new DOMParser().parseFromString(t, 'text/html')).catch(() => { cache.delete(key); return null; }));
      }
      return cache.get(key);
    };
    const keep = (d) => ({ inner: d.querySelector('.account-inner'), title: d.title, page: d.body.dataset.page });
    cache.set(document.body.dataset.page, Promise.resolve(document.cloneNode(true)));
    const other = tabs.querySelector('a:not([aria-current])');
    if (other) (window.requestIdleCallback || setTimeout)(() => load(other.href));
    let busy = false;
    async function show(href, push) {
      const page = pageOf(href);
      if (busy || page === document.body.dataset.page) return;
      busy = true;
      tabs.classList.remove('is-switching');
      document.body.dataset.page = page; // la pastille part tout de suite (transition CSS)
      tabs.querySelectorAll('a').forEach((a) => { if (pageOf(a.href) === page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      const d = await load(href);
      if (!d) { location.href = href; return; }
      const next = keep(d);
      const out = [...inner.children].filter((n) => n !== tabs);
      const fresh = [...next.inner.children].filter((n) => !n.matches('.account-tabs')).map((n) => document.importNode(n, true));
      const fade = !reduce && out.length;
      if (fade) await Promise.all(out.map((n) => n.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 140, easing: 'ease-in', fill: 'forwards' }).finished));
      out.forEach((n) => n.remove());
      inner.append(...fresh);
      passwordEyes(inner);
      if (fade) fresh.forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 30, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
      document.title = next.title;
      if (push) history.pushState({ account: page }, '', href);
      busy = false;
    }
    document.addEventListener('click', (e) => {
      const a = e.target.closest('.account-tabs a, .account-alternate a');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
      const page = pageOf(a.href);
      if (page !== 'connexion' && page !== 'inscription') return;
      e.preventDefault();
      show(a.href, true);
    }, true);
    addEventListener('popstate', () => { const p = pageOf(location.href); if (p === 'connexion' || p === 'inscription') show(location.href, false); });
    history.replaceState({ account: document.body.dataset.page }, '');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', accountSwap);
  else accountSwap();

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
