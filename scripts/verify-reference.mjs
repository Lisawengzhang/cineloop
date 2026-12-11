// Resolutor de REFERENCIA: lee solo los CSV, aplica las reglas v1 y compara con expected*.json.
// Uso: node scripts/verify-reference.mjs [--write-derived]
// Sirve para comprobar que los datos y las reglas son coherentes. Tu importador (TypeScript) debe dar los mismos recuentos.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normEmail, normPhone, normName, normText, normDate } from './normalize.mjs';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');
const exp = JSON.parse(fs.readFileSync(path.join(DIR, 'expected.json'), 'utf8'));
const expRows = JSON.parse(fs.readFileSync(path.join(DIR, 'expected_rows.json'), 'utf8'));
const AS_OF = exp.meta.as_of_date, AS_OF_MS = Date.parse(AS_OF + 'T00:00:00Z');
const daysBetween = (iso) => Math.round((AS_OF_MS - Date.parse(iso + 'T00:00:00Z')) / 86400000);

function parseCSV(text) {
  const rows = []; let row = [], cur = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; } else cur += c; }
    else if (c === '"') inQ = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
function load(name, idcol) {
  const rows = parseCSV(fs.readFileSync(path.join(DIR, name), 'utf8')).filter((r) => !(r.length === 1 && r[0] === ''));
  const head = rows.shift(); const map = new Map(); let dup = 0;
  for (const r of rows) {
    const o = {}; head.forEach((h, i) => (o[h] = r[i] ?? ''));
    const id = o[idcol];
    if (map.has(id)) { if (JSON.stringify(map.get(id)) === JSON.stringify(o)) { dup++; continue; } throw new Error('id repetido con contenido distinto: ' + id); }
    map.set(id, o);
  }
  return { lines: rows.length, dup, recs: [...map.values()] };
}
const club = load('source_club.csv', 'member_id'), bookings = load('source_bookings.csv', 'booking_id'), votes = load('source_votes.csv', 'vote_id');

// ---------- Normalización ----------
const byId = (a, b) => (a.id < b.id ? -1 : 1);
const rowsClub = club.recs.map((o) => ({ file: 'club', id: o.member_id, key: 'club:' + o.member_id, email: normEmail(o.email), phone: normPhone(o.mobile), name: normName(o.full_name), city: normText(o.city), date: normDate(o.signed_up_on), cstatus: o.consent_status, cdate: normDate(o.consent_date) })).sort(byId);
const rowsBook = bookings.recs.map((o) => ({ file: 'bookings', id: o.booking_id, key: 'bookings:' + o.booking_id, email: normEmail(o.email), phone: null, name: normName(o.customer_name), city: normText(o.city), date: normDate(o.booked_at), tickets: +o.tickets, status: o.status })).sort(byId);
const rowsVote = votes.recs.map((o) => ({ file: 'votes', id: o.vote_id, key: 'votes:' + o.vote_id, email: null, phone: normPhone(o.mobile), name: null, city: normText(o.city), date: normDate(o.voted_at) })).sort(byId);
const ordered = [...rowsClub, ...rowsBook, ...rowsVote];

const nulls = {
  club: { email: rowsClub.filter((r) => !r.email).length, phone: rowsClub.filter((r) => !r.phone).length, name: rowsClub.filter((r) => !r.name).length, consent_date_with_status: rowsClub.filter((r) => r.cstatus && !r.cdate).length, signup_date: rowsClub.filter((r) => !r.date).length },
  bookings: { email: rowsBook.filter((r) => !r.email).length, name: rowsBook.filter((r) => !r.name).length, date: rowsBook.filter((r) => !r.date).length },
  votes: { phone: rowsVote.filter((r) => !r.phone).length, date: rowsVote.filter((r) => !r.date).length },
};

// ---------- Resolución por pasadas ----------
const contacts = []; const review = [];
const newContact = () => { const c = { id: contacts.length + 1, email: null, phones: new Set(), names: new Set(), cities: new Set(), rows: [], mergedInto: null, queued: false }; contacts.push(c); return c; };
function attach(c, r, label) { c.rows.push(r); r.created = c; r.label = label; if (r.phone) c.phones.add(r.phone); if (r.name) c.names.add(r.name); if (r.city) c.cities.add(r.city); }

