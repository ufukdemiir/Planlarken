/**
 * Duvar planı. Yatay kâğıtta her ay bir satırdır ve sütunlar haftanın gününe göre
 * hizalanır (hafta sonları dikey şerit olur). Dikey kâğıtta her ay bir sütundur.
 */
import { Sheet } from '../sheet.js';
import { textWidth } from '../fonts.js';
import {
  monthsBetween, daysInMonth, toKey, weekdayIndex, addDays, parseKey, MONTHS, MONTHS_SHORT, WEEKDAYS_SHORT, WEEKDAYS_MINI
} from '../../lib/dates.js';
import { isDense } from '../../lib/recur.js';
import { holidayRuns } from '../../lib/holidays.js';
import {
  marker, diamond, catOf, tint, rule, frame, dayColor, isWeekend, digest, seriesLegend, packLanes
} from '../parts.js';

const monthRange = ({ y, m }, page) => {
  const first = toKey(y, m, 1);
  const last = toKey(y, m, daysInMonth(y, m));
  return { first, last, from: first > page.from ? first : page.from, to: last < page.to ? last : page.to };
};

/** Bir aya düşen şerit parçaları */
const segmentsOf = (ctx, from, to) => {
  if (from > to) return [];
  const { singles, notes } = digest(ctx, from, to);
  return [
    ...singles.map((e) => ({
      key: e.key, entry: e, from: e.start < from ? from : e.start, to: e.end > to ? to : e.end,
      contL: e.start < from, contR: e.end > to,
      label: e.startTime && e.start === e.end ? `${e.startTime} ${e.title}` : e.title
    })),
    ...notes.map((n) => ({ key: n.id, note: n, from: n.date, to: n.date, label: n.text }))
  ].sort((a, b) => a.from.localeCompare(b.from) || b.to.localeCompare(a.to));
};

