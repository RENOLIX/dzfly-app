/* DZ FLY, application de réservation.
 * Écrans : accueil (vols / hébergement), résultats, détail du vol, passagers, sièges, récapitulatif,
 * paiement, billet, hôtels, voyages, aide, profil, premier lancement.
 * Les données viennent de ./api.mjs, au format de l'API Amadeus, générées sur le téléphone en attendant la vraie API. */
import * as api from './api.mjs?v=mxglmlc5';
import { bookingImage, snapshotTicket } from './ticket-image.mjs?v=mxglmlc5';
import { scrollToElement } from './blocks.mjs?v=mxglmlc5';

/* ---------- Utilitaires ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const node = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const nf = new Intl.NumberFormat('fr-FR');
const money = (n) => `${nf.format(Math.round(n))} DZD`;
const day = (iso, opt) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('fr-FR', opt);
const dShort = (iso) => day(iso, { day: 'numeric', month: 'short' });
const dWeek = (iso) => day(iso, { weekday: 'short', day: 'numeric', month: 'short' });
const dLong = (iso) => day(iso, { weekday: 'long', day: 'numeric', month: 'long' });
const hm = (dt) => dt.slice(11, 16);
const dur = (min) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const today = api.todayISO();
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* indisponible */ } };
const CABIN = { ECONOMY: 'Économique', PREMIUM_ECONOMY: 'Premium', BUSINESS: 'Affaires', FIRST: 'Première' };
const PAX = { ADULT: 'Adulte', CHILD: 'Enfant · 2 à 11 ans', HELD_INFANT: 'Bébé · moins de 2 ans' };

/* ---------- Icônes ---------- */
const P = {
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  takeoff: '<path d="M2 22h20"/><path d="M6.4 17.4 4 17l-2-4 1.1-.6a2 2 0 0 1 1.8 0l.2.1a2 2 0 0 0 1.8 0L8 12 5 6l.9-.5a2 2 0 0 1 2.1.2l4 3a2 2 0 0 0 2.1.2l4.2-2.1a2.4 2.4 0 0 1 1.7-.2L21 7a1.4 1.4 0 0 1 .9 2l-.4.8a2.4 2.4 0 0 1-1.1 1.1L7.6 17.2a2 2 0 0 1-1.2.2Z"/>',
  back: '<path d="M15 18 9 12l6-6"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  arrows: '<path d="M4 8h14m0 0-4-4m4 4-4 4M20 16H6m0 0 4-4m-4 4 4 4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  sliders: '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  seat: '<path d="M3.2 7.6C2.2 6.2 1.8 4.7 2.4 3.5c.9-1.6 3.3-1.6 4.3-.2.5.7.6 1.5.8 2.4L8.3 10"/><path d="M4.9 10.8 7.9 17"/><path d="M7.8 11h6.8"/><path d="M8 11.2 9.4 14.5H13"/><path d="M15.3 14.5h3.2c.6 0 1.1.5 1.1 1.1v.4a1.7 1.7 0 0 1-1.7 1.7H9.3a1.7 1.7 0 0 1-1.4-.7"/><path d="M8.6 18.6h9.2l.5 2.1a1 1 0 0 1-1 1.2H9.1a1 1 0 0 1-1-1.2Z"/><rect x="16.6" y="2.6" width="3.8" height="6" rx="1.9"/>', // siège d'avion vu de côté, avec le hublot
  bag: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ticket: '<path d="M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4V7Z"/><path d="M15 7v2m0 3v2m0 3v2"/>',
  bed: '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4M12 4v6M2 18h20"/>',
  pin: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  wifi: '<path d="M5 12.5a11 11 0 0 1 14 0M1.4 9a16 16 0 0 1 21.2 0M8.5 16.1a6 6 0 0 1 7 0M12 20h.01"/>',
  pool: '<path d="M2 20c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1M2 16c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1M8 13V5a2 2 0 0 1 4 0M16 13V5a2 2 0 0 0-4 0M8 9h8"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  car: '<path d="M5 17h14M3 17v-5l2-5h14l2 5v5M7 17a2 2 0 1 0 4 0M13 17a2 2 0 1 0 4 0"/>',
  gym: '<path d="M6 5v14M18 5v14M2 9v6M22 9v6M6 12h12"/>',
  spa: '<path d="M12 22c5 0 9-4 9-9-5 0-9 4-9 9Zm0 0c-5 0-9-4-9-9 5 0 9 4 9 9Zm0-9c0-4 2-8 0-11-2 3 0 7 0 11Z"/>',
  snow: '<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/>',
  bus: '<rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16M8 19v2M16 19v2"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18"/>',
  trash2: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  family: '<circle cx="9" cy="7" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17.5" cy="9.5" r="2.4"/><path d="M15.5 20a4.6 4.6 0 0 1 6.5-4.2"/>',
  // filtres : moments de la journée et classes de cabine
  sunrise: '<path d="M12 2v8"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m8 6 4-4 4 4"/><path d="M16 18a4 4 0 0 0-8 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  cloudsun: '<path d="M12 10V2"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m16 6-4 4-4-4"/><path d="M16 18a4 4 0 0 0-8 0"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  seatEco: '<path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3"/><path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0Z"/><path d="M5 18v2"/><path d="M19 18v2"/>',
  seatPlus: '<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z"/><path d="M4 18v2"/><path d="M20 18v2"/><path d="M12 4v9"/>',
  seatBiz: '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/>',
  seatFirst: '<path d="M11.56 3.27a.5.5 0 0 1 .88 0l2.95 5.6a1 1 0 0 0 1.52.3l4.27-3.67a.5.5 0 0 1 .8.52l-2.84 10.25a1 1 0 0 1-.96.73H5.81a1 1 0 0 1-.96-.73L2.02 6.02a.5.5 0 0 1 .8-.52l4.27 3.67a1 1 0 0 0 1.52-.3z"/><path d="M5 21h14"/>',
  wide: '<path d="m18 8 4 4-4 4"/><path d="M2 12h20"/><path d="m6 8-4 4 4 4"/>',
  refund: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h8"/>',
  calendarDay: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
  phone: '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  logout: '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  briefcase: '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M8 10h8"/><path d="M8 18h8"/><path d="M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
  suitcase: '<path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2"/><path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14"/><path d="M10 20h4"/><circle cx="16" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  sofa: '<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z"/><path d="M4 18v2"/><path d="M20 18v2"/><path d="M12 4v9"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  calclock: '<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h5"/><path d="M17.5 17.5 16 16.3V14"/><circle cx="16" cy="16" r="6"/>',
  xcircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>'
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
const ARC = '<svg class="arc" viewBox="0 0 100 30" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M2 28C25 2 75 2 98 28" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/></svg>';
/* Pare-brise de l'avion (écran des sièges) : image du ciel vu du cockpit, transparente autour */
const WINDSHIELD = '<div class="windshield" aria-hidden="true"></div>';
const AMEN_ICON = { WIFI: 'wifi', POOL: 'pool', RESTAURANT: 'food', PARKING: 'car', FITNESS_CENTER: 'gym', SPA: 'spa', AIR_CONDITIONING: 'snow', AIRPORT_SHUTTLE: 'bus', ROOM_SERVICE: 'bell' };

/* ---------- État ---------- */
const S = {
  mode: 'flights',
  search: load('dzfly-app-search', null) || { v: 2, origin: 'ALG', destination: '', trip: 'one', departure: api.addDays(today, 14), returnDate: api.addDays(today, 21), adults: 1, children: 0, infants: 0, cabin: 'ECONOMY' },
  stay: load('dzfly-app-stay', null) || { city: 'IST', checkIn: api.addDays(today, 14), checkOut: api.addDays(today, 17), adults: 2, rooms: 1 }
};
if (S.search.v !== 2) { S.search.v = 2; S.search.destination = ''; }
if (S.search.departure < today) { S.search.departure = api.addDays(today, 14); S.search.returnDate = api.addDays(today, 21); }
if (S.search.returnDate <= S.search.departure) S.search.returnDate = api.addDays(S.search.departure, 7);
if (S.stay.checkIn < today) { S.stay.checkIn = api.addDays(today, 14); S.stay.checkOut = api.addDays(today, 17); }
let F = null; // réservation de vol en cours
let H = null; // réservation d'hôtel en cours
const persist = () => { save('dzfly-app-search', S.search); save('dzfly-app-stay', S.stay); };
const paxCount = (s) => s.adults + s.children + s.infants;
/* « Alger (ALG) » partout : la ville en entier, le code IATA entre parenthèses en noir plus clair */
const apCity = (code) => api.airport(code)?.city || code;
const placeH = (code) => `${esc(apCity(code))} <span class="code-l">(${code})</span>`;
const placeT = (code) => `${apCity(code)} (${code})`;
const paxShort = (s) => `${plural(paxCount(s), 'passager', 'passagers')} · ${CABIN[s.cabin]}`;

/* ---------- Petits composants ---------- */
let toastTimer;
function toast(msg) {
  let t = $('#dz-toast');
  if (!t) { t = node('<div id="dz-toast" class="dz-msg" role="status"></div>'); document.body.append(t); }
  t.textContent = msg;
  t.hidden = false;
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2800);
}
/* Logo officiel de la compagnie, rangé dans l'app (app/assets/airlines/<code IATA>.png, 96 × 96).
   Rien ne vient du réseau, et init() les décode tous pendant l'écran de démarrage :
   ils s'affichent en même temps que la carte. Si un code n'a pas de logo, on garde les initiales. */
const logoUrl = (code) => `app/assets/airlines/${encodeURIComponent(code)}.png`;
const LOGOS = new Set('6E A3 AA AC AF AH AI AK AM AT AV AY AZ BA BG CA CM CX CZ DL DT EK ET EY FR FZ G3 G9 GA GF HF IB JL KE KL KP KQ KU LA LH LO LX ME MH MS MU NH NZ OS PC PK PR QF QR RJ SA SK SN SQ SU SV TG TK TO TP TU U2 UA UL VN VY W6 WB WY'.split(' '));
const logoCache = [];
// on y ajoute les images du bloc « Prêt à changer d'horizon » : l'avion est prêt avant qu'on arrive au bloc
const TAKEOFF_IMAGES = ['assets/takeoff-plane.webp', 'app/assets/takeoff-contrails.webp', 'assets/takeoff-clouds.webp'];
const preloadLogos = () => Promise.all([...[...LOGOS].map(logoUrl), ...TAKEOFF_IMAGES].map((src) => { const i = new Image(); i.src = src; logoCache.push(i); return i.decode().catch(() => {}); }));
const badge = (c) => `<span class="al-badge" style="--c:${c.color}">${esc(c.code)}${LOGOS.has(c.code) ? `<img class="al-logo" src="${logoUrl(c.code)}" alt="" decoding="sync">` : ''}</span>`;
const appBar = (title, right = '', cls = '') => `<header class="ab ${cls}"><button class="icon-btn" type="button" data-back aria-label="Retour">${ic('back')}</button><h1>${esc(title)}</h1><span>${right}</span></header>`;
function barcodeBars(seed) {
  const r = api.rng(seed); const bars = []; let x = 0;
  while (x < 280) { const w = 1 + Math.floor(r() * 3); bars.push([x, w]); x += w + 1 + Math.floor(r() * 3); }
  return bars;
}
const barcodeSVG = (seed) => {
  const bars = barcodeBars(seed); const w = bars[bars.length - 1][0] + bars[bars.length - 1][1];
  return `<svg class="barcode" viewBox="0 0 ${w} 60" preserveAspectRatio="none" role="img" aria-label="Code-barres"><g fill="#0f1f38">${bars.map(([x, bw]) => `<rect x="${x}" width="${bw}" height="60"/>`).join('')}</g></svg>`;
};

/* Pastille « voyages à venir » sur l'onglet Voyages de la barre */
const updateBadge = () => {
  const now = new Date().toISOString().slice(0, 19);
  window.DZTabbar?.badge(api.listBookings().filter((b) => b.sortDate >= now).length);
};

/* Boutons : léger enfoncement au toucher */
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.lg-btn');
  if (!b || b.disabled) return;
  b.classList.add('is-pressed');
  const up = () => { b.classList.remove('is-pressed'); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
});

/* Téléchargement (Android et iPhone : enregistré par l'application ; navigateur : téléchargement) */
async function downloadDataURL(name, url) {
  if (!window.DZFlyNative && navigator.canShare) {
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], name, { type: blob.type || 'image/png' });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'DZ FLY' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
}

/* ---------- Feuilles (bas d'écran) ---------- */
const sheet = $('#dz-sheet');
function openSheet(html, mount, variant = '') {
  sheet.className = `sheet ${variant}`.trim(); // variant : « sheet--filters » pour le panneau de filtres en verre
  sheet.innerHTML = `<div class="sh-grip"></div><div class="sh-wrap" style="display:contents">${html}</div>`;
  if (!sheet.open) sheet.showModal();
  mount?.($('.sh-wrap', sheet));
}
const closeSheet = () => { if (sheet.open) sheet.close(); };
sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('[data-close]')) closeSheet(); });
const sheetHead = (title) => `<div class="sh-head"><h3 id="dz-sheet-title">${esc(title)}</h3><button class="icon-btn" type="button" data-close aria-label="Fermer">${ic('close')}</button></div>`;
function optionsSheet(title, options, current, onPick) {
  openSheet(`${sheetHead(title)}<div class="sh-body opt-list">${options.map(([v, label]) => `<button type="button" data-v="${esc(v)}" class="${v === current ? 'is-on' : ''}">${esc(label)}${ic('check')}</button>`).join('')}</div>`, (w) => {
    w.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; onPick(b.dataset.v); closeSheet(); });
  });
}

/* ---------- Navigation entre écrans (pile + historique : bouton retour Android) ---------- */
const screensEl = $('#dz-screens');
const stack = [];
const SCREENS = {};
let pending = null;
function push(name, params = {}) {
  const def = SCREENS[name];
  const el = def.render(params);
  el.classList.add('scr');
  if (def.tab) el.classList.add('scr--tab');
  screensEl.append(el);
  const prev = stack[stack.length - 1];
  stack.push({ name, el, def, params });
  requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('is-in'); prev?.el.classList.add('is-under'); }));
  history.pushState({ dz: stack.length }, '');
  chrome();
  def.mounted?.(el, params);
}
function popTo(depth) {
  while (stack.length > depth) {
    const top = stack.pop();
    top.el.classList.remove('is-in');
    top.el.classList.add('is-out');
    setTimeout(() => top.el.remove(), 460);
  }
  const top = stack[stack.length - 1];
  if (top) { top.el.classList.remove('is-under'); top.el._refresh?.(); }
  chrome();
}
addEventListener('popstate', (e) => {
  popTo(e.state?.dz ?? 0);
  if (pending && !stack.length) { const f = pending; pending = null; setTimeout(f, 30); }
});
const back = () => history.back();
function toHome(then) {
  closeSheet();
  if (!stack.length) { then?.(); return; }
  pending = then || null;
  history.go(-stack.length);
}
function chrome() {
  const top = stack[stack.length - 1];
  const first = document.documentElement.classList.contains('dz-first');
  window.DZTabbar?.hide(first || Boolean(top && !top.def.tab));
  window.DZTabbar?.select(top?.def.tab || 'explore');
  // l'accueil ne défile plus derrière un écran ouvert, et ses animations se mettent en pause.
  // Il reste affiché dessous : le masquer obligeait à tout redessiner au retour, d'où un accroc.
  document.documentElement.classList.toggle('dz-lock', Boolean(top));
}
document.addEventListener('click', (e) => { if (e.target.closest('.scr [data-back]')) back(); });

/* Onglets de la barre du bas */
function tab(name) {
  const top = stack[stack.length - 1];
  if ((name === 'trips' || name === 'help' || name === 'profile') && top?.name === name) return;
  if (name === 'explore') { toHome(); return; }
  if (name !== 'flights' && name !== 'stays' && !SCREENS[name]) { toHome(); return; } // onglet inconnu : retour à l'accueil plutôt qu'un écran vide
  if (name === 'flights' || name === 'stays') {
    const changed = S.mode !== name;
    S.mode = name; // la bulle de la barre va directement au bon onglet
    toHome(() => setMode(name, changed));
  } else toHome(() => push(name));
}
window.DZApp = { tab };

/* ---------- Accueil ---------- */
const home = $('#dz-home');
const zone = $('#search');
/* Le sélecteur Vols / Hébergement reste en haut quand on fait défiler l'accueil ;
   son fond en verre mat n'apparaît qu'une fois collé, pour rester lisible au-dessus du contenu. */
{
  const bar = $('.svc');
  if (bar) {
    let ticking = false;
    const check = () => {
      ticking = false;
      const stuck = bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 0.5 && scrollY > 4;
      if (bar.classList.contains('is-stuck') !== stuck) bar.classList.toggle('is-stuck', stuck);
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } }, { passive: true });
    check();
  }
}
function setMode(mode, force = false) {
  const changed = force || S.mode !== mode;
  S.mode = mode;
  home.dataset.mode = mode;
  $('#home-title').textContent = mode === 'flights' ? 'Où voulez-vous partir ?' : 'Où voulez-vous séjourner ?';
  const svc = $('.svc');
  if (svc) { svc.dataset.mode = mode; $$('.svc-btn', svc).forEach((b) => { const on = b.dataset.svc === mode; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); }); }
  if (changed) { renderSearch(); renderOffers(); }
  if (scrollY > 10) window.scrollTo({ top: 0, behavior: 'smooth' });
  chrome();
}
/* Tant qu'aucune destination n'est choisie, le bouton « À » fait défiler des idées de voyage,
   une toutes les 2,2 s. Il s'arrête quand l'accueil est recouvert ou que l'app passe en arrière-plan. */
