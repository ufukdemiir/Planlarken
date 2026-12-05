/**
 * Tarih yardımcıları.
 * Tüm tarihler "YYYY-MM-DD" metni olarak tutulur ve UTC üzerinden hesaplanır;
 * böylece saat dilimi / yaz saati kaynaklı gün kaymaları yaşanmaz.
 */

const DAY_MS = 86400000;
const pad = (n) => String(n).padStart(2, '0');

export const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const MONTHS_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
export const WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const WEEKDAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
/** Dar sütunlar için; tek harf Türkçede ayırt edici değildir (P: Pazartesi, Perşembe, Pazar) */
export const WEEKDAYS_MINI = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2200;

export const toKey = (y, m, d) => `${String(y).padStart(4, '0')}-${pad(m + 1)}-${pad(d)}`;

export const parseKey = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return { y, m: m - 1, d };
};

const toUTC = (s) => {
  const { y, m, d } = parseKey(s);
  return Date.UTC(y, m, d);
};

const fromUTC = (ms) => {
  const dt = new Date(ms);
  return toKey(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
};

export const isValidKey = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const { y, m, d } = parseKey(s);
  if (y < MIN_YEAR || y > MAX_YEAR) return false;
  const dt = new Date(Date.UTC(y, m, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m && dt.getUTCDate() === d;
};

export const todayKey = () => {
  const n = new Date();
  return toKey(n.getFullYear(), n.getMonth(), n.getDate());
};

export const addDays = (s, n) => fromUTC(toUTC(s) + n * DAY_MS);

export const addMonths = (s, n) => {
  const { y, m, d } = parseKey(s);
  const target = new Date(Date.UTC(y, m + n, 1));
  const dim = daysInMonth(target.getUTCFullYear(), target.getUTCMonth());
  return toKey(target.getUTCFullYear(), target.getUTCMonth(), Math.min(d, dim));
};

/** b - a (gün) */
export const diffDays = (a, b) => Math.round((toUTC(b) - toUTC(a)) / DAY_MS);

/** Aralıktaki gün sayısı (başlangıç ve bitiş dahil) */
export const spanDays = (a, b) => diffDays(a, b) + 1;

export const daysInMonth = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

/** Pazartesi = 0 … Pazar = 6 */
export const weekdayIndex = (s) => (new Date(toUTC(s)).getUTCDay() + 6) % 7;

export const startOfWeek = (s) => addDays(s, -weekdayIndex(s));

export const eachDay = (a, b, cap = 4000) => {
  const out = [];
  let cur = a;
  while (cur <= b && out.length < cap) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
};

/** Aralığın dokunduğu ayların ilk günleri */
export const monthsBetween = (a, b) => {
  const s = parseKey(a);
  const e = parseKey(b);
  const out = [];
  let y = s.y;
  let m = s.m;
  while (y < e.y || (y === e.y && m <= e.m)) {
    out.push({ y, m });
    m += 1;
    if (m > 11) { m = 0; y += 1; }
  }
  return out;
};

export const overlaps = (item, a, b) => item.startDate <= b && item.endDate >= a;

/* ─── Biçimlendirme ─── */

export const fmtLong = (s) => {
  if (!isValidKey(s)) return '';
  const { y, m, d } = parseKey(s);
  return `${d} ${MONTHS[m]} ${y}`;
};

export const fmtShort = (s) => {
  if (!isValidKey(s)) return '';
  const { m, d } = parseKey(s);
  return `${d} ${MONTHS_SHORT[m]}`;
};

export const fmtWeekday = (s) => WEEKDAYS[weekdayIndex(s)];

export const fmtRange = (a, b) => {
  if (a === b) return fmtLong(a);
  const A = parseKey(a);
  const B = parseKey(b);
  if (A.y === B.y && A.m === B.m) return `${A.d} – ${B.d} ${MONTHS[B.m]} ${B.y}`;
  if (A.y === B.y) return `${A.d} ${MONTHS[A.m]} – ${B.d} ${MONTHS[B.m]} ${B.y}`;
  return `${fmtLong(a)} – ${fmtLong(b)}`;
};

/* ─── Saat ─── */

export const timeToMin = (t) => {
  if (!/^\d{1,2}:\d{2}$/.test(t || '')) return null;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export const minToTime = (min) => {
  const c = Math.max(0, Math.min(24 * 60, Math.round(min)));
  return `${pad(Math.floor(c / 60) % 24)}:${pad(c % 60)}`;
};

/* ─── Dönem yardımcıları ─── */

export const monthStart = (key) => { const { y, m } = parseKey(key); return toKey(y, m, 1); };
export const monthEnd = (key) => { const { y, m } = parseKey(key); return toKey(y, m, daysInMonth(y, m)); };

/** ISO 8601 hafta numarası (haftalar Pazartesi başlar) */
export const isoWeek = (s) => {
  const thursday = addDays(s, 3 - weekdayIndex(s));
  const { y } = parseKey(thursday);
  return Math.floor(diffDays(toKey(y, 0, 1), thursday) / 7) + 1;
};

const isFullMonths = (a, b) => a === monthStart(a) && b === monthEnd(b);
const isFullYears = (a, b) => a.endsWith('-01-01') && b.endsWith('-12-31');

/** Sayfa başlığında kullanılan kısa dönem adı: "Aralık 2026", "2027", "7 – 13 Aralık 2026" */
export const periodLabel = (a, b) => {
  const A = parseKey(a);
  const B = parseKey(b);
  if (a === b) return fmtLong(a);
  if (isFullYears(a, b)) return A.y === B.y ? String(A.y) : `${A.y} – ${B.y}`;
  if (isFullMonths(a, b)) {
    if (A.y === B.y && A.m === B.m) return `${MONTHS[A.m]} ${A.y}`;
    if (A.y === B.y) return `${MONTHS[A.m]} – ${MONTHS[B.m]} ${B.y}`;
    return `${MONTHS[A.m]} ${A.y} – ${MONTHS[B.m]} ${B.y}`;
  }
  return fmtRange(a, b);
};

/**
 * Aralığı bir "dönem" ileri ya da geri kaydırır: tam aylar ay ay, tam yıllar yıl yıl,
 * diğer her şey kendi gün sayısı kadar (hafta → sonraki hafta) ilerler.
 */
export const shiftRange = (a, b, dir) => {
  const A = parseKey(a);
  const B = parseKey(b);
  let next;
  if (isFullYears(a, b)) {
    const n = (B.y - A.y + 1) * dir;
    next = { startDate: toKey(A.y + n, 0, 1), endDate: toKey(B.y + n, 11, 31) };
  } else if (isFullMonths(a, b)) {
    const n = ((B.y - A.y) * 12 + B.m - A.m + 1) * dir;
    const s = addMonths(a, n);
    next = { startDate: s, endDate: monthEnd(addMonths(monthStart(b), n)) };
  } else {
    const n = spanDays(a, b) * dir;
    next = { startDate: addDays(a, n), endDate: addDays(b, n) };
  }
  return isValidKey(next.startDate) && isValidKey(next.endDate) ? next : { startDate: a, endDate: b };
};

/** "10 gün", "90 gün · ≈ 3 ay", "18.263 gün · ≈ 50 yıl" */
export const spanText = (a, b) => {
  const n = spanDays(a, b);
  if (n < 60) return `${n} gün`;
  if (n < 730) return `${n} gün · ≈ ${Math.round(n / 30.44)} ay`;
  const y = n / 365.25;
  const yy = y < 10 ? String(Math.round(y * 10) / 10).replace('.', ',') : String(Math.round(y));
  return `${n.toLocaleString('tr-TR')} gün · ≈ ${yy} yıl`;
};

/** Tarih yazılmayan girdilerde varsayılan gün: plan aralığındaki bugün, yoksa aralığın ilk günü */
export const defaultDay = (meta, today) => (today >= meta.startDate && today <= meta.endDate ? today : meta.startDate);