const horizontal = (sheet, ctx, box, page, months) => {
  const { u, theme } = ctx;
  const labelW = u * 6.2;
  const offsets = months.map(({ y, m }) => weekdayIndex(toKey(y, m, 1)));
  const cols = Math.max(...months.map(({ y, m }, i) => offsets[i] + daysInMonth(y, m)));
  const cw = (box.w - labelW) / cols;
  const headH = u * 1.9;
  const repeats = digest(ctx, page.from, page.to).series;
  const legendH = seriesLegend(sheet, ctx, box.x, 0, box.w, repeats, { draw: false });
  const gridTop = box.y + headH;
  const rowH = (box.h - headH - legendH) / months.length;
  const numSize = Math.min(u * 0.98, cw * 0.4);
  const numH = numSize * 1.35;
  const laneH = Math.min(u * 1.45, Math.max(u * 1.25, rowH - numH - 0.3));

  for (let c = 0; c < cols; c++) {
    sheet.text(box.x + labelW + cw * (c + 0.5), box.y + headH * 0.7, (cw > u * 2.4 ? WEEKDAYS_SHORT : WEEKDAYS_MINI)[c % 7], {
      face: ctx.face(700), size: Math.min(u * 0.8, cw * 0.36), fill: c % 7 >= 5 ? theme.accent : theme.muted, anchor: 'middle'
    });
  }

  months.forEach((month, r) => {
    const y = gridTop + r * rowH;
    const { first, last, from, to } = monthRange(month, page);
    const name = months.length > 1 || rowH < u * 8 ? MONTHS_SHORT[month.m] : MONTHS[month.m];
    const titleSize = Math.min(u * 1.7, rowH * 0.42);
    sheet.text(box.x + u * 0.2, y + titleSize, name, { face: ctx.titleFace(700), size: titleSize, fill: theme.text });
    if (rowH > u * 3.2) sheet.text(box.x + u * 0.2, y + titleSize + u * 1.2, String(month.y), { face: ctx.face(400), size: u * 0.82, fill: theme.muted });

    const offset = offsets[r];
    const xOf = (date) => box.x + labelW + cw * (offset + parseKey(date).d - 1);
    // Ayın dışında kalan kutular zeminle ayrılır
    if (offset) sheet.rect(box.x + labelW, y, cw * offset, rowH, { fill: theme.shade });
    const tail = offset + daysInMonth(month.y, month.m);
    if (tail < cols) sheet.rect(box.x + labelW + cw * tail, y, cw * (cols - tail), rowH, { fill: theme.shade });
    for (let date = first; date <= last; date = addDays(date, 1)) {
      const active = date >= page.from && date <= page.to;
      const x = xOf(date);
      if (!active || isWeekend(ctx, date)) sheet.rect(x, y, cw, rowH, { fill: theme.shade });
      sheet.line(x, y, x, y + rowH, { stroke: theme.soft, sw: 0.15 });
      sheet.text(x + cw * 0.14, y + numSize * 1.02, String(parseKey(date).d), {
        face: ctx.face(700), size: numSize, fill: active ? dayColor(ctx, date) : theme.muted
      });
    }

    // Seyrek tekrarlar (haftada birkaç gün, aylık, yıllık) küçük işaretle gösterilir
    if (from <= to) {
      const marks = new Map();
      ctx.entries(from, to).filter((e) => e.repeat && !isDense(e)).forEach((e) => {
        const day = e.start < from ? from : e.start;
        marks.set(day, [...(marks.get(day) || []), catOf(ctx, e)]);
      });
      marks.forEach((cats, day) => {
        const size = Math.min(u * 0.55, cw * 0.2);
        cats.slice(0, 2).forEach((cat, i) => marker(sheet, ctx, xOf(day) + cw - size * (0.75 + i * 1.15), y + numSize * 0.65, size, cat));
      });
    }

    const segments = segmentsOf(ctx, from, to);
    if (from <= to) {
      holidayRuns(ctx.holidays(from, to)).forEach((run) => {
        // Birkaç günlük bayram tam adıyla, tek günlükler kısa adıyla yazılır
        segments.push({ key: `h${run.from}${run.name}`, holiday: true, from: run.from, to: run.to, label: run.from === run.to ? run.short : run.name });
      });
    }
    const size = u * 0.9;
    const capacity = Math.max(0, Math.floor((rowH - numH - 0.2) / laneH));
    const placed = Array.from({ length: capacity }, () => []);
    segments.forEach((seg) => {
      const x = xOf(seg.from);
      const barW = xOf(seg.to) + cw - x;
      const face = ctx.face(seg.entry?.milestone ? 700 : 400);
      const mark = seg.entry?.milestone ? u * 0.95 : 0;
      const need = textWidth(seg.label, face, size) + mark + u * 0.9;
      // Etiket şeritten uzunsa sağdaki boş günlere taşabilir
      const room = box.x + box.w - x;
      const extent = Math.max(barW, Math.min(need, room, barW + cw * 8));
      const lane = placed.findIndex((list) => list.every(([a, b]) => x >= b - 0.01 || x + extent <= a + 0.01));
      if (lane === -1) { if (!seg.holiday) sheet.drop(seg.key, seg.label); return; }
      placed[lane].push([x, x + extent]);
      const ly = y + numH + lane * laneH;
      const h = laneH - 0.3;
      const color = seg.note ? seg.note.color : catOf(ctx, seg.entry || {})?.color;
      if (!seg.holiday) {
        const fill = ctx.rs.ink ? theme.bg : tint(ctx, color);
        sheet.rect(x + 0.15, ly, barW - 0.3, h, { fill, stroke: ctx.rs.ink ? theme.text : null, sw: 0.18, r: seg.contL || seg.contR ? 0 : Math.min(theme.radius * 0.4, h * 0.3) });
        if (!seg.contL && !ctx.rs.ink) sheet.rect(x + 0.15, ly, 0.6, h, { fill: color });
      }
      let tx = x + u * 0.45;
      const base = Sheet.middle(ly, ly + h, face, size);
      if (mark) { diamond(sheet, tx + u * 0.35, ly + h / 2, u * 0.7, ctx.rs.ink ? theme.text : color); tx += mark; }
      const text = Sheet.fit(seg.label, face, size, x + extent - tx - 0.2);
      if (!Sheet.legible(text)) {
        // Yer yoksa şerit kalır, ad yazılmaz; öğe "sayfada görünmeyenler" listesine girer
        if (!seg.holiday) sheet.drop(seg.key, seg.label);
        return;
      }
      sheet.text(tx, base, text, {
        face, size, fill: seg.holiday ? theme.holiday : theme.text, strike: !!seg.entry?.completed
      });
    });
    rule(sheet, ctx, box.x, y, box.x + box.w, y, true);
  });

  rule(sheet, ctx, box.x, gridTop + rowH * months.length, box.x + box.w, gridTop + rowH * months.length, true);
  sheet.line(box.x + labelW, gridTop, box.x + labelW, gridTop + rowH * months.length, { stroke: theme.line, sw: 0.3 });
  if (legendH) seriesLegend(sheet, ctx, box.x, box.y + box.h - legendH + u * 0.3, box.w, repeats);
};