const ROLL = ['IST', 'CDG', 'DXB', 'BCN', 'JED', 'CAI', 'DOH', 'KUL', 'MAD', 'TUN', 'LHR', 'FCO'];
let rollTimer = 0; let rollAt = 0;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const rollCodes = () => ROLL.filter((c) => c !== S.search.origin && api.airport(c));
function rollItem(i) {
  const list = rollCodes();
  const code = list[i % list.length];
  return `<span class="sc-roll-item"><strong>${esc(code)}</strong><span>${esc(api.airport(code)?.city || '')}</span></span>`;
}
function startRoll() {
  rollAt = 0;
  rollTimer = setInterval(() => {
    const box = $('.sc-roll', zone);
    if (!box) { clearInterval(rollTimer); return; }
    if (document.hidden || document.documentElement.classList.contains('dz-lock')) return;
    rollAt++;
    const old = box.firstElementChild;
    box.insertAdjacentHTML('beforeend', rollItem(rollAt));
    const next = box.lastElementChild;
    if (reduceMotion.matches) { old?.remove(); return; }
    next.classList.add('is-in');
    if (old) { old.classList.replace('is-in', 'is-out') || old.classList.add('is-out'); setTimeout(() => old.remove(), 460); }
  }, 2200);
}
function renderSearch(err = '') {
  if (S.mode === 'stays') return renderStaySearch(err);
  const s = S.search;
  const O = api.airport(s.origin);
  const D = api.airport(s.destination);
  clearInterval(rollTimer);
  zone.innerHTML = `<div class="card sc">
    <div class="sc-route">
      <button class="sc-ap" type="button" data-pick="origin"><small>De</small><strong>${esc(s.origin)}</strong><span>${esc(O?.city || 'Choisir')}</span></button>
      <button class="sc-mid" type="button" data-swap aria-label="Inverser le départ et l’arrivée">${ARC}<span class="sc-plane">${ic('plane')}</span></button>
      ${D ? `<button class="sc-ap sc-ap--to" type="button" data-pick="destination"><small>À</small><strong>${esc(s.destination)}</strong><span>${esc(D.city)}</span></button>`
        : `<button class="sc-ap sc-ap--to is-empty" type="button" data-pick="destination" aria-label="Choisir la destination"><small>À</small><span class="sc-roll" aria-hidden="true">${rollItem(0)}</span></button>`}
    </div>
    <div class="sc-opts">
      <button class="sc-opt" type="button" data-trip>${ic('arrows')}<span>${s.trip === 'round' ? 'Aller-retour' : 'Aller simple'}</span></button>
      <button class="sc-opt" type="button" data-pax>${ic('users')}<span>${plural(paxCount(s), 'passager', 'passagers')}<small>${CABIN[s.cabin]}</small></span></button>
      <label class="sc-opt">${ic('calendar')}<span>${dShort(s.departure)}<small>${day(s.departure, { weekday: 'long' })}</small></span><input type="date" data-date="departure" min="${today}" value="${s.departure}" aria-label="Date de départ"></label>
    </div>
    ${s.trip === 'round' ? `<div class="sc-opts sc-opts--2"><label class="sc-opt">${ic('calendar')}<span>Retour le ${dShort(s.returnDate)}<small>${day(s.returnDate, { weekday: 'long' })}</small></span><input type="date" data-date="returnDate" min="${api.addDays(s.departure, 1)}" value="${s.returnDate}" aria-label="Date de retour"></label><button class="sc-opt" type="button" data-trip>${ic('close')}<span>Aller simple</span></button></div>` : ''}
    ${err ? `<p class="sc-error" role="alert">${esc(err)}</p>` : ''}
    <button class="lg-btn lg-btn--blue" type="button" data-search>${ic('search')}<span>Rechercher des vols</span></button>
  </div>`;
  if (!D) startRoll();
}
function renderStaySearch(err = '') {
  const st = S.stay;
  const C = api.airport(st.city);
  const nights = Math.max(1, Math.round((new Date(st.checkOut) - new Date(st.checkIn)) / 864e5));
  clearInterval(rollTimer);
  zone.innerHTML = `<div class="card sc">
    <button class="sc-dest" type="button" data-pick="city">${ic('pin')}<div><small>Destination</small><strong>${esc(C?.city || 'Choisir une ville')}</strong><span>${esc(C ? `${C.country} · ${C.code}` : '')}</span></div></button>
    <div class="sc-opts">
      <label class="sc-opt">${ic('calendar')}<span>${dShort(st.checkIn)}<small>Arrivée</small></span><input type="date" data-date="checkIn" min="${today}" value="${st.checkIn}" aria-label="Date d’arrivée"></label>
      <label class="sc-opt">${ic('calendar')}<span>${dShort(st.checkOut)}<small>${plural(nights, 'nuit', 'nuits')}</small></span><input type="date" data-date="checkOut" min="${api.addDays(st.checkIn, 1)}" value="${st.checkOut}" aria-label="Date de départ"></label>
      <button class="sc-opt" type="button" data-guests>${ic('users')}<span>${plural(st.adults, 'voyageur', 'voyageurs')}<small>${plural(st.rooms, 'chambre', 'chambres')}</small></span></button>
    </div>
    ${err ? `<p class="sc-error" role="alert">${esc(err)}</p>` : ''}
    <button class="lg-btn lg-btn--blue" type="button" data-search-stay>${ic('search')}<span>Rechercher un hébergement</span></button>
  </div>`;
}
const OFFER_DEST = [['CDG', 'assets/destination-paris.webp'], ['IST', 'assets/destination-istanbul.webp'], ['DXB', 'assets/dubai.jpg'], ['BCN', 'assets/destination-barcelone.webp'], ['JED', 'assets/destination-djeddah.webp'], ['CAI', 'assets/destination-le-caire.webp'], ['DOH', 'assets/destination-doha.webp'], ['KUL', 'assets/destination-kuala-lumpur.webp']];
const STAY_CITIES = [['IST', 'assets/istanbul.jpg'], ['DXB', 'assets/dubai.jpg'], ['CDG', 'assets/paris.jpg'], ['DPS', 'assets/bali.jpg'], ['ALG', 'assets/menu-alger.webp'], ['BCN', 'assets/destination-barcelone.webp']];
/* Les cartes déjà construites sont gardées : en repassant de Vols à Hébergement, on remet les mêmes
   éléments (photos déjà décodées) au lieu de tout reconstruire. */
const offerCache = new Map();
function showOffers(row, key, html) {
  let nodes = offerCache.get(key);
  if (!nodes) {
    const box = document.createElement('div');
    box.innerHTML = html;
    nodes = [...box.children];
    offerCache.set(key, nodes);
  }
  row.replaceChildren(...nodes);
  row.scrollLeft = 0;
}
async function renderOffers() {
  const row = $('#offer-row');
  const key = S.mode === 'flights' ? `f|${S.search.origin}|${S.search.departure}` : `s|${S.stay.checkIn}|${S.stay.checkOut}|${S.stay.adults}|${S.stay.rooms}`;
  if (S.mode === 'flights') {
    const from = S.search.origin;
    $('#offers-title').textContent = 'Offres de vols';
    $('#offers-sub').textContent = `Depuis ${api.airport(from)?.city || from} · ${dShort(S.search.departure)}`;
    if (offerCache.has(key)) { showOffers(row, key); return; }
    showOffers(row, key, OFFER_DEST.filter(([c]) => c !== from).map(([code, img]) => {
      const res = api.flightOffersSync({ originLocationCode: from, destinationLocationCode: code, departureDate: S.search.departure, adults: 1, travelClass: 'ECONOMY' });
      const v = res.data.map(api.viewOffer).sort((a, b) => a.total - b.total)[0];
      if (!v) return '';
      return `<button class="dz-offer" type="button" data-offer="${code}"><img src="${img}" alt="" loading="lazy" decoding="async">
        <span class="offer-top"><span class="glass-pill">${ic('plane')}${esc(v.carrier.name)}</span><span class="glass-pill">${money(v.total)}</span></span>
        <span class="offer-bottom glass-dark"><span><b>${hm(v.dep)}</b><small>${placeH(v.from)} · ${dShort(v.dep)}</small></span><span class="ob-mid">${ic('plane')}${dur(v.minutes)}</span><span class="ob-r"><b>${hm(v.arr)}</b><small>${placeH(v.to)} · ${dShort(v.arr)}</small></span></span></button>`;
    }).join(''));
  } else {
    $('#offers-title').textContent = 'Séjours à la une';
    $('#offers-sub').textContent = `${dShort(S.stay.checkIn)} → ${dShort(S.stay.checkOut)}`;
    if (offerCache.has(key)) { showOffers(row, key); return; }
    const cards = await Promise.all(STAY_CITIES.map(async ([code, img]) => {
      const res = await api.searchHotelOffers({ cityCode: code, checkInDate: S.stay.checkIn, checkOutDate: S.stay.checkOut, adults: S.stay.adults, roomQuantity: S.stay.rooms }, { delay: 0 });
      const best = res.data.map((h) => ({ h, night: +h.offers[0].price.variations.average.base })).sort((a, b) => a.night - b.night)[0];
      const C = api.airport(code);
      if (!best) return '';
      return `<button class="dz-offer" type="button" data-hoffer="${code}"><img src="${img}" alt="" loading="lazy" decoding="async">
        <span class="offer-top"><span class="glass-pill">${ic('bed')}${esc(C.city)}</span><span class="glass-pill">dès ${money(best.night)}</span></span>
        <span class="offer-bottom glass-dark"><span><b>${esc(best.h.hotel.displayName)}</b><small>${'★'.repeat(+best.h.hotel.rating)} · ${best.h.hotel.reviewScore}/10 · par nuit</small></span></span></button>`;
    }));
    if (S.mode === 'stays') showOffers(row, key, cards.join(''));
  }
}
function checkFlight(s) {
  if (!s.destination) return 'Choisissez votre destination.';
  if (!api.airport(s.origin) || !api.airport(s.destination)) return 'Choisissez l’aéroport de départ et la destination.';
  if (s.origin === s.destination) return 'Le départ et l’arrivée doivent être différents.';
  if (s.departure < today) return 'La date de départ est déjà passée.';
  if (s.trip === 'round' && s.returnDate <= s.departure) return 'La date de retour doit être après le départ.';
  if (s.infants > s.adults) return 'Chaque bébé doit voyager avec un adulte.';
  return '';
}
function startFlightSearch() {
  const err = checkFlight(S.search);
  if (err) { renderSearch(err); return; }
  persist();
  push('results', { search: { ...S.search } });
}
function startStaySearch() {
  const st = S.stay;
  let err = '';
  if (!api.airport(st.city)) err = 'Choisissez une destination.';
  else if (st.checkIn < today) err = 'La date d’arrivée est déjà passée.';
  else if (st.checkOut <= st.checkIn) err = 'La date de départ doit être après l’arrivée.';
  if (err) { renderStaySearch(err); return; }
  persist();
  push('hotels', { stay: { ...st } });
}
function chooseDestination(code) {
  if (S.mode === 'stays') S.stay.city = code;
  else {
    if (S.search.origin === code) S.search.origin = code === 'ALG' ? 'ORN' : 'ALG';
    S.search.destination = code;
  }
  persist();
  renderSearch();
  scrollToElement(zone);
  const card = $('.sc', zone);
  card?.animate([{ transform: 'scale(.97)', boxShadow: '0 0 0 3px #1667f0' }, { transform: 'none', boxShadow: '0 0 0 0 #1667f0' }], { duration: 700, easing: 'cubic-bezier(.3,1.45,.5,1)' });
}
home.addEventListener('click', (e) => {
  const t = e.target;
  const pick = t.closest('[data-pick]');
  if (pick) { pickAirport(pick.dataset.pick); return; }
  if (t.closest('[data-swap]')) {
    const s = S.search;
    if (!s.destination) { pickAirport('destination'); return; }
    [s.origin, s.destination] = [s.destination, s.origin];
    persist();
    const mid = t.closest('[data-swap]');
    mid.classList.toggle('is-swapped');
    setTimeout(() => { renderSearch(); renderOffers(); }, 260);
    return;
  }
  if (t.closest('[data-trip]')) { S.search.trip = S.search.trip === 'round' ? 'one' : 'round'; persist(); renderSearch(); return; }
  if (t.closest('[data-pax]')) { paxSheet(); return; }
  if (t.closest('[data-guests]')) { guestsSheet(); return; }
  if (t.closest('[data-search]')) { startFlightSearch(); return; }
  if (t.closest('[data-search-stay]')) { startStaySearch(); return; }
  const offer = t.closest('[data-offer]');
  if (offer) { S.search.destination = offer.dataset.offer; S.search.trip = 'one'; persist(); renderSearch(); startFlightSearch(); return; }
  const hoffer = t.closest('[data-hoffer]');
  if (hoffer) { S.stay.city = hoffer.dataset.hoffer; persist(); renderSearch(); startStaySearch(); return; }
  const dest = t.closest('.destination[data-destination]');
  if (dest) { e.preventDefault(); chooseDestination(dest.dataset.destination); return; }
  const svc = t.closest('a[data-service]');
  if (svc && S.mode !== 'flights') setMode('flights');
});
home.addEventListener('change', (e) => {
  const inp = e.target.closest('input[data-date]');
  if (!inp || !inp.value) return;
  const k = inp.dataset.date;
  if (k === 'departure' || k === 'returnDate') {
    S.search[k] = inp.value < today ? today : inp.value;
    if (S.search.returnDate <= S.search.departure) S.search.returnDate = api.addDays(S.search.departure, 7);
    renderSearch(); renderOffers();
  } else {
    S.stay[k] = inp.value < today ? today : inp.value;
    if (S.stay.checkOut <= S.stay.checkIn) S.stay.checkOut = api.addDays(S.stay.checkIn, 3);
    renderSearch(); renderOffers();
  }
  persist();
});

/* Choix d'aéroport : tous les aéroports du monde (recherche par ville, code, nom ou pays) */
const POPULAR = ['ALG', 'ORN', 'CZL', 'AAE', 'BJA', 'TLM', 'CDG', 'ORY', 'MRS', 'LYS', 'IST', 'DXB', 'TUN', 'CMN', 'JED', 'MED', 'DOH', 'CAI', 'BCN', 'MAD', 'LHR', 'FCO', 'YUL', 'JFK', 'KUL', 'BKK'];
const apItem = (a) => `<button class="ap" type="button" data-code="${a.code}"><span class="ap-code">${a.code}</span><span><b>${esc(a.city)}</b><small>${esc(a.name)} · ${esc(a.country)}</small></span>${ic('right')}</button>`;
function pickAirport(field) {
  const title = { origin: 'Aéroport de départ', destination: 'Destination', city: 'Ville du séjour' }[field];
  openSheet(`${sheetHead(title)}
    <label class="sh-search">${ic('search')}<input type="search" placeholder="Ville, aéroport, pays ou code" autocomplete="off" enterkeyhint="search" aria-label="Rechercher un aéroport"></label>
    <div class="sh-body" role="listbox"></div>`, (w) => {
    const input = $('input', w);
    const list = $('.sh-body', w);
    const show = (items, label) => {
      list.innerHTML = `<p class="sh-sub">${esc(label)}</p>` + (items.length ? items.map(apItem).join('') : `<div class="empty">${ic('search')}<h3>Aucun aéroport trouvé</h3><p>Essayez le nom de la ville ou le code à 3 lettres.</p></div>`);
    };
    show(POPULAR.map(api.airport).filter(Boolean), 'Destinations populaires');
    let timer;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const q = input.value.trim();
        if (!q) { show(POPULAR.map(api.airport).filter(Boolean), 'Destinations populaires'); return; }
        const res = await api.searchLocations(q);
        show(res.data.map((l) => api.airport(l.iataCode)).filter(Boolean), `${plural(res.data.length, 'résultat', 'résultats')} dans le monde`);
      }, 120);
    });
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-code]');
      if (!b) return;
      const code = b.dataset.code;
      if (field === 'city') S.stay.city = code;
      else {
        const other = field === 'origin' ? 'destination' : 'origin';
        if (S.search[other] === code) S.search[other] = S.search[field] || (field === 'destination' ? (code === 'ALG' ? 'ORN' : 'ALG') : '');
        S.search[field] = code;
      }
      persist();
      closeSheet();
      renderSearch();
      renderOffers();
    });
  });
}
function stepper(key, label, sub, value, min, max) {
  return `<div class="stepper"><div><b>${label}</b><small>${sub}</small></div><div class="st-ctl"><button type="button" data-step="${key}" data-d="-1" ${value <= min ? 'disabled' : ''} aria-label="Moins">−</button><output>${value}</output><button type="button" data-step="${key}" data-d="1" ${value >= max ? 'disabled' : ''} aria-label="Plus">+</button></div></div>`;
}
function paxSheet() {
  const d = { adults: S.search.adults, children: S.search.children, infants: S.search.infants, cabin: S.search.cabin };
  const body = () => `${stepper('adults', 'Adultes', '12 ans et plus', d.adults, 1, 9 - d.children - d.infants)}
    ${stepper('children', 'Enfants', '2 à 11 ans', d.children, 0, 9 - d.adults - d.infants)}
    ${stepper('infants', 'Bébés', 'Moins de 2 ans, sur les genoux', d.infants, 0, Math.min(d.adults, 9 - d.adults - d.children))}
    <p class="sh-sub">Classe</p>
    <div class="opt-list">${Object.entries(CABIN).map(([k, v]) => `<button type="button" data-cabin="${k}" class="${d.cabin === k ? 'is-on' : ''}">${v}${ic('check')}</button>`).join('')}</div>
    <button class="lg-btn lg-btn--blue" type="button" data-ok>Valider</button>`;
  openSheet(`${sheetHead('Passagers et classe')}<div class="sh-body"></div>`, (w) => {
    const b = $('.sh-body', w);
    b.innerHTML = body();
    b.addEventListener('click', (e) => {
      const st = e.target.closest('[data-step]');
      if (st) { d[st.dataset.step] += +st.dataset.d; b.innerHTML = body(); return; }
      const cb = e.target.closest('[data-cabin]');
      if (cb) { d.cabin = cb.dataset.cabin; b.innerHTML = body(); return; }
      if (e.target.closest('[data-ok]')) { Object.assign(S.search, d); persist(); closeSheet(); renderSearch(); }
    });
  });
}
function guestsSheet() {
  const d = { adults: S.stay.adults, rooms: S.stay.rooms };
  const body = () => `${stepper('adults', 'Voyageurs', 'Adultes et enfants', d.adults, 1, 9)}${stepper('rooms', 'Chambres', 'Jusqu’à 5 chambres', d.rooms, 1, Math.min(5, d.adults))}
    <button class="lg-btn lg-btn--blue" type="button" data-ok>Valider</button>`;
  openSheet(`${sheetHead('Voyageurs et chambres')}<div class="sh-body"></div>`, (w) => {
    const b = $('.sh-body', w);
    b.innerHTML = body();
    b.addEventListener('click', (e) => {
      const st = e.target.closest('[data-step]');
      if (st) { d[st.dataset.step] += +st.dataset.d; if (d.rooms > d.adults) d.rooms = d.adults; b.innerHTML = body(); return; }
      if (e.target.closest('[data-ok]')) { Object.assign(S.stay, d); persist(); closeSheet(); renderSearch(); renderOffers(); }
    });
  });
}

/* ---------- Résultats de vols (« Vols disponibles ») ---------- */
const flightParams = (s, date = s.departure) => ({
  originLocationCode: s.origin, destinationLocationCode: s.destination, departureDate: date,
  returnDate: s.trip === 'round' ? s.returnDate : undefined, adults: s.adults, children: s.children, infants: s.infants,
  travelClass: s.cabin, max: 14
});
const dayShift = (a, b) => { const d = Math.round((new Date(b.slice(0, 10)) - new Date(a.slice(0, 10))) / 864e5); return d > 0 ? `<sup>+${d}</sup>` : ''; };
/* ---------- Filtres des résultats ----------
   Un seul panneau en verre pour trier et filtrer. Tout se calcule sur le téléphone à partir des offres
   au format Amadeus : prix, classe, compagnies, escales, aéroports de chaque ville, horaires, bagages. */
