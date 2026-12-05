/**
 * Tek satırdan görev: "yarın 14:00 diş randevusu #sağlık"
 *
 * Tanınan ifadeler metinden ayıklanır, geriye kalan başlık olur. Her adım eşleştiği
 * bölümü boşlukla örter; böylece aynı parça iki kez yorumlanmaz.
 *
 *   tarih    bugün · yarın · öbür gün · 3 gün sonra · haftaya salı · cuma · 5 aralık
 *            3-9 ağustos · 28 aralık - 3 ocak · 20.12 · 15/01/2027
 *   saat     14:00 · 14.30 · saat 15 · 14:00-15:30 · akşam 8 · sabah 7 buçuk
 *   tekrar   her gün · hafta içi · her salı ve perşembe · salıları · her ayın 5'i · her yıl
 *            … 30 haziran'a kadar
 *   diğer    #kategori · ! (kilometre taşı) · not: (yapışkan not)
 */
import {
  addDays, addMonths, weekdayIndex, startOfWeek, toKey, parseKey, daysInMonth, isValidKey, monthEnd,
  timeToMin, minToTime
} from './dates.js';

const MONTH_WORDS = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const DAY_WORDS = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'];

const MONTH = `(${MONTH_WORDS.join('|')})`;
// Uzun adlar önce: "pazartesi" "pazar"dan, "cumartesi" "cuma"dan önce denenmeli
const DAY = '(pazartesi|cumartesi|çarşamba|perşembe|pazar|salı|cuma)';
/** Kesme işaretli ekler: 15'te, aralık'ta */
const SUF = "(?:['’]\\p{L}+)?";
const B = '(?<![\\p{L}\\p{N}])';
const E = '(?![\\p{L}\\p{N}])';
const SEP = '\\s*(?:[-–—]|ile)\\s*';

const re = (body) => new RegExp(`${B}(?:${body})${E}`, 'du');
const lower = (s) => s.toLocaleLowerCase('tr-TR');

const monthNo = (word) => MONTH_WORDS.indexOf(word);
const dayNo = (word) => DAY_WORDS.indexOf(word);
const clock = (h, m = 0) => (h <= 23 && m <= 59 ? minToTime(h * 60 + m) : null);

/** Yıl yazılmadıysa `from`dan sonraki ilk uygun yıl */
const resolveDate = (d, m, y, from) => {
  if (m < 0 || m > 11 || d < 1) return null;
  if (y !== undefined) {
    const year = y < 100 ? 2000 + y : y;
    const key = toKey(year, m, d);
    return isValidKey(key) ? key : null;
  }
  const start = parseKey(from).y;
  for (let year = start; year <= start + 4; year++) {
    if (d > daysInMonth(year, m)) continue;
    const key = toKey(year, m, d);
    if (key >= from) return key;
  }
  return null;
};

/** `from` dahil ilk istenen hafta günü */
const nextWeekday = (from, index) => addDays(from, (index - weekdayIndex(from) + 7) % 7);

/** Günün bölümüne göre 12 saatlik ifadeyi 24 saate çevirir */
const byPart = (part, hour) => {
  if (hour > 12) return hour;
  if (part === 'sabah') return hour === 12 ? 0 : hour;
  if (part === 'öğlen' || part === 'öğle') return hour < 6 ? hour + 12 : hour;
  if (part === 'öğleden sonra' || part === 'akşam') return hour === 12 ? 12 : hour + 12;
  if (part === 'gece') return hour === 12 ? 0 : hour >= 6 ? hour + 12 : hour;
  return hour;
};

/**
 * @param {string} input
 * @param {{ today: string, fallback?: string, categories?: {id:string,name:string}[] }} options
 *   fallback: tarih yazılmadığında kullanılacak gün
 */
