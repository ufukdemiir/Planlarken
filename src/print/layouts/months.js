/**
 * Ay blokları: 1–18 ay için küçük takvimler; altında (ya da yanında) o ayın listesi,
 * kalan satırlar elle yazmak için boş bırakılır.
 */
import { Sheet } from '../sheet.js';
import {
  monthsBetween, daysInMonth, toKey, weekdayIndex, addDays, parseKey, MONTHS, WEEKDAYS_SHORT, WEEKDAYS_MINI
} from '../../lib/dates.js';
import { isDense, repeatText } from '../../lib/recur.js';
import { readableOn } from '../../lib/style.js';
import { holidayRuns } from '../../lib/holidays.js';
import { marker, moreLabel, dayColor, isWeekend, digest, catOf } from '../parts.js';

export const monthsGrid = (n, landscape) => {
  const table = landscape
    ? [[1, 1], [2, 1], [3, 1], [4, 1], [3, 2], [3, 2], [4, 2], [4, 2], [5, 2], [5, 2], [4, 3], [4, 3], [5, 3], [5, 3], [5, 3], [6, 3], [6, 3], [6, 3]]
    : [[1, 1], [1, 2], [1, 3], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [3, 3], [3, 4], [3, 4], [3, 4], [3, 5], [3, 5], [3, 5], [3, 6], [3, 6], [3, 6]];
  const [cols, rows] = table[Math.min(18, Math.max(1, n)) - 1];
  return { cols, rows };
};

/** Ayın takvimde kapladığı hafta satırı sayısı (4–6) */
const weeksIn = ({ y, m }) => Math.ceil((weekdayIndex(toKey(y, m, 1)) + daysInMonth(y, m)) / 7);

const miniCalendar = (sheet, ctx, x, y, w, h, { y: year, m }, page, weeks) => {
  const { u, theme } = ctx;
  const cw = w / 7;
  const headH = Math.min(u * 1.5, h * 0.14);
  const rowH = (h - headH) / weeks;
  const size = Math.min(u * 1.55, rowH * 0.46, cw * 0.44);
  const letters = cw > u * 3.6 ? WEEKDAYS_SHORT : WEEKDAYS_MINI;
  letters.forEach((l, i) => {
    sheet.text(x + cw * (i + 0.5), y + headH * 0.68, l, {
      face: ctx.face(700), size: Math.min(u * 0.82, cw * 0.4), fill: i >= 5 ? theme.accent : theme.muted, anchor: 'middle'
    });
  });
  sheet.line(x, y + headH, x + w, y + headH, { stroke: theme.line, sw: 0.25 });

  const first = toKey(year, m, 1);
  const offset = weekdayIndex(first);
  const from = first > page.from ? first : page.from;
  const monthLast = toKey(year, m, daysInMonth(year, m));
  const to = monthLast < page.to ? monthLast : page.to;
  const entries = from <= to ? ctx.entries(from, to).filter((e) => !(e.repeat && isDense(e))) : [];
  const notes = from <= to ? ctx.notes(from, to) : [];

  for (let d = 1; d <= daysInMonth(year, m); d++) {
    const date = addDays(first, d - 1);
    const slot = offset + d - 1;
    const cx = x + cw * (slot % 7);
    const cy = y + headH + rowH * Math.floor(slot / 7);
    const active = date >= page.from && date <= page.to;
    if (!active || isWeekend(ctx, date)) sheet.rect(cx + 0.15, cy + 0.15, cw - 0.3, rowH - 0.3, { fill: theme.shade });
    const here = active ? entries.filter((e) => e.start <= date && e.end >= date) : [];
    const dayNotes = active ? notes.filter((n) => n.date === date) : [];
    const milestone = here.find((e) => e.milestone && e.start === date);
    const mid = cx + cw / 2;
    const base = cy + rowH * 0.42 + size * 0.36;
    let fill = active ? dayColor(ctx, date) : theme.muted;
    if (milestone) {
      sheet.circle(mid, cy + rowH * 0.42, Math.min(cw, rowH) * 0.36, { fill: theme.accent });
      fill = readableOn(theme.accent);
    }
    sheet.text(mid, base, String(d), { face: ctx.face(active ? 700 : 400), size, fill, anchor: 'middle' });
    const marks = [...here.filter((e) => e !== milestone).map((e) => catOf(ctx, e)), ...dayNotes.map((n) => ({ color: n.color, index: 3 }))].slice(0, 3);
    const dot = Math.min(u * 0.55, rowH * 0.16, cw * 0.18);
    marks.forEach((cat, i) => {
      marker(sheet, ctx, mid + (i - (marks.length - 1) / 2) * dot * 1.35, cy + rowH * 0.84, dot, cat);
    });
  }
};