const SORTS = [['best', 'Meilleure option'], ['price', 'Prix le plus bas'], ['duration', 'Plus rapide'], ['dep', 'Départ le plus tôt'], ['arr', 'Arrivée la plus tôt']];
const SLOTS = [[0, 6, 'moon'], [6, 12, 'sunrise'], [12, 18, 'sun'], [18, 24, 'cloudsun']];
const CABIN_TILES = [['ECONOMY', 'seatEco', 'Siège standard'], ['PREMIUM_ECONOMY', 'seatPlus', 'Plus de place'], ['BUSINESS', 'seatBiz', 'Siège-lit, salon'], ['FIRST', 'seatFirst', 'Suite privée']];
const WIDE_BODY = new Set(['333', '359', '789', '77W', '388']);
const STOP_OPTS = [['0', 'Direct'], ['1', '1 escale'], ['2', '2 escales +']];
const LAY_OPTS = [[0, 'Toutes'], [120, '≤ 2 h'], [180, '≤ 3 h'], [360, '≤ 6 h']];
const stopsKey = (n) => String(Math.min(n, 2));
const hourOf = (iso) => +iso.slice(11, 13) + +iso.slice(14, 16) / 60;
const inSlot = (k, iso) => { const h = hourOf(iso); return h >= SLOTS[k][0] && h < SLOTS[k][1]; };
const slotLabel = (k) => `${String(SLOTS[k][0]).padStart(2, '0')}:00 – ${String(SLOTS[k][1]).padStart(2, '0')}:00`;
function legInfo(it) {
  const s = it.segments;
  const stops = s.slice(0, -1).map((x, i) => ({ code: x.arrival.iataCode, minutes: Math.round((new Date(s[i + 1].departure.at) - new Date(x.arrival.at)) / 6e4) }));
  return {
    from: s[0].departure.iataCode, to: s[s.length - 1].arrival.iataCode, dep: s[0].departure.at, arr: s[s.length - 1].arrival.at,
    minutes: api.durationMinutes(it.duration), stops: stops.length, via: stops.map((x) => x.code), layovers: stops,
    maxLay: stops.length ? Math.max(...stops.map((x) => x.minutes)) : 0,
    wide: s.some((x) => WIDE_BODY.has(x.aircraft.code)), flight: `${s[0].carrierCode} ${s[0].number}`
  };
}
// offre prête pour les filtres et les cartes : la vue habituelle + le détail de chaque trajet
const withLegs = (v) => ({ ...v, legs: v.offer.itineraries.map(legInfo), refundable: v.carrier.type === 'full' || v.cabin === 'BUSINESS' || v.cabin === 'FIRST' });
const freshFilters = (cabin) => ({
  sort: 'best', cabin, pmin: null, pmax: null, carriers: new Set(), stops: new Set(), stopsBack: new Set(), lay: 0, via: new Set(),
  apDep: new Set(), apArr: new Set(), apBack: new Set(), out: new Set(), back: new Set(), outArr: false, backArr: false,
  bags: false, refund: false, noNight: false, sameDay: false, wide: false, maxH: null
});
const cloneFilters = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v instanceof Set ? new Set(v) : v]));
const isNight = (iso) => hourOf(iso) < 6;
function passes(x, f) {
  const [L, B] = x.legs;
  if (f.pmin != null && x.total < f.pmin) return false;
  if (f.pmax != null && x.total > f.pmax) return false;
  if (f.carriers.size && !f.carriers.has(x.carrier.code)) return false;
  if (f.stops.size && !f.stops.has(stopsKey(L.stops))) return false;
  if (B && f.stopsBack.size && !f.stopsBack.has(stopsKey(B.stops))) return false;
  if (f.lay && x.legs.some((l) => l.maxLay > f.lay)) return false;
  if (f.via.size && x.legs.some((l) => l.via.some((c) => !f.via.has(c)))) return false;
  if (f.apDep.size && !f.apDep.has(L.from)) return false;
  if (f.apArr.size && !f.apArr.has(L.to)) return false;
  if (B && f.apBack.size && !f.apBack.has(B.from)) return false;
  if (f.out.size && ![...f.out].some((k) => inSlot(+k, f.outArr ? L.arr : L.dep))) return false;
  if (B && f.back.size && ![...f.back].some((k) => inSlot(+k, f.backArr ? B.arr : B.dep))) return false;
  if (f.bags && !x.bags) return false;
  if (f.refund && !x.refundable) return false;
  if (f.noNight && x.legs.some((l) => isNight(l.dep) || isNight(l.arr))) return false;
  if (f.sameDay && x.legs.some((l) => l.arr.slice(0, 10) !== l.dep.slice(0, 10))) return false;
  if (f.wide && !x.legs.some((l) => l.wide)) return false;
  if (f.maxH && x.legs.some((l) => l.minutes > f.maxH * 60)) return false;
  return true;
}
function sortFlights(v, key) {
  if (!v.length) return v;
  const minP = Math.min(...v.map((x) => x.total)); const minD = Math.min(...v.map((x) => x.minutes));
  const score = (x) => x.total / minP + (x.minutes / minD) * 0.55;
  const fns = { best: (a, b) => score(a) - score(b), price: (a, b) => a.total - b.total, duration: (a, b) => a.minutes - b.minutes, dep: (a, b) => a.dep.localeCompare(b.dep), arr: (a, b) => a.arr.localeCompare(b.arr) };
  return [...v].sort(fns[key] || fns.best);
}
// nombre de filtres actifs, pour la pastille du bouton (la classe et le tri n'en sont pas)
function activeCount(f) {
  let n = f.pmin != null || f.pmax != null ? 1 : 0;
  for (const k of ['carriers', 'stops', 'stopsBack', 'via', 'apDep', 'apArr', 'apBack', 'out', 'back']) if (f[k].size) n++;
  for (const k of ['lay', 'bags', 'refund', 'noNight', 'sameDay', 'wide', 'maxH']) if (f[k]) n++;
  return n;
}
const cityOf = (code) => api.airport(code)?.city || code;

function filterSheet({ search, pool: pool0, filters, focus, onApply }) {
  const f = cloneFilters(filters);
  const round = search.trip === 'round';
  const poolFor = (cabin) => (cabin === search.cabin ? pool0 : api.flightOffersSync(flightParams({ ...search, cabin })).data.map(api.viewOffer).map(withLegs));
  let pool = poolFor(f.cabin);
  let moreCarriers = false;
  const fromPrice = (list) => (list.length ? `dès ${money(Math.min(...list.map((x) => x.total)))}` : null);
  const bounds = () => { const ps = pool.map((x) => x.total); return ps.length ? [Math.floor(Math.min(...ps) / 100) * 100, Math.ceil(Math.max(...ps) / 100) * 100] : [0, 0]; };
  const hours = () => { const m = pool.flatMap((x) => x.legs.map((l) => l.minutes)); return m.length ? [Math.floor(Math.min(...m) / 60), Math.ceil(Math.max(...m) / 60)] : [0, 0]; };
  const sec = (key, title, sub, inner) => `<section class="fs-sec" data-sec="${key}"><h4>${title}${sub ? `<small>${sub}</small>` : ''}</h4>${inner}</section>`;
  const row = (set, v, label, sub, lead = '') => `<button type="button" class="fs-row" data-set="${set}" data-v="${esc(v)}" aria-pressed="false" ${sub == null ? 'disabled' : ''}><span class="fs-box">${ic('check')}</span>${lead}<span class="fs-row-t">${label}<small>${sub ?? 'Aucun vol'}</small></span></button>`;
  const flag = (k, icon, label, sub) => `<button type="button" class="fs-row fs-row--switch" data-flag="${k}" aria-pressed="false"><span class="fs-ic">${ic(icon)}</span><span class="fs-row-t">${label}<small>${sub}</small></span><span class="fs-switch" aria-hidden="true"></span></button>`;
  const tile = (set, v, label, sub, icon = '') => `<button type="button" class="fs-tile" data-set="${set}" data-v="${v}" aria-pressed="false" ${sub == null ? 'disabled' : ''}>${icon ? ic(icon) : ''}<b>${label}</b><small>${sub ?? 'Aucun vol'}</small></button>`;
  const stopTiles = (set, legIdx) => `<div class="fs-tiles fs-tiles--3">${STOP_OPTS.map(([k, l]) => tile(set, k, l, fromPrice(pool.filter((x) => stopsKey(x.legs[legIdx].stops) === k)))).join('')}</div>`;
  const slotTiles = (set, legIdx, arrFlag) => `<div class="fs-tiles">${SLOTS.map((s, k) => tile(set, String(k), slotLabel(k), fromPrice(pool.filter((x) => inSlot(k, f[arrFlag] ? x.legs[legIdx].arr : x.legs[legIdx].dep))), s[2])).join('')}</div>
    <button type="button" class="fs-link" data-flag="${arrFlag}" aria-pressed="false"><span class="fs-mini-switch" aria-hidden="true"></span>Filtrer par heure d’arrivée</button>`;
  // aéroports : une section par ville dès qu'elle en compte plusieurs dans les résultats
  const airportSec = (key, set, codes, title) => {
    const uniq = [...new Set(codes)];
    if (uniq.length < 2) return '';
    const city = cityOf(uniq[0]);
    return sec(key, `${title} · ${esc(city)}`, `${uniq.length} aéroports`, `<div class="fs-list">${uniq.sort().map((c) => row(set, c, `${esc(api.airport(c)?.name || c)} <em>${c}</em>`, fromPrice(pool.filter((x) => (set === 'apDep' ? x.legs[0].from : set === 'apArr' ? x.legs[0].to : x.legs[1]?.from) === c)))).join('')}</div>`);
  };
  const build = () => {
    const [lo, hi] = bounds(); const [h0, h1] = hours();
    const n = 18; const bins = Array(n).fill(0);
    pool.forEach((x) => { bins[hi === lo ? 0 : Math.min(n - 1, Math.floor(((x.total - lo) / (hi - lo)) * n))]++; });
    const peak = Math.max(1, ...bins);
    const carriers = [...new Map(pool.map((x) => [x.carrier.code, x.carrier])).values()]
      .map((c) => ({ c, list: pool.filter((x) => x.carrier.code === c.code) }))
      .sort((a, b) => Math.min(...a.list.map((x) => x.total)) - Math.min(...b.list.map((x) => x.total)));
    const shown = moreCarriers ? carriers : carriers.slice(0, 5);
    const vias = [...new Set(pool.flatMap((x) => x.legs.flatMap((l) => l.via)))];
    const L0 = pool[0]?.legs[0];
    return `
      ${sec('sort', 'Trier par', '', `<div class="fs-seg">${SORTS.map(([k, l]) => `<button type="button" data-sort="${k}">${l}</button>`).join('')}</div>`)}
      ${sec('price', 'Prix', 'total, tous passagers', `<div class="fs-hist" aria-hidden="true">${bins.map((b, i) => `<i data-bin="${i}" style="--h:${b ? 22 + (b / peak) * 78 : 7}%"></i>`).join('')}</div>
        <div class="fs-range" data-lo="${lo}" data-hi="${hi}"><input type="range" data-p="min" min="${lo}" max="${hi}" step="100" value="${f.pmin ?? lo}" aria-label="Prix minimum"><input type="range" data-p="max" min="${lo}" max="${hi}" step="100" value="${f.pmax ?? hi}" aria-label="Prix maximum"></div>
        <div class="fs-range-l"><span data-pl="min"></span><span data-pl="max"></span></div>`)}
      ${sec('cabin', 'Classe', 'les prix changent avec la classe', `<div class="fs-tiles fs-tiles--cabin">${CABIN_TILES.map(([k, icon, sub]) => {
        const p = k === f.cabin ? pool : poolFor(k);
        return `<button type="button" class="fs-tile fs-tile--row" data-cabin="${k}" aria-pressed="false"><span class="fs-tile-ic">${ic(icon)}</span><span><b>${CABIN[k]}</b><small>${fromPrice(p) || sub}</small></span></button>`;
      }).join('')}</div>`)}
      ${sec('carrier', 'Compagnies', `${carriers.length} compagnie${carriers.length > 1 ? 's' : ''}`, `<div class="fs-list">${shown.map(({ c, list }) => row('carriers', c.code, esc(c.name), `${plural(list.length, 'vol', 'vols')} · ${fromPrice(list)}`, badge(c))).join('')}</div>
        ${carriers.length > 5 ? `<button type="button" class="fs-more" data-more>${moreCarriers ? 'Afficher moins' : `Afficher les ${carriers.length} compagnies`}</button>` : ''}`)}
      ${sec('stops', 'Escales à l’aller', L0 ? `${esc(cityOf(L0.from))} → ${esc(cityOf(L0.to))}` : '', stopTiles('stops', 0))}
      ${round ? sec('stopsBack', 'Escales au retour', L0 ? `${esc(cityOf(L0.to))} → ${esc(cityOf(L0.from))}` : '', stopTiles('stopsBack', 1)) : ''}
      ${sec('lay', 'Durée de l’escale', 'la plus longue du trajet', `<div class="fs-tiles fs-tiles--4">${LAY_OPTS.map(([m, l]) => `<button type="button" class="fs-tile fs-tile--s" data-lay="${m}" aria-pressed="false"><b>${l}</b></button>`).join('')}</div>`)}
      ${vias.length ? sec('via', 'Villes d’escale', 'seulement celles-ci', `<div class="fs-list">${vias.sort((a, b) => cityOf(a).localeCompare(cityOf(b))).map((c) => row('via', c, `${esc(cityOf(c))} <em>${c}</em>`, fromPrice(pool.filter((x) => x.legs.some((l) => l.via.includes(c)))))).join('')}</div>`) : ''}
      ${airportSec('apDep', 'apDep', pool.map((x) => x.legs[0].from), 'Départ')}
      ${airportSec('apArr', 'apArr', pool.map((x) => x.legs[0].to), 'Arrivée')}
      ${round ? airportSec('apBack', 'apBack', pool.map((x) => x.legs[1]?.from).filter(Boolean), 'Retour') : ''}
      ${sec('time', 'Horaires · aller', L0 ? `${esc(cityOf(L0.from))} → ${esc(cityOf(L0.to))}` : '', slotTiles('out', 0, 'outArr'))}
      ${round ? sec('timeBack', 'Horaires · retour', L0 ? `${esc(cityOf(L0.to))} → ${esc(cityOf(L0.from))}` : '', slotTiles('back', 1, 'backArr')) : ''}
      ${sec('dur', 'Durée du trajet', '', `<div class="fs-range fs-range--one" data-lo="${h0}" data-hi="${h1}"><input type="range" data-maxh min="${h0}" max="${h1}" step="1" value="${f.maxH ?? h1}" aria-label="Durée maximale"></div>
        <div class="fs-range-l"><span>${h0} h</span><span data-hl></span></div>`)}
      ${sec('bags', 'Bagages et tarif', '', `<div class="fs-list">
        ${flag('bags', 'bag', 'Bagage en soute inclus', 'Au moins une valise dans le prix')}
        ${flag('refund', 'refund', 'Tarif remboursable', 'Une option remboursable existe pour ce vol')}</div>`)}
      ${sec('quality', 'Confort du vol', '', `<div class="fs-list">
        ${flag('noNight', 'moon', 'Éviter les vols de nuit', 'Ni départ ni arrivée entre minuit et 6 h')}
        ${flag('sameDay', 'calendarDay', 'Arrivée le jour même', 'Pas d’arrivée le lendemain')}
        ${flag('wide', 'wide', 'Gros porteur', 'A330, A350, 777, 787 ou A380 : plus d’espace à bord')}</div>`)}`;
  };
  openSheet(`<div class="fs-head"><button class="icon-btn" type="button" data-close aria-label="Fermer">${ic('close')}</button><h3 id="dz-sheet-title">Trier et filtrer</h3><button type="button" class="fs-clear" data-clear>Tout effacer</button></div>
    <div class="sh-body fs-body"></div>
    <div class="fs-foot"><button class="lg-btn lg-btn--blue" type="button" data-apply></button></div>`, (w) => {
    const body = $('.fs-body', w);
    const sync = () => {
      const on = (b, v) => { b.classList.toggle('is-on', v); b.setAttribute('aria-pressed', String(v)); };
      $$('[data-set]', w).forEach((b) => on(b, f[b.dataset.set].has(b.dataset.v)));
      $$('[data-flag]', w).forEach((b) => on(b, Boolean(f[b.dataset.flag])));
      $$('[data-sort]', w).forEach((b) => on(b, f.sort === b.dataset.sort));
      $$('[data-lay]', w).forEach((b) => on(b, f.lay === +b.dataset.lay));
      $$('[data-cabin]', w).forEach((b) => on(b, f.cabin === b.dataset.cabin));
      const r = $('.fs-range:not(.fs-range--one)', w);
      if (r) {
        const lo = +r.dataset.lo; const hi = +r.dataset.hi; const a = f.pmin ?? lo; const b = f.pmax ?? hi; const span = hi - lo || 1;
        r.style.setProperty('--a', String((a - lo) / span)); r.style.setProperty('--b', String((b - lo) / span));
        $('[data-pl="min"]', w).textContent = money(a); $('[data-pl="max"]', w).textContent = money(b);
        $$('[data-bin]', w).forEach((i) => { const mid = lo + ((+i.dataset.bin + 0.5) / 18) * span; i.classList.toggle('is-in', mid >= a - span / 36 && mid <= b + span / 36); });
      }
      const d = $('.fs-range--one', w);
      if (d) { const hi = +d.dataset.hi; const lo = +d.dataset.lo; const v = f.maxH ?? hi; d.style.setProperty('--a', '0'); d.style.setProperty('--b', String((v - lo) / (hi - lo || 1))); $('[data-hl]', w).textContent = f.maxH ? `jusqu’à ${v} h` : 'toutes durées'; }
      const n = pool.filter((x) => passes(x, f)).length;
      const go = $('[data-apply]', w);
      go.disabled = !n;
      go.innerHTML = n ? `<span>Afficher ${plural(n, 'vol', 'vols')}</span>` : '<span>Aucun vol avec ces filtres</span>';
      $('[data-clear]', w).classList.toggle('is-off', !activeCount(f) && f.sort === 'best' && f.cabin === search.cabin);
    };
    const draw = () => { const y = body.scrollTop; body.innerHTML = build(); body.scrollTop = y; sync(); };
    draw();
    if (focus) { const s = $(`[data-sec="${focus}"]`, body); if (s) body.scrollTop = s.offsetTop - body.offsetTop - 6; }
    w.addEventListener('click', (e) => {
      const t = e.target;
      const st = t.closest('[data-set]');
      if (st) { const set = f[st.dataset.set]; const v = st.dataset.v; set.has(v) ? set.delete(v) : set.add(v); sync(); return; }
      const fl = t.closest('[data-flag]');
      if (fl) { const k = fl.dataset.flag; f[k] = !f[k]; if (k === 'outArr' || k === 'backArr') draw(); else sync(); return; }
      const so = t.closest('[data-sort]');
      if (so) { f.sort = so.dataset.sort; sync(); return; }
      const la = t.closest('[data-lay]');
      if (la) { f.lay = +la.dataset.lay; sync(); return; }
      const cb = t.closest('[data-cabin]');
      if (cb && cb.dataset.cabin !== f.cabin) { f.cabin = cb.dataset.cabin; pool = poolFor(f.cabin); f.pmin = null; f.pmax = null; f.maxH = null; draw(); return; }
      if (t.closest('[data-more]')) { moreCarriers = !moreCarriers; draw(); return; }
      if (t.closest('[data-clear]')) { Object.assign(f, freshFilters(search.cabin)); pool = pool0; moreCarriers = false; draw(); return; }
      if (t.closest('[data-apply]')) { onApply(f, pool); closeSheet(); }
    });
    w.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.p) {
        const r = t.closest('.fs-range'); const lo = +r.dataset.lo; const hi = +r.dataset.hi;
        const mn = $('[data-p="min"]', r); const mx = $('[data-p="max"]', r);
        if (+mn.value > +mx.value) { if (t === mn) mn.value = mx.value; else mx.value = mn.value; }
        f.pmin = +mn.value <= lo ? null : +mn.value; f.pmax = +mx.value >= hi ? null : +mx.value;
        sync(); return;
      }
      if ('maxh' in t.dataset) { const hi = +t.closest('.fs-range').dataset.hi; f.maxH = +t.value >= hi ? null : +t.value; sync(); }
    });
  }, 'sheet--filters');
}

