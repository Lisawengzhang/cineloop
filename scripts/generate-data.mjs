// Genera 3 CSV ficticios + expected.json + expected_rows.json (semilla fija => reproducible).
// Uso: node scripts/generate-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normEmail, normPhone, normName, normDate } from './normalize.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '../data');
fs.mkdirSync(OUT, { recursive: true });

const SEED = 20261208;
const AS_OF = '2026-12-08';
const AS_OF_MS = Date.UTC(2026, 11, 8);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED);
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const weighted = (items) => { const t = items.reduce((s, [, w]) => s + w, 0); let r = rnd() * t; for (const [v, w] of items) { r -= w; if (r < 0) return v; } return items[0][0]; };
const daysAgo = (n) => new Date(AS_OF_MS - n * 86400000).toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const toDMY = (iso) => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const daysNW = (lo, hi) => { let n; do { n = ri(lo, hi); } while (n >= 30 && n <= 36); return n; }; // evita la ventana del segmento 2
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// ---------- Catálogos ficticios ----------
const FIRST = ['Lucas','Marta','Pablo','Elena','Daniel','Laura','Sergio','Carla','Hugo','Irene','Diego','Nuria','Adrián','Paula','Álvaro','Sofía','Iván','Julia','Rubén','Alba','Marcos','Clara','Raúl','Noelia','Óscar','Cristina','Gonzalo','Beatriz','Víctor','Lorena','Mario','Silvia','Jorge','Patricia','Andrés','Natalia','Héctor','Rocío','Ismael','Teresa'];
const LAST = ['Moreno','Navarro','Romero','Ortega','Delgado','Castro','Vidal','Santos','Ramos','Gil','Serrano','Blanco','Molina','Suárez','Iglesias','Medina','Garrido','Cortés','Prieto','Vega','Lozano','Rubio','Marín','Soto','Crespo','Peña','Calvo','Campos','Herrera','Cabrera','Fuentes','Carrasco','Núñez','Pascual','Durán','Mora','Ibáñez','León','Giménez','Aguilar','Bravo','Cano','Rey','Pardo','Santana','Montero','Lara','Nieto','Román','Hidalgo'];
const CITY_CINEMA = {
  Madrid: ['CineLoop Madrid Centro', 'CineLoop Madrid Norte'], Barcelona: ['CineLoop Barcelona Diagonal'],
  Valencia: ['CineLoop Valencia Puerto'], Sevilla: ['CineLoop Sevilla Nervion'],
  Bilbao: ['CineLoop Bilbao Abando'], Albacete: ['CineLoop Albacete Centro'],
};
const CITIES = [['Madrid', 35], ['Barcelona', 25], ['Valencia', 15], ['Sevilla', 10], ['Bilbao', 8], ['Albacete', 7]];
const MOVIES = ['Interstellar', 'Blade Runner', 'Amelie', 'El Padrino', 'Matrix', 'Gladiator', 'Origen', 'Regreso al futuro'];
const CHANNELS = [['Instagram', 18], ['TikTok', 12], ['Google', 22], ['email', 8], ['direct', 20], ['referral', 8], ['other', 4], ['', 8]];

// ---------- Personas ----------
let pCount = 0;
const usedNames = new Set(['anagarcia']);
const usedEmails = new Set(['ana.garcia@example.test']);
const usedPhones = new Set(['611222333']);
function uniquePhone() { let p; do { p = pick(['6', '6', '7']) + String(ri(10000000, 99999999)); } while (usedPhones.has(p)); usedPhones.add(p); return p; }
function uniqueEmail(first, last, suffix = '') { let base = `${slug(first)}.${slug(last)}${suffix}`, e = `${base}@example.test`, n = 1; while (usedEmails.has(e)) e = `${base}${++n}@example.test`; usedEmails.add(e); return e; }
function newPerson(o = {}) {
  pCount++;
  let first, last;
  if (o.first) { first = o.first; last = o.last; }
  else { do { first = pick(FIRST); last = pick(LAST); } while (usedNames.has(slug(first + last))); usedNames.add(slug(first + last)); }
  const city = o.city || weighted(CITIES);
  return { key: 'P' + String(pCount).padStart(3, '0'), first, last, full: `${first} ${last}`, city, cinema: o.cinema || pick(CITY_CINEMA[city]), email: o.email || uniqueEmail(first, last), phone: o.phone || uniquePhone(), tags: {} };
}