// Paso 1: email exacto
const groups = new Map();
for (const r of ordered) if (r.email) { if (!groups.has(r.email)) groups.set(r.email, []); groups.get(r.email).push(r); }
for (const [email, rs] of groups) {
  const names = new Set(rs.map((r) => r.name).filter(Boolean));
  if (names.size <= 1) { const c = newContact(); c.email = email; rs.forEach((r) => attach(c, r, 'p1_email')); }
  else {
    const byName = new Map();
    for (const r of rs) { if (!r.name) throw new Error('fila sin nombre en grupo en conflicto: ' + r.key); if (!byName.has(r.name)) byName.set(r.name, []); byName.get(r.name).push(r); }
    for (const [, g] of byName) { const c = newContact(); c.queued = true; g.forEach((r) => attach(c, r, 'q_shared_email')); }
    review.push({ reason: 'shared_email', key: email, candidates:rs.map(r=>r.created), evidence:rs });
  }
}
// Paso 2: sin email, con móvil
for (const r of ordered) {
  if (r.label || r.email || !r.phone) continue;
  const cands = contacts.filter((c) => c.phones.has(r.phone));
  if (cands.length === 1) attach(cands[0], r, 'p2_phone');
  else if (cands.length === 0) attach(newContact(), r, 'p2_phone');
  else { const c = newContact(); c.queued = true; c.rows.push(r); r.created = c; r.label = 'q_ambiguous_phone'; review.push({ reason: 'ambiguous_phone', key: r.key, candidates:[c,...cands], evidence:[r,...cands.flatMap(x=>x.rows)] }); }
}
// Paso 3: mismo móvil, emails distintos
const phoneMap = new Map();
for (const c of contacts) if (c.email && !c.queued && !c.mergedInto) for (const p of c.phones) { if (!phoneMap.has(p)) phoneMap.set(p, []); phoneMap.get(p).push(c); }
for (const [phone, cs] of [...phoneMap].sort()) {
  const live = cs.filter((c) => !c.mergedInto);
  if (live.length < 2) continue;
  const names = new Set(live.flatMap((c) => [...c.names]));
  if (names.size <= 1) {
    const win = live.reduce((a, b) => (a.id < b.id ? a : b));
    for (const c of live) if (c !== win) { c.mergedInto = win; c.rows.forEach((r) => (r.label = 'p3_phone_diff_email')); }
  } else review.push({ reason: 'shared_phone_incompatible_names', key: phone, candidates:live, evidence:live.flatMap(c=>c.rows) });
}
// Paso 4: mismo nombre y ciudad, sin identificadores comunes -> revisión
const nc = new Map();
for (const c of contacts) if (!c.mergedInto && !c.queued && c.names.size === 1 && c.cities.size === 1) { const k = [...c.names][0] + '|' + [...c.cities][0]; if (!nc.has(k)) nc.set(k, []); nc.get(k).push(c); }
for (const [k, cs] of nc) {
  if (cs.length < 2) continue;
  const share = cs.some((a, i) => cs.some((b, j) => i < j && ((a.email && a.email === b.email) || [...a.phones].some((p) => b.phones.has(p)))));
  if (!share) review.push({ reason: 'name_city_only', key: k, candidates:cs, evidence:cs.flatMap(c=>c.rows) });
}
// Paso 5: sin clave utilizable
for (const r of ordered) if (!r.label) attach(newContact(), r, 'p5_unique');

const root = (c) => (c.mergedInto ? root(c.mergedInto) : c);
const active = contacts.filter((c) => !c.mergedInto);

// ---------- Derivados por contacto activo ----------
const D = new Map(active.map((c) => [c, { c, email: c.email, rows: [], bookings: [], votes: [], events: [] }]));
for (const r of ordered) { const d = D.get(root(r.created)); d.rows.push(r); }
let lifeCounts = { prospect: 0, customer: 0, repeat: 0, lapsed: 0 };
const segs = { segment_1: [], segment_2: [] };
let q = { with_email: 0, with_consent: 0, no_activity_24m: 0, unreachable: 0 };
for (const d of D.values()) {
  const valid = d.rows.filter((r) => r.file === 'bookings' && r.status === 'confirmed' && r.date);
  const votesN = d.rows.filter((r) => r.file === 'votes').length;
  const ev = d.rows.filter((r) => r.file === 'club' && (r.cstatus === 'granted' || r.cstatus === 'withdrawn') && r.cdate).sort((a, b) => (a.cdate < b.cdate ? -1 : a.cdate > b.cdate ? 1 : (a.cstatus === 'withdrawn' ? 1 : -1) - (b.cstatus === 'withdrawn' ? 1 : -1)));
  d.consent = ev.length > 0 && ev[ev.length - 1].cstatus === 'granted';
  const last = valid.length ? valid.map((r) => r.date).sort().pop() : null;
  d.stage = !valid.length ? 'prospect' : daysBetween(last) > 270 ? 'lapsed' : valid.length >= 2 ? 'repeat' : 'customer';
  lifeCounts[d.stage]++;
  if (d.stage === 'prospect' && votesN >= 1 && d.consent && d.email) segs.segment_1.push(d.email);
  if (valid.length === 1) { const n = daysBetween(valid[0].date); if (n >= 30 && n <= 36 && d.consent && d.email) segs.segment_2.push(d.email); }
  if (d.email) q.with_email++;
  if (d.consent) q.with_consent++;
  const maxDate = d.rows.map((r) => r.date).filter(Boolean).sort().pop();
  if (!maxDate || daysBetween(maxDate) > 730) q.no_activity_24m++;
  if (!(d.email && d.consent)) q.unreachable++;
}
segs.segment_1.sort(); segs.segment_2.sort();