/* ---------- Favoris ----------
   Il faut un compte pour garder un vol en favori. Sans compte, le bouton cœur ouvre un panneau qui
   descend du haut de l'écran (comme l'îlot dynamique de l'iPhone) vers la connexion ou l'inscription. */
const signedIn = () => Boolean(load('dzfly-account', null));
const favKey = (v) => `${v.legs[0].flight}|${v.legs[0].dep}|${v.legs[1]?.flight || ''}`;
const loadFavs = () => new Set(load('dzfly-app-favs', []) || []);
const loadWish = () => load('dzfly-app-wish', {}) || {};
function setWish(k, v, s, on) {
  const w = loadWish();
  if (on) w[k] = { k, at: Date.now(), search: { ...s }, carrier: v.carrier, from: v.from, to: v.to, dep: v.dep, arr: v.arr, minutes: v.minutes, stops: v.legs[0].stops, back: v.legs[1]?.dep || '', total: v.total };
  else delete w[k];
  save('dzfly-app-wish', w);
}
function topIsland() {
  let isl = $('#dz-island');
  if (!isl) {
    isl = node(`<div id="dz-island" class="island" role="dialog" aria-modal="true" aria-labelledby="dz-island-t" hidden>
      <div class="island-catch" data-island-close></div>
      <div class="island-card">
        <div class="island-top"><span class="island-heart">${ic('heart')}</span><div><b id="dz-island-t">Gardez ce vol en favori</b><p>Connectez-vous pour enregistrer vos vols et suivre leur prix.</p></div>
          <button class="island-x" type="button" data-island-close aria-label="Fermer">${ic('close')}</button></div>
        <div class="island-btns"><a class="lg-btn lg-btn--blue" href="connexion.html"><span>Se connecter</span></a><a class="lg-btn island-ghost" href="inscription.html"><span>Créer un compte</span></a></div>
      </div></div>`);
    document.body.append(isl);
    isl.addEventListener('click', (e) => { if (e.target.closest('[data-island-close]')) closeIsland(); });
  }
  isl.hidden = false;
  isl.classList.remove('is-closing');
  void isl.offsetWidth;
  isl.classList.add('is-open');
  $('.island-btns a', isl)?.focus({ preventScroll: true });
}
function closeIsland() {
  const isl = $('#dz-island');
  if (!isl || isl.hidden) return;
  isl.classList.remove('is-open');
  isl.classList.add('is-closing');
  setTimeout(() => { isl.hidden = true; isl.classList.remove('is-closing'); }, 380);
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeIsland(); });

/* ---------- Carte de vol ---------- */
const bagText = (v) => (v.bags ? `${v.bags} × ${v.bagKg} kg` : 'Soute en option');
const cabinText = (v) => (v.rules.low ? 'Petit sac' : `${v.rules.cabinPieces} × ${v.rules.cabinKg} kg`);
// « Alger (ALG) » : la ville en entier, le code IATA entre parenthèses
const place = (code) => `<span class="fl-city">${esc(cityOf(code))}</span> <span class="fl-code">(${code})</span>`;
function legLine(l, label = '') {
  const pins = l.layovers.map((s, i) => `<span class="fl-stop" style="--x:${((i + 1) / (l.layovers.length + 1)) * 100}%"><i></i><em>${esc(cityOf(s.code))}</em></span>`).join('');
  return `<span class="fl-leg">
      ${label ? `<span class="fl-leg-tag">${label}</span>` : ''}
      <span class="fl-t"><b>${hm(l.dep)}</b><small>${place(l.from)}</small></span>
      <span class="fl-mid"><small class="fl-dur">${dur(l.minutes)}</small><span class="fl-track">${pins}<span class="fl-plane">${ic('plane')}</span></span><small class="fl-stops ${l.stops ? 'has' : ''}">${l.stops ? plural(l.stops, 'escale', 'escales') : 'Direct'}</small></span>
      <span class="fl-t fl-t--r"><b>${hm(l.arr)}${dayShift(l.dep, l.arr)}</b><small>${place(l.to)}</small></span>
    </span>`;
}
function flightCard(v, best, i, fav, s) {
  const [L, B] = v.legs;
  const label = `${esc(v.carrier.name)}, ${hm(L.dep)} ${esc(placeT(L.from))} vers ${hm(L.arr)} ${esc(placeT(L.to))}, ${dur(L.minutes)}, ${L.stops ? `${plural(L.stops, 'escale', 'escales')} à ${L.layovers.map((s) => cityOf(s.code)).join(', ')}` : 'direct'}, ${money(v.total)}`;
  const lays = v.legs.flatMap((l, k) => l.layovers.map((s) => ({ ...s, back: k === 1 })));
  const few = v.seatsLeft <= 4;
  return `<div class="fl ${best ? 'fl--best' : ''}" role="button" tabindex="0" data-id="${v.id}" aria-label="${label}" style="animation-delay:${Math.min(i, 8) * 45}ms">
    ${best ? '<span class="fl-tag">Meilleure option</span>' : ''}
    <span class="fl-head">
      <span class="al">${badge(v.carrier)}<span>${esc(v.carrier.name)}<small>${esc(L.flight)}${B ? ` · ${esc(B.flight)}` : ''} · ${CABIN[v.cabin]}</small></span></span>
      <button class="fl-fav ${fav ? 'is-on' : ''}" type="button" data-fav aria-pressed="${fav}" aria-label="${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${ic('heart')}</button>
    </span>
    ${legLine(L, B ? 'Aller' : '')}
    ${B ? legLine(B, 'Retour') : ''}
    ${lays.length ? `<span class="fl-lays">${lays.map((s) => `<span class="fl-lay">${ic('pin')}${s.back ? 'Retour · ' : ''}Escale à <b>${esc(cityOf(s.code))}</b> · ${dur(s.minutes)}</span>`).join('')}</span>` : ''}
    <span class="fl-foot">
      <span class="fl-info">
        <span class="fl-i" title="Bagage en soute">${ic('suitcase')}${bagText(v)}</span>
        <span class="fl-i" title="Bagage cabine">${ic('bag')}${cabinText(v)}</span>
        <span class="fl-i ${few ? 'is-few' : ''}">${ic('seat')}${plural(v.seatsLeft, 'place', 'places')}</span>
      </span>
      <span class="fl-price"><b>${money(v.total)}</b><small>${paxCount(s) > 1 ? 'total' : B ? 'aller-retour' : 'par personne'}</small></span>
    </span>
  </div>`;
}

SCREENS.results = {
  render({ search }) {
    const s = search;
    let f = freshFilters(s.cabin);
    let all = [];
    let favs = loadFavs();
    const el = node(`<section aria-label="Vols disponibles">
      ${appBar('Vols disponibles', `<button class="icon-btn fs-open" type="button" data-filters aria-label="Trier et filtrer">${ic('sliders')}<span class="fs-count" hidden></span></button>`)}
      <div class="scr-body">
        <div class="chips">
          <button class="chip" type="button" data-f="sort">Trier ${ic('chev')}</button>
          <button class="chip" type="button" data-f="stops">Escales ${ic('chev')}</button>
          <button class="chip" type="button" data-f="carrier">Compagnies ${ic('chev')}</button>
          <button class="chip" type="button" data-f="price">Prix ${ic('chev')}</button>
          <button class="chip" type="button" data-f="time">Horaires ${ic('chev')}</button>
          <button class="chip" type="button" data-hotels>Hôtels ${ic('chev')}</button>
        </div>
        <div class="list"></div>
      </div></section>`);
    const list = $('.list', el);
    const chipOn = {
      sort: () => f.sort !== 'best', stops: () => f.stops.size || f.stopsBack.size || f.lay || f.via.size,
      carrier: () => f.carriers.size, price: () => f.pmin != null || f.pmax != null, time: () => f.out.size || f.back.size
    };
    const apply = () => {
      const v = sortFlights(all.filter((x) => passes(x, f)), f.sort);
      const bestId = v.length ? sortFlights(v, 'best')[0].id : null;
      $$('.chip[data-f]', el).forEach((c) => c.classList.toggle('is-on', Boolean(chipOn[c.dataset.f]())));
      const n = activeCount(f); const badgeEl = $('.fs-count', el);
      badgeEl.hidden = !n; badgeEl.textContent = n;
      list.innerHTML = v.length ? v.map((x, i) => flightCard(x, x.id === bestId, i, favs.has(favKey(x)), s)).join('')
        : `<div class="empty">${ic('plane')}<h3>Aucun vol avec ces filtres</h3><p>Élargissez le prix, les escales ou les horaires.</p><button class="text-btn" type="button" data-reset>Effacer les filtres</button></div>`;
    };
    const fetchFlights = async () => {
      list.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
      const res = await api.searchFlightOffers(flightParams(s));
      all = res.data.map(api.viewOffer).map(withLegs);
      apply();
    };
    const openFilters = (focus) => filterSheet({
      search: s, pool: all, filters: f, focus,
      onApply: (nf, pool) => {
        if (nf.cabin !== s.cabin) { s.cabin = nf.cabin; S.search.cabin = nf.cabin; persist(); all = pool; }
        f = nf; apply();
      }
    });
    const openCard = (card) => { const v = all.find((x) => x.id === card.dataset.id); if (v) push('flight', { search: s, view: v }); };
    el.addEventListener('click', (e) => {
      const t = e.target;
      const fv = t.closest('[data-fav]');
      if (fv) {
        if (!signedIn()) { topIsland(); return; }
        const v = all.find((x) => x.id === fv.closest('.fl').dataset.id);
        const k = favKey(v);
        favs.has(k) ? favs.delete(k) : favs.add(k);
        save('dzfly-app-favs', [...favs]);
        setWish(k, v, s, favs.has(k));
        fv.classList.toggle('is-on', favs.has(k)); fv.setAttribute('aria-pressed', String(favs.has(k)));
        return;
      }
      const card = t.closest('.fl[data-id]');
      if (card) { openCard(card); return; }
      if (t.closest('[data-reset]')) { f = freshFilters(s.cabin); apply(); return; }
      if (t.closest('[data-hotels]')) {
        const checkOut = s.trip === 'round' ? s.returnDate : api.addDays(s.departure, 3);
        push('hotels', { stay: { city: s.destination, checkIn: s.departure, checkOut, adults: Math.max(1, s.adults + s.children), rooms: 1 } });
        return;
      }
      if (t.closest('[data-filters]')) { openFilters(); return; }
      const chip = t.closest('[data-f]');
      if (chip) openFilters({ sort: 'sort', stops: 'stops', carrier: 'carrier', price: 'price', time: 'time' }[chip.dataset.f]);
    });
    el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.fl[data-id]')) { e.preventDefault(); openCard(e.target); } });
    fetchFlights();
    return el;
  }
};

/* ---------- Détail du vol ---------- */
/* Familles tarifaires, sur le modèle de ce que vendent les compagnies (Light, Classic, Comfort, Flex, Business ;
   Basic, Regular, Plus chez les low-cost). Chaque tarif dit ce qui est inclus, ce qui ne l'est pas et ce qu'on
   peut ajouter en payant. Avec la vraie API, ces listes viendront de l'appel Amadeus « Branded Fares Upsell ». */
const mealFor = (minutes, premium) => (premium ? 'Repas à la carte' : minutes >= 150 ? 'Repas chaud et boissons' : 'Collation et boisson');
function fareOptions(v) {
  const t = v.total; const R = v.rules;
  const r100 = (n) => Math.round(n / 100) * 100;
  const it = (icon, text, off = false) => ({ icon, text, off });
  const personal = it('briefcase', 'Article personnel sous le siège');
  const cabinBag = (n = R.cabinPieces, kg = R.cabinKg) => it('bag', `${n} bagage${n > 1 ? 's' : ''} cabine jusqu’à ${kg} kg`);
  const checked = (n, kg) => it('suitcase', `${n} bagage${n > 1 ? 's' : ''} en soute de ${kg} kg${n > 1 ? ' chacun' : ''}`);
  const miles = (pct) => it('trophy', R.miles ? `${R.miles} · ${pct} % des miles` : `Cumul de miles · ${pct} %`);
  const meal = { icon: 'food', meal: true };
  const fam = (key, label, k, cabin, seat, incl, extra, bags) => {
    const total = k === 1 ? t : r100(t * k);
    return { key, label, total, cabin, seat, bags, incl, extra, perks: incl.filter((x) => !x.off && !x.meal).slice(0, 3).map((x) => x.text) };
  };
  if (R.low) {
    return [
      fam('basic', 'Basic', 0.86, v.cabin, 'seatEco', [personal, it('bag', 'Bagage cabine', true), it('suitcase', 'Bagage en soute', true), it('seat', 'Siège attribué au hasard'), it('refund', 'Non remboursable', true)],
        [it('bag', `Bagage cabine ${R.cabinKg} kg`), it('suitcase', `Bagage en soute de ${R.checkKg} kg`), it('seat', 'Choix du siège'), it('food', 'Repas et boissons à bord'), it('calclock', 'Modification avant le départ')], 0),
      fam('regular', 'Regular', 1, v.cabin, 'seatEco', [personal, cabinBag(1, R.cabinKg), it('zap', 'Embarquement prioritaire'), it('seat', 'Choix du siège standard'), it('refund', 'Non remboursable', true)],
        [it('suitcase', `Bagage en soute de ${R.checkKg} kg`), it('food', 'Repas et boissons à bord'), it('calclock', 'Modification avant le départ')], 0),
      fam('plus', 'Plus', 1.38, v.cabin, 'seatPlus', [personal, cabinBag(1, R.cabinKg), checked(1, R.checkKg), it('zap', 'Embarquement et comptoir prioritaires'), it('seat', 'Siège à l’avant ou au hublot'), it('calclock', 'Modification gratuite avant le départ')],
        [it('food', 'Repas et boissons à bord'), it('refund', 'Remboursement avec frais')], 1)
    ];
  }
  if (v.cabin === 'BUSINESS' || v.cabin === 'FIRST') {
    const name = CABIN[v.cabin];
    const base = [personal, cabinBag(2, R.cabinKg), checked(2, 32), it('zap', 'Accès rapide aux contrôles'), it('zap', 'Enregistrement prioritaire'), meal, it('sofa', 'Accès au salon'), it('seat', v.cabin === 'FIRST' ? 'Suite avec lit plat' : 'Siège-lit, choix inclus'), miles(150)];
    return [
      fam('biz', name, 1, v.cabin, v.cabin === 'FIRST' ? 'seatFirst' : 'seatBiz', base, [it('calclock', 'Modification avant le départ'), it('refund', 'Annulation remboursable')], 2),
      fam('bizflex', `${name} Flex`, 1.15, v.cabin, v.cabin === 'FIRST' ? 'seatFirst' : 'seatBiz', [...base, it('calclock', 'Modification gratuite'), it('refund', 'Remboursable sans frais')], [], 2)
    ];
  }
  const eco = v.cabin; // ECONOMY ou PREMIUM_ECONOMY
  return [
    fam('light', 'Light', 0.88, eco, 'seatEco', [personal, cabinBag(), it('suitcase', 'Bagage en soute', true), meal, miles(25), it('calclock', 'Non modifiable', true), it('refund', 'Non remboursable', true)],
      [it('suitcase', `Bagage en soute de ${R.checkKg} kg`), it('seat', 'Choix du siège'), it('sofa', 'Accès au salon')], 0),
    fam('classic', 'Classic', 1, eco, 'seatEco', [personal, cabinBag(), checked(1, R.checkKg), meal, miles(50), it('refund', 'Non remboursable', true)],
      [it('seat', 'Choix du siège'), it('sofa', 'Accès au salon'), it('calclock', 'Modification avant le départ'), it('calclock', 'Modification après le départ')], 1),
    fam('comfort', 'Comfort', 1.12, eco, 'seatPlus', [personal, cabinBag(), checked(1, R.checkKg), meal, it('seat', 'Choix du siège standard'), miles(75), it('refund', 'Non remboursable', true)],
      [it('seat', 'Siège avec plus d’espace pour les jambes'), it('sofa', 'Accès au salon'), it('calclock', 'Modification avant le départ'), it('calclock', 'Modification après le départ')], 1),
    fam('flex', 'Flex', 1.28, eco, 'seatPlus', [personal, cabinBag(), checked(2, R.checkKg), meal, it('seat', 'Choix du siège standard'), it('calclock', 'Modification gratuite'), miles(100)],
      [it('seat', 'Siège avec plus d’espace pour les jambes'), it('sofa', 'Accès au salon'), it('refund', 'Remboursement avec frais')], 2),
    fam('biz', 'Business', 3.1, 'BUSINESS', 'seatBiz', [personal, cabinBag(2, Math.max(R.cabinKg, 12)), checked(2, 32), it('zap', 'Accès rapide aux contrôles'), it('zap', 'Enregistrement prioritaire'), { icon: 'food', meal: true, premium: true }, it('sofa', 'Accès au salon'), it('seat', 'Siège-lit, choix inclus'), miles(150)],
      [it('calclock', 'Modification avant le départ'), it('calclock', 'Modification après le départ'), it('refund', 'Annulation remboursable')], 2)
  ];
}
/* Carte d'un tarif, dans le carrousel du détail du vol. leg : trajet affiché (aller ou retour), pour le repas. */
function fareCard(fa, on, legMinutes) {
  const li = (x, cls) => `<li class="${cls} ${x.off ? 'is-off' : ''}">${ic(x.off ? 'xcircle' : x.icon)}<span>${esc(x.meal ? mealFor(legMinutes, x.premium || fa.cabin === 'BUSINESS' || fa.cabin === 'FIRST') : x.text)}</span></li>`;
  return `<button class="fc ${on ? 'is-on' : ''} fc--${fa.seat}" type="button" data-fare="${fa.key}" aria-pressed="${on}">
    <span class="fc-top"><span class="fc-seat">${ic(fa.seat)}</span><span class="fc-name"><b>${esc(fa.label)}</b><small>${CABIN[fa.cabin]}</small></span><span class="fc-check">${ic('check')}</span></span>
    <span class="fc-sec">Inclus</span>
    <ul class="fc-list">${fa.incl.map((x) => li(x, 'fc-in')).join('')}</ul>
    ${fa.extra.length ? `<span class="fc-sec fc-sec--extra">Avec supplément</span><ul class="fc-list">${fa.extra.map((x) => li(x, 'fc-ex')).join('')}</ul>` : ''}
    <span class="fc-price"><small>Prix total</small><span><b>${nf.format(fa.total)}</b> DZD</span></span>
  </button>`;
}
function timeCard(v, extra = '') {
  return `<div class="time-card glass-card ${extra}">
    <div><b>${hm(v.dep)}</b><small>${placeH(v.from)} · ${dShort(v.dep)}</small></div>
    <div class="tc-mid">${ic('takeoff')}${dur(v.minutes)}</div>
    <div class="tc-r"><b>${hm(v.arr)}</b><small>${placeH(v.to)} · ${dShort(v.arr)}</small></div>
  </div>`;
}
function itinBlock(label, it) {
  const segs = it.segments;
  const mins = api.durationMinutes(it.duration);
  let html = `<div class="card block"><h3>${ic('plane')}${label} · ${dWeek(segs[0].departure.at)}<span class="pill">${dur(mins)}</span></h3>`;
  segs.forEach((sg, i) => {
    const A = api.airport(sg.departure.iataCode); const B = api.airport(sg.arrival.iataCode);
    const c = api.carrierInfo(sg.carrierCode);
    html += `<div class="seg">
      <div class="seg-time"><b>${hm(sg.departure.at)}</b><small>${dShort(sg.departure.at)}</small></div><div class="seg-line"><i></i><em></em></div>
      <div class="seg-place"><b>${placeH(sg.departure.iataCode)}</b><small>${esc(A?.name)} · Terminal ${sg.departure.terminal}</small></div>
      <div></div><div class="seg-line"><em></em></div>
      <div class="seg-info"><span class="pill">${esc(c.name)} ${sg.carrierCode} ${sg.number}</span><span class="pill">${esc(api.aircraftName(sg.aircraft.code))}</span><span class="pill">${dur(api.durationMinutes(sg.duration))}</span></div>
      <div class="seg-time"><b>${hm(sg.arrival.at)}</b><small>${dShort(sg.arrival.at)}</small></div><div class="seg-line"><i></i></div>
      <div class="seg-place"><b>${placeH(sg.arrival.iataCode)}</b><small>${esc(B?.name)} · Terminal ${sg.arrival.terminal}</small></div>
    </div>`;
    if (i < segs.length - 1) {
      const lay = Math.round((new Date(segs[i + 1].departure.at) - new Date(sg.arrival.at)) / 6e4);
      html += `<div class="layover"><span class="lay-ic">${ic('clock')}</span><span class="lay-t">Escale à <b>${esc(apCity(sg.arrival.iataCode))}</b> <span class="code-l">(${sg.arrival.iataCode})</span></span><span class="lay-d">${dur(lay)}</span></div>`;
    }
  });
  return `${html}</div>`;
}
SCREENS.flight = {
  render({ search, view }) {
    const v = view;
    const fares = fareOptions(v);
    F = { search, view: v, offer: v.offer, fares, fare: fares[fares.length > 2 ? 1 : 0], travelers: null, contact: null, seatmaps: null, seats: {} };
    const el = node(`<section aria-label="Détail du vol">
      <div class="hero-ph" style="background-image:url('assets/hero-sky.webp')">${appBar('', '', 'ab--clear ab--glass')}</div>
      ${timeCard(v)}
      <div class="scr-body" style="padding-top:16px">
        ${itinBlock('Aller', v.offer.itineraries[0])}
        ${v.back ? itinBlock('Retour', v.back) : ''}
        <div class="fare-sec">
          <div class="fare-head"><h3>Choisissez votre tarif</h3>${v.back ? '<div class="fare-legs" role="tablist"><button type="button" role="tab" data-leg="0" aria-selected="true">Aller</button><button type="button" role="tab" data-leg="1" aria-selected="false">Retour</button></div>' : ''}</div>
          <p class="fare-leg"></p>
          <div class="fc-track"></div>
        </div>
        <p class="note">Prix total pour ${paxShort(search)}, taxes incluses. Les services varient selon la compagnie et le tarif choisi.</p>
      </div>
      <div class="cta-bar"><div class="cta-bar-in"><div class="cta-sum"><span>Total<small class="cta-seats ${v.seatsLeft <= 4 ? 'is-warn' : ''}">${plural(v.seatsLeft, 'place restante', 'places restantes')}</small></span><b data-total></b></div><button class="lg-btn lg-btn--blue" type="button" data-next><span>Continuer</span>${ic('right')}</button></div></div>
    </section>`);
    let leg = 0;
    const track = $('.fc-track', el);
    const renderFares = () => {
      const it = (leg ? v.back : v.offer.itineraries[0]);
      const sg = it.segments; const mins = api.durationMinutes(it.duration);
      $('.fare-leg', el).textContent = `${placeT(sg[0].departure.iataCode)} → ${placeT(sg[sg.length - 1].arrival.iataCode)} · ${sg.map((x) => `${x.carrierCode} ${x.number}`).join(' + ')} · ${dur(mins)}`;
      const x = track.scrollLeft;
      track.innerHTML = F.fares.map((fa) => fareCard(fa, fa.key === F.fare.key, mins)).join('');
      track.scrollLeft = x;
      $('[data-total]', el).textContent = money(F.fare.total);
      $$('[data-leg]', el).forEach((b) => b.setAttribute('aria-selected', String(+b.dataset.leg === leg)));
    };
    renderFares();
    // tarif choisi au centre dès l'ouverture
    requestAnimationFrame(() => { const c = $('.fc.is-on', track); if (c) track.scrollLeft = c.offsetLeft - 16; });
    el._refresh = renderFares; // prix à jour si un passager a changé de type entre-temps
    el.addEventListener('click', (e) => {
      const fb = e.target.closest('[data-fare]');
      if (fb) { F.fare = F.fares.find((x) => x.key === fb.dataset.fare); renderFares(); fb.blur(); const c = $('.fc.is-on', track); if (c) track.scrollTo({ left: c.offsetLeft - 16, behavior: reduceMotion.matches ? 'auto' : 'smooth' }); return; }
      const lb = e.target.closest('[data-leg]');
      if (lb) { leg = +lb.dataset.leg; renderFares(); return; }
      if (e.target.closest('[data-next]')) push('travelers');
    });
    return el;
  },
};