export const parseQuick = (input, { today, fallback = today, categories = [] }) => {
  const raw = String(input || '').normalize('NFC').slice(0, 500);
  // tr-TR küçültmesi uzunluğu korur; konumlar iki metinde de aynıdır
  let low = lower(raw);
  const keep = [...Array(raw.length).keys()].map(() => true);

  const out = {
    kind: 'task', title: '', startDate: '', endDate: '', startTime: '', endTime: '',
    categoryId: '', newCategory: '', milestone: false, repeat: null, dated: false
  };

  /** Eşleşirse işleyiciyi çağırır; işleyici false dönmezse bölüm metinden çıkarılır */
  const take = (pattern, handler) => {
    const match = pattern.exec(low);
    if (!match) return false;
    if (handler(match) === false) return false;
    const a = match.index;
    const b = a + match[0].length;
    for (let i = a; i < b; i++) keep[i] = false;
    low = low.slice(0, a) + ' '.repeat(b - a) + low.slice(b);
    return true;
  };
  const takeAll = (pattern, handler) => { let guard = 0; while (take(pattern, handler) && guard++ < 8); };

  /* ── Tür, kategori, önem ── */
  take(/^\s*not\s*:/u, () => { out.kind = 'note'; });
  takeAll(/#([\p{L}\p{N}_&-]+)/u, (m) => {
    const tag = m[1].replace(/[_-]+/g, ' ');
    const squash = (s) => lower(s).replace(/[^\p{L}\p{N}]/gu, '');
    const want = squash(tag);
    const found = categories.find((c) => squash(c.name) === want)
      || categories.find((c) => squash(c.name).startsWith(want))
      || categories.find((c) => lower(c.name).split(/[^\p{L}\p{N}]+/u).some((w) => w.startsWith(want)));
    if (found) { out.categoryId = found.id; out.newCategory = ''; return; }
    const original = raw.slice(m.index + 1, m.index + m[0].length).replace(/[_-]+/g, ' ');
    out.newCategory = original.charAt(0).toLocaleUpperCase('tr-TR') + original.slice(1);
    out.categoryId = '';
  });
  takeAll(/(?<=^|\s)!{1,3}(?=\s|$)|(?<=\p{L})\s*!{1,3}\s*$/u, () => { out.milestone = true; });

  /* ── Açık yazılmış saatler (tarihlerden önce: "saat 20.12") ── */
  const setTimes = (start, end) => {
    if (!start || out.startTime) return false;
    out.startTime = start;
    out.endTime = end && timeToMin(end) > timeToMin(start) ? end : '';
    return true;
  };
  const tail = `${SUF}(?:\\s*(?:arası(?:nda)?|gibi))?(?:\\s+günü)?`;
  const half = '(\\s+buçuk(?:ta|ğu)?)?';

  take(re(`(sabah|öğleden sonra|öğlen|öğle|akşam|gece)(?:\\s+saat)?\\s+(\\d{1,2})(?:[:.](\\d{2}))?${SUF}${half}(?:${SEP}(\\d{1,2})(?:[:.](\\d{2}))?${tail})?`), (m) => {
    const h = byPart(m[1], Number(m[2]));
    const start = clock(h, m[4] ? 30 : Number(m[3] || 0));
    let end = null;
    if (m[5]) {
      const minutes = Number(m[6] || 0);
      const mine = start && timeToMin(start);
      end = [byPart(m[1], Number(m[5])), Number(m[5])].map((hh) => clock(hh, minutes)).find((t) => t && timeToMin(t) > mine) || null;
    }
    return setTimes(start, end);
  });
  take(re(`saat\\s+(\\d{1,2})(?:[:.](\\d{2}))?${SUF}${half}(?:${SEP}(\\d{1,2})(?:[:.](\\d{2}))?${tail})?`), (m) => {
    const start = clock(Number(m[1]), m[3] ? 30 : Number(m[2] || 0));
    const end = m[4] ? clock(Number(m[4]), Number(m[5] || 0)) : null;
    return setTimes(start, end);
  });
  take(re(`(\\d{1,2}):(\\d{2})${SUF}(?:${SEP}(\\d{1,2})[:.](\\d{2}))?${tail}`), (m) =>
    setTimes(clock(Number(m[1]), Number(m[2])), m[3] ? clock(Number(m[3]), Number(m[4])) : null));

  /* ── Tekrar bitişi: "… kadar" ── */
  let until = '';
  const YEAR = '(?:\\s+(\\d{4}))?';
  take(re(`${MONTH}${YEAR}\\s+sonuna\\s+kadar`), (m) => {
    const first = resolveDate(1, monthNo(m[1]), m[2] && Number(m[2]), `${today.slice(0, 7)}-01`);
    if (!first) return false;
    until = monthEnd(first);
  });
  take(re(`(\\d{1,2})\\s+${MONTH}${YEAR}${SUF}\\s+kadar`), (m) => {
    until = resolveDate(Number(m[1]), monthNo(m[2]), m[3] && Number(m[3]), today) || '';
    return !!until;
  });
  take(re(`(\\d{1,2})[./](\\d{1,2})(?:[./](\\d{2,4}))?${SUF}\\s+kadar`), (m) => {
    until = resolveDate(Number(m[1]), Number(m[2]) - 1, m[3] && Number(m[3]), today) || '';
    return !!until;
  });

  /* ── Tekrar ── */
  let weekdays = null;
  let monthDay = 0;
  const repeatAs = (freq) => { if (out.repeat) return false; out.repeat = { freq }; return true; };

  take(re('(?:her\\s+)?hafta\\s*içi(?:\\s+her\\s*gün)?'), () => { if (!repeatAs('weekly')) return false; weekdays = [0, 1, 2, 3, 4]; });
  take(re('her\\s+hafta\\s*sonu|hafta\\s*sonları'), () => { if (!repeatAs('weekly')) return false; weekdays = [5, 6]; });
  take(re(`her\\s+ayın?\\s+(\\d{1,2})${SUF}(?:\\s*(?:inde|ünde|unda|ında|i|ü|u|ı|\\.?\\s*gün(?:ü|ünde)?))?`), (m) => {
    const d = Number(m[1]);
    if (d < 1 || d > 31 || !repeatAs('monthly')) return false;
    monthDay = d;
  });
  const list = `${DAY}(?:(?:\\s*,\\s*|\\s+ve\\s+|\\s+)(?:her\\s+)?${DAY})*`;
  take(re(`her\\s+(?:hafta\\s+)?${list}(?:\\s+gün(?:ü|leri))?`), (m) => {
    if (!repeatAs('weekly')) return false;
    weekdays = [...m[0].matchAll(new RegExp(DAY, 'gu'))].map((x) => dayNo(x[1]));
  });
  const plural = '(pazartesileri|cumartesileri|çarşambaları|perşembeleri|pazarları|salıları|cumaları)';
  take(re(`${plural}(?:(?:\\s*,\\s*|\\s+ve\\s+)${plural})*`), (m) => {
    if (!repeatAs('weekly')) return false;
    weekdays = [...m[0].matchAll(new RegExp(plural, 'gu'))].map((x) => dayNo(x[1].replace(/l[ae]r[ıi]$/u, '')));
  });
  take(re('her\\s*gün|günlük\\s+olarak'), () => repeatAs('daily'));
  take(re('her\\s+hafta|haftalık\\s+olarak'), () => repeatAs('weekly'));
  take(re('her\\s+ay|aylık\\s+olarak'), () => repeatAs('monthly'));
  take(re('her\\s+(?:yıl|sene)|yıllık\\s+olarak'), () => repeatAs('yearly'));

  /* ── Tarihler ── */
  let start = '';
  let end = '';
  const dates = (a, b) => {
    if (start || !a) return false;
    start = a;
    end = b || '';
    return true;
  };

  // 28 aralık - 3 ocak
  take(re(`(\\d{1,2})\\s+${MONTH}${YEAR}${SUF}${SEP}(\\d{1,2})\\s+${MONTH}${YEAR}${tail}`), (m) => {
    const explicit = m[3] ? Number(m[3]) : undefined;
    // Önce bitiş çözülür (bugünden sonraki ilk uygun tarih); başlangıç onunla aynı yıla,
    // olmuyorsa bir önceki yıla düşer. Böylece süren bir aralık geleceğe kaymaz.
    const b = resolveDate(Number(m[4]), monthNo(m[5]), m[6] ? Number(m[6]) : explicit, today);
    if (!b) return false;
    const by = parseKey(b).y;
    const same = resolveDate(Number(m[1]), monthNo(m[2]), explicit ?? by, today);
    const a = explicit !== undefined || (same && same <= b) ? same : resolveDate(Number(m[1]), monthNo(m[2]), by - 1, today);
    return a && b >= a ? dates(a, b) : false;
  });
  // 3-9 ağustos
  take(re(`(\\d{1,2})${SEP}(\\d{1,2})\\s+${MONTH}${YEAR}${tail}`), (m) => {
    const month = monthNo(m[3]);
    const year = m[4] && Number(m[4]);
    // Süren bir aralık ("28-30 kasım" ayın 29'unda yazılırsa) bu yılda kalır
    const b = resolveDate(Number(m[2]), month, year, today);
    const a = b && resolveDate(Number(m[1]), month, parseKey(b).y, today);
    return a && a <= b ? dates(a, b) : false;
  });
  take(re(`(\\d{1,2})\\s+${MONTH}${YEAR}${SUF}`), (m) =>
    dates(resolveDate(Number(m[1]), monthNo(m[2]), m[3] && Number(m[3]), today)));

  const NUM = '(\\d{1,2})[./](\\d{1,2})(?:[./](\\d{4}|\\d{2}))?';
  const looksDate = (d, m) => Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31;
  take(re(`${NUM}${SUF}${SEP}${NUM}${tail}`), (m) => {
    if (!looksDate(m[1], m[2]) || !looksDate(m[4], m[5])) return false;
    const a = resolveDate(Number(m[1]), Number(m[2]) - 1, m[3] && Number(m[3]), today);
    const b = a && resolveDate(Number(m[4]), Number(m[5]) - 1, m[6] && Number(m[6]), a);
    return b ? dates(a, b) : false;
  });
  take(re(`${NUM}${SUF}`), (m) => {
    if (!looksDate(m[1], m[2])) return false;
    return dates(resolveDate(Number(m[1]), Number(m[2]) - 1, m[3] && Number(m[3]), today));
  });

  take(re('bugün'), () => dates(today));
  take(re('yarından\\s+sonra|öbür\\s+gün|ertesi\\s+gün'), () => dates(addDays(today, 2)));
  take(re('yarın'), () => dates(addDays(today, 1)));
  take(re(`(\\d{1,4})\\s+(gün|hafta|ay|yıl)\\s+sonra`), (m) => {
    const n = Number(m[1]);
    const key = m[2] === 'gün' ? addDays(today, n) : m[2] === 'hafta' ? addDays(today, n * 7)
      : addMonths(today, m[2] === 'ay' ? n : n * 12);
    return isValidKey(key) ? dates(key) : false;
  });
  take(re(`(?:haftaya|gelecek\\s+hafta|önümüzdeki\\s+hafta)(?:\\s+${DAY})?(?:\\s+günü)?`), (m) =>
    dates(m[1] ? addDays(startOfWeek(today), 7 + dayNo(m[1])) : addDays(today, 7)));
  let keepWord = null;
  take(re(`(?:(gelecek|önümüzdeki|bu)\\s+)?${DAY}(?:\\s+günü)?(?:${SEP}${DAY}(?:\\s+günü)?)?${SUF}`), (m) => {
    const base = m[1] === 'gelecek' ? addDays(startOfWeek(today), 7) : today;
    const a = nextWeekday(base, dayNo(m[2]));
    if (!dates(a, m[3] ? nextWeekday(a, dayNo(m[3])) : '')) return false;
    // "pazar kahvaltısı", "cuma namazı": gün adı başlığın parçası da olabilir
    const after = low.slice(m.index + m[0].length);
    if (!m[1] && !m[3] && m[0].length === m[2].length && /^\s+\p{L}*(?:sı|si|su|sü)(?![\p{L}\p{N}])/u.test(after)) {
      keepWord = [m.indices[2][0], m.indices[2][1]];
    }
    return true;
  });
  if (keepWord) for (let i = keepWord[0]; i < keepWord[1]; i++) keep[i] = true;

  /* ── Kalan sayılı saatler: 14.30, 14-16 arası ── */
  take(re(`(\\d{1,2})\\.(\\d{2})${SUF}(?:${SEP}(\\d{1,2})[.:](\\d{2}))?${tail}`), (m) =>
    setTimes(clock(Number(m[1]), Number(m[2])), m[3] ? clock(Number(m[3]), Number(m[4])) : null));
  take(re(`(\\d{1,2})${SEP}(\\d{1,2})\\s+arası(?:nda)?`), (m) => setTimes(clock(Number(m[1])), clock(Number(m[2]))));

  /* ── Tarih ve tekrarı birleştir ── */
  out.dated = !!start;
  const origin = start || fallback;
  if (out.repeat) {
    if (out.repeat.freq === 'weekly') {
      const days = [...new Set(weekdays || [weekdayIndex(origin)])].sort((a, b) => a - b);
      out.repeat.days = days;
      start = days.map((d) => nextWeekday(origin, d)).sort()[0];
      end = '';
    } else if (monthDay) {
      const { y, m } = parseKey(origin);
      for (let i = 0; i < 14 && !start; i++) {
        const p = parseKey(addMonths(toKey(y, m, 1), i));
        if (monthDay <= daysInMonth(p.y, p.m) && toKey(p.y, p.m, monthDay) >= origin) start = toKey(p.y, p.m, monthDay);
      }
    }
  }
  out.startDate = start || origin;
  out.endDate = end && end >= out.startDate ? end : out.startDate;
  if (out.repeat && until && until >= out.startDate) out.repeat.until = until;
  // Tekrar yoksa "… kadar" bir bitiş tarihidir: bugünden o güne süren iş
  if (!out.repeat && until) {
    out.startDate = start || (today <= until ? today : until);
    out.endDate = until >= out.startDate ? until : out.startDate;
    out.dated = true;
  }

  /* ── Başlık: kalan metin ── */
  let title = Array.from({ length: raw.length }, (_, i) => (keep[i] ? raw[i] : ' ')).join('');
  title = title
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:.\-–—]+|[\s,;:\-–—]+$/g, '')
    .replace(/^(?:günü|tarihinde|saatinde)\s+/iu, '')
    .replace(/\s+(?:tarihinde|saatinde|saat)$/iu, '')
    .trim();
  out.title = title ? title.charAt(0).toLocaleUpperCase('tr-TR') + title.slice(1) : '';
  return out;
};
