// Normalización v1. Funciones puras: devuelven null si el dato no es utilizable (nunca adivinan).
export function normEmail(s) {
  if (s == null) return null;
  const t = String(s).trim().toLowerCase();
  if (!t) return null;
  return /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(t) ? t : null; // no se quitan puntos ni +tags
}
export function normPhone(s) {
  if (s == null) return null;
  let d = String(s).replace(/[^\d+]/g, '');
  if (!d) return null;
  if (d.startsWith('+34')) d = d.slice(3);
  else if (d.startsWith('0034')) d = d.slice(4);
  else if (d.startsWith('+')) return null;
  else if (d.length === 11 && d.startsWith('34')) d = d.slice(2);
  return /^[67]\d{8}$/.test(d) ? '+34' + d : null; // solo móviles españoles
}
export function normText(s) {
  if (s == null) return null;
  const t = String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  return t || null;
}
export function normName(s) {
  if (s == null) return null;
  const t = String(s).trim();
  if (!t) return null;
  if (/^[\d\s+()\-.]{7,}$/.test(t)) return null; // un teléfono escrito en el campo nombre
  return normText(t);
}
export function normDate(s) {
  if (s == null) return null;
  const t = String(s).trim();
  let y, m, d, mt = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (mt) { y = +mt[1]; m = +mt[2]; d = +mt[3]; }
  else {
    mt = t.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!mt) return null;
    d = +mt[1]; m = +mt[2]; y = +mt[3];
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