/* ---------- Passagers ---------- */
let COUNTRIES = null;
async function countries() {
  if (COUNTRIES) return COUNTRIES;
  const all = await api.loadAirports();
  const seen = new Map();
  all.forEach((a) => seen.set(a.cc, a.country));
  COUNTRIES = [...seen].sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  return COUNTRIES;
}
const field = (label, attrs, value = '', type = 'text') => `<label class="fld"><span>${label}</span><input type="${type}" value="${esc(value)}" ${attrs}></label>`;
/* Âge exact au jour du vol, au mois près (calendrier réel, pas une moyenne de 365,25 jours) */
function ageAt(birth, on) {
  const b = new Date(`${birth}T00:00:00`);
  const d = new Date(`${on}T00:00:00`);
  let months = (d.getFullYear() - b.getFullYear()) * 12 + (d.getMonth() - b.getMonth());
  if (d.getDate() < b.getDate()) months--;
  return { years: Math.floor(months / 12), months };
}
/* Règle des compagnies : moins de 2 ans = bébé (sur les genoux), 2 à 11 ans = enfant, 12 ans et plus = adulte */
const typeForAge = (a) => (a.years < 2 ? 'HELD_INFANT' : a.years < 12 ? 'CHILD' : 'ADULT');
const ageLabel = (a) => {
  if (a.years >= 2) return plural(a.years, 'an', 'ans');
  if (a.months < 1) return 'moins d’un mois';
  if (a.months < 12) return `${a.months} mois`;
  return a.months % 12 ? `1 an et ${a.months % 12} mois` : '1 an';
};
const TYPE_NAME = { ADULT: 'Adulte', CHILD: 'Enfant', HELD_INFANT: 'Bébé' };
const TYPE_K = { ADULT: 1, CHILD: 0.75, HELD_INFANT: 0.1 }; // mêmes coefficients que api.mjs
const flightDay = () => F.offer.itineraries[0].segments[0].departure.at.slice(0, 10);
function birthProblem(birth) {
  if (!birth) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || birth < '1900-01-01') return 'Date de naissance invalide.';
  if (birth > today) return 'Cette date est dans le futur.';
  if (birth > flightDay()) return 'Le passager doit être né avant le jour du vol.';
  return '';
}
/* Ligne sous « Passager N » : âge au jour du vol si on le connaît */
function paxHint(t) {
  if (t.birth && !birthProblem(t.birth)) {
    const a = ageAt(t.birth, flightDay());
    return `${ageLabel(a)} le jour du vol${t.type === 'HELD_INFANT' ? ' · sur les genoux d’un adulte, sans siège' : ''}`;
  }
  return 'Nom et prénom comme sur le passeport. La date de naissance règle le type (adulte, enfant ou bébé).';
}
/* Change le type d'un passager et recalcule le prix du billet */
function retypeTraveler(i, type) {
  if (!F.ownOffer) { F.offer = structuredClone(F.offer); F.ownOffer = true; }
  const tp = F.offer.travelerPricings;
  const unit = +tp[0].price.total / TYPE_K[tp[0].travelerType];
  const ratio = +F.offer.price.base / +F.offer.price.grandTotal;
  const total = Math.round((unit * TYPE_K[type]) / 100) * 100;
  tp[i].travelerType = type;
  tp[i].price = { ...tp[i].price, total: total.toFixed(2), base: Math.round(total * ratio).toFixed(2) };
  const grand = tp.reduce((s, x) => s + +x.price.total, 0);
  Object.assign(F.offer.price, { total: grand.toFixed(2), grandTotal: grand.toFixed(2), base: Math.round(grand * ratio).toFixed(2) });
  F.travelers[i].type = type;
  F.view = api.viewOffer(F.offer);
  const key = F.fare.key;
  F.fares = fareOptions(F.view);
  F.fare = F.fares.find((f) => f.key === key) || F.fares[0];
  // un bébé voyage sur les genoux : il libère son siège
  if (type === 'HELD_INFANT') Object.values(F.seats || {}).forEach((m) => { delete m[F.travelers[i].id]; });
}