// ---------- Ruido de formato (los valores NORMALIZADOS no cambian) ----------
function fmtPhone(p) {
  const a = p.slice(0, 3), b = p.slice(3, 6), c = p.slice(6);
  switch (weighted([[0, 2], [1, 3], [2, 3], [3, 1], [4, 1], [5, 1]])) {
    case 0: return p; case 1: return `${a} ${b} ${c}`; case 2: return `+34 ${a} ${b} ${c}`;
    case 3: return `${a}-${p.slice(3, 5)}-${p.slice(5, 7)}-${p.slice(7)}`; case 4: return `0034${p}`; default: return `(+34) ${p}`;
  }
}
function noiseEmail(e) {
  const r = rnd();
  if (r < 0.62) return e;
  if (r < 0.76) return e.toUpperCase();
  if (r < 0.86) return e.replace(/(^|[.@])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  return rnd() < 0.5 ? ` ${e} ` : `${e} `;
}
function noiseName(n) {
  const r = rnd();
  if (r < 0.68) return n;
  if (r < 0.78) return n.toUpperCase();
  if (r < 0.86) return n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (r < 0.94) return n.replace(' ', '  ');
  return `${n} `;
}
const STAT = () => { const r = rnd(); return r < 0.86 ? 'confirmed' : r < 0.92 ? 'cancelled' : 'refunded'; };

// ---------- Filas ----------
const R = { club: [], bookings: [], votes: [] };
let idx = 0;
const inj = { bookings_email_blank: 0, bookings_email_malformed: 0, club_email_blank: 0, club_email_malformed: 0, club_phone_unusable: 0, votes_phone_unusable: 0, name_is_phone_bookings: 0, name_is_phone_club: 0, consent_date_invalid: 0, votes_dmy_dates: 0 };
const BAD_EMAILS = ['sin email', 'maria.lopez@', 'juan@@example.test', 'n/a'];
const BAD_PHONES = ['912 345 678', '6123', 'no tiene', '+44 7700 900123', '961234567'];

function emitClub(p, o = {}) {
  const signupISO = o.signupISO ?? daysAgo(o.signupDays ?? ri(5, 900));
  const status = o.consent ?? 'granted';
  let cISO = signupISO;
  if (status === 'withdrawn') { cISO = o.consentISO ?? addDays(signupISO, ri(20, 150)); if (cISO > AS_OF) cISO = AS_OF; }
  if (o.consentISO && status === 'granted') cISO = o.consentISO;
  const consent_date = o.consentDateRaw ?? (status ? toDMY(cISO) : '');
  const f = {
    full_name: o.nameRaw ?? noiseName(p.full), email: o.emailRaw ?? noiseEmail(p.email), mobile: o.mobileRaw ?? fmtPhone(p.phone),
    signup_channel: o.channel ?? weighted(CHANNELS), city: p.city, consent_status: status, consent_date, signed_up_on: toDMY(signupISO),
  };
  const r = { file: 'club', f, date: signupISO, p, label: o.label ?? null, group: o.group, idx: idx++, protect: !!o.protect };
  R.club.push(r); return r;
}
function emitBookings(p, specs, o = {}) {
  const rows = [];
  for (const s of specs) {
    const tickets = s.tickets ?? pick([1, 2, 2, 2, 3, 4]);
    const unit = pick([7.9, 8.9, 9.5, 10.9, 12.5]);
    const date = daysAgo(s.days);
    const f = { customer_name: o.nameRaw ?? noiseName(p.full), email: o.emailRaw ?? noiseEmail(p.email), booked_at: date, cinema: p.cinema, city: p.city, tickets, amount_eur: (tickets * unit).toFixed(2), status: s.status };
    const r = { file: 'bookings', f, date, p, label: o.label ?? null, group: o.group, idx: idx++, protect: !!o.protect };
    R.bookings.push(r); rows.push(r);
  }
  return rows;
}
function emitVote(p, o = {}) {
  const iso = o.iso ?? daysAgo(o.days ?? ri(1, 240));
  const f = { mobile: o.mobileRaw ?? fmtPhone(p.phone), movie: o.movie ?? pick(MOVIES), preferred_cinema: p.cinema, city: p.city, voted_at: o.dmy ? toDMY(iso) : iso };
  const r = { file: 'votes', f, date: iso, p, label: o.label ?? null, group: o.group, idx: idx++, protect: false };
  R.votes.push(r); return r;
}

function specsFor(type) {
  let days = [];
  const uniq = (n, fn) => { const s = new Set(); while (s.size < n) s.add(fn()); return [...s].sort((a, b) => a - b); };
  if (type === 'frequent') { days = uniq(ri(8, 11), () => daysNW(1, 330)); if (days[0] > 25) days[0] = ri(2, 25); }
  else if (type === 'occasional') days = uniq(ri(2, 3), () => ri(38, 260));
  else if (type === 'lapsed') days = uniq(ri(1, 2), () => ri(300, 700));
  else if (type === 'single') days = [ri(60, 250)];
  return days.map((d, i) => ({ days: d, status: i === 0 ? 'confirmed' : STAT() }));
}
const oldest = (specs) => Math.max(...specs.map((s) => s.days));
const typeList = (spec) => shuffle(Object.entries(spec).flatMap(([t, n]) => Array(n).fill(t)));
const randConsent = () => { const r = rnd(); return r < 0.78 ? 'granted' : r < 0.9 ? 'withdrawn' : ''; };
const signupAfter = (specs) => Math.min(900, (specs.length ? oldest(specs) : 0) + ri(5, 120));

// ===== G0: Ana (caso de demo) =====
const ana = newPerson({ first: 'Ana', last: 'García', city: 'Madrid', cinema: 'CineLoop Madrid Centro', email: 'ana.garcia@example.test', phone: '611222333' });
ana.tags.seg2 = true; ana.tags.ana = true;
emitClub(ana, { signupISO: '2025-09-14', consentISO: '2025-09-14', consent: 'granted', nameRaw: 'Ana García', emailRaw: 'ana.garcia@example.test', mobileRaw: '611 222 333', channel: 'Instagram', group: 'G0' });
emitBookings(ana, [{ days: 32, status: 'confirmed', tickets: 2 }], { emailRaw: '  ANA.Garcia@Example.test ', nameRaw: 'ANA GARCÍA', group: 'G0' });
emitVote(ana, { mobileRaw: '(+34) 611-222-333', movie: 'Interstellar', days: 49, group: 'G0' });

// ===== G1: club + reservas + voto (24) =====
for (const t of typeList({ frequent: 6, occasional: 9, lapsed: 5, refunded: 2, single: 2 })) {
  const p = newPerson();
  let specs;
  if (t === 'refunded') { specs = [{ days: ri(40, 200), status: 'refunded' }]; p.tags.seg1 = true; }
  else specs = specsFor(t);
  const consent = t === 'refunded' ? 'granted' : randConsent();
  emitClub(p, { signupDays: signupAfter(specs), consent, group: 'G1' });
  emitBookings(p, specs, { group: 'G1' });
  emitVote(p, { group: 'G1' });
}

// ===== G2: club + reservas (38), 12 diseñados para el segmento 2 =====
const winDays = shuffle([30, 31, 32, 33, 34, 35, 36]);
const g2 = [];
for (let i = 0; i < 6; i++) g2.push({ t: 'qual', specs: [{ days: winDays[i], status: 'confirmed' }], consent: 'granted', seg2: true });
for (let i = 0; i < 2; i++) g2.push({ t: 'two', specs: [{ days: winDays[i], status: 'confirmed' }, { days: ri(80, 200), status: 'confirmed' }], consent: 'granted' });
for (let i = 0; i < 2; i++) g2.push({ t: 'refunded', specs: [{ days: winDays[i + 2], status: 'refunded' }], consent: 'granted' });
for (let i = 0; i < 2; i++) g2.push({ t: 'withdrawn', specs: [{ days: winDays[i + 4], status: 'confirmed' }], consent: 'withdrawn' });
g2.push({ t: 'd29', specs: [{ days: 29, status: 'confirmed' }], consent: 'granted' });
g2.push({ t: 'd40', specs: [{ days: 40, status: 'confirmed' }], consent: 'granted' });
for (const t of typeList({ frequent: 5, occasional: 10, lapsed: 8, single: 3 })) g2.push({ t, specs: specsFor(t), consent: randConsent() });
for (const d of g2) {
  const p = newPerson();
  if (d.seg2) p.tags.seg2 = true;
  emitClub(p, { signupDays: signupAfter(d.specs), consent: d.consent, group: 'G2' });
  emitBookings(p, d.specs, { group: 'G2' });
}

// ===== G3: club + voto, sin compras (14) =====
const g3 = [...Array(6).fill('qual'), ...Array(2).fill('emailnull'), ...Array(2).fill('baddate'), ...Array(2).fill('withdrawn'), ...Array(2).fill('blank')];
let g3i = 0;
for (const t of shuffle(g3)) {
  const p = newPerson();
  const o = { group: 'G3', consent: 'granted' };
  if (t === 'qual') p.tags.seg1 = true;
  if (t === 'emailnull') { if (g3i++ % 2) { o.emailRaw = ''; inj.club_email_blank++; } else { o.emailRaw = 'sin email'; inj.club_email_malformed++; } }
  if (t === 'baddate') { o.consentDateRaw = (g3i++ % 2) ? '31/02/2026' : 'sin fecha'; inj.consent_date_invalid++; }
  if (t === 'withdrawn') o.consent = 'withdrawn';
  if (t === 'blank') o.consent = '';
  emitClub(p, o);
  emitVote(p, { group: 'G3' });
}

// ===== G4: solo club (24) =====
for (let i = 0; i < 24; i++) {
  const p = newPerson();
  const o = { group: 'G4', consent: randConsent() };
  if (i < 3) { o.emailRaw = ''; inj.club_email_blank++; }
  else if (i < 6) { o.emailRaw = pick(BAD_EMAILS); inj.club_email_malformed++; }
  else if (i < 8) { o.emailRaw = ''; inj.club_email_blank++; o.mobileRaw = BAD_PHONES[i - 6]; inj.club_phone_unusable++; }
  else if (i < 12) { o.mobileRaw = BAD_PHONES[i - 8]; inj.club_phone_unusable++; }
  else if (i < 15) { o.nameRaw = fmtPhone(p.phone); inj.name_is_phone_club++; }
  else if (i < 17) { o.consent = 'granted'; o.consentDateRaw = i === 15 ? '31/02/2026' : 'sin fecha'; inj.consent_date_invalid++; }
  emitClub(p, o);
}

// ===== G5: solo reservas (40); 2 diseñados fuera de ventana de consentimiento =====
const g5 = typeList({ frequent: 5, occasional: 8, lapsed: 7, single: 18, win: 2 });
for (const t of g5) {
  const p = newPerson();
  if (t === 'win') emitBookings(p, [{ days: pick([31, 34]), status: 'confirmed' }], { group: 'G5', protect: true });
  else emitBookings(p, specsFor(t), { group: 'G5' });
}
{
  const rows = R.bookings.filter((r) => r.group === 'G5');
  const cnt = {}; rows.forEach((r) => (cnt[r.p.key] = (cnt[r.p.key] || 0) + 1));
  const cand = shuffle(rows.filter((r) => cnt[r.p.key] === 1 && !r.protect));
  const bad = cand.slice(0, 14);
  bad.forEach((r, i) => { if (i < 8) { r.f.email = ''; inj.bookings_email_blank++; } else { r.f.email = pick(BAD_EMAILS); inj.bookings_email_malformed++; } });
  const badSet = new Set(bad);
  shuffle(rows.filter((r) => !badSet.has(r) && !r.protect)).slice(0, 3).forEach((r) => { r.f.customer_name = fmtPhone(r.p.phone); inj.name_is_phone_bookings++; });
}

// ===== G6: solo votos con móvil válido (18) y 5 con móvil inutilizable =====
const g6rows = [];
for (let i = 0; i < 18; i++) {
  const p = newPerson();
  g6rows.push(emitVote(p, { group: 'G6' }));
  if (rnd() < 0.4) g6rows.push(emitVote(p, { group: 'G6' }));
}
shuffle(g6rows).slice(0, 6).forEach((r) => { r.f.voted_at = toDMY(r.date); inj.votes_dmy_dates++; });
for (let i = 0; i < 5; i++) { const p = newPerson(); emitVote(p, { group: 'G6', mobileRaw: ['912 345 678', '6123', 'no tiene', '+44 7700 900123', ''][i] }); inj.votes_phone_unusable++; }

// ===== G7: reservas (email) + voto (móvil), SIN club: no se pueden unir (falso negativo conocido) =====
for (let i = 0; i < 8; i++) {
  const p = newPerson();
  emitBookings(p, specsFor(pick(['single', 'occasional'])), { group: 'G7' });
  emitVote(p, { group: 'G7' });
}

// ===== G8: dos emails, mismo móvil, mismo nombre (9) -> se fusionan en el paso 3 =====
for (let i = 0; i < 9; i++) {
  const p = newPerson();
  const email2 = uniqueEmail(p.first, p.last, '.trabajo');
  const d1 = ri(400, 800), date1 = daysAgo(d1), date2 = addDays(date1, ri(100, 250));
  const contradict = i >= 7;
  emitClub(p, { signupISO: date1, consent: 'granted', emailRaw: noiseEmail(p.email), label: 'p1_email', group: 'G8' });
  emitClub(p, { signupISO: date2, consent: contradict ? 'withdrawn' : 'granted', consentISO: date2, emailRaw: noiseEmail(email2), label: 'p3_phone_diff_email', group: 'G8' });
  emitBookings(p, [{ days: daysNW(40, 250), status: 'confirmed' }, ...(rnd() < 0.5 ? [{ days: daysNW(260, 400), status: 'confirmed' }] : [])], { emailRaw: noiseEmail(email2), label: 'p3_phone_diff_email', group: 'G8' });
  if (i < 2) emitVote(p, { label: 'q_ambiguous_phone', group: 'G8' });
}

// ===== G9: familia con el mismo móvil y nombres distintos -> revisión (3) =====
for (let i = 0; i < 3; i++) {
  const last = LAST[40 + i]; // apellidos reservados: Aguilar..., no usados al azar de forma exclusiva
  const city = weighted(CITIES);
  const phone = uniquePhone();
  let f1, f2;
  do { f1 = pick(FIRST); f2 = pick(FIRST); } while (f1 === f2 || usedNames.has(slug(f1 + last)) || usedNames.has(slug(f2 + last)));
  usedNames.add(slug(f1 + last)); usedNames.add(slug(f2 + last));
  const a = newPerson({ first: f1, last, city, phone }); const b = newPerson({ first: f2, last, city, phone });
  emitClub(a, { consent: 'granted', group: 'G9' }); emitClub(b, { consent: 'granted', group: 'G9' });
}

// ===== G10: email familiar compartido con nombres distintos -> revisión (5 grupos, 15 filas) =====
for (let i = 0; i < 5; i++) {
  const last = LAST[30 + i];
  const city = weighted(CITIES);
  let f1, f2;
  do { f1 = pick(FIRST); f2 = pick(FIRST); } while (f1 === f2 || usedNames.has(slug(f1 + last)) || usedNames.has(slug(f2 + last)));
  usedNames.add(slug(f1 + last)); usedNames.add(slug(f2 + last));
  const a = newPerson({ first: f1, last, city }); const b = newPerson({ first: f2, last, city, email: a.email });
  const lab = 'q_shared_email';
  emitClub(a, { consent: 'granted', label: lab, group: 'G10' });
  emitBookings(a, [{ days: daysNW(40, 250), status: 'confirmed' }], { label: lab, group: 'G10' });
  emitBookings(b, [{ days: daysNW(40, 250), status: 'confirmed' }], { label: lab, group: 'G10' });
}

// ===== G11: mismo nombre y ciudad, sin identificadores comunes -> revisión (6); 3 homónimos en otra ciudad -> NO se marcan =====
for (let i = 0; i < 9; i++) {
  const a = newPerson();
  const same = i < 6;
  const cityB = same ? a.city : CITIES.map(([c]) => c).filter((c) => c !== a.city)[ri(0, 4)];
  const b = newPerson({ first: a.first, last: a.last, city: cityB });
  emitClub(a, { consent: 'granted', group: 'G11' });
  emitBookings(b, [{ days: daysNW(40, 250), status: 'confirmed' }], { group: 'G11' });
}

// ---------- Normalización y etiquetas automáticas ----------
const FILES = ['club', 'bookings', 'votes'];
for (const file of FILES) for (const r of R[file]) {
  r.n = { email: file === 'votes' ? null : normEmail(r.f.email), phone: file === 'bookings' ? null : normPhone(r.f.mobile), name: file === 'votes' ? null : normName(r.f.customer_name ?? r.f.full_name) };
  if (!r.label) {
    r.auto = true;
    r.label = file === 'club' ? (r.n.email ? 'p1_email' : r.n.phone ? 'p2_phone' : 'p5_unique') : file === 'bookings' ? (r.n.email ? 'p1_email' : 'p5_unique') : (r.n.phone ? 'p2_phone' : 'p5_unique');
  }
}

// ---------- IDs (por fecha) ----------
const COLS = {
  bookings: ['booking_id', 'customer_name', 'email', 'booked_at', 'cinema', 'city', 'tickets', 'amount_eur', 'status'],
  club: ['member_id', 'full_name', 'email', 'mobile', 'signup_channel', 'city', 'consent_status', 'consent_date', 'signed_up_on'],
  votes: ['vote_id', 'mobile', 'movie', 'preferred_cinema', 'city', 'voted_at'],
};
const PREFIX = { bookings: 'BK', club: 'CL', votes: 'VT' };
const FILENAME = { bookings: 'source_bookings.csv', club: 'source_club.csv', votes: 'source_votes.csv' };
for (const file of FILES) {
  R[file].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.idx - b.idx));
  R[file].forEach((r, i) => { r.id = `${PREFIX[file]}-${String(i + 1).padStart(4, '0')}`; r.f[COLS[file][0]] = r.id; r.key = `${file}:${r.id}`; });
}
// comprobación: en G8 el club con email1 se crea antes que el de email2
for (const r of R.club.filter((x) => x.group === 'G8' && x.label === 'p3_phone_diff_email')) {
  const mate = R.club.find((x) => x.p === r.p && x.label === 'p1_email');
  if (!(mate.id < r.id)) throw new Error('G8: orden de ids inesperado');
}

