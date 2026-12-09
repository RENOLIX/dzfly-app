/* DZ FLY : données de l'application.
 *
 * En mode 'demo' (le mode actuel), tout est généré sur le téléphone, sans réseau, au format de
 * l'API Amadeus Self-Service (Flight Offers Search, SeatMap Display, Flight Create Orders, Hotel Search…).
 * Les écrans ne lisent que ces réponses. Pour passer au vrai service, on remplace les fonctions
 * marquées AMADEUS par des appels à votre serveur ; c'est lui qui garde les clés Amadeus, qui ne
 * doivent jamais se trouver dans l'application. Voir AMADEUS.md.
 *
 * Les horaires, prix, places et réservations produits ici sont fictifs.
 */
export const CONFIG = { mode: 'demo', backend: '', currency: 'DZD' };

/* ---------- Outils ---------- */
const pad = (n) => String(n).padStart(2, '0');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}
/** Générateur pseudo-aléatoire reproductible : même recherche = mêmes résultats. */
export function rng(seed) {
  let a = hashSeed(seed)();
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (min, max) => min + Math.floor(next() * (max - min + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  return next;
}
const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const isoDuration = (min) => `PT${Math.floor(min / 60)}H${pad(min % 60)}M`;
export const durationMinutes = (iso) => {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(iso || '');
  return m ? (+(m[1] || 0)) * 60 + (+(m[2] || 0)) : 0;
};
export const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export function addDays(iso, days) {
  const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const daysBetween = (a, b) => Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
function localDateTime(dateISO, minutesFromMidnight) {
  const d = new Date(`${dateISO}T00:00:00Z`);
  d.setUTCMinutes(d.getUTCMinutes() + minutesFromMidnight);
  return d.toISOString().slice(0, 19);
}

/* ---------- Aéroports du monde (OurAirports, domaine public) ---------- */
let AIRPORTS = null;
let INDEX = new Map();
let loading = null;
const regionName = (() => {
  try { const dn = new Intl.DisplayNames(['fr'], { type: 'region' }); return (cc) => { try { return dn.of(cc) || cc; } catch (e) { return cc; } }; }
  catch (e) { return (cc) => cc; }
})();
export function loadAirports() {
  if (AIRPORTS) return Promise.resolve(AIRPORTS);
  if (!loading) {
    loading = fetch(new URL('./data/airports.json', import.meta.url))
      .then((r) => r.json())
      .then((rows) => {
        AIRPORTS = rows.map(([code, city, name, cc, lat, lon, size]) => ({
          code, city, name, cc, country: regionName(cc), lat, lon, size,
          key: norm(`${code} ${city} ${name} ${regionName(cc)}`)
        }));
        INDEX = new Map(AIRPORTS.map((a) => [a.code, a]));
        return AIRPORTS;
      });
  }
  return loading;
}
export const airport = (code) => INDEX.get(code) || null;

/** Aéroports de la même ville (même nom de ville et même pays, à moins de 90 km), grands et moyens seulement. */
const CITY_GROUPS = new Map();
export function cityAirports(code) {
  if (CITY_GROUPS.has(code)) return CITY_GROUPS.get(code);
  const A = airport(code);
  let group = A ? [A] : [];
  if (A) {
    const city = norm(A.city);
    const others = AIRPORTS.filter((b) => b.code !== A.code && b.cc === A.cc && b.size !== 'S' && norm(b.city) === city && km(A, b) < 90);
    group = [A, ...others].sort((x, y) => ({ L: 0, M: 1, S: 2 }[x.size] - { L: 0, M: 1, S: 2 }[y.size]) || x.code.localeCompare(y.code));
  }
  CITY_GROUPS.set(code, group);
  return group;
}

/** AMADEUS : GET /v1/reference-data/locations?subType=AIRPORT,CITY&keyword=… */
export async function searchLocations(keyword, limit = 40) {
  await loadAirports();
  const k = norm(keyword).trim();
  if (!k) return { data: [] };
  const rank = { L: 0, M: 1, S: 2 };
  const scored = [];
  for (const a of AIRPORTS) {
    let s = -1;
    if (a.code.toLowerCase() === k) s = 0;
    else if (norm(a.city).startsWith(k)) s = 1;
    else if (norm(a.name).startsWith(k)) s = 2;
    else if (a.key.includes(k)) s = 3;
    if (s >= 0) scored.push([s * 3 + rank[a.size], a]);
  }
  scored.sort((x, y) => x[0] - y[0] || x[1].city.localeCompare(y[1].city));
  return { data: scored.slice(0, limit).map(([, a]) => locationOf(a)) };
}
const locationOf = (a) => ({
  type: 'location', subType: 'AIRPORT', iataCode: a.code, name: a.name.toUpperCase(),
  detailedName: `${a.city.toUpperCase()}/${a.cc}: ${a.name.toUpperCase()}`,
  address: { cityName: a.city, countryCode: a.cc, countryName: a.country },
  geoCode: { latitude: a.lat, longitude: a.lon }
});

function km(a, b) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r; const dLon = (b.lon - a.lon) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}

/* Décalage horaire approximatif (heure d'hiver) pour afficher des heures locales crédibles. */
const UTC = {
  DZ: 1, FR: 1, ES: 1, IT: 1, DE: 1, BE: 1, NL: 1, CH: 1, AT: 1, PL: 1, CZ: 1, HU: 1, SE: 1, NO: 1, DK: 1, TN: 1, MA: 1,
  HR: 1, RS: 1, SI: 1, SK: 1, MT: 1, LU: 1, AL: 1, BA: 1, ME: 1, MK: 1, NG: 1, CM: 1, CD: 1, AO: 1, NE: 1, TD: 1,
  GB: 0, IE: 0, PT: 0, IS: 0, SN: 0, CI: 0, GH: 0, ML: 0, MR: 0, GN: 0, BF: 0, TG: 0, GM: 0, SL: 0, LR: 0,
  TR: 3, GR: 2, CY: 2, RO: 2, BG: 2, UA: 2, FI: 2, EE: 2, LV: 2, LT: 2, EG: 2, LY: 2, IL: 2, LB: 2, JO: 3, SY: 3, ZA: 2,
  ZW: 2, ZM: 2, MZ: 2, RW: 2, BI: 2, SD: 2, SA: 3, QA: 3, KW: 3, BH: 3, IQ: 3, YE: 3, ET: 3, KE: 3, TZ: 3, UG: 3,
  SO: 3, DJ: 3, ER: 3, MG: 3, BY: 3, AE: 4, OM: 4, AZ: 4, GE: 4, AM: 4, MU: 4, SC: 4, RE: 4, IR: 3.5, AF: 4.5,
  PK: 5, UZ: 5, TM: 5, TJ: 5, MV: 5, IN: 5.5, LK: 5.5, NP: 5.75, BD: 6, KG: 6, BT: 6, MM: 6.5, TH: 7, VN: 7, KH: 7,
  LA: 7, MY: 8, SG: 8, CN: 8, HK: 8, MO: 8, TW: 8, PH: 8, BN: 8, JP: 9, KR: 9, KP: 9, NZ: 13, FJ: 12
};
const utcOffset = (a) => (a.cc in UTC ? UTC[a.cc] : Math.round(a.lon / 15));

/* ---------- Compagnies (nom + code IATA, pas de logo officiel) ---------- */
const CARRIERS = [
  ['AH', 'Air Algérie', 'DZ', 'ALG', '#c8102e', 'full'], ['TK', 'Turkish Airlines', 'TR', 'IST', '#c8102e', 'full'],
  ['AF', 'Air France', 'FR', 'CDG', '#0b2a6e', 'full'], ['EK', 'Emirates', 'AE', 'DXB', '#d71921', 'full'],
  ['QR', 'Qatar Airways', 'QA', 'DOH', '#5c0632', 'full'], ['EY', 'Etihad Airways', 'AE', 'AUH', '#a37b45', 'full'],
  ['LH', 'Lufthansa', 'DE', 'FRA', '#05164d', 'full'], ['BA', 'British Airways', 'GB', 'LHR', '#075aaa', 'full'],
  ['KL', 'KLM', 'NL', 'AMS', '#00a1de', 'full'], ['IB', 'Iberia', 'ES', 'MAD', '#d7192d', 'full'],
  ['AZ', 'ITA Airways', 'IT', 'FCO', '#0a2a6c', 'full'], ['LX', 'Swiss', 'CH', 'ZRH', '#e30613', 'full'],
  ['TP', 'TAP Air Portugal', 'PT', 'LIS', '#2e9e3f', 'full'], ['SN', 'Brussels Airlines', 'BE', 'BRU', '#003a70', 'full'],
  ['OS', 'Austrian Airlines', 'AT', 'VIE', '#ef1c24', 'full'], ['TU', 'Tunisair', 'TN', 'TUN', '#e30613', 'full'],
  ['AT', 'Royal Air Maroc', 'MA', 'CMN', '#b8202e', 'full'], ['MS', 'EgyptAir', 'EG', 'CAI', '#0a3a73', 'full'],
  ['SV', 'Saudia', 'SA', 'JED', '#006c35', 'full'], ['ET', 'Ethiopian Airlines', 'ET', 'ADD', '#078930', 'full'],
  ['KQ', 'Kenya Airways', 'KE', 'NBO', '#b8282e', 'full'], ['SA', 'South African Airways', 'ZA', 'JNB', '#0d2b5a', 'full'],
  ['RJ', 'Royal Jordanian', 'JO', 'AMM', '#8a1538', 'full'], ['ME', 'Middle East Airlines', 'LB', 'BEY', '#00843d', 'full'],
  ['GF', 'Gulf Air', 'BH', 'BAH', '#8c734b', 'full'], ['WY', 'Oman Air', 'OM', 'MCT', '#7d6a45', 'full'],
  ['KU', 'Kuwait Airways', 'KW', 'KWI', '#0d47a1', 'full'], ['PK', 'PIA', 'PK', 'KHI', '#00573f', 'full'],
  ['AI', 'Air India', 'IN', 'DEL', '#da0e2b', 'full'], ['6E', 'IndiGo', 'IN', 'DEL', '#001b94', 'low'],
  ['SQ', 'Singapore Airlines', 'SG', 'SIN', '#1d3c6e', 'full'], ['CX', 'Cathay Pacific', 'HK', 'HKG', '#006564', 'full'],
  ['MH', 'Malaysia Airlines', 'MY', 'KUL', '#0b3c7b', 'full'], ['AK', 'AirAsia', 'MY', 'KUL', '#e3000f', 'low'],
  ['TG', 'Thai Airways', 'TH', 'BKK', '#4b2885', 'full'], ['GA', 'Garuda Indonesia', 'ID', 'CGK', '#009cb4', 'full'],
  ['VN', 'Vietnam Airlines', 'VN', 'SGN', '#00718a', 'full'], ['PR', 'Philippine Airlines', 'PH', 'MNL', '#002f87', 'full'],
  ['BG', 'Biman Bangladesh', 'BD', 'DAC', '#006a4e', 'full'], ['UL', 'SriLankan Airlines', 'LK', 'CMB', '#0f2a6b', 'full'],
  ['CA', 'Air China', 'CN', 'PEK', '#c8102e', 'full'], ['MU', 'China Eastern', 'CN', 'PVG', '#1b3f8f', 'full'],
  ['CZ', 'China Southern', 'CN', 'CAN', '#0f5faa', 'full'], ['NH', 'ANA', 'JP', 'HND', '#13448f', 'full'],
  ['JL', 'Japan Airlines', 'JP', 'HND', '#cc0000', 'full'], ['KE', 'Korean Air', 'KR', 'ICN', '#0064de', 'full'],
  ['QF', 'Qantas', 'AU', 'SYD', '#e40000', 'full'], ['NZ', 'Air New Zealand', 'NZ', 'AKL', '#1d1d1b', 'full'],
  ['DL', 'Delta', 'US', 'ATL', '#003366', 'full'], ['UA', 'United', 'US', 'ORD', '#005daa', 'full'],
  ['AA', 'American Airlines', 'US', 'DFW', '#0078d2', 'full'], ['AC', 'Air Canada', 'CA', 'YYZ', '#d22630', 'full'],
  ['AM', 'Aeroméxico', 'MX', 'MEX', '#0b2343', 'full'], ['LA', 'LATAM', 'CL', 'SCL', '#1b0088', 'full'],
  ['AV', 'Avianca', 'CO', 'BOG', '#da291c', 'full'], ['CM', 'Copa Airlines', 'PA', 'PTY', '#0a3d8f', 'full'],
  ['G3', 'GOL', 'BR', 'GRU', '#ff7020', 'low'], ['FR', 'Ryanair', 'IE', 'DUB', '#073590', 'low'],
  ['U2', 'easyJet', 'GB', 'LGW', '#ff6600', 'low'], ['W6', 'Wizz Air', 'HU', 'BUD', '#c6007e', 'low'],
  ['VY', 'Vueling', 'ES', 'BCN', '#d9a400', 'low'], ['TO', 'Transavia', 'FR', 'ORY', '#00b85c', 'low'],
  ['PC', 'Pegasus', 'TR', 'SAW', '#e6a100', 'low'], ['FZ', 'flydubai', 'AE', 'DXB', '#003e7e', 'low'],
  ['G9', 'Air Arabia', 'AE', 'SHJ', '#e31e24', 'low'], ['SU', 'Aeroflot', 'RU', 'SVO', '#003d7c', 'full'],
  ['LO', 'LOT Polish Airlines', 'PL', 'WAW', '#11397e', 'full'], ['SK', 'SAS', 'SE', 'ARN', '#000099', 'full'],
  ['AY', 'Finnair', 'FI', 'HEL', '#0b1560', 'full'], ['A3', 'Aegean Airlines', 'GR', 'ATH', '#003a70', 'full'],
  ['WB', 'RwandAir', 'RW', 'KGL', '#00a1de', 'full'], ['HF', 'Air Côte d’Ivoire', 'CI', 'ABJ', '#f77f00', 'full'],
  ['KP', 'ASKY Airlines', 'TG', 'LFW', '#0a4d8c', 'full'], ['DT', 'TAAG Angola', 'AO', 'LAD', '#c8102e', 'full']
].map(([code, name, cc, hub, color, type]) => ({ code, name, cc, hub, color, type }));
const CARRIER = new Map(CARRIERS.map((c) => [c.code, c]));
export const carrierInfo = (code) => CARRIER.get(code) || { code, name: code, color: '#2b4a7a', type: 'full' };

/* Franchise bagages habituelle de chaque compagnie en classe économique, tarif standard. Valeurs indicatives :
   la vraie API Amadeus renvoie la franchise exacte du billet. Les compagnies absentes prennent la règle de leur type. cabin : kg en cabine,
   check : kg par bagage en soute, miles : programme de fidélité. */
const BAG_RULES = {
  AH: { cabin: 10, check: 23, miles: 'Air Algérie Plus' }, AF: { cabin: 12, check: 23, miles: 'Flying Blue' }, KL: { cabin: 12, check: 23, miles: 'Flying Blue' },
  TK: { cabin: 8, check: 23, miles: 'Miles&Smiles' }, EK: { cabin: 7, check: 25, miles: 'Emirates Skywards' }, QR: { cabin: 7, check: 25, miles: 'Privilege Club' },
  EY: { cabin: 7, check: 23, miles: 'Etihad Guest' }, LH: { cabin: 8, check: 23, miles: 'Miles & More' }, LX: { cabin: 8, check: 23, miles: 'Miles & More' },
  OS: { cabin: 8, check: 23, miles: 'Miles & More' }, SN: { cabin: 8, check: 23, miles: 'Miles & More' }, BA: { cabin: 23, check: 23, miles: 'British Airways Club' },
  IB: { cabin: 10, check: 23, miles: 'Iberia Plus' }, AT: { cabin: 10, check: 23, miles: 'Safar Flyer' }, TU: { cabin: 8, check: 23, miles: 'Fidelys' },
  MS: { cabin: 8, check: 23, miles: 'EgyptAir Plus' }, SV: { cabin: 7, check: 23, miles: 'Alfursan' }, RJ: { cabin: 7, check: 23, miles: 'Royal Club' },
  AZ: { cabin: 8, check: 23, miles: 'Volare' }, TP: { cabin: 8, check: 23, miles: 'Miles&Go' }, ET: { cabin: 7, check: 23, miles: 'ShebaMiles' }
};
export function bagRules(carrier, cabin) {
  const r = BAG_RULES[carrier.code] || (carrier.type === 'low' ? { cabin: 10, check: 20, miles: '' } : { cabin: 8, check: 23, miles: 'Cumul de miles' });
  const premium = cabin === 'BUSINESS' || cabin === 'FIRST';
  return {
    low: carrier.type === 'low',
    cabinKg: premium ? Math.max(r.cabin, 12) : r.cabin, cabinPieces: premium ? 2 : 1,
    checkKg: premium ? 32 : r.check, miles: r.miles
  };
}
const NUMERIC = { AH: '124', TK: '235', AF: '057', EK: '176', QR: '157', SV: '065', MS: '077', TU: '199', AT: '147' };

const AIRCRAFT = {
  '320': 'AIRBUS A320', '32N': 'AIRBUS A320NEO', '321': 'AIRBUS A321', '738': 'BOEING 737-800', '7M8': 'BOEING 737 MAX 8',
  'E90': 'EMBRAER 190', 'AT7': 'ATR 72', '333': 'AIRBUS A330-300', '359': 'AIRBUS A350-900', '789': 'BOEING 787-9',
  '77W': 'BOEING 777-300ER', '388': 'AIRBUS A380'
};
const wideBody = (code) => ['333', '359', '789', '77W', '388'].includes(code);

/* ---------- Recherche de vols (AMADEUS : GET /v2/shopping/flight-offers) ---------- */
function legPlan(O, D, carrier, r) {
  const dist = km(O, D);
  const minutes = Math.round((dist / 790) * 60 + 32 + r() * 18);
  let aircraft;
  if (dist < 450) aircraft = r() < 0.6 ? 'AT7' : 'E90';
  else if (dist < 4300) aircraft = carrier.type === 'low' ? r.pick(['320', '32N', '738', '7M8']) : r.pick(['320', '321', '32N', '738', '7M8']);
  else aircraft = r.pick(['333', '359', '789', '77W', dist > 9000 ? '388' : '789']);
  return { dist, minutes, aircraft };
}
function connectingCarriers(O, D, dist) {
  const out = [];
  for (const c of CARRIERS) {
    const H = airport(c.hub);
    // pas de correspondance dans la même ville (ex. Istanbul via Sabiha, Paris via Orly)
    if (!H || km(H, O) < 120 || km(H, D) < 120) continue;
    const detour = (km(O, H) + km(H, D)) / Math.max(dist, 1);
    if (detour < (dist < 1500 ? 1.9 : 1.45)) out.push({ c, H, detour });
  }
  out.sort((a, b) => a.detour - b.detour);
  return out;
}
const CABIN_MULT = { ECONOMY: 1, PREMIUM_ECONOMY: 1.65, BUSINESS: 3.3, FIRST: 5.2 };
function basePrice(dist, carrier, r, daysAhead) {
  const perKm = dist < 1200 ? 9.5 : dist < 4000 ? 7.2 : 5.4;
  let p = 7800 + dist * perKm;
  p *= carrier.type === 'low' ? 0.68 : 1 + r() * 0.22;
  if (daysAhead < 10) p *= 1.28; else if (daysAhead < 25) p *= 1.12;
  return p * (0.9 + r() * 0.24);
}

function buildItinerary(O, D, dateISO, offerR, carrier, via, depMinute) {
  const legs = via ? [[O, via], [via, D]] : [[O, D]];
  const segments = [];
  let clockUTC = depMinute - utcOffset(O) * 60; // minutes depuis 00:00 UTC ce jour-là
  let total = 0;
  legs.forEach(([A, B], i) => {
    const plan = legPlan(A, B, carrier, offerR);
    const depLocal = clockUTC + utcOffset(A) * 60;
    const arrUTC = clockUTC + plan.minutes;
    const arrLocal = arrUTC + utcOffset(B) * 60;
    segments.push({
      departure: { iataCode: A.code, terminal: String(offerR.int(1, 3)), at: localDateTime(dateISO, Math.round(depLocal)) },
      arrival: { iataCode: B.code, terminal: String(offerR.int(1, 3)), at: localDateTime(dateISO, Math.round(arrLocal)) },
      carrierCode: carrier.code,
      number: String(offerR.int(100, 2999)),
      aircraft: { code: plan.aircraft },
      operating: { carrierCode: carrier.code },
      duration: isoDuration(plan.minutes),
      id: '',
      numberOfStops: 0,
      blacklistedInEU: false
    });
    total += plan.minutes;
    clockUTC = arrUTC;
    if (i < legs.length - 1) {
      const lay = offerR.int(11, 52) * 5; // 55 à 260 min
      clockUTC += lay;
      total += lay;
    }
  });
  return { duration: isoDuration(total), segments };
}

/**
 * Recherche de vols. Paramètres = ceux d'Amadeus :
 * originLocationCode, destinationLocationCode, departureDate, returnDate?, adults, children, infants,
 * travelClass (ECONOMY|PREMIUM_ECONOMY|BUSINESS|FIRST), nonStop, max (10 par défaut).
 */
export async function searchFlightOffers(p, { delay = 650 } = {}) {
  await loadAirports();
  if (delay) await wait(delay);
  const res = flightOffersSync(p);
  return { meta: { count: res.data.length }, ...res };
}
export function flightOffersSync(p) {
  const O = airport(p.originLocationCode);
  const D = airport(p.destinationLocationCode);
  if (!O || !D || O.code === D.code) return { data: [], dictionaries: {} };
  const max = p.max || 10;
  const cabin = p.travelClass || 'ECONOMY';
  const adults = +p.adults || 1; const children = +p.children || 0; const infants = +p.infants || 0;
  const r = rng(`${O.code}-${D.code}-${p.departureDate}-${p.returnDate || ''}`);
  const dist = km(O, D);
  const daysAhead = daysBetween(todayISO(), p.departureDate);
  // Compagnies directes : celles des deux pays (petits aéroports : courts trajets seulement)
  let direct = CARRIERS.filter((c) => c.cc === O.cc || c.cc === D.cc);
  if (dist > 13500) direct = [];
  if ((O.size === 'S' || D.size === 'S') && dist > 1800) direct = [];
  if (dist > 4300) direct = direct.filter((c) => c.type === 'full');
  // très long-courrier : vol direct seulement entre grands aéroports, et pas sur toutes les lignes
  if (dist > 7000 && !(O.size === 'L' && D.size === 'L' && rng(`direct-${[O.code, D.code].sort().join('')}`)() < 0.55)) direct = [];
  const conns = connectingCarriers(O, D, dist).slice(0, 8);
  const plans = [];
  const nDirect = direct.length ? Math.min(max, dist < 2500 ? 5 : 4) : 0;
  for (let i = 0; i < nDirect; i++) plans.push({ carrier: direct[i % direct.length], via: null });
  for (let i = 0; plans.length < max; i++) {
    if (conns.length) { const k = conns[i % conns.length]; plans.push({ carrier: k.c, via: k.H }); }
    else if (direct.length) plans.push({ carrier: direct[i % direct.length], via: null });
    else { // aucun réseau connu : correspondance par Istanbul, Dubaï ou Paris
      const H = airport(['IST', 'DXB', 'CDG'][i % 3]);
      plans.push({ carrier: CARRIER.get({ IST: 'TK', DXB: 'EK', CDG: 'AF' }[H.code]), via: H.code === O.code || H.code === D.code ? airport('DOH') : H });
    }
  }
  if (p.nonStop) for (let i = plans.length - 1; i >= 0; i--) if (plans[i].via) plans.splice(i, 1);

  // Villes à plusieurs aéroports (Istanbul IST/SAW, Paris CDG/ORY, Londres LHR/LGW/STN...) :
  // une compagnie part de sa base si elle est dans la ville (Pegasus depuis Sabiha), sinon parfois
  // d'un autre aéroport de la ville. Tirage à part, pour ne pas changer les horaires déjà générés.
  const groupO = cityAirports(O.code); const groupD = cityAirports(D.code);
  const pickAirport = (A, group, carrier, ar) => {
    if (group.length < 2) return A;
    const hub = group.find((g) => g.code === carrier.hub);
    if (hub) return hub;
    return ar() < 0.3 ? ar.pick(group.filter((g) => g.code !== A.code)) : A;
  };

  const data = plans.map((plan, i) => {
    const or = rng(`${O.code}-${D.code}-${p.departureDate}-${i}-${plan.carrier.code}`);
    const ar = rng(`ap-${O.code}-${D.code}-${p.departureDate}-${i}`);
    const Oi = pickAirport(O, groupO, plan.carrier, ar); const Di = pickAirport(D, groupD, plan.carrier, ar);
    const dep = or.int(66, 280) * 5; // 05:30 → 23:20
    const out = buildItinerary(Oi, Di, p.departureDate, or, plan.carrier, plan.via, dep);
    const itineraries = [out];
    if (p.returnDate) {
      const back = buildItinerary(Di, Oi, p.returnDate, or, plan.carrier, plan.via, or.int(66, 280) * 5);
      itineraries.push(back);
    }
    let fare = basePrice(dist, plan.carrier, or, daysAhead) * (plan.via ? 0.86 : 1) * (p.returnDate ? 1.78 : 1) * (CABIN_MULT[cabin] || 1);
    fare = Math.round(fare / 100) * 100;
    const taxRate = 0.16 + or() * 0.06;
    const pax = [];
    let n = 1;
    const travelerPrice = (type, k) => {
      const total = Math.round((fare * k) / 100) * 100;
      return { travelerId: String(n++), fareOption: 'STANDARD', travelerType: type, price: { currency: CONFIG.currency, total: total.toFixed(2), base: Math.round(total * (1 - taxRate)).toFixed(2) } };
    };
    for (let a = 0; a < adults; a++) pax.push(travelerPrice('ADULT', 1));
    for (let c = 0; c < children; c++) pax.push(travelerPrice('CHILD', 0.75));
    for (let c = 0; c < infants; c++) pax.push(travelerPrice('HELD_INFANT', 0.1));
    const grand = pax.reduce((s, t) => s + +t.price.total, 0);
    const bags = plan.carrier.type === 'low' ? 0 : cabin === 'ECONOMY' ? 1 : 2;
    let segId = 1;
    itineraries.forEach((it) => it.segments.forEach((s) => { s.id = String(segId++); }));
    const allSegs = itineraries.flatMap((it) => it.segments);
    pax.forEach((t) => {
      t.fareDetailsBySegment = allSegs.map((s) => ({
        segmentId: s.id, cabin, fareBasis: `${cabin[0]}${plan.carrier.code}DZ`, brandedFare: cabin === 'ECONOMY' ? 'CLASSIC' : 'BUSINESS',
        class: { ECONOMY: 'Y', PREMIUM_ECONOMY: 'W', BUSINESS: 'J', FIRST: 'F' }[cabin], includedCheckedBags: bags ? { quantity: bags, weight: bagRules(plan.carrier, cabin).checkKg, weightUnit: 'KG' } : { quantity: 0 }
      }));
    });
    return {
      type: 'flight-offer', id: String(i + 1), source: 'GDS', instantTicketingRequired: false, nonHomogeneous: false,
      oneWay: !p.returnDate, lastTicketingDate: addDays(todayISO(), 3), numberOfBookableSeats: or.int(2, 9),
      itineraries,
      price: { currency: CONFIG.currency, total: grand.toFixed(2), base: Math.round(grand * (1 - taxRate)).toFixed(2), fees: [{ amount: '0.00', type: 'SUPPLIER' }], grandTotal: grand.toFixed(2) },
      pricingOptions: { fareType: ['PUBLISHED'], includedCheckedBagsOnly: true },
      validatingAirlineCodes: [plan.carrier.code],
      travelerPricings: pax
    };
  });
  const carriers = {}; const aircraft = {}; const locations = {};
  data.forEach((o) => o.itineraries.forEach((it) => it.segments.forEach((s) => {
    carriers[s.carrierCode] = carrierInfo(s.carrierCode).name.toUpperCase();
    aircraft[s.aircraft.code] = AIRCRAFT[s.aircraft.code];
    for (const c of [s.departure.iataCode, s.arrival.iataCode]) { const a = airport(c); locations[c] = { cityCode: c, countryCode: a?.cc }; }
  })));
  return { data, dictionaries: { carriers, aircraft, locations, currencies: { DZD: 'DINAR ALGERIEN' } } };
}

/** Prix le plus bas d'un jour (bande des dates de l'écran de résultats). */
export function lowestFare(p) {
  const res = flightOffersSync({ ...p, max: 10 });
  return res.data.length ? Math.min(...res.data.map((o) => +o.price.grandTotal)) : null;
}

/** AMADEUS : POST /v1/shopping/flight-offers/pricing (confirme le prix avant réservation). */
export async function priceFlightOffer(offer) {
  await wait(350);
  return { data: { type: 'flight-offers-pricing', flightOffers: [offer] } };
}

/* ---------- Plan de cabine (AMADEUS : POST /v1/shopping/seatmaps) ---------- */
export async function getSeatmaps(offer, cabin = 'ECONOMY') {
  await wait(400);
  return { data: offer.itineraries.flatMap((it) => it.segments).map((s) => seatmapFor(offer, s, cabin)) };
}
function seatmapFor(offer, seg, cabin) {
  const wide = wideBody(seg.aircraft.code);
  const columns = wide ? ['A', 'B', 'C', null, 'D', 'E', 'F', null, 'G', 'H', 'K'] : ['A', 'B', 'C', null, 'D', 'E', 'F'];
  const rows = wide ? 38 : seg.aircraft.code === 'AT7' ? 18 : seg.aircraft.code === 'E90' ? 24 : 30;
  const businessRows = cabin === 'BUSINESS' || cabin === 'FIRST' ? (wide ? 6 : 4) : 0;
  const firstRow = businessRows ? 1 : wide ? 7 : 5;
  const lastRow = businessRows ? businessRows : rows;
  const exitRows = wide ? [20, 21] : [12, 13];
  const r = rng(`seat-${seg.carrierCode}${seg.number}-${seg.departure.at}`);
  const fill = 0.42 + r() * 0.22;
  const seats = [];
  for (let row = firstRow; row <= lastRow; row++) {
    columns.forEach((col, y) => {
      if (!col) return;
      if (businessRows && wide && ['B', 'E', 'H'].includes(col)) return; // 2-2-2 en affaires
      if (businessRows && !wide && ['B', 'E'].includes(col)) return; // 2-2
      const window = col === columns.find(Boolean) || col === columns[columns.length - 1];
      const aisle = columns[y - 1] === null || columns[y + 1] === null;
      const codes = [window ? 'W' : aisle ? 'A' : '9'];
      const exit = exitRows.includes(row);
      const front = !businessRows && row < firstRow + 3;
      if (exit) codes.push('E', 'L');
      const occupied = r() < fill;
      const price = businessRows ? 0 : exit ? 3500 : front ? 1800 : 0;
      seats.push({
        cabin: businessRows ? 'BUSINESS' : 'ECONOMY', number: `${row}${col}`, characteristicsCodes: codes,
        coordinates: { x: row, y },
        travelerPricing: offer.travelerPricings.filter((t) => t.travelerType !== 'HELD_INFANT').map((t) => ({
          travelerId: t.travelerId, seatAvailabilityStatus: occupied ? 'OCCUPIED' : 'AVAILABLE',
          price: { currency: CONFIG.currency, total: price.toFixed(2) }
        }))
      });
    });
  }
  return {
    type: 'seatmap', flightOfferId: offer.id, segmentId: seg.id, carrierCode: seg.carrierCode, number: seg.number,
    aircraft: seg.aircraft, departure: seg.departure, arrival: seg.arrival,
    decks: [{ deckType: 'MAIN', deckConfiguration: { width: columns.length, startSeatRow: firstRow, endSeatRow: lastRow, exitRowsX: exitRows }, columns, seats }]
  };
}

/* ---------- Réservation (AMADEUS : POST /v1/booking/flight-orders) ---------- */
const STORE = 'dzfly-app-bookings';
const readStore = () => { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch (e) { return []; } };
const writeStore = (list) => { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch (e) { /* stockage indisponible */ } };
export const listBookings = () => readStore().sort((a, b) => (a.sortDate || '').localeCompare(b.sortDate || ''));
export const getBooking = (id) => readStore().find((b) => b.id === id) || null;
export function deleteBooking(id) { writeStore(readStore().filter((b) => b.id !== id)); }
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function reference(r, n = 6) { let s = ''; for (let i = 0; i < n; i++) s += (i % 2 && r() < 0.5) ? String(r.int(2, 9)) : LETTERS[r.int(0, LETTERS.length - 1)]; return s; }

export async function createFlightOrder({ offer, travelers, seats, contact, payment, promo, fare }) {
  await wait(1200);
  const r = rng(`${offer.id}-${Date.now()}`);
  const pnr = reference(r);
  const carrier = offer.validatingAirlineCodes[0];
  const order = {
    type: 'flight-order', id: `eJzT${reference(r, 10)}`,
    associatedRecords: [{ reference: pnr, creationDate: new Date().toISOString(), originSystemCode: 'GDS', flightOfferId: offer.id }],
    flightOffers: [offer], travelers,
    tickets: travelers.map((t, i) => ({ travelerId: t.id, documentNumber: `${NUMERIC[carrier] || '999'}-${String(r.int(1e9, 9e9))}`, documentType: 'ETICKET', status: 'DEMO' })),
    contacts: [contact]
  };
  const booking = {
    id: order.id, kind: 'flight', status: 'CONFIRMED', pnr, createdAt: new Date().toISOString(),
    sortDate: offer.itineraries[0].segments[0].departure.at, order, seats, fare, payment, promo,
    total: fare ? fare.total : +offer.price.grandTotal
  };
  writeStore([...readStore(), booking]);
  return { data: order, booking };
}

/* ---------- Hôtels (AMADEUS : Hotel List + Hotel Search v3 + Hotel Booking) ---------- */
const HOTEL_WORDS = ['Azur', 'Horizon', 'Les Oliviers', 'Belvédère', 'Corniche', 'Atlas', 'Lumière', 'Sable d’Or', 'Cèdre', 'Jasmin', 'Les Palmiers', 'Panorama', 'Riviera', 'Les Ambassadeurs', 'Saphir', 'Méridienne'];
const HOTEL_TYPES = ['Hôtel', 'Grand Hôtel', 'Résidence', 'Suites', 'Hôtel Boutique', 'Palace', 'Riad', 'Appart’hôtel'];
/* Photos d'hôtel (piscine, terrasse), plus celle de la ville quand on en a une. Un hôtel ne montre jamais la photo d'une autre ville. */
const HOTEL_PHOTOS = ['assets/hero-stays.webp', 'assets/hero-stays-mobile.webp'];
const CITY_PHOTOS = {
  IST: ['assets/istanbul.jpg', 'assets/destination-istanbul.webp'], SAW: ['assets/istanbul.jpg', 'assets/destination-istanbul.webp'],
  CDG: ['assets/paris.jpg', 'assets/destination-paris.webp'], ORY: ['assets/paris.jpg', 'assets/destination-paris.webp'], PAR: ['assets/paris.jpg', 'assets/destination-paris.webp'],
  CAI: ['assets/destination-le-caire.webp'], JED: ['assets/destination-djeddah.webp'], DOH: ['assets/destination-doha.webp'],
  CAN: ['assets/destination-guangzhou.webp'], KUL: ['assets/destination-kuala-lumpur.webp'], BCN: ['assets/destination-barcelone.webp'],
  DXB: ['assets/dubai.jpg'], DWC: ['assets/dubai.jpg'], DPS: ['assets/bali.jpg'], ALG: ['assets/menu-alger.webp']
};
const hotelPhoto = (code, i) => { const list = [...HOTEL_PHOTOS, ...(CITY_PHOTOS[code] || [])]; return list[i % list.length]; };
const AMENITIES = [['WIFI', 'Wi-Fi gratuit'], ['POOL', 'Piscine'], ['RESTAURANT', 'Restaurant'], ['PARKING', 'Parking'], ['FITNESS_CENTER', 'Salle de sport'], ['SPA', 'Spa'], ['AIR_CONDITIONING', 'Climatisation'], ['AIRPORT_SHUTTLE', 'Navette aéroport'], ['ROOM_SERVICE', 'Service en chambre']];
const PRICEY = { CH: 2.1, GB: 1.8, FR: 1.6, US: 1.8, AE: 1.6, QA: 1.5, JP: 1.5, SG: 1.7, DE: 1.4, IT: 1.4, ES: 1.25, NL: 1.6, DZ: 0.75, TN: 0.6, MA: 0.7, EG: 0.6, TR: 0.85, SA: 1.2 };

export async function searchHotelOffers(p, { delay = 650 } = {}) {
  await loadAirports();
  if (delay) await wait(delay);
  const city = airport(p.cityCode);
  if (!city) return { data: [] };
  const nights = Math.max(1, daysBetween(p.checkInDate, p.checkOutDate));
  const rooms = +p.roomQuantity || 1;
  const adults = +p.adults || 2;
  const cost = (PRICEY[city.cc] || 1) * (city.size === 'L' ? 1.15 : 0.9);
  const data = [];
  for (let i = 0; i < 10; i++) {
    const r = rng(`hotel-${city.code}-${i}`);
    const stars = r() < 0.18 ? 5 : r() < 0.55 ? 4 : 3;
    const name = `${HOTEL_TYPES[r.int(0, HOTEL_TYPES.length - 1)]} ${HOTEL_WORDS[r.int(0, HOTEL_WORDS.length - 1)]}`;
    const perNight = Math.round(((5200 + stars * 3100) * cost * (0.82 + r() * 0.5)) / 100) * 100;
    const am = AMENITIES.filter(() => r() < 0.55).slice(0, 6);
    if (!am.length) am.push(AMENITIES[0]);
    const roomTypes = [
      { category: 'STANDARD_ROOM', label: 'Chambre Standard', beds: 1, bedType: 'DOUBLE', k: 1 },
      { category: 'SUPERIOR_ROOM', label: 'Chambre Supérieure', beds: 1, bedType: 'KING', k: 1.28 },
      { category: 'SUITE', label: stars >= 4 ? 'Suite Junior' : 'Chambre Familiale', beds: 2, bedType: 'QUEEN', k: 1.75 }
    ];
    data.push({
      type: 'hotel-offers',
      hotel: {
        type: 'hotel', hotelId: `DZ${city.code}${pad(i + 1)}`, chainCode: 'DZ', name: `${name} ${city.city}`.toUpperCase(),
        displayName: `${name} ${city.city}`, cityCode: city.code, cityName: city.city, countryName: city.country,
        latitude: city.lat + (r() - 0.5) * 0.1, longitude: city.lon + (r() - 0.5) * 0.1,
        rating: String(stars), reviewScore: (7 + r() * 2.5).toFixed(1), reviews: r.int(60, 2400),
        distanceKm: +(0.3 + r() * 7).toFixed(1), photo: hotelPhoto(city.code, i),
        amenities: am.map(([code, label]) => ({ code, label }))
      },
      available: true,
      offers: roomTypes.map((t, k) => {
        const night = Math.round((perNight * t.k) / 100) * 100;
        const total = night * nights * rooms;
        return {
          id: `OFF${city.code}${i}${k}`, checkInDate: p.checkInDate, checkOutDate: p.checkOutDate, rateCode: 'RAC',
          room: { type: t.category, typeEstimated: { category: t.category, beds: t.beds, bedType: t.bedType }, description: { text: t.label, lang: 'FR' } },
          guests: { adults }, boardType: r() < 0.5 ? 'BREAKFAST' : 'ROOM_ONLY',
          price: { currency: CONFIG.currency, base: Math.round(total * 0.88).toFixed(2), total: total.toFixed(2), variations: { average: { base: night.toFixed(2) } } },
          policies: { cancellations: k === 0 ? [{ deadline: `${addDays(p.checkInDate, -2)}T18:00:00` }] : [], paymentType: 'deposit' }
        };
      })
    });
  }
  return { data };
}

/* Codes promo. Le serveur DZ FLY les vérifiera ; en attendant, la liste est ici.
   pct : pourcentage, max : plafond en DZD, min : montant minimum de la commande, only : 'flight' ou 'hotel'. */
const PROMOS = {
  BIENVENUE: { pct: 5, max: 5000, min: 10000, label: '5 % de bienvenue' },
  DZFLY10: { pct: 10, max: 8000, min: 40000, only: 'flight', label: '10 % sur le vol' }
};
export function checkPromo(code, total, kind) {
  const p = PROMOS[code];
  if (!p) return { ok: false, error: 'Ce code promo n’existe pas.' };
  if (p.only && p.only !== kind) return { ok: false, error: p.only === 'flight' ? 'Ce code marche seulement sur les vols.' : 'Ce code marche seulement sur les hôtels.' };
  if (total < p.min) return { ok: false, error: `Ce code demande une commande d’au moins ${new Intl.NumberFormat('fr-FR').format(p.min)} DZD.` };
  return { ok: true, label: p.label, amount: Math.min(p.max, Math.round((total * p.pct) / 100 / 100) * 100) };
}
export async function createHotelOrder({ hotel, offer, guests, contact, payment, promo, nights }) {
  await wait(1100);
  const r = rng(`${offer.id}-${Date.now()}`);
  const ref = reference(r);
  const booking = {
    id: `HB${reference(r, 10)}`, kind: 'hotel', status: 'CONFIRMED', pnr: ref, createdAt: new Date().toISOString(),
    sortDate: `${offer.checkInDate}T14:00:00`, hotel, offer, guests, contact, payment, promo, nights, total: +offer.price.total - (promo?.amount || 0)
  };
  writeStore([...readStore(), booking]);
  return { data: [{ type: 'hotel-booking', id: booking.id, providerConfirmationId: ref }], booking };
}

/* ---------- Vue simplifiée pour les écrans ---------- */
export function viewOffer(offer) {
  const it = offer.itineraries[0];
  const first = it.segments[0]; const last = it.segments[it.segments.length - 1];
  const carrier = carrierInfo(offer.validatingAirlineCodes[0]);
  return {
    id: offer.id, offer, carrier,
    from: first.departure.iataCode, to: last.arrival.iataCode,
    dep: first.departure.at, arr: last.arrival.at,
    minutes: durationMinutes(it.duration), stops: it.segments.length - 1,
    via: it.segments.slice(0, -1).map((s) => s.arrival.iataCode),
    total: +offer.price.grandTotal, perAdult: +(offer.travelerPricings[0]?.price.total || offer.price.grandTotal),
    bags: offer.travelerPricings[0]?.fareDetailsBySegment[0]?.includedCheckedBags?.quantity ?? 0,
    cabin: offer.travelerPricings[0]?.fareDetailsBySegment[0]?.cabin || 'ECONOMY',
    seatsLeft: offer.numberOfBookableSeats,
    bagKg: offer.travelerPricings[0]?.fareDetailsBySegment[0]?.includedCheckedBags?.weight || 23,
    rules: bagRules(carrier, offer.travelerPricings[0]?.fareDetailsBySegment[0]?.cabin || 'ECONOMY'),
    back: offer.itineraries[1] || null
  };
}
export const aircraftName = (code) => AIRCRAFT[code] || code;