SCREENS.travelers = {
  render() {
    const saved = load('dzfly-app-traveler', null);
    if (!F.travelers) {
      F.travelers = F.offer.travelerPricings.map((t, i) => ({
        id: t.travelerId, type: t.travelerType, title: i === 0 && saved?.title ? saved.title : 'M', first: i === 0 && saved ? saved.first : '', last: i === 0 && saved ? (saved.last || '').toUpperCase() : '',
        birth: i === 0 && saved?.birth ? saved.birth : '', nationality: i === 0 && saved?.nationality ? saved.nationality : 'DZ', passport: i === 0 && saved?.passport ? saved.passport : ''
      }));
    }
    F.contact = F.contact || { email: saved?.email || '', phone: saved?.phone || '+213 ' };
    const el = node(`<section aria-label="Passagers">${appBar('Passagers')}<div class="scr-body"><div class="pax-forms"></div>
      <div class="card form-card"><h3>Contact</h3><p>Votre billet et les informations du vol seront envoyés ici.</p>
        ${field('E-mail', 'data-c="email" inputmode="email" autocomplete="email" placeholder="vous@exemple.com"', F.contact.email, 'email')}
        ${field('Téléphone', 'data-c="phone" inputmode="tel" autocomplete="tel" placeholder="+213 5 55 12 34 56"', F.contact.phone, 'tel')}
      </div></div>
      <div class="cta-bar"><div class="cta-bar-in"><button class="lg-btn lg-btn--blue" type="button" data-next>${ic('seat')}<span>Choisir les sièges</span></button></div></div></section>`);
    const people = [loadMe(), ...loadMembers()].filter((p) => okName(p.first) && okName(p.last));
    const drawForms = () => countries().then((list) => {
      const opts = (cur) => list.map(([cc, name]) => `<option value="${cc}" ${cc === cur ? 'selected' : ''}>${esc(name)}</option>`).join('');
      $('.pax-forms', el).innerHTML = F.travelers.map((t, i) => `<div class="card form-card" data-i="${i}">
        <h3 class="pax-h">Passager ${i + 1}<span class="pax-type" data-type="${t.type}">${TYPE_NAME[t.type]}</span></h3><p data-hint>${paxHint(t)}</p>
        ${people.length ? `<div class="quick"><span>Remplir avec</span><div class="chips quick-chips">${people.map((p, k) => `<button class="chip quick-chip ${p.first === t.first && (p.last || '').toUpperCase() === (t.last || '').toUpperCase() ? 'is-on' : ''}" type="button" data-fill="${k}"><i style="--h:${hueOf(p)}">${esc(initialsOf(p))}</i>${esc(p.first)}</button>`).join('')}</div></div>` : ''}
        <div class="seg-ctl" role="group" aria-label="Civilité"><button type="button" data-title="M" class="${t.title === 'M' ? 'is-on' : ''}">M.</button><button type="button" data-title="MME" class="${t.title === 'MME' ? 'is-on' : ''}">Mme</button></div>
        <div class="fld-row">${field('Prénom', 'data-k="first" autocomplete="given-name" autocapitalize="words"', t.first)}${field('Nom', 'data-k="last" autocomplete="family-name" autocapitalize="characters"', t.last)}</div>
        <div class="fld-row">${field('Date de naissance', `data-k="birth" min="1900-01-01" max="${today}"`, t.birth, 'date')}
        <label class="fld"><span>Nationalité</span><select data-k="nationality">${opts(t.nationality)}</select></label></div>
        <p class="fld-msg" data-birth-msg hidden></p>
        ${field('N° de passeport (facultatif)', 'data-k="passport" autocapitalize="characters"', t.passport)}
      </div>`).join('');
    });
    /* Le type (adulte, enfant, bébé) suit la date de naissance ; le prix est recalculé s'il change */
    const refreshHead = (i) => {
      const card = $(`[data-i="${i}"]`, el);
      if (!card) return;
      const t = F.travelers[i];
      const b = $('.pax-type', card);
      b.dataset.type = t.type;
      b.textContent = TYPE_NAME[t.type];
      $('[data-hint]', card).textContent = paxHint(t);
    };
    const checkBirth = (i, quiet = false) => {
      const t = F.travelers[i];
      const card = $(`[data-i="${i}"]`, el);
      const prob = birthProblem(t.birth);
      if (card) {
        const msg = $('[data-birth-msg]', card);
        msg.textContent = prob;
        msg.hidden = !prob;
        $('[data-k="birth"]', card).closest('.fld').classList.toggle('is-bad', Boolean(prob));
      }
      if (prob || !t.birth) { refreshHead(i); return; }
      const type = typeForAge(ageAt(t.birth, flightDay()));
      if (type !== t.type) {
        retypeTraveler(i, type);
        if (!quiet) toast(`${t.first || `Passager ${i + 1}`} voyagera comme ${TYPE_NAME[type].toLowerCase()}. Nouveau prix du billet : ${money(F.fare.total)}.`);
        card?.animate([{ boxShadow: '0 0 0 3px rgba(22,103,240,.35)' }, { boxShadow: '0 0 0 0 rgba(22,103,240,0)' }], { duration: 700 });
      }
      refreshHead(i);
    };
    drawForms().then(() => F.travelers.forEach((t, i) => { if (t.birth) checkBirth(i, true); }));
    el.addEventListener('input', (e) => {
      const inp = e.target;
      const card = inp.closest('[data-i]');
      if (card && inp.dataset.k) F.travelers[+card.dataset.i][inp.dataset.k] = inp.value.trim();
      if (inp.dataset.c) F.contact[inp.dataset.c] = inp.value.trim();
      inp.closest('.fld')?.classList.remove('is-bad');
    });
    el.addEventListener('change', (e) => {
      const inp = e.target;
      const card = inp.closest('[data-i]');
      if (!card || !inp.dataset.k) return;
      F.travelers[+card.dataset.i][inp.dataset.k] = inp.value;
      if (inp.dataset.k === 'birth') checkBirth(+card.dataset.i);
    });
    el.addEventListener('click', (e) => {
      const tb = e.target.closest('[data-title]');
      if (tb) { const card = tb.closest('[data-i]'); F.travelers[+card.dataset.i].title = tb.dataset.title; $$('[data-title]', card).forEach((b) => b.classList.toggle('is-on', b === tb)); return; }
      const fb = e.target.closest('[data-fill]');
      if (fb) {
        const i = +fb.closest('[data-i]').dataset.i;
        const p = people[+fb.dataset.fill];
        Object.assign(F.travelers[i], { title: p.title || 'M', first: p.first, last: (p.last || '').toUpperCase(), birth: p.birth || '', nationality: p.nationality || 'DZ', passport: p.passport || '' });
        drawForms().then(() => {
          checkBirth(i);
          $(`[data-i="${i}"]`, el)?.animate([{ boxShadow: '0 0 0 3px rgba(22,103,240,.35)' }, { boxShadow: '0 0 0 0 rgba(22,103,240,0)' }], { duration: 700 });
        });
        return;
      }
      if (!e.target.closest('[data-next]')) return;
      const bad = [];
      F.travelers.forEach((t, i) => {
        const card = $(`[data-i="${i}"]`, el);
        if (!/^[\p{L}' -]{2,}$/u.test(t.first)) bad.push($('[data-k="first"]', card));
        if (!/^[\p{L}' -]{2,}$/u.test(t.last)) bad.push($('[data-k="last"]', card));
        const prob = birthProblem(t.birth) || (!t.birth && t.type !== 'ADULT' ? 'Obligatoire pour un enfant ou un bébé.' : '');
        if (prob) {
          const msg = $('[data-birth-msg]', card);
          msg.textContent = prob;
          msg.hidden = false;
          bad.push($('[data-k="birth"]', card));
        }
      });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(F.contact.email)) bad.push($('[data-c="email"]', el));
      if ((F.contact.phone.match(/\d/g) || []).length < 9) bad.push($('[data-c="phone"]', el));
      bad.filter(Boolean).forEach((inp) => inp.closest('.fld').classList.add('is-bad'));
      if (bad.length) { toast('Vérifiez les champs en rouge.'); bad[0]?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      const adults = F.travelers.filter((t) => t.type === 'ADULT').length;
      const babies = F.travelers.filter((t) => t.type === 'HELD_INFANT').length;
      if (!adults) { toast('Il faut au moins un adulte de 12 ans ou plus le jour du vol.'); return; }
      if (babies > adults) { toast('Chaque bébé voyage sur les genoux d’un adulte : il faut au moins autant d’adultes que de bébés.'); return; }
      { const me = loadMe(); if (!okName(me.first) || (me.first === F.travelers[0].first && me.last.toUpperCase() === F.travelers[0].last.toUpperCase())) save('dzfly-app-traveler', { ...me, first: F.travelers[0].first, last: F.travelers[0].last, title: F.travelers[0].title, email: F.contact.email, phone: F.contact.phone }); else save('dzfly-app-traveler', { ...me, email: me.email || F.contact.email, phone: (me.phone || '').trim().length > 5 ? me.phone : F.contact.phone }); }
      push('seats');
    });
    return el;
  }
};

/* ---------- Sièges (« Choose Seats ») ---------- */
SCREENS.seats = {
  render() {
    const seatPax = F.travelers.filter((t) => t.type !== 'HELD_INFANT');
    let seg = 0;
    let cur = seatPax[0].id;
    const el = node(`<section aria-label="Choix des sièges">${appBar('Choisir vos sièges', `<button class="icon-btn" type="button" data-auto aria-label="Choix automatique des sièges">${ic('layout')}</button>`)}
      <div class="scr-body"><div class="chips seg-tabs"></div><div class="seat-head"></div><div class="plane-zone"><div class="skel" style="height:460px"></div></div></div>
      <div class="cta-bar"><div class="cta-bar-in"><button class="lg-btn lg-btn--blue" type="button" data-next><span data-cta>Valider et continuer</span></button></div></div></section>`);
    const seatInfo = (sm, num) => sm.decks[0].seats.find((x) => x.number === num);
    const fees = () => {
      let tot = 0;
      (F.seatmaps || []).forEach((sm) => Object.values(F.seats[sm.segmentId] || {}).forEach((n) => { tot += +(seatInfo(sm, n)?.travelerPricing[0].price.total || 0); }));
      return tot;
    };
    const summary = () => {
      F.seatFees = fees();
      $('[data-cta]', el).textContent = F.seatFees ? `Valider et continuer · + ${money(F.seatFees)}` : 'Valider et continuer';
    };
    const draw = () => {
      const sm = F.seatmaps[seg];
      const deck = sm.decks[0];
      const cols = deck.columns;
      const wide = cols.length > 7;
      const mine = F.seats[sm.segmentId] || (F.seats[sm.segmentId] = {});
      const owner = Object.fromEntries(Object.entries(mine).map(([tid, n]) => [n, tid]));
      $('.seg-tabs', el).innerHTML = F.seatmaps.length > 1 ? F.seatmaps.map((m, i) => `<button class="chip ${i === seg ? 'is-on' : ''}" type="button" data-seg="${i}">${esc(apCity(m.departure.iataCode))} → ${esc(apCity(m.arrival.iataCode))}</button>`).join('') : '';
      $('.seat-head', el).innerHTML = seatPax.length > 1 ? seatPax.map((t, i) => `<button class="pax-chip ${t.id === cur ? 'is-on' : ''}" type="button" data-pax="${t.id}"><i>${i + 1}</i>${esc(t.first || `Passager ${i + 1}`)} ${mine[t.id] ? `<em>${mine[t.id]}</em>` : ''}</button>`).join('') : '';
      const byNum = new Map(deck.seats.map((x) => [x.number, x]));
      const c = api.carrierInfo(sm.carrierCode);
      let grid = '';
      for (let row = deck.deckConfiguration.startSeatRow; row <= deck.deckConfiguration.endSeatRow; row++) {
        cols.forEach((col) => {
          if (!col) { grid += '<span class="seat-gap"></span>'; return; }
          const st = byNum.get(`${row}${col}`);
          if (!st) { grid += '<span></span>'; return; }
          const taken = st.travelerPricing[0].seatAvailabilityStatus !== 'AVAILABLE';
          const price = +st.travelerPricing[0].price.total;
          const who = owner[st.number];
          const cls = ['seat', taken ? 'is-taken' : '', who ? 'is-sel' : '', st.cabin === 'BUSINESS' ? 'is-biz' : ''].join(' ');
          const label = `Siège ${col}${row}${taken ? ', occupé' : who ? ', sélectionné' : price ? `, supplément ${money(price)}` : ', disponible'}`;
          grid += `<button class="${cls}" type="button" data-seat="${st.number}" aria-label="${label}" ${taken ? 'aria-disabled="true"' : ''}>${col}${row}</button>`;
        });
      }
      $('.plane-zone', el).innerHTML = `<div class="plane ${wide ? 'plane--wide' : ''}">
        ${WINDSHIELD}
        <div class="plane-info"><span class="al">${badge(c)}<span>${esc(c.name)}<small>${esc(api.aircraftName(sm.aircraft.code))}</small></span></span><b>Classe ${CABIN[F.view.cabin]}</b></div>
        <div class="legend"><span><i class="lg-free"></i>Disponible</span><span><i class="lg-sel"></i>Sélectionné</span><span><i class="lg-taken"></i>Occupé</span></div>
        <div class="seat-grid" style="grid-template-columns:repeat(${cols.length}, auto)">${grid}</div>
      </div>`;
      summary();
    };
    const auto = () => {
      F.seatmaps.forEach((sm) => {
        const mine = F.seats[sm.segmentId] || (F.seats[sm.segmentId] = {});
        const used = new Set(Object.values(mine));
        const free = sm.decks[0].seats.filter((x) => x.travelerPricing[0].seatAvailabilityStatus === 'AVAILABLE' && +x.travelerPricing[0].price.total === 0 && !used.has(x.number));
        seatPax.forEach((t) => { if (!mine[t.id] && free.length) { const st = free.shift(); mine[t.id] = st.number; used.add(st.number); } });
      });
    };
    el.addEventListener('click', (e) => {
      const t = e.target;
      if (!F.seatmaps) return;
      const sb = t.closest('[data-seg]');
      if (sb) { seg = +sb.dataset.seg; draw(); return; }
      const pc = t.closest('[data-pax]');
      if (pc) { cur = pc.dataset.pax; draw(); return; }
      if (t.closest('[data-auto]')) { auto(); draw(); toast('Sièges attribués automatiquement.'); return; }
      const sbtn = t.closest('[data-seat]');
      if (sbtn) {
        const sm = F.seatmaps[seg];
        const st = seatInfo(sm, sbtn.dataset.seat);
        if (st.travelerPricing[0].seatAvailabilityStatus !== 'AVAILABLE') { toast('Ce siège est déjà occupé.'); return; }
        const mine = F.seats[sm.segmentId];
        const holder = Object.entries(mine).find(([, n]) => n === st.number)?.[0];
        if (holder && holder !== cur) { toast('Siège déjà choisi pour un autre passager.'); return; }
        if (holder === cur) delete mine[cur];
        else {
          const price = +st.travelerPricing[0].price.total;
          if (price) toast(`Siège avec plus d’espace : supplément de ${money(price)}.`);
          mine[cur] = st.number;
          const next = seatPax.find((p) => !mine[p.id]);
          if (next) cur = next.id;
        }
        draw();
        return;
      }
      if (t.closest('[data-next]')) {
        const missing = F.seatmaps.some((sm) => seatPax.some((p) => !(F.seats[sm.segmentId] || {})[p.id]));
        if (missing) { auto(); toast('Les sièges manquants ont été attribués automatiquement.'); }
        F.seatFees = fees();
        push('summary');
      }
    });
    api.getSeatmaps(F.offer, F.view.cabin).then((res) => { F.seatmaps = res.data; draw(); });
    return el;
  }
};

/* ---------- Récapitulatif sur la photo de cabine (« Book Flight ») ---------- */
const flightTotal = () => F.fare.total + (F.seatFees || 0);
SCREENS.summary = {
  render() {
    const v = F.view;
    const firstSeg = F.offer.itineraries[0].segments[0];
    const seats = F.seats[firstSeg.id] || {};
    const p0 = F.travelers[0];
    const seat0 = seats[p0.id] || '—';
    const more = F.travelers.length - 1;
    const el = node(`<section class="scr--photo" aria-label="Récapitulatif">
      <div class="ph-bg" style="background-image:url('app/assets/cabin.jpg')"></div>
      <div class="ph-wrap">
        ${appBar('', '', 'ab--clear ab--glass')}
        ${timeCard(v)}
        <div class="ph-space"><div class="seat-bubble"><span class="sb-dot"></span><span class="sb-pill">${esc(seat0)}</span></div></div>
        <div class="ph-bottom">
          <div class="sum-card glass-card glass-card--strong">
            <div class="sum-top"><span class="al">${badge(v.carrier)}<span>${esc(v.carrier.name)}</span></span><span class="fl-price">${money(flightTotal())}</span></div>
            <div class="sum-grid">
              <div><small>Passager</small><b>${esc(`${p0.first} ${p0.last.charAt(0)}.`)}${more ? ` +${more}` : ''}</b></div>
              <div><small>Siège</small><b>${esc(seat0)}</b></div>
              <div><small>Classe</small><b>${CABIN[F.fare.cabin || v.cabin]} · ${esc(F.fare.label)}</b></div>
            </div>
          </div>
          <button class="lg-btn lg-btn--blue" type="button" data-book><span>Réserver ce vol</span></button>
        </div>
      </div></section>`);
    el.addEventListener('click', (e) => { if (e.target.closest('[data-book]')) push('payment', { kind: 'flight' }); });
    return el;
  }
};

/* ---------- Paiement (commun vols / hôtels) ---------- */
const CASH_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/></svg>';
const METHODS = [
  { key: 'card', logos: '<span class="pay-logo pay-logo--cib">CIB</span><span class="pay-logo pay-logo--eda">EDAHABIA</span>', name: 'Carte CIB / Edahabia', sub: 'Paiement en ligne sur la page sécurisée SATIM' },
  { key: 'cod', logos: `<span class="pay-logo pay-logo--cash">${CASH_IC}<em>CASH</em></span>`, name: 'Paiement à la livraison', sub: 'Votre billet est livré chez vous, vous payez à la remise' }
];
SCREENS.payment = {
  render({ kind }) {
    let method = 'card';
    let promo = null; // { code, label, amount }
    let lines; let total; let head;
    if (kind === 'flight') {
      const v = F.view;
      total = flightTotal();
      const ratio = +F.offer.price.base / +F.offer.price.grandTotal;
      lines = [[`Billets · ${plural(F.travelers.length, 'passager', 'passagers')} · ${F.fare.label}`, F.fare.total * ratio], ['Taxes et frais aéroport', F.fare.total * (1 - ratio)], ['Sièges', F.seatFees || 0]];
      head = `<div class="tk-head"><span class="al">${badge(v.carrier)}<span>${esc(v.carrier.name)}<small>${placeH(v.from)} → ${placeH(v.to)}${v.back ? ' · aller-retour' : ''}</small></span></span><span class="pill pill--blue">${dShort(v.dep)}</span></div>`;
    } else {
      total = +H.offer.price.total;
      lines = [[`${H.offer.room.description.text} · ${plural(H.nights, 'nuit', 'nuits')}`, +H.offer.price.base], ['Taxes de séjour et frais', total - +H.offer.price.base]];
      head = `<div class="tk-head"><span class="al"><span class="al-badge" style="--c:#1667f0">${ic('bed', 'ic--s')}</span><span>${esc(H.item.hotel.displayName)}<small>${dShort(H.offer.checkInDate)} → ${dShort(H.offer.checkOutDate)}</small></span></span></div>`;
    }
    const el = node(`<section aria-label="Paiement">${appBar('Paiement')}<div class="scr-body">
      <div class="card block">${head}<ul class="lines" style="margin-top:12px">${lines.map(([l, n]) => `<li><span>${esc(l)}</span><b>${money(n)}</b></li>`).join('')}<li class="promo-line" hidden><span data-promo-label></span><b data-promo-amount></b></li><li class="total"><span>Total à payer</span><b data-grand>${money(total)}</b></li></ul></div>
      <div class="card block"><h3>${ic('card')}Moyen de paiement</h3><div class="pays"></div>
        
        <div class="promo">
          <label class="promo-in">${ic('ticket')}<input type="text" data-promo placeholder="Code promo" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="20" aria-label="Code promo"></label>
          <button class="promo-btn" type="button" data-promo-go>Appliquer</button>
        </div>
        <p class="promo-msg" data-promo-msg aria-live="polite"></p>
        <label class="check" style="margin-top:12px"><input type="checkbox" data-cgv> <span>J’accepte les conditions de vente et la politique de confidentialité de DZ FLY.</span></label>
      </div></div>
      <div class="cta-bar"><div class="cta-bar-in"><button class="lg-btn lg-btn--blue" type="button" data-pay>${ic('shield')}<span></span></button></div></div></section>`);
    const due = () => total - (promo?.amount || 0);
    const renderPays = () => {
      $('.pays', el).innerHTML = METHODS.map((m) => `<button class="pay ${m.key === method ? 'is-on' : ''}" type="button" data-m="${m.key}"><span class="radio"></span><span class="pay-logos">${m.logos}</span><span><b>${m.name}</b><small>${m.sub}</small></span></button>`).join('');
      $('[data-pay] span', el).textContent = method === 'cod' ? `Commander · ${money(due())} à la livraison` : `Payer ${money(due())}`;
      const pl = $('.promo-line', el);
      pl.hidden = !promo;
      if (promo) { $('[data-promo-label]', el).textContent = `Code ${promo.code} · ${promo.label}`; $('[data-promo-amount]', el).textContent = `− ${money(promo.amount)}`; }
      $('[data-grand]', el).textContent = money(due());
    };
    const applyPromo = () => {
      const inp = $('[data-promo]', el); const msg = $('[data-promo-msg]', el);
      const code = inp.value.trim().toUpperCase();
      if (promo && promo.code === code) return;
      if (!code) { promo = null; msg.textContent = ''; msg.className = 'promo-msg'; renderPays(); return; }
      const r = api.checkPromo(code, total, kind);
      promo = r.ok ? { code, label: r.label, amount: r.amount } : null;
      msg.textContent = r.ok ? `Réduction de ${money(r.amount)} appliquée.` : r.error;
      msg.className = `promo-msg ${r.ok ? 'is-ok' : 'is-bad'}`;
      renderPays();
    };
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-promo]')) { e.preventDefault(); applyPromo(); e.target.blur(); } });
    renderPays();
    el.addEventListener('click', async (e) => {
      const m = e.target.closest('[data-m]');
      if (m) { method = m.dataset.m; renderPays(); return; }
      if (e.target.closest('[data-promo-go]')) { applyPromo(); return; }
      if (!e.target.closest('[data-pay]')) return;
      if (!$('[data-cgv]', el).checked) { toast('Acceptez les conditions pour continuer.'); $('[data-cgv]', el).closest('.check').animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300 }); return; }
      const busy = node(`<div class="busy" role="alert"><div class="busy-card"><div class="spin"></div><b>${method === 'cod' ? 'Enregistrement de la commande…' : 'Paiement sécurisé en cours…'}</b><small>Ne fermez pas l’application</small></div></div>`);
      document.body.append(busy);
      try {
        let booking;
        if (kind === 'flight') {
          await api.priceFlightOffer(F.offer);
          const travelers = F.travelers.map((t) => ({ id: t.id, dateOfBirth: t.birth || null, gender: t.title === 'MME' ? 'FEMALE' : 'MALE', name: { firstName: t.first.toUpperCase(), lastName: t.last.toUpperCase() }, travelerType: t.type, nationality: t.nationality, documents: t.passport ? [{ documentType: 'PASSPORT', number: t.passport }] : [] }));
          ({ booking } = await api.createFlightOrder({ offer: F.offer, travelers, seats: F.seats, contact: F.contact, payment: method, promo, fare: { key: F.fare.key, label: F.fare.label, total: due() } }));
        } else {
          ({ booking } = await api.createHotelOrder({ hotel: H.item.hotel, offer: H.offer, guests: H.guest, contact: H.contact, payment: method, promo, nights: H.nights }));
        }
        busy.remove();
        updateBadge();
        toHome(() => { push('ticket', { id: booking.id }); toast('Réservation confirmée.'); });
      } catch (err) {
        busy.remove();
        toast('La réservation a échoué. Réessayez.');
      }
    });
    return el;
  }
};

/* ---------- Billet / bon de réservation ---------- */
function ticketModel(b) {
  if (b.kind === 'hotel') {
    return {
      kind: 'hotel', badge: { text: 'H', color: '#1667f0' }, title: b.hotel.displayName, sub: `${b.hotel.cityName} · ${b.hotel.countryName}`, ref: b.pnr,
      rows: [['Arrivée', dLong(b.offer.checkInDate)], ['Départ', dLong(b.offer.checkOutDate)], ['Séjour', plural(b.nights, 'nuit', 'nuits')], ['Chambre', b.offer.room.description.text], ['Voyageur', `${b.guests.first} ${b.guests.last}`.toUpperCase()]],
      code: `DZF-${b.pnr}`, total: money(b.total), note: 'Réservation confirmée', barcode: barcodeBars(b.id)
    };
  }
  const offer = b.order.flightOffers[0];
  const v = api.viewOffer(offer);
  const legs = offer.itineraries.map((it, i) => {
    const s0 = it.segments[0]; const s1 = it.segments[it.segments.length - 1];
    const stops = it.segments.length - 1;
    return {
      label: `${i ? 'Retour' : 'Aller'} · ${dWeek(s0.departure.at)}`, from: s0.departure.iataCode, fromCity: api.airport(s0.departure.iataCode)?.city || '',
      to: s1.arrival.iataCode, toCity: api.airport(s1.arrival.iataCode)?.city || '', dep: hm(s0.departure.at), depDate: dShort(s0.departure.at),
      arr: hm(s1.arrival.at), arrDate: dShort(s1.arrival.at), mid: `${stops ? plural(stops, 'escale', 'escales') : 'Direct'} · ${dur(api.durationMinutes(it.duration))}`
    };
  });
  const seg0 = offer.itineraries[0].segments[0];
  return {
    kind: 'flight', badge: { text: v.carrier.code, color: v.carrier.color }, title: v.carrier.name,
    sub: `${seg0.carrierCode} ${seg0.number} · ${api.aircraftName(seg0.aircraft.code)}`, ref: b.pnr, legs,
    people: b.order.travelers.map((t) => ({ name: `${t.name.firstName} ${t.name.lastName}`, seat: (b.seats[seg0.id] || {})[t.id] || '—', cls: CABIN[v.cabin] })),
    code: `DZF-${b.pnr}`, total: money(b.total), note: 'En attente d’émission du billet', barcode: barcodeBars(b.id)
  };
}
SCREENS.ticket = {
  render({ id }) {
    const b = api.getBooking(id);
    const el = node(`<section class="scr--sky" aria-label="${b?.kind === 'hotel' ? 'Votre réservation' : 'Votre billet'}">${appBar('', b ? `<button class="icon-btn" type="button" data-del aria-label="Annuler cette réservation">${ic('trash2')}</button>` : '', 'ab--clear ab--glass')}<div class="scr-body"></div></section>`);
    const body = $('.scr-body', el);
    if (!b) { body.innerHTML = `<div class="card empty">${ic('ticket')}<h3>Réservation introuvable</h3></div>`; return el; }
    const m = ticketModel(b);
    const cap = (s) => String(s || '').toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (c) => c.toUpperCase());
    const tday = (iso) => `${day(iso, { day: 'numeric', month: 'short' })}, ${day(iso, { weekday: 'short' })}`;
    let inner;
    if (b.kind === 'flight') {
      const offer = b.order.flightOffers[0];
      const v = api.viewOffer(offer);
      const seg0 = offer.itineraries[0].segments[0];
      const plane = api.aircraftName(seg0.aircraft.code).replace('AIRBUS ', '').replace('BOEING ', 'B').replace('EMBRAER ', 'E');
      const legs = offer.itineraries.map((it, i) => {
        const s0 = it.segments[0]; const s1 = it.segments[it.segments.length - 1];
        const A = api.airport(s0.departure.iataCode); const B = api.airport(s1.arrival.iataCode);
        const stops = it.segments.length - 1;
        return `<div class="tk-leg">${offer.itineraries.length > 1 ? `<p class="tk-legt">${i ? 'Retour' : 'Aller'}</p>` : ''}
          <div class="tk-ft"><span>De</span><span class="pill">${stops ? plural(stops, 'escale', 'escales') : 'Direct'}</span><span class="r">À</span></div>
          <div class="tk-codes"><strong>${A.code}</strong><span class="tk-arcw">${ARC}<small>${dur(api.durationMinutes(it.duration))}</small></span><strong>${B.code}</strong></div>
          <div class="tk-names"><span>${esc(A.city)}<br>${esc(A.name)}</span><span class="r">${esc(B.city)}<br>${esc(B.name)}</span></div>
          <div class="tk-times"><div><b>${hm(s0.departure.at)}</b><small>${tday(s0.departure.at)}</small></div><div class="r"><b>${hm(s1.arrival.at)}</b><small>${tday(s1.arrival.at)}</small></div></div>
        </div>`;
      }).join('');
      const people = b.order.travelers.map((t) => `<div class="tk-p"><div><small>Passager</small><b>${esc(cap(`${t.name.firstName} ${t.name.lastName}`))}</b></div><div><small>Siège</small><b>${esc((b.seats[seg0.id] || {})[t.id] || '—')}</b></div><div><small>Classe</small><b>${CABIN[v.cabin]}</b></div></div>`).join('');
      inner = `<div class="tk-top"><span class="al">${badge(v.carrier)}<span>${esc(v.carrier.name)}<small>${seg0.carrierCode}${seg0.number} · ${esc(plane)}</small></span></span><span class="tk-ref">#${esc(b.pnr)}</span></div>
        ${legs}<div class="tk-cut"></div>${people}<div class="tk-cut"></div>
        <p class="tk-code">Code billet : ${esc(m.code)}</p>`;
    } else {
      const h = b.hotel;
      inner = `<div class="tk-top"><span class="al"><span class="al-badge" style="--c:#1a6ef5">${ic('bed', 'ic--s')}</span><span>${esc(h.displayName)}<small>${esc(h.cityName)} · ${esc(h.countryName)}</small></span></span><span class="tk-ref">#${esc(b.pnr)}</span></div>
        <div class="tk-leg"><div class="tk-ft"><span>Arrivée</span><span class="pill">${plural(b.nights, 'nuit', 'nuits')}</span><span class="r">Départ</span></div>
          <div class="tk-codes"><strong>${day(b.offer.checkInDate, { day: 'numeric', month: 'short' })}</strong><span class="tk-arcw">${ARC}<small>${'★'.repeat(+h.rating)}</small></span><strong>${day(b.offer.checkOutDate, { day: 'numeric', month: 'short' })}</strong></div>
          <div class="tk-times"><div><b>dès 14:00</b><small>${tday(b.offer.checkInDate)}</small></div><div class="r"><b>avant 12:00</b><small>${tday(b.offer.checkOutDate)}</small></div></div></div>
        <div class="tk-cut"></div>
        <div class="tk-p"><div><small>Voyageur</small><b>${esc(cap(`${b.guests.first} ${b.guests.last}`))}</b></div><div><small>Pension</small><b>${b.offer.boardType === 'BREAKFAST' ? 'Petit-déj.' : 'Chambre seule'}</b></div><div><small>Chambre</small><b>${esc(b.offer.room.description.text)}</b></div></div>
        <div class="tk-cut"></div>
        <p class="tk-code">Code réservation : ${esc(m.code)}</p>`;
    }
    body.innerHTML = `<div class="tk-wrap"><div class="tk">${inner}${barcodeSVG(b.id)}<p class="tk-demo">${esc(m.note)}</p></div></div>
      <button class="lg-btn lg-btn--blue" type="button" data-dl><span>${b.kind === 'hotel' ? 'Télécharger le bon' : 'Télécharger le billet'}</span></button>`;
    // encoches du billet : alignées sur les deux lignes pointillées
    requestAnimationFrame(() => {
      const t = $('.tk', body);
      $$('.tk-cut', body).forEach((c, i) => t.style.setProperty(`--c${i + 1}`, `${c.offsetTop + 12}px`));
    });
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-dl]')) {
        const tkEl = $('.tk', body);
        let url;
        try { url = await snapshotTicket(tkEl); } catch (err) { url = await bookingImage(m); }
        downloadDataURL(`DZ-FLY-${b.kind === 'hotel' ? 'reservation' : 'billet'}-${b.pnr}.png`, url);
        return;
      }
      if (e.target.closest('[data-del]')) {
        if (!confirm('Annuler cette réservation ? Elle sera retirée de vos voyages.')) return;
        api.deleteBooking(b.id);
        updateBadge();
        toast('Réservation annulée.');
        back();
        setTimeout(() => stack[stack.length - 1]?.el._refresh?.(), 80);
      }
    });
    return el;
  }
};