// ---------- Claves de contacto por construcción ----------
const phoneKeys = new Map();
for (const r of [...R.club]) if ((r.label === 'p1_email' || r.label === 'p3_phone_diff_email') && r.n.phone) {
  const k = 'E:' + r.n.email; if (!phoneKeys.has(r.n.phone)) phoneKeys.set(r.n.phone, new Set()); phoneKeys.get(r.n.phone).add(k);
}
for (const file of FILES) for (const r of R[file]) {
  const L = r.label;
  if (L === 'p1_email' || L === 'p3_phone_diff_email') r.ckey = 'E:' + r.n.email;
  else if (L === 'p2_phone') { const s = phoneKeys.get(r.n.phone); r.ckey = s && s.size === 1 ? [...s][0] : 'T:' + r.n.phone; }
  else if (L === 'q_shared_email') r.ckey = `Q:${r.n.email}:${r.n.name}`;
  else if (L === 'q_ambiguous_phone') r.ckey = 'A:' + r.key;
  else r.ckey = 'U:' + r.key;
}

// ---------- Duplicados exactos (misma línea, mismo id) ----------
const dupSpec = { club: ['G4', 4], bookings: ['G5', 5], votes: ['G6', 3] };
const lines = {}, dupCount = {};
for (const file of FILES) {
  const items = R[file].map((r) => ({ text: COLS[file].map((c) => q(r.f[c])).join(','), r }));
  const [g, n] = dupSpec[file];
  const src = shuffle(items.filter((it) => it.r.group === g && !it.r.protect)).slice(0, n);
  for (const it of src) {
    const pos = items.indexOf(it);
    items.splice(ri(pos + 1, items.length), 0, { text: it.text, r: it.r, dup: true });
  }
  lines[file] = items; dupCount[file] = n;
  fs.writeFileSync(path.join(OUT, FILENAME[file]), COLS[file].join(',') + '\n' + items.map((it) => it.text).join('\n') + '\n');
}
function q(v) { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }

