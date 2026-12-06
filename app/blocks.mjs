/* Animations des deux blocs gardés du site (hublots + avion « Prêt à changer d'horizon »),
   reprises de motion.mjs du site SANS la librairie de défilement doux (Lenis), qui tournait en boucle
   à chaque image et ralentissait l'application. Ici : rien ne tourne quand on ne défile pas. */
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v) => Math.min(1, Math.max(0, v));

export function scrollToElement(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  const top = Math.max(0, scrollY + el.getBoundingClientRect().top - 16);
  window.scrollTo({ top, behavior: reduced.matches ? 'auto' : 'smooth' });
}

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a || e.defaultPrevented) return;
  const id = a.getAttribute('href').slice(1);
  const target = id && document.getElementById(id);
  if (!target) return;
  e.preventDefault();
  scrollToElement(target);
});

/* Volets des hublots : liés au défilement, réversibles */
const grid = document.querySelector('.destination-grid');
if (grid) {
  const wins = [...grid.querySelectorAll('.destination-window')].map((el) => ({ el, p: null }));
  let frame = 0; let last = 0;
  const draw = (time) => {
    frame = 0;
    const dt = last ? Math.min(time - last, 64) : 16.7; last = time;
    const k = 1 - Math.exp(-dt / 70);
    const vh = document.documentElement.clientHeight;
    const targets = wins.map(({ el }) => (reduced.matches ? 1 : clamp((vh * 0.94 - el.getBoundingClientRect().top) / (vh * 0.66))));
    let moving = false;
    wins.forEach((w, i) => {
      const t = targets[i];
      w.p = w.p === null || reduced.matches ? t : w.p + (t - w.p) * k;
      if (Math.abs(t - w.p) < 0.0005) w.p = t; else moving = true;
      w.el.style.setProperty('--window-open', w.p.toFixed(4));
    });
    if (moving) frame = requestAnimationFrame(draw); else last = 0;
  };
  const ask = () => { if (!frame) frame = requestAnimationFrame(draw); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });
  ask();
}

/* L'avion traverse le bloc de droite à gauche quand il entre à l'écran */
const takeoff = document.querySelector('.takeoff');
if (takeoff) {
  const scene = takeoff.querySelector('.takeoff-scene');
  const flight = takeoff.querySelector('.takeoff-flight');
  let frame = 0; let p = null; let last = 0; let visible = false;
  const draw = (time) => {
    frame = 0;
    const r = scene.getBoundingClientRect();
    const vh = document.documentElement.clientHeight;
    const t = reduced.matches ? 1 : clamp((vh * 0.97 - r.top) / (vh * 0.55));
    const dt = last ? Math.min(time - last, 64) : 16.7; last = time;
    p = p === null || reduced.matches ? t : p + (t - p) * (1 - Math.exp(-dt / 85));
    const moving = Math.abs(t - p) > 0.0005;
    if (!moving) p = t;
    flight.style.setProperty('--takeoff-x', `${((1 - p) * Math.max(320, r.width * 0.56)).toFixed(1)}px`);
    if (moving) frame = requestAnimationFrame(draw); else last = 0;
  };
  const ask = () => { if (visible && !frame) frame = requestAnimationFrame(draw); };
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    takeoff.classList.toggle('is-in-view', visible && !reduced.matches);
    if (visible) { last = 0; frame = frame || requestAnimationFrame(draw); }
  }, { rootMargin: '40px' }).observe(takeoff);
  addEventListener('scroll', ask, { passive: true });
}