const vertical = (sheet, ctx, box, page, months) => {
  const { u, theme } = ctx;
  const cw = box.w / months.length;
  const headH = u * 3.2;
  const repeats = digest(ctx, page.from, page.to).series;
  const legendH = seriesLegend(sheet, ctx, box.x, 0, box.w, repeats, { draw: false });
  const gridTop = box.y + headH;
  const rowH = (box.h - headH - legendH) / 31;
  const numSize = Math.min(u * 0.95, cw * 0.14, rowH * 0.56);
  const numW = numSize * 3.3;
  const size = Math.min(u * 0.9, rowH * 0.56);

  months.forEach((month, c) => {
    const x = box.x + c * cw;
    const { from, to, first } = monthRange(month, page);
    const titleSize = Math.min(u * 1.5, cw * 0.19);
    sheet.text(x + cw / 2, box.y + titleSize * 1.05, cw > u * 11 ? MONTHS[month.m] : MONTHS_SHORT[month.m], {
      face: ctx.titleFace(700), size: titleSize, fill: theme.text, anchor: 'middle'
    });
    sheet.text(x + cw / 2, box.y + titleSize * 1.05 + u * 1.15, String(month.y), { face: ctx.face(400), size: u * 0.78, fill: theme.muted, anchor: 'middle' });

    const segments = segmentsOf(ctx, from, to);
    const spans = segments.filter((s) => s.from !== s.to);
    const { lanes, count } = packLanes(spans.map((s) => ({ a: parseKey(s.from).d, b: parseKey(s.to).d + 1 })));
    const barW = Math.min(1.1, cw * 0.05);
    const barLanes = Math.min(3, count);
    const barsW = spans.length ? barLanes * (barW + 0.25) + 0.2 : 0;
    const marks = from <= to ? ctx.entries(from, to).filter((e) => e.repeat && !isDense(e)) : [];

    for (let d = 1; d <= daysInMonth(month.y, month.m); d++) {
      const date = addDays(first, d - 1);
      const y = gridTop + (d - 1) * rowH;
      const active = date >= page.from && date <= page.to;
      if (!active || isWeekend(ctx, date)) sheet.rect(x, y, cw, rowH, { fill: theme.shade });
      const base = Sheet.middle(y, y + rowH, ctx.face(700), numSize);
      const color = active ? dayColor(ctx, date) : theme.muted;
      sheet.text(x + numSize * 1.3, base, String(d), { face: ctx.face(700), size: numSize, fill: color, anchor: 'end' });
      sheet.text(x + numSize * 1.5, base, WEEKDAYS_MINI[weekdayIndex(date)], { face: ctx.face(400), size: numSize * 0.82, fill: theme.muted });
      rule(sheet, ctx, x, y + rowH, x + cw, y + rowH);
      if (!active) continue;

      const dayMarks = marks.filter((e) => e.start <= date && e.end >= date);
      const msize = Math.min(u * 0.5, rowH * 0.24);
      dayMarks.slice(0, 2).forEach((e, i) => marker(sheet, ctx, x + numW - msize * 0.4, y + rowH * (dayMarks.length > 1 ? 0.3 + i * 0.4 : 0.5), msize, catOf(ctx, e)));

      // Metin: o gün başlayan tek günlükler, sonra uzun işlerin başlangıcı, yoksa tatil
      // Önceki sütundan süren işler yalnızca şeritle gösterilir; adı başladığı ayda yazar
      const here = segments.filter((s) => s.from === date && !(s.contL && c > 0))
        .sort((a, b) => (a.from === a.to ? 0 : 1) - (b.from === b.to ? 0 : 1));
      const holiday = ctx.holiday(date);
      const tx = x + numW + (dayMarks.length ? msize * 0.6 : 0);
      let room = x + cw - tx - barsW - 0.4;
      if (here.length) {
        const seg = here[0];
        if (here.length > 1) {
          const more = `+${here.length - 1}`;
          const w = textWidth(more, ctx.face(700), size * 0.85);
          sheet.text(x + cw - barsW - 0.4, base, more, { face: ctx.face(700), size: size * 0.85, fill: theme.accent, anchor: 'end' });
          room -= w + 0.5;
          here.slice(1).forEach((s) => sheet.drop(s.key, s.label));
        }
        const face = ctx.face(seg.entry?.milestone ? 700 : 400);
        const fitted = Sheet.fit(seg.label, face, size, room);
        const label = Sheet.legible(fitted) ? fitted : '';
        if (!label) sheet.drop(seg.key, seg.label);
        if (seg.from === seg.to) {
          const color2 = seg.note ? seg.note.color : catOf(ctx, seg.entry)?.color;
          sheet.rect(tx - 0.3, y + 0.35, room + 0.4, rowH - 0.7, { fill: ctx.rs.ink ? theme.bg : tint(ctx, color2), stroke: ctx.rs.ink ? theme.text : null, sw: 0.15, r: Math.min(theme.radius * 0.4, rowH * 0.2) });
        }
        sheet.text(tx, base, label, { face, size, fill: theme.text, strike: !!seg.entry?.completed });
      } else if (holiday && !holiday.half) {
        sheet.text(tx, base, Sheet.fit(holiday.short, ctx.face(400), size * 0.92, room), { face: ctx.face(400), size: size * 0.92, fill: theme.holiday });
      }
    }

    spans.forEach((seg, i) => {
      if (lanes[i] >= barLanes) { sheet.drop(seg.key, seg.label); return; }
      const bx = x + cw - (lanes[i] + 1) * (barW + 0.25);
      const y0 = gridTop + (parseKey(seg.from).d - 1) * rowH + (seg.contL ? 0 : 0.4);
      const y1 = gridTop + parseKey(seg.to).d * rowH - (seg.contR ? 0 : 0.4);
      const color = ctx.rs.ink ? theme.text : catOf(ctx, seg.entry)?.color || theme.muted;
      sheet.rect(bx, y0, barW, y1 - y0, { fill: color, r: barW / 2 });
    });
    sheet.line(x, gridTop, x, gridTop + rowH * 31, { stroke: theme.line, sw: 0.25 });
  });

  frame(sheet, ctx, box.x, gridTop, box.w, rowH * 31, { r: 0, strong: true });
  if (legendH) seriesLegend(sheet, ctx, box.x, box.y + box.h - legendH + u * 0.3, box.w, repeats);
};

export const linear = (sheet, ctx, box, page) => {
  const months = monthsBetween(page.from, page.to).slice(0, 18);
  if (box.w > box.h) horizontal(sheet, ctx, box, page, months);
  else vertical(sheet, ctx, box, page, months);
};