// ---------- Recuentos esperados (por construcción) ----------
const all = FILES.flatMap((f) => R[f]);
const countBy = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const rowsByLabel = countBy(all, (r) => r.label);
const createdKeys = new Set(all.map((r) => r.ckey));
const mergedKeys = new Set(all.filter((r) => r.label === 'p3_phone_diff_email').map((r) => r.ckey));
const reviewItems = { shared_email: 5, ambiguous_phone: rowsByLabel.q_ambiguous_phone || 0, shared_phone_incompatible_names: 3, name_city_only: 6 };

const nulls = { club: { email: 0, phone: 0, name: 0, consent_date_with_status: 0, signup_date: 0 }, bookings: { email: 0, name: 0, date: 0 }, votes: { phone: 0, date: 0 } };
for (const r of R.club) { if (!r.n.email) nulls.club.email++; if (!r.n.phone) nulls.club.phone++; if (!r.n.name) nulls.club.name++; if (r.f.consent_status && !normDate(r.f.consent_date)) nulls.club.consent_date_with_status++; if (!normDate(r.f.signed_up_on)) nulls.club.signup_date++; }
for (const r of R.bookings) { if (!r.n.email) nulls.bookings.email++; if (!r.n.name) nulls.bookings.name++; if (!normDate(r.f.booked_at)) nulls.bookings.date++; }
for (const r of R.votes) { if (!r.n.phone) nulls.votes.phone++; if (!normDate(r.f.voted_at)) nulls.votes.date++; }
// Contraste: los nulos medidos deben coincidir con los defectos inyectados
const chk = (name, a, b) => { if (a !== b) throw new Error(`Inconsistencia ${name}: medido ${a} vs inyectado ${b}`); };
chk('club email', nulls.club.email, inj.club_email_blank + inj.club_email_malformed);
chk('club phone', nulls.club.phone, inj.club_phone_unusable);
chk('club name', nulls.club.name, inj.name_is_phone_club);
chk('club consent date', nulls.club.consent_date_with_status, inj.consent_date_invalid);
chk('bookings email', nulls.bookings.email, inj.bookings_email_blank + inj.bookings_email_malformed);
chk('bookings name', nulls.bookings.name, inj.name_is_phone_bookings);
chk('votes phone', nulls.votes.phone, inj.votes_phone_unusable);

