/**
 * Veri çıktıları: JSON yedeği, CSV, takvim (.ics).
 * `build*` işlevleri saf metin üretir (testlerde doğrudan çalışır); `export*` işlevleri indirir.
 * PDF ve görsel çıktıları `src/print/output.js` içindedir.
 */
import Papa from 'papaparse';
import { addDays, diffDays, timeToMin, minToTime, weekdayIndex, parseKey } from './dates.js';
import { repeatText } from './recur.js';

/* ─────────────── Yardımcılar ─────────────── */

export const slugify = (text) =>
  String(text || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 50);

export const fileBase = (meta) => `planlarken-${slugify(meta.title) || 'plan'}`;

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

/* ─────────────── JSON ─────────────── */

export const exportJson = (data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  downloadBlob(blob, `${fileBase(data.meta)}.json`);
};

/* ─────────────── CSV ─────────────── */

// Excel/Sheets'te formül enjeksiyonunu önle
export const safeCell = (v) => {
  const s = String(v ?? '');
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};

export const buildCsv = (data) => {
  const cat = Object.fromEntries(data.categories.map((c) => [c.id, c.name]));
  const rows = [
    ...data.items.map((i) => ({
      'Tür': 'Görev',
      'Başlık': safeCell(i.title),
      'Kategori': safeCell(cat[i.categoryId] || ''),
      'Başlangıç': i.startDate,
      'Bitiş': i.endDate,
      'Başlangıç Saati': i.startTime || '',
      'Bitiş Saati': i.endTime || '',
      'Tekrar': i.repeat ? repeatText(i) : '',
      'Tekrar Bitişi': i.repeat?.until || '',
      'Kilometre Taşı': i.milestone ? 'Evet' : 'Hayır',
      'Tamamlandı': i.completed ? 'Evet' : 'Hayır',
      'Not': safeCell(i.notes)
    })),
    ...data.notes.map((n) => ({
      'Tür': 'Not',
      'Başlık': safeCell(n.text),
      'Kategori': '',
      'Başlangıç': n.date,
      'Bitiş': n.date,
      'Başlangıç Saati': n.time || '',
      'Bitiş Saati': '',
      'Tekrar': '',
      'Tekrar Bitişi': '',
      'Kilometre Taşı': '',
      'Tamamlandı': '',
      'Not': ''
    }))
  ];
  if (rows.length === 0) return null;
  // UTF-8 BOM: Excel'in Türkçe karakterleri doğru okuması için
  return `\uFEFF${Papa.unparse(rows, { quotes: true })}`;
};