const agenda = (sheet, ctx, x, y, w, h, { y: year, m }, page) => {
  const { u, theme } = ctx;
  const first = toKey(year, m, 1);
  const last = toKey(year, m, daysInMonth(year, m));
  const from = first > page.from ? first : page.from;
  const to = last < page.to ? last : page.to;
  const rowH = u * 1.75;
  const count = Math.floor(h / rowH);
  if (from > to) return;
  const { singles, series, notes } = digest(ctx, from, to);

  const rows = [
    ...singles.map((e) => {
      const s = e.start < from ? from : e.start;
      const end = e.end > to ? to : e.end;
      const a = parseKey(s).d;
      const b = parseKey(end).d;
      return { sort: s + (e.startTime || ''), when: a === b ? String(a) : `${a}–${b}`, text: e.startTime ? `${e.startTime} ${e.title}` : e.title, entry: e };
    }),
    ...notes.map((n) => ({ sort: n.date + (n.time || ''), when: String(parseKey(n.date).d), text: n.time ? `${n.time} ${n.text}` : n.text, note: n })),
    ...holidayRuns(ctx.holidays(from, to)).map((run) => {
      const a = parseKey(run.from).d;
      const b = parseKey(run.to).d;
      return { sort: run.from, when: a === b ? String(a) : `${a}–${b}`, text: run.name, holiday: true };
    })
  ].sort((a, b) => a.sort.localeCompare(b.sort));
  series.forEach((e) => rows.push({ when: '↓', text: `${repeatText(e)}: ${e.title}`, entry: e, repeat: true }));

  if (count < 1) { rows.forEach((r) => !r.holiday && sheet.drop(r.entry?.key || r.note.id, r.text)); return; }
  const overflow = rows.length > count;
  const visible = overflow ? count - 1 : rows.length;
  const whenW = Math.min(u * 4.4, w * 0.2);
  rows.slice(0, visible).forEach((row, i) => {
    const base = y + rowH * (i + 1) - u * 0.52;
    sheet.line(x, y + rowH * (i + 1), x + w, y + rowH * (i + 1), { stroke: theme.soft, sw: 0.18 });
    const color = row.holiday ? theme.holiday : theme.text;
    if (!row.repeat) {
      sheet.text(x + whenW - u * 0.4, base, row.when, { face: ctx.face(700), size: Sheet.shrink(row.when, ctx.face(700), u * 0.95, whenW - u * 0.5, u * 0.7), fill: row.holiday ? theme.holiday : theme.accent, anchor: 'end' });
    }
    let tx = x + whenW;
    if (row.entry) { marker(sheet, ctx, tx + u * 0.35, base - u * 0.32, u * 0.6, catOf(ctx, row.entry)); tx += u * 1.1; }
    else if (row.note) { marker(sheet, ctx, tx + u * 0.35, base - u * 0.32, u * 0.6, { color: row.note.color, index: 3 }); tx += u * 1.1; }
    const face = ctx.face(row.entry?.milestone ? 700 : 400);
    sheet.text(tx, base, Sheet.fit(row.text, face, u * 0.95, x + w - tx), { face, size: u * 0.95, fill: color, strike: !!row.entry?.completed });
  });
  if (overflow) {
    rows.slice(visible).forEach((r) => !r.holiday && sheet.drop(r.entry?.key || r.note.id, r.text));
    moreLabel(sheet, ctx, x + whenW, y + rowH * count - u * 0.5, rows.length - visible);
  }
  for (let i = overflow ? count : visible; i < count; i++) {
    sheet.line(x, y + rowH * (i + 1), x + w, y + rowH * (i + 1), { stroke: theme.soft, sw: 0.18 });
  }
};

export const months = (sheet, ctx, box, page) => {
  const { u, theme } = ctx;
  const list = monthsBetween(page.from, page.to).slice(0, 18);
  const { cols, rows } = monthsGrid(list.length, box.w > box.h);
  const gapX = u * (cols > 4 ? 1.4 : 2.2);
  const gapY = u * 1.4;
  const bw = (box.w - gapX * (cols - 1)) / cols;
  const bh = (box.h - gapY * (rows - 1)) / rows;
  const multiYear = list[0].y !== list[list.length - 1].y;
  // Bütün aylar aynı satır yüksekliğini kullanır; hizalar bozulmaz
  const weeks = Math.max(...list.map(weeksIn));

  list.forEach((month, i) => {
    const x = box.x + (i % cols) * (bw + gapX);
    const y = box.y + Math.floor(i / cols) * (bh + gapY);
    const titleSize = Math.min(u * 1.9, bh * 0.1);
    const face = ctx.titleFace(700);
    const used = sheet.text(x, y + titleSize * 0.9, MONTHS[month.m], { face, size: titleSize, fill: theme.text });
    if (multiYear || list.length === 1) {
      sheet.text(x + used + titleSize * 0.4, y + titleSize * 0.9, String(month.y), { face: ctx.titleFace(400), size: titleSize * 0.75, fill: theme.muted });
    }
    const top = y + titleSize * 1.35;
    const h = y + bh - top;
    if (bw / bh > 1.45) {
      const calW = Math.min(bw * 0.48, h * 1.35);
      miniCalendar(sheet, ctx, x, top, calW, Math.min(h, calW * 1.05), month, page, weeks);
      agenda(sheet, ctx, x + calW + u * 1.8, top - u * 0.2, bw - calW - u * 1.8, h, month, page);
    } else {
      const calH = Math.min(h * (h < u * 24 ? 0.68 : 0.56), bw * 0.9);
      miniCalendar(sheet, ctx, x, top, bw, calH, month, page, weeks);
      agenda(sheet, ctx, x, top + calH + u * 0.3, bw, h - calH - u * 0.3, month, page);
    }
  });
};
