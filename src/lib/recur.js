/**
 * Tekrarlayan görevler.
 * item.repeat = { freq: 'daily' | 'weekly' | 'monthly' | 'yearly', days?: [0..6], until?: 'YYYY-MM-DD' }
 * `days` yalnızca haftalık tekrarda kullanılır (Pazartesi = 0).
 * Görevin startDate'i ilk gerçekleşmedir; süresi (endDate - startDate) her tekrarda korunur.
 */
import {
  addDays, diffDays, parseKey, toKey, daysInMonth, weekdayIndex, startOfWeek, isValidKey,
  WEEKDAYS, MONTHS
} from './dates.js';

export const FREQS = ['daily', 'weekly', 'monthly', 'yearly'];
const WORKDAYS = '0,1,2,3,4';
const WEEKEND = '5,6';

export const cleanRepeat = (repeat, startDate) => {
  if (!repeat || !FREQS.includes(repeat.freq)) return null;
  const out = { freq: repeat.freq };
  if (repeat.freq === 'weekly') {
    const days = [...new Set((Array.isArray(repeat.days) ? repeat.days : []).map(Number))]
      .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      .sort((a, b) => a - b);
    out.days = days.length ? days : [weekdayIndex(startDate)];
  }
  if (isValidKey(repeat.until) && repeat.until >= startDate) out.until = repeat.until;
  return out;
};

/** "Her gün", "Hafta içi", "Her salı ve perşembe", "Her ayın 5'inde", "Her yıl 12 Mart" */
export const repeatText = (item) => {
  const r = item.repeat;
  if (!r) return '';
  const { d, m } = parseKey(item.startDate);
  if (r.freq === 'daily') return 'Her gün';
  if (r.freq === 'monthly') return `Her ayın ${d}. günü`;
  if (r.freq === 'yearly') return `Her yıl ${d} ${MONTHS[m]}`;
  const days = r.days?.length ? r.days : [weekdayIndex(item.startDate)];
  const key = days.join(',');
  if (key === WORKDAYS) return 'Hafta içi';
  if (key === WEEKEND) return 'Hafta sonları';
  if (days.length === 7) return 'Her gün';
  const names = days.map((i) => WEEKDAYS[i].toLocaleLowerCase('tr-TR'));
  const last = names.pop();
  return `Her ${names.length ? `${names.join(', ')} ve ${last}` : last}`;
};

/** Neredeyse her güne düşen tekrarlar uzun görünümlerde işaretlenmez (gürültü olur) */
export const isDense = (item) =>
  item.repeat?.freq === 'daily' || (item.repeat?.freq === 'weekly' && (item.repeat.days?.length || 1) >= 4);

const occurrenceStarts = (item, from, to) => {
  const r = item.repeat;
  const first = item.startDate;
  const last = r.until && r.until < to ? r.until : to;
  const out = [];
  if (last < from) return out;
  const push = (day) => { if (day >= first && day >= from && day <= last) out.push(day); };

  if (r.freq === 'daily') {
    for (let day = first > from ? first : from; day <= last; day = addDays(day, 1)) push(day);
  } else if (r.freq === 'weekly') {
    const days = r.days?.length ? r.days : [weekdayIndex(first)];
    for (let week = startOfWeek(first > from ? first : from); week <= last; week = addDays(week, 7)) {
      days.forEach((i) => push(addDays(week, i)));
    }
  } else {
    const A = parseKey(first);
    const F = parseKey(from > first ? from : first);
    const L = parseKey(last);
    const yearly = r.freq === 'yearly';
    let y = F.y;
    let m = yearly ? A.m : F.m;
    while (y < L.y || (y === L.y && m <= L.m)) {
      // Ayda o gün yoksa (31, 29 Şubat) ayın son gününe düşer
      push(toKey(y, m, Math.min(A.d, daysInMonth(y, m))));
      if (yearly) y += 1;
      else { m += 1; if (m > 11) { m = 0; y += 1; } }
    }
  }
  return out;
};

/**
 * [from, to] aralığına dokunan tüm gerçekleşmeler.
 * Dönüş: görevin kopyaları; her biri { start, end, key } taşır.
 */
export const expandItems = (items, from, to) => {
  const out = [];
  items.forEach((item) => {
    const length = Math.max(0, diffDays(item.startDate, item.endDate));
    if (!item.repeat) {
      if (item.startDate <= to && item.endDate >= from) {
        out.push({ ...item, start: item.startDate, end: item.endDate, key: item.id });
      }
      return;
    }
    const back = isValidKey(addDays(from, -length)) ? addDays(from, -length) : from;
    occurrenceStarts(item, back, to).forEach((start) => {
      const end = addDays(start, length);
      if (end >= from) out.push({ ...item, start, end, key: `${item.id}@${start}` });
    });
  });
  return out;
};