/* ---------- Mes voyages ---------- */
SCREENS.trips = {
  tab: 'trips',
  render() {
    let when = 'next';
    const el = node(`<section aria-label="Mes voyages"><div class="scr-body" style="padding-top:22px"><h1 class="big-title">Mes voyages</h1>
      <div class="seg-ctl" role="group" aria-label="Période" style="margin:0 4px 16px"><button type="button" data-when="next" class="is-on">À venir</button><button type="button" data-when="past">Passés</button></div>
      <div class="trips"></div></div></section>`);
    const draw = () => {
      const now = new Date().toISOString().slice(0, 19);
      const list = api.listBookings().filter((b) => (when === 'next' ? b.sortDate >= now : b.sortDate < now));
      if (when === 'past') list.reverse();
      $('.trips', el).innerHTML = list.length ? list.map((b, i) => {
        if (b.kind === 'hotel') {
          return `<button class="trip card" type="button" data-id="${b.id}" style="animation-delay:${i * 40}ms"><span class="trip-top"><span class="al"><span class="al-badge" style="--c:#1667f0">${ic('bed', 'ic--s')}</span><span>${esc(b.hotel.displayName)}</span></span><span class="pill pill--ok">Confirmé</span></span>
            <span class="trip-meta" style="display:block;margin-top:10px">${dWeek(b.offer.checkInDate)} → ${dWeek(b.offer.checkOutDate)} · ${plural(b.nights, 'nuit', 'nuits')} · Réf. ${b.pnr}</span></button>`;
        }
        const v = api.viewOffer(b.order.flightOffers[0]);
        return `<button class="trip card" type="button" data-id="${b.id}" style="animation-delay:${i * 40}ms"><span class="trip-top"><span class="al">${badge(v.carrier)}<span>${esc(v.carrier.name)}</span></span><span class="pill pill--ok">Confirmé</span></span>
          <span class="trip-route"><span>${placeH(v.from)}</span>${ic('plane')}<span>${placeH(v.to)}</span>${v.back ? `<span class="pill">Aller-retour</span>` : ''}</span>
          <span class="trip-meta">${dWeek(v.dep)} · ${hm(v.dep)} · ${plural(b.order.travelers.length, 'passager', 'passagers')} · PNR ${b.pnr}</span></button>`;
      }).join('') : `<div class="card empty">${ic('ticket')}<h3>${when === 'next' ? 'Aucun voyage prévu' : 'Aucun voyage passé'}</h3><p>Vos réservations apparaîtront ici, sur ce téléphone.</p><button class="lg-btn lg-btn--blue" type="button" data-book style="margin-top:14px">${ic('search')}<span>Réserver un vol</span></button></div>`;
    };
    el.addEventListener('click', (e) => {
      const w = e.target.closest('[data-when]');
      if (w) { when = w.dataset.when; $$('[data-when]', el).forEach((b) => b.classList.toggle('is-on', b === w)); draw(); return; }
      const t = e.target.closest('.trip[data-id]');
      if (t) { push('ticket', { id: t.dataset.id }); return; }
      if (e.target.closest('[data-book]')) tab('flights');
    });
    el._refresh = draw;
    draw();
    return el;
  }
};

/* ---------- Aide ---------- */
const FAQ = [
  ['Comment réserver un vol ?', 'Choisissez le départ, la destination, la date et les passagers, puis « Rechercher des vols ». Sélectionnez un vol, un tarif, renseignez les passagers, choisissez vos sièges et confirmez le paiement.'],
  ['Les horaires et les prix sont-ils définitifs ?', 'Ils sont donnés à titre indicatif. Le prix total, taxes incluses, est confirmé juste avant le paiement.'],
  ['Quels moyens de paiement seront acceptés ?', 'La carte CIB et la carte Edahabia, sur la page sécurisée SATIM. Vous pouvez aussi choisir la livraison du billet et payer en cash à la remise.'],
  ['Puis-je choisir mon siège ?', 'Oui, après la saisie des passagers. Les places à l’avant et aux sorties de secours coûtent un supplément, affiché quand vous les touchez. Le bouton en haut à droite place tout le monde automatiquement.'],
  ['Où retrouver mon billet ?', 'Dans l’onglet « Voyages ». Ouvrez la réservation pour voir le billet et le télécharger en image : il arrive dans Téléchargements/DZ FLY sur Android, dans Photos sur iPhone.'],
  ['Puis-je annuler une réservation ?', 'Ouvrez la réservation dans « Voyages » puis touchez la corbeille. Les conditions dépendent du tarif choisi (Light, Classic ou Flex).'],
  ['Mes données sont-elles envoyées quelque part ?', 'Non. Vos réservations, votre profil et vos membres restent sur ce téléphone.']
];
SCREENS.help = {
  tab: 'help',
  render() {
    return node(`<section aria-label="Aide"><div class="scr-body" style="padding-top:22px"><h1 class="big-title">Aide</h1>
      ${FAQ.map(([q, a]) => `<details class="card dz-faq"><summary>${esc(q)}${ic('chev')}</summary><p>${esc(a)}</p></details>`).join('')}
      <p class="note">DZ FLY · version 1.2.0</p></div></section>`);
  }
};