export const exportCsv = (data) => {
  const csv = buildCsv(data);
  if (!csv) return false;
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${fileBase(data.meta)}.csv`);
  return true;
};

/* ─────────────── ICS (takvim) ─────────────── */

// Satır sonu dışındaki kontrol karakterleri (yalnız CR dahil) atılır: aksi hâlde başka bir özellik satırı enjekte edilebilir
const icsEscape = (s) => String(s ?? '')
  .replace(/\r\n|\r/g, '\n')
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0009\u000B-\u001F\u007F\u2028\u2029]/g, '')
  .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const icsUid = (id) => String(id).replace(/[^\w.-]/g, '_');

// RFC 5545: 75 oktet sınırı — çok baytlı karakterleri bölmeden katla
export const fold = (line) => {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 74) return line;
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > (out.length === 0 ? 74 : 73)) { out.push(cur); cur = ch; bytes = b; } else { cur += ch; bytes += b; }
  }
  out.push(cur);
  return out.join('\r\n ');
};

const compact = (d) => d.replace(/-/g, '');
const dt = (date, t) => `${compact(date)}T${t.replace(':', '')}00`;
const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

/** Tekrar kuralı ve ilk gerçekleşmenin tarihi */
export const recurrence = (item) => {
  const r = item.repeat;
  if (!r) return null;
  let first = item.startDate;
  let rule = '';
  if (r.freq === 'daily') {
    rule = 'FREQ=DAILY';
  } else if (r.freq === 'weekly') {
    const days = r.days?.length ? [...r.days].sort((a, b) => a - b) : [weekdayIndex(first)];
    // DTSTART kuralla uyuşmalı: ilk eşleşen güne ilerlet
    for (let i = 0; i < 7 && !days.includes(weekdayIndex(first)); i++) first = addDays(first, 1);
    rule = `FREQ=WEEKLY;BYDAY=${days.map((d) => BYDAY[d]).join(',')}`;
  } else if (r.freq === 'monthly') {
    const { d } = parseKey(first);
    // 29–31. günler kısa aylarda ayın son gününe düşer
    rule = d >= 29
      ? `FREQ=MONTHLY;BYMONTHDAY=${Array.from({ length: d - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1`
      : `FREQ=MONTHLY;BYMONTHDAY=${d}`;
  } else {
    const { m, d } = parseKey(first);
    rule = m === 1 && d === 29 ? 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1' : 'FREQ=YEARLY';
  }
  return { rule, first, until: r.until || '' };
};

export const buildIcs = (data, now = new Date()) => {
  const cat = Object.fromEntries(data.categories.map((c) => [c.id, c.name]));
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Planlarken//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEscape(data.meta.title || 'Planlarken')}`
  ];
  const header = lines.length;

  const event = ({ uid, summary, start, end, allDay, description, category, rrule }) => {
    lines.push('BEGIN:VEVENT', `UID:${icsUid(uid)}@planlarken`, `DTSTAMP:${stamp}`);
    if (allDay) lines.push(`DTSTART;VALUE=DATE:${compact(start)}`, `DTEND;VALUE=DATE:${compact(end)}`);
    else lines.push(`DTSTART:${start}`, `DTEND:${end}`);
    if (rrule) lines.push(`RRULE:${rrule}`);
    lines.push(`SUMMARY:${icsEscape(summary)}`);
    if (category) lines.push(`CATEGORIES:${icsEscape(category)}`);
    if (description) lines.push(`DESCRIPTION:${icsEscape(description)}`);
    lines.push('END:VEVENT');
  };

  data.items.forEach((i) => {
    const s = timeToMin(i.startTime);
    const summary = `${i.milestone ? '◆ ' : ''}${i.title}`;
    const rec = recurrence(i);
    const length = Math.max(0, diffDays(i.startDate, i.endDate));
    const start = rec ? rec.first : i.startDate;
    const end = addDays(start, length);
    const until = (timed) => (rec?.until ? `;UNTIL=${compact(rec.until)}${timed ? 'T235959' : ''}` : '');

    if (s !== null) {
      let e = timeToMin(i.endTime);
      if (e === null || (length === 0 && e <= s)) e = Math.min(24 * 60 - 1, s + 60);
      event({
        uid: i.id, summary, category: cat[i.categoryId], description: i.notes,
        start: dt(start, minToTime(s)), end: dt(end, minToTime(e)), allDay: false,
        rrule: rec ? rec.rule + until(true) : ''
      });
    } else {
      // Tüm gün etkinliklerinde DTEND "dahil değil" olduğundan bir gün eklenir
      event({
        uid: i.id, summary, category: cat[i.categoryId], description: i.notes,
        start, end: addDays(end, 1), allDay: true, rrule: rec ? rec.rule + until(false) : ''
      });
    }
  });

  data.notes.forEach((n) => {
    const s = timeToMin(n.time);
    if (s !== null) {
      event({ uid: n.id, summary: n.text, start: dt(n.date, minToTime(s)), end: dt(n.date, minToTime(Math.min(24 * 60 - 1, s + 30))), allDay: false });
    } else {
      event({ uid: n.id, summary: n.text, start: n.date, end: addDays(n.date, 1), allDay: true });
    }
  });

  if (lines.length <= header) return null;
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
};

export const exportIcs = (data) => {
  const body = buildIcs(data);
  if (!body) return false;
  downloadBlob(new Blob([body], { type: 'text/calendar;charset=utf-8' }), `${fileBase(data.meta)}.ics`);
  return true;
};