// ---------- Resultados y comparación ----------
const countBy = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const res = {
  rows_by_label: countBy(ordered, (r) => r.label),
  review_items: { shared_email: 0, ambiguous_phone: 0, shared_phone_incompatible_names: 0, name_city_only: 0, ...countBy(review, (x) => x.reason) },
  contacts: { created: contacts.length, merged_away: contacts.filter((c) => c.mergedInto).length, active: active.length },
};
let fails = 0;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sortKeys = (o) => Object.fromEntries(Object.entries(o).sort());
function check(name, a, b) { const ok = same(a, b); if (!ok) fails++; console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : `\n   referencia: ${JSON.stringify(a)}\n   esperado:   ${JSON.stringify(b)}`}`); }

for (const [f, d] of [['club', club], ['bookings', bookings], ['votes', votes]]) check(`${f}: líneas / duplicadas / cargadas`, [d.lines, d.dup, d.recs.length], [exp.files[f].lines_in_file, exp.files[f].duplicate_lines, exp.files[f].loaded_rows]);
check('nulos tras normalizar', nulls, exp.expected_nulls_after_normalization);
check('filas por pasada', sortKeys(res.rows_by_label), sortKeys(exp.resolution.rows_by_label));
check('elementos en revisión', sortKeys(res.review_items), sortKeys(exp.resolution.review_items));
check('contactos (creados / fusionados / activos)', res.contacts, exp.resolution.contacts);
check('interacciones = filas cargadas', ordered.length, exp.interactions.total);
check('consentimientos con estado / fecha inválida', [rowsClub.filter((r) => r.cstatus).length, nulls.club.consent_date_with_status], [exp.consents.club_rows_with_status, exp.consents.invalid_date]);
check('segmento 1', segs.segment_1, exp.segments.segment_1.emails);
check('segmento 2', segs.segment_2, exp.segments.segment_2.emails);
// etiqueta por fila y partición en contactos
const wrongLabel = ordered.filter((r) => expRows[r.key]?.label !== r.label).map((r) => `${r.key}: ${r.label} vs ${expRows[r.key]?.label}`);
check(`etiqueta por fila (${ordered.length} filas)`, wrongLabel.slice(0, 5), []);
const part = (m) => [...m.values()].map((v) => v.sort().join('|')).sort();
const refPart = new Map(); ordered.forEach((r) => { if (!refPart.has(r.created.id)) refPart.set(r.created.id, []); refPart.get(r.created.id).push(r.key); });
const expPart = new Map(); Object.entries(expRows).forEach(([k, v]) => { if (!expPart.has(v.contact_key)) expPart.set(v.contact_key, []); expPart.get(v.contact_key).push(k); });
check('partición de filas en contactos', part(refPart).length === part(expPart).length && same(part(refPart), part(expPart)), true);
// caso Ana
const ana = [...D.values()].find((d) => d.email === 'ana.garcia@example.test');
const anaView = { sources: new Set(ana.rows.map((r) => r.file)).size, valid_purchases: ana.rows.filter((r) => r.file === 'bookings' && r.status === 'confirmed').length, tickets: ana.rows.filter((r) => r.file === 'bookings').reduce((s, r) => s + r.tickets, 0), votes: ana.rows.filter((r) => r.file === 'votes').length, lifecycle: ana.stage, in_segment_2: segs.segment_2.includes(ana.email), in_segment_1: segs.segment_1.includes(ana.email) };
check('caso Ana', anaView, exp.cases.ana.expected_profile);

const derived = {
  source: 'calculado por scripts/verify-reference.mjs (no por construcción)',
  lifecycle_counts: lifeCounts,
  data_quality: {
    denominator_contacts: active.length, denominator_rows: ordered.length,
    contacts_with_usable_email: q.with_email, contacts_with_consent: q.with_consent,
    rows_collapsed_into_existing_contacts: ordered.length - active.length,
    source_rows_unresolved: ordered.filter((r) => r.label.startsWith('q_') || r.label === 'p5_unique').length,
    contacts_without_interaction_24m: q.no_activity_24m, contacts_reachable_on_no_channel: q.unreachable,
    definitions: { usable_email: 'email_norm no nulo', consent: 'último evento válido = granted', rows_collapsed: 'filas cargadas − contactos activos', unresolved: 'filas en revisión (q_*) + filas sin clave utilizable (p5)', no_interaction_24m: 'ninguna fila con fecha en los 730 días previos a as_of_date', unreachable: 'no tiene (email utilizable y permiso vigente); solo existe permiso para email' },
  },
};
console.log('\nCiclo de vida:', JSON.stringify(lifeCounts));
console.log('Calidad:', JSON.stringify(derived.data_quality, null, 1));
if (process.argv.includes('--write-derived')) { exp.derived_by_reference = derived; fs.writeFileSync(path.join(DIR, 'expected.json'), JSON.stringify(exp, null, 2) + '\n'); console.log('\nexpected.json actualizado con derived_by_reference'); }
console.log(fails ? `\n${fails} comprobaciones FALLAN` : '\nTodas las comprobaciones pasan');

if (process.argv.includes('--export') && !fails) {
  const cleanDisplay = value => String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('es').replace(/(^|[\s-])\p{L}/gu,m=>m.toLocaleUpperCase('es'));
  const rawName = r => r.file === 'club' ? club.recs.find(x=>x.member_id===r.id).full_name : r.file === 'bookings' ? bookings.recs.find(x=>x.booking_id===r.id).customer_name : null;
  const score = method => ({p1_email:1,p2_phone:.9,p3_phone_diff_email:.7})[method]??null;
  // Synthetic display aliases for unresolved names; never used for resolution.
  const aliasName=c=>{const local=(c.email||'').split('@')[0].split(/[._-]/).filter(x=>/^[a-záéíóúñ]+$/i.test(x));if(local.length>=2)return cleanDisplay(local.slice(0,2).join(' '))+' (alias)';const first=['Lucía','Daniel','Clara','Álvaro','Elena','Pablo','Marta','Nicolás','Inés','Hugo','Paula','Mateo'],last=['García','Martín','Santos','Ruiz','Herrera','Romero','Navarro','Vega','Molina','Castro','López','Rivas'];return first[c.id%first.length]+' '+last[Math.floor(c.id/first.length)%last.length]+' (alias)'};
  const snapshot = {
    asOf: AS_OF, duplicates: club.dup + bookings.dup + votes.dup, review:review.map(r=>({reason:r.reason,key:r.key,contacts:[...new Set(r.candidates.map(c=>root(c).id))],rows:[...new Set(r.evidence.map(x=>x.key))]})),
    contacts: contacts.map(c => ({
      id:c.id, email:c.email, mobile:[...c.phones][0] || null,
      name:cleanDisplay((D.get(c)?.rows||c.rows).filter(r=>r.name).map(rawName).find(Boolean))||aliasName(c),
      city:[...c.cities][0] || null, mergedInto:c.mergedInto?.id || null,
      consent:D.get(c)?.consent??false,
      channel:(()=>{const r=(D.get(c)?.rows||c.rows).filter(r=>r.file==='club'&&r.date&&club.recs.find(x=>x.member_id===r.id)?.signup_channel?.trim()).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))[0];return (r&&club.recs.find(x=>x.member_id===r.id)?.signup_channel?.trim())||'Unknown'})()
    })),
    rows:ordered.map(r => ({
      source:r.file, id:r.id, contactId:root(r.created).id, viaId:r.created.mergedInto ? r.created.id : null,
      method:r.label, score:score(r.label), date:r.date, consent:r.cstatus, consentDate:r.cdate
    })),
    sources:{club:club.recs,bookings:bookings.recs,votes:votes.recs}
  };
  fs.writeFileSync(path.join(DIR,'resolved.json'), JSON.stringify(snapshot,null,2));
}
process.exitCode = fails ? 1 : 0;