/* ---------- Profil : un écran de l'app, il s'ouvre sans recharger la page ---------- */
const RELATIONS = ['Conjoint(e)', 'Enfant', 'Parent', 'Frère / sœur', 'Ami(e)', 'Autre'];
const loadMe = () => ({ title: 'M', first: '', last: '', email: '', phone: '+213 ', birth: '', nationality: 'DZ', passport: '', ...(load('dzfly-app-traveler', null) || {}) });
const loadMembers = () => load('dzfly-app-members', []) || [];
const initialsOf = (p) => (((p.first || '')[0] || '') + ((p.last || '')[0] || '')).toUpperCase();
const fullName = (p) => [p.first, (p.last || '').toUpperCase()].filter(Boolean).join(' ');
const hueOf = (p) => [...(p.first + p.last)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const ageOf = (birth) => { if (!birth) return null; const d = new Date(birth); const n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
const ageText = (birth) => { const a = ageOf(birth); return a === null ? '' : a < 1 ? 'moins d’un an' : plural(a, 'an', 'ans'); };
const countryName = (cc) => { try { return new Intl.DisplayNames(['fr'], { type: 'region' }).of(cc || 'DZ'); } catch (e) { return cc || '—'; } };
const okName = (v) => /^[\p{L}' -]{2,}$/u.test(v || '');

/* Formulaire en feuille (moi ou un membre) */
function personSheet({ title, person, member = false, onSave, onDelete }) {
  const p = { ...person };
  countries().then((list) => {
    const opts = list.map(([cc, n]) => `<option value="${cc}" ${cc === (p.nationality || 'DZ') ? 'selected' : ''}>${esc(n)}</option>`).join('');
    openSheet(`${sheetHead(title)}<div class="sh-body pf-form">
      <div class="seg-ctl" role="group" aria-label="Civilité"><button type="button" data-t="M" class="${p.title !== 'MME' ? 'is-on' : ''}">M.</button><button type="button" data-t="MME" class="${p.title === 'MME' ? 'is-on' : ''}">Mme</button></div>
      <div class="fld-row">${field('Prénom', 'data-f="first" autocomplete="given-name" autocapitalize="words"', p.first)}${field('Nom', 'data-f="last" autocomplete="family-name" autocapitalize="characters"', p.last)}</div>
      ${member ? `<p class="sh-sub">Lien</p><div class="pf-rel">${RELATIONS.map((r) => `<button type="button" class="chip ${p.relation === r ? 'is-on' : ''}" data-rel="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : ''}
      <div class="fld-row">${field('Date de naissance', `data-f="birth" max="${today}"`, p.birth, 'date')}<label class="fld"><span>Nationalité</span><select data-f="nationality">${opts}</select></label></div>
      ${field('N° de passeport (facultatif)', 'data-f="passport" autocapitalize="characters"', p.passport)}
      ${member ? '' : `${field('E-mail', 'data-f="email" inputmode="email" autocomplete="email" placeholder="vous@exemple.com"', p.email, 'email')}${field('Téléphone', 'data-f="phone" inputmode="tel" autocomplete="tel" placeholder="+213 5 55 12 34 56"', p.phone, 'tel')}`}
      <button class="lg-btn lg-btn--blue" type="button" data-ok><span>Enregistrer</span></button>
      ${onDelete ? `<button class="text-btn text-btn--danger pf-del" type="button" data-delm>${ic('trash2')}<span>Retirer ce membre</span></button>` : ''}
    </div>`, (w) => {
      w.addEventListener('input', (e) => { const i = e.target.closest('[data-f]'); if (i) { p[i.dataset.f] = i.value; i.closest('.fld')?.classList.remove('is-bad'); } });
      w.addEventListener('change', (e) => { const i = e.target.closest('[data-f]'); if (i) p[i.dataset.f] = i.value; });
      w.addEventListener('click', (e) => {
        const t = e.target.closest('[data-t]');
        if (t) { p.title = t.dataset.t; $$('[data-t]', w).forEach((x) => x.classList.toggle('is-on', x === t)); return; }
        const r = e.target.closest('[data-rel]');
        if (r) { p.relation = r.dataset.rel; $$('[data-rel]', w).forEach((x) => x.classList.toggle('is-on', x === r)); return; }
        if (e.target.closest('[data-delm]')) { closeSheet(); onDelete(); return; }
        if (!e.target.closest('[data-ok]')) return;
        ['first', 'last', 'email', 'phone', 'passport'].forEach((k) => { if (typeof p[k] === 'string') p[k] = p[k].trim(); });
        const bad = [];
        if (!okName(p.first)) bad.push('first');
        if (!okName(p.last)) bad.push('last');
        if (!member && p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(p.email)) bad.push('email');
        if (p.birth && p.birth > today) bad.push('birth');
        if (bad.length) { bad.forEach((k) => $(`[data-f="${k}"]`, w)?.closest('.fld')?.classList.add('is-bad')); toast('Vérifiez les champs en rouge.'); return; }
        if (member && !p.relation) p.relation = 'Autre';
        closeSheet();
        onSave(p);
      });
    });
  });
}

SCREENS.profile = {
  tab: 'profile',
  render() {
    let me = loadMe();
    let members = loadMembers();
    const el = node(`<section aria-label="Mon profil">${appBar('Mon profil')}<div class="scr-body">
      <div class="pf-me"></div>
      <div class="pf-sec"><h2>${ic('family')}Membres du foyer <span class="pill" data-count></span></h2><button class="pf-add" type="button" data-add>${ic('plus')}<span>Ajouter</span></button></div>
      <div class="pf-members"></div>
      <div class="card pf-links">
        <button type="button" data-wish>${ic('heart')}<span>Liste de souhaits</span><em class="pf-n" data-wish-n hidden></em>${ic('right')}</button>
        <button type="button" data-go="trips">${ic('ticket')}<span>Mes voyages</span>${ic('right')}</button>
        <button type="button" data-go="help">${ic('help')}<span>Aide</span>${ic('right')}</button>
      </div>
      <h2 class="pf-title">Service client</h2>
      <div class="card pf-links">
        <a href="tel:0554924114">${ic('phone')}<span>Nous appeler<small>0554 92 41 14</small></span>${ic('right')}</a>
        <button type="button" data-go="help">${ic('chat')}<span>Nous contacter<small>Questions, réservations, réclamations</small></span>${ic('right')}</button>
      </div>
      <button class="pf-logout" type="button" data-logout>${ic('logout')}<span>Se déconnecter</span></button>
      <p class="signature" dir="ltr">© DZ FLY · Developed by <strong>SITEMAGIQUE</strong></p></div></section>`);
    const drawMe = (fresh = false) => {
      const box = $('.pf-me', el);
      const filled = okName(me.first) && okName(me.last);
      box.innerHTML = filled
        ? `<div class="pf-card ${fresh ? 'is-new' : ''}">
            <span class="pf-card-logo" aria-hidden="true"></span>
            <div class="pf-card-top"><span class="pf-av pf-av--glass">${esc(initialsOf(me))}</span>
              <button class="pf-edit" type="button" data-edit-me aria-label="Modifier mes informations">${ic('edit')}</button></div>
            <b class="pf-card-name">${esc(fullName(me))}</b>
            <span class="pf-card-role">Titulaire du compte</span>
            <div class="pf-card-grid">
              <span class="pf-wide"><small>E-mail</small><b>${esc(me.email || '—')}</b></span>
              <span><small>Téléphone</small><b>${esc((me.phone || '').trim() || '—')}</b></span>
              <span><small>Naissance</small><b>${me.birth ? esc(day(me.birth, { day: 'numeric', month: 'short', year: 'numeric' })) : '—'}</b></span>
              <span><small>Passeport</small><b>${me.passport ? `•••• ${esc(me.passport.slice(-4))}` : '—'}</b></span>
              <span><small>Nationalité</small><b>${esc(countryName(me.nationality))}</b></span>
            </div></div>`
        : `<button class="card pf-empty" type="button" data-edit-me><span class="pf-av">${ic('user')}</span>
            <span><b>Complétez votre profil</b><small>Vos informations rempliront automatiquement vos réservations.</small></span>${ic('right')}</button>`;
    };
    const drawMembers = (fresh = null) => {
      $('[data-count]', el).textContent = members.length;
      $('[data-count]', el).hidden = !members.length;
      $('.pf-members', el).innerHTML = members.length
        ? members.map((m, i) => `<button class="card pf-m ${m.id === fresh ? 'is-new' : ''}" type="button" data-m="${m.id}" style="--h:${hueOf(m)};animation-delay:${fresh ? 0 : i * 50}ms">
            <span class="pf-av pf-av--s">${esc(initialsOf(m))}</span>
            <span class="pf-m-id"><b>${esc(fullName(m))}</b><small>${esc([m.relation, ageText(m.birth)].filter(Boolean).join(' · '))}</small></span>
            <span class="pf-m-go">${ic('edit')}</span></button>`).join('')
        : `<div class="pf-none">${ic('family')}<b>Aucun membre pour l’instant</b><small>Ajoutez votre famille ou vos proches : vous les choisirez en un geste au moment de réserver.</small></div>`;
    };
    drawMe(); drawMembers();
    const drawWishN = () => { const n = Object.keys(loadWish()).length; const b = $('[data-wish-n]', el); b.textContent = n; b.hidden = !n; };
    drawWishN();
    el._refresh = drawWishN;
    const saveMembers = () => save('dzfly-app-members', members);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-edit-me]')) {
        personSheet({ title: 'Mes informations', person: me, onSave: (p) => { me = p; save('dzfly-app-traveler', me); drawMe(true); toast('Profil enregistré.'); } });
        return;
      }
      if (e.target.closest('[data-add]')) {
        personSheet({ title: 'Nouveau membre', person: { title: 'M', first: '', last: me.last || '', birth: '', nationality: me.nationality || 'DZ', passport: '', relation: '' }, member: true,
          onSave: (p) => { p.id = `m${Date.now().toString(36)}`; members.push(p); saveMembers(); drawMembers(p.id); toast(`${p.first} a été ajouté(e).`); } });
        return;
      }
      const mb = e.target.closest('[data-m]');
      if (mb) {
        const m = members.find((x) => x.id === mb.dataset.m);
        personSheet({ title: 'Modifier le membre', person: m, member: true,
          onSave: (p) => { Object.assign(m, p); saveMembers(); drawMembers(m.id); toast('Membre mis à jour.'); },
          onDelete: () => {
            const card = $(`[data-m="${m.id}"]`, el);
            const done = () => { members = members.filter((x) => x.id !== m.id); saveMembers(); drawMembers(); toast(`${m.first} a été retiré(e).`); };
            if (!card?.animate) { done(); return; }
            card.style.overflow = 'hidden';
            card.animate([{ opacity: 1, transform: 'none', height: `${card.offsetHeight}px`, marginBottom: '10px' }, { opacity: 0, transform: 'translateX(-30px)', height: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = done;
          } });
        return;
      }
      if (e.target.closest('[data-wish]')) { push('wishlist'); return; }
      if (e.target.closest('[data-logout]')) { logoutSheet(); return; }
      const go = e.target.closest('[data-go]');
      if (go) tab(go.dataset.go);
    });
    return el;
  }
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-profile]');
  if (!a) return;
  e.preventDefault();
  if (stack[stack.length - 1]?.name !== 'profile') push('profile');
});

/* ---------- Liste de souhaits ---------- */
SCREENS.wishlist = {
  render() {
    const el = node(`<section aria-label="Liste de souhaits">${appBar('Liste de souhaits')}<div class="scr-body"><div class="wish"></div></div></section>`);
    const draw = () => {
      const items = Object.values(loadWish()).sort((a, b) => b.at - a.at);
      $('.wish', el).innerHTML = items.length ? items.map((w, i) => `<div class="card wl" style="animation-delay:${i * 40}ms">
          <button class="wl-main" type="button" data-open="${esc(w.k)}">
            <span class="wl-top"><span class="al">${badge(w.carrier)}<span>${esc(w.carrier.name)}<small>${dWeek(w.dep)}${w.back ? ` · retour ${dShort(w.back)}` : ''}</small></span></span></span>
            <span class="wl-route"><span><b>${hm(w.dep)}</b><small>${placeH(w.from)}</small></span>
              <span class="wl-mid">${dur(w.minutes)}<i></i>${w.stops ? plural(w.stops, 'escale', 'escales') : 'Direct'}</span>
              <span class="wl-r"><b>${hm(w.arr)}</b><small>${placeH(w.to)}</small></span></span>
            <span class="wl-foot"><span>Prix au moment de l’ajout</span><b>${money(w.total)}</b></span>
          </button>
          <button class="fl-fav is-on wl-del" type="button" data-del="${esc(w.k)}" aria-label="Retirer de la liste">${ic('heart')}</button>
        </div>`).join('')
        : `<div class="card empty">${ic('heart')}<h3>Votre liste est vide</h3><p>Touchez le cœur d’un vol pour le retrouver ici et suivre son prix.</p><button class="lg-btn lg-btn--blue" type="button" data-search>${ic('search')}<span>Chercher un vol</span></button></div>`;
    };
    draw();
    el.addEventListener('click', (e) => {
      const del = e.target.closest('[data-del]');
      if (del) {
        const k = del.dataset.del;
        const favs = loadFavs(); favs.delete(k); save('dzfly-app-favs', [...favs]);
        const w = loadWish(); delete w[k]; save('dzfly-app-wish', w);
        const card = del.closest('.wl');
        if (card?.animate && !reduceMotion.matches) card.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-24px)' }], { duration: 220, easing: 'ease-out' }).onfinish = draw;
        else draw();
        return;
      }
      const open = e.target.closest('[data-open]');
      if (open) { const w = loadWish()[open.dataset.open]; if (w) push('results', { search: { ...w.search } }); return; }
      if (e.target.closest('[data-search]')) tab('explore');
    });
    return el;
  }
};
function logoutSheet() {
  openSheet(`<div class="sh-body lo">
      <span class="lo-ic">${ic('logout')}</span>
      <h3 id="dz-sheet-title">Se déconnecter ?</h3>
      <p>Vos réservations et votre liste de souhaits restent enregistrées sur ce téléphone.</p>
      <button class="lg-btn lo-yes" type="button" data-yes><span>Se déconnecter</span></button>
      <button class="lo-no" type="button" data-close>Annuler</button>
    </div>`, (w) => {
    w.addEventListener('click', (e) => {
      if (!e.target.closest('[data-yes]')) return;
      try { localStorage.removeItem('dzfly-account'); } catch (err) {}
      closeSheet();
      location.href = 'connexion.html';
    });
  });
}

/* ---------- Hôtels ---------- */
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
SCREENS.hotels = {
  render({ stay }) {
    const st = stay;
    const C = api.airport(st.city);
    const nights = Math.max(1, Math.round((new Date(st.checkOut) - new Date(st.checkIn)) / 864e5));
    let all = [];
    let sort = 'best';
    const el = node(`<section aria-label="Hébergements disponibles">${appBar('Hébergements')}<div class="scr-body">
      <p class="dz-route"><b>${esc(C.city)}</b><span>· ${dShort(st.checkIn)} → ${dShort(st.checkOut)} · ${plural(nights, 'nuit', 'nuits')} · ${plural(st.adults, 'voyageur', 'voyageurs')}</span></p>
      <div class="chips">${[['best', 'Recommandés'], ['price', 'Prix'], ['score', 'Note'], ['stars', 'Étoiles']].map(([k, l]) => `<button class="chip ${k === sort ? 'is-on' : ''}" type="button" data-sort="${k}">${l}</button>`).join('')}</div>
      <div class="list"><div class="skel" style="height:280px"></div><div class="skel" style="height:280px"></div></div></div></section>`);
    const draw = () => {
      const by = { best: (a, b) => b.hotel.reviewScore * 1000 / +a.offers[0].price.total - a.hotel.reviewScore * 1000 / +b.offers[0].price.total, price: (a, b) => a.offers[0].price.total - b.offers[0].price.total, score: (a, b) => b.hotel.reviewScore - a.hotel.reviewScore, stars: (a, b) => b.hotel.rating - a.hotel.rating };
      const list = [...all].sort(by[sort]);
      $('.list', el).innerHTML = list.map((h, i) => {
        const o = h.offers[0];
        const free = o.policies.cancellations.length;
        const tag = free ? 'Annulation gratuite' : o.boardType === 'BREAKFAST' ? 'Petit-déjeuner inclus' : 'Chambre seule';
        return `<button class="ht card" type="button" data-h="${h.hotel.hotelId}" style="animation-delay:${i * 40}ms">
        <span class="ht-img" style="background-image:url('${h.hotel.photo}')" role="img" aria-label="Photo de ${esc(h.hotel.displayName)}">
          <span class="glass-pill ht-dist">${ic('pin')}${h.hotel.distanceKm} km du centre</span>
          <span class="ht-score"><b>${h.hotel.reviewScore}</b><small>${nf.format(h.hotel.reviews)} avis</small></span>
        </span>
        <span class="ht-body">
          <span class="ht-name">${esc(h.hotel.displayName)}</span>
          <span class="ht-meta"><span class="stars">${stars(+h.hotel.rating)}</span><span class="ht-amen">${h.hotel.amenities.slice(0, 2).map((x) => esc(x.label)).join(' · ')}</span></span>
          <span class="ht-foot">
            <span class="pill ${free ? 'pill--ok' : ''}">${tag}</span>
            <span class="ht-price"><b>${money(+o.price.variations.average.base)}</b><small>par nuit · ${money(+o.price.total)} au total</small></span>
          </span>
        </span></button>`;
      }).join('');
    };
    el.addEventListener('click', (e) => {
      const s = e.target.closest('[data-sort]');
      if (s) { sort = s.dataset.sort; $$('[data-sort]', el).forEach((b) => b.classList.toggle('is-on', b === s)); draw(); return; }
      const h = e.target.closest('[data-h]');
      if (h) push('hotel', { stay: st, item: all.find((x) => x.hotel.hotelId === h.dataset.h), nights });
    });
    api.searchHotelOffers({ cityCode: st.city, checkInDate: st.checkIn, checkOutDate: st.checkOut, adults: st.adults, roomQuantity: st.rooms }).then((res) => { all = res.data; draw(); });
    return el;
  }
};
SCREENS.hotel = {
  render({ stay, item, nights }) {
    const h = item.hotel;
    let offer = item.offers[0];
    const el = node(`<section aria-label="${esc(h.displayName)}">
      <div class="hotel-hero" style="background-image:url('${h.photo}')">${appBar('', '', 'ab--clear ab--glass')}</div>
      <div class="hotel-card glass-card glass-card--strong"><span class="stars">${stars(+h.rating)}</span><h2>${esc(h.displayName)}</h2><p>${ic('pin', 'ic--s')} ${esc(h.cityName)}, ${esc(h.countryName)} · ${h.distanceKm} km du centre · <b>${h.reviewScore}/10</b> (${nf.format(h.reviews)} avis)</p></div>
      <div class="scr-body">
        <div class="card block"><h3>${ic('check')}Équipements</h3><div class="amen">${h.amenities.map((a) => `<span>${ic(AMEN_ICON[a.code] || 'check')}${esc(a.label)}</span>`).join('')}</div></div>
        <div class="card block"><h3>${ic('bed')}Choisissez votre chambre<span class="pill">${plural(nights, 'nuit', 'nuits')}</span></h3><div class="fares"></div></div>
      </div>
      <div class="cta-bar"><div class="cta-bar-in"><div class="cta-sum"><span>Total séjour</span><b data-total></b></div><button class="lg-btn lg-btn--blue" type="button" data-next><span>Réserver</span>${ic('right')}</button></div></div></section>`);
    const draw = () => {
      $('.fares', el).innerHTML = item.offers.map((o) => `<button class="fare ${o === offer ? 'is-on' : ''}" type="button" data-o="${o.id}"><span class="radio"></span><span><b>${esc(o.room.description.text)}</b><ul>
        <li>${o.room.typeEstimated.beds > 1 ? `${o.room.typeEstimated.beds} lits` : 'Grand lit'} · ${o.boardType === 'BREAKFAST' ? 'petit-déjeuner inclus' : 'chambre seule'}</li>
        <li>${o.policies.cancellations.length ? `Annulation gratuite jusqu’au ${dShort(o.policies.cancellations[0].deadline)}` : 'Non remboursable'}</li>
        <li>${money(+o.price.variations.average.base)} par nuit</li></ul></span><span class="fare-price">${money(+o.price.total)}</span></button>`).join('');
      $('[data-total]', el).textContent = money(+offer.price.total);
    };
    draw();
    el.addEventListener('click', (e) => {
      const o = e.target.closest('[data-o]');
      if (o) { offer = item.offers.find((x) => x.id === o.dataset.o); draw(); return; }
      if (e.target.closest('[data-next]')) { H = { stay, item, offer, nights, guest: null, contact: null }; push('hguests'); }
    });
    return el;
  },
};
SCREENS.hguests = {
  render() {
    const saved = load('dzfly-app-traveler', null);
    H.guest = H.guest || { title: 'M', first: saved?.first || '', last: saved?.last || '', request: '' };
    H.contact = H.contact || { email: saved?.email || '', phone: saved?.phone || '+213 ' };
    const el = node(`<section aria-label="Voyageur principal">${appBar('Voyageur principal')}<div class="scr-body">
      <div class="card form-card"><h3>${esc(H.item.hotel.displayName)}</h3><p>${dWeek(H.offer.checkInDate)} → ${dWeek(H.offer.checkOutDate)} · ${esc(H.offer.room.description.text)}</p>
        <div class="seg-ctl" role="group" aria-label="Civilité"><button type="button" data-title="M" class="${H.guest.title === 'M' ? 'is-on' : ''}">M.</button><button type="button" data-title="MME" class="${H.guest.title === 'MME' ? 'is-on' : ''}">Mme</button></div>
        <div class="fld-row">${field('Prénom', 'data-g="first" autocomplete="given-name"', H.guest.first)}${field('Nom', 'data-g="last" autocomplete="family-name"', H.guest.last)}</div>
        ${field('E-mail', 'data-c="email" inputmode="email" autocomplete="email"', H.contact.email, 'email')}
        ${field('Téléphone', 'data-c="phone" inputmode="tel" autocomplete="tel"', H.contact.phone, 'tel')}
        <label class="fld"><span>Demande particulière (facultatif)</span><textarea data-g="request" placeholder="Arrivée tardive, lit bébé…">${esc(H.guest.request)}</textarea></label>
      </div></div>
      <div class="cta-bar"><div class="cta-bar-in"><button class="lg-btn lg-btn--blue" type="button" data-next><span>Continuer vers le paiement</span></button></div></div></section>`);
    el.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.g) H.guest[t.dataset.g] = t.value.trim();
      if (t.dataset.c) H.contact[t.dataset.c] = t.value.trim();
      t.closest('.fld')?.classList.remove('is-bad');
    });
    el.addEventListener('click', (e) => {
      const tb = e.target.closest('[data-title]');
      if (tb) { H.guest.title = tb.dataset.title; $$('[data-title]', el).forEach((b) => b.classList.toggle('is-on', b === tb)); return; }
      if (!e.target.closest('[data-next]')) return;
      const bad = [];
      if (!/^[\p{L}' -]{2,}$/u.test(H.guest.first)) bad.push($('[data-g="first"]', el));
      if (!/^[\p{L}' -]{2,}$/u.test(H.guest.last)) bad.push($('[data-g="last"]', el));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(H.contact.email)) bad.push($('[data-c="email"]', el));
      if ((H.contact.phone.match(/\d/g) || []).length < 9) bad.push($('[data-c="phone"]', el));
      bad.forEach((i) => i.closest('.fld').classList.add('is-bad'));
      if (bad.length) { toast('Vérifiez les champs en rouge.'); return; }
      save('dzfly-app-traveler', { ...(load('dzfly-app-traveler', {}) || {}), first: H.guest.first, last: H.guest.last, email: H.contact.email, phone: H.contact.phone });
      push('payment', { kind: 'hotel' });
    });
    return el;
  }
};

/* ---------- Premier lancement : l'écran de bienvenue est dans le HTML, donc visible dès la première image ---------- */
const onb = $('#dz-onb');
const firstRun = document.documentElement.classList.contains('dz-first');
function wireOnboarding() {
  if (!firstRun || !onb) { onb?.remove(); return; }
  window.DZTabbar?.hide(true);
  $('#dz-onb-go').addEventListener('click', () => {
    save('dzfly-app-onboarded', true);
    onb.classList.add('is-gone');
    setTimeout(() => { onb.remove(); document.documentElement.classList.remove('dz-first'); chrome(); }, 560);
  });
}
function fillOnboardingCard() {
  const card = $('#dz-onb-card');
  if (!card) return;
  const res = api.flightOffersSync({ originLocationCode: 'ALG', destinationLocationCode: 'IST', departureDate: api.addDays(today, 14), adults: 1 });
  const v = res.data.map(api.viewOffer).find((x) => x.stops === 0);
  if (v) card.innerHTML = `<div><b>${hm(v.dep)}</b><small>${placeH(v.from)} · ${dShort(v.dep)}</small></div><div class="tc-mid">${ic('takeoff')}${dur(v.minutes)}</div><div class="tc-r"><b>${hm(v.arr)}</b><small>${placeH(v.to)} · ${dShort(v.arr)}</small></div>`;
}
wireOnboarding();

/* Sélecteur Vols / Hébergement en haut de l'accueil, avec la pastille qui glisse du site */
home.addEventListener('click', (e) => {
  const b = e.target.closest('[data-svc]');
  if (!b || b.dataset.svc === S.mode) return;
  setMode(b.dataset.svc);
});

/* ---------- Démarrage ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.DZFlyNative && location.hostname !== 'appassets.androidplatform.net') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
/* Enlève l'écran de démarrage. Au premier lancement l'accueil est sous l'écran de bienvenue : pas de fondu. */
function showHome() {
  const root = document.documentElement;
  if (!root.classList.contains('dz-boot')) return;
  root.classList.remove('dz-boot');
  if (firstRun) return;
  root.classList.add('dz-shown');
  setTimeout(() => root.classList.remove('dz-shown'), 400);
}
async function init() {
  $$('[data-icon-slot]').forEach((s) => { s.innerHTML = ic(s.dataset.iconSlot); });
  $$('#dz-home [data-icon]').forEach((s) => { if (!s.firstElementChild) s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>'; });
  $('[data-notif]')?.addEventListener('click', () => toast('Aucune notification pour le moment.'));
  await api.loadAirports();
  if (firstRun) fillOnboardingCard();
  renderSearch();
  await renderOffers();
  history.replaceState({ dz: 0 }, '');
  if (!firstRun) chrome();
  updateBadge();
  // les deux premières offres sont visibles dès l'ouverture : on attend leurs photos, sans dépasser 0,9 s.
  // Les logos des compagnies (384 Ko en tout) sont décodés en même temps, pour être prêts sur tous les écrans.
  const imgs = $$('#offer-row img').slice(0, 2).map((i) => i.decode().catch(() => {}));
  await Promise.race([Promise.all([...imgs, preloadLogos()]), new Promise((r) => setTimeout(r, 900))]);
}
init().catch((err) => console.error(err)).finally(() => requestAnimationFrame(showHome));