const noisy = { emails_with_case_or_spaces: all.filter((r) => r.n.email && r.f.email !== r.n.email).length, phones_not_in_canonical_form: all.filter((r) => r.n.phone && (r.f.mobile ?? '') !== r.n.phone).length, names_with_case_accent_or_space_noise: all.filter((r) => r.n.name && (r.f.customer_name ?? r.f.full_name) !== (r.f.customer_name ?? r.f.full_name).trim()).length };

const seg = (tag) => [...new Set(all.filter((r) => r.p.tags[tag]).map((r) => r.p.email))].sort();
const seg1 = seg('seg1'), seg2 = seg('seg2');
const anaRows = all.filter((r) => r.p.tags.ana).map((r) => ({ row: r.key, label: r.label }));
const clubRows = R.club.filter((r) => r.f.consent_status);

const expected = {
  meta: { generated_by: 'scripts/generate-data.mjs', seed: SEED, as_of_date: AS_OF, rules_version: 'v1', note: 'Datos 100% ficticios (example.test). Los teléfonos son aleatorios; no pertenecen a nadie a propósito.' },
  rules: {
    normalization: { email: 'trim + minúsculas; null si vacío o inválido; NO se quitan puntos ni +tags', phone: 'solo móviles españoles 6xx/7xx; se aceptan +34, 0034, 34, espacios, guiones, paréntesis; resultado +34XXXXXXXXX; null si no', name: 'trim, minúsculas, sin acentos, espacios colapsados; null si parece un teléfono', date: 'dd/mm/yyyy o yyyy-mm-dd; null si no es una fecha real' },
    name_compatibility: 'dos nombres son compatibles si su nombre normalizado es idéntico',
    passes: [
      'p1_email: mismo email normalizado -> un contacto. Si el grupo tiene nombres incompatibles -> NO se une: un contacto por nombre, sin email, y entra en revisión (q_shared_email)',
      'p2_phone: fila sin email con móvil: 1 candidato -> se une; 0 -> contacto nuevo por móvil; >1 -> contacto propio y revisión (q_ambiguous_phone)',
      'p3_phone_diff_email: contactos con email que comparten móvil: nombres compatibles -> se fusionan en el de menor contact_id (sus filas pasan a p3); incompatibles -> revisión',
      'p4 name_city_only: mismo nombre y ciudad sin email ni móvil en común -> revisión, NO se fusiona',
      'p5_unique: sin email ni móvil utilizable -> contacto propio',
    ],
    contact_id_order: 'los contactos se crean recorriendo las filas por fuente (club, bookings, votes) y por id ascendente',
    duplicates: 'una línea idéntica (mismo id y mismo contenido) se carga una sola vez; el recuento de filas cargadas excluye esas líneas',
    consent: 'solo cuenta como válido el estado granted/withdrawn con fecha válida; el último evento por fecha manda, y a igualdad de fecha gana withdrawn; sin eventos válidos = sin permiso',
    lifecycle: 'compra válida = estado confirmed. prospect: 0; lapsed: última compra válida hace más de 270 días; repeat: 2+ compras válidas; customer: 1',
    segment_1: 'prospect + al menos un voto + permiso de email vigente + email utilizable',
    segment_2: 'exactamente 1 compra válida, hecha entre 36 y 30 días antes de as_of_date, con permiso de email vigente y email utilizable',
  },
  people_in_ground_truth: pCount,
  files: Object.fromEntries(FILES.map((f) => [f, { csv: FILENAME[f], lines_in_file: lines[f].length, duplicate_lines: dupCount[f], loaded_rows: R[f].length }])),
  total_lines_in_files: FILES.reduce((s, f) => s + lines[f].length, 0),
  total_loaded_rows: all.length,
  injected_defects: { ...inj, exact_duplicate_lines: dupCount, ...noisy },
  expected_nulls_after_normalization: nulls,
  resolution: { rows_by_label: rowsByLabel, review_items: reviewItems, contacts: { created: createdKeys.size, merged_away: mergedKeys.size, active: createdKeys.size - mergedKeys.size } },
  interactions: { total: all.length, by_source: Object.fromEntries(FILES.map((f) => [f, R[f].length])) },
  consents: { club_rows_with_status: clubRows.length, invalid_date: nulls.club.consent_date_with_status },
  segments: { segment_1: { count: seg1.length, emails: seg1 }, segment_2: { count: seg2.length, emails: seg2, note: 'El grupo de control (p. ej. 10 %) lo asigna tu app con un hash de contact_id; su tamaño no es fijo.' } },
  cases: {
    ana: { email: 'ana.garcia@example.test', rows: anaRows, expected_profile: { sources: 3, valid_purchases: 1, tickets: 2, votes: 1, lifecycle: 'customer', in_segment_2: true, in_segment_1: false } },
    g8_pass3_merges: 9, g8_with_contradictory_consent: 2, g10_shared_email_groups: 5, g11_name_city_pairs: 6, g11_homonym_other_city_decoys: 3,
  },
  known_limitations: [
    '8 personas (grupo G7) compraron con email y votaron solo con móvil sin estar en el club: la regla no puede unirlas y quedan como 2 contactos',
    '2 votos de personas con dos emails y un mismo móvil quedan en revisión (q_ambiguous_phone), porque el paso 2 se ejecuta antes que el 3',
    'Los emails compartidos con nombres distintos no se guardan en ningún contacto hasta que alguien los revise',
  ],
};
fs.writeFileSync(path.join(OUT, 'expected.json'), JSON.stringify(expected, null, 2) + '\n');
fs.writeFileSync(path.join(OUT, 'expected_rows.json'), JSON.stringify(Object.fromEntries(all.sort((a, b) => (a.key < b.key ? -1 : 1)).map((r) => [r.key, { label: r.label, contact_key: r.ckey, group: r.group }])), null, 1) + '\n');

console.log('personas:', pCount, '| líneas:', expected.total_lines_in_files, '| filas cargadas:', all.length);
console.log(JSON.stringify({ files: expected.files, rows_by_label: rowsByLabel, contacts: expected.resolution.contacts, seg1: seg1.length, seg2: seg2.length }, null, 1));
