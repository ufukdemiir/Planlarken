/**
 * Zaman çizelgesi: kategoriler satır, işler çubuk. Satırlar sayfayı doldurur;
 * boş satırlar elle eklemeler için bırakılır.
 */
import { Sheet } from '../sheet.js';
import { textWidth } from '../fonts.js';
import {
  spanDays, diffDays, parseKey, toKey, daysInMonth, monthsBetween, MONTHS, MONTHS_SHORT
} from '../../lib/dates.js';
import {
  marker, diamond, tint, rule, digest, seriesLegend, packLanes, moreLabel
} from '../parts.js';

/** Aralığa göre tik birimi: ay → çeyrek → yıl → 5 yıl → on yıl */
const pickUnit = (total) => {
  if (total <= 430) return 'month';
  if (total <= 1830) return 'quarter';
  if (total <= 7400) return 'year';
  if (total <= 22000) return 'year5';
  return 'decade';
};

const buildTicks = (start, end, unit) => {
  const s = parseKey(start);
  const e = parseKey(end);
  const out = [];
  // labels: tercih sırasına göre aday etiketler (sığan ilki kullanılır)
  const push = (from, to, labels) => {
    const a = from < start ? start : from;
    const b = to > end ? end : to;
    if (a <= b) out.push({ from: a, to: b, labels });
  };
  if (unit === 'month') {
    monthsBetween(start, end).forEach(({ y, m }) => {
      push(toKey(y, m, 1), toKey(y, m, daysInMonth(y, m)), [MONTHS[m], MONTHS_SHORT[m], MONTHS_SHORT[m][0]]);
    });
  } else if (unit === 'quarter') {
    for (let y = s.y; y <= e.y; y++) {
      for (let q = 0; q < 4; q++) {
        const m0 = q * 3;
        push(toKey(y, m0, 1), toKey(y, m0 + 2, daysInMonth(y, m0 + 2)), [`${MONTHS_SHORT[m0]}–${MONTHS_SHORT[m0 + 2]}`, `Ç${q + 1}`]);
      }
    }
  } else if (unit === 'year') {
    for (let y = s.y; y <= e.y; y++) push(toKey(y, 0, 1), toKey(y, 11, 31), [String(y), `’${String(y).slice(2)}`]);
  } else {
    const size = unit === 'year5' ? 5 : 10;
    for (let y = s.y; y <= e.y; y += size) {
      const last = Math.min(y + size - 1, e.y);
      push(toKey(y, 0, 1), toKey(y + size - 1, 11, 31), last === y ? [String(y)] : [`${y}–${last}`, String(y)]);
    }
  }
  return out;
};

export const timeline = (sheet, ctx, box, page) => {
  const { u, theme } = ctx;
  const { from: start, to: end } = page;
  const total = spanDays(start, end);
  const unit = pickUnit(total);
  const ticks = buildTicks(start, end, unit);
  const labelW = Math.min(box.w * 0.18, u * 12);
  const x0 = box.x + labelW;
  const trackW = box.w - labelW;
  const xOf = (date) => x0 + (diffDays(start, date) / total) * trackW;
  const widthOf = (a, b) => ((diffDays(a, b) + 1) / total) * trackW;
  const right = box.x + box.w;

  const banded = unit === 'month' || unit === 'quarter';
  const tierH = u * 2.1;
  const headH = banded ? tierH * 2 : tierH;
  if (banded) {
    for (let y = parseKey(start).y; y <= parseKey(end).y; y++) {
      const a = toKey(y, 0, 1) < start ? start : toKey(y, 0, 1);
      const b = toKey(y, 11, 31) > end ? end : toKey(y, 11, 31);
      sheet.rect(xOf(a) + 0.2, box.y, widthOf(a, b) - 0.4, tierH - 0.3, { fill: theme.shade });
      const label = textWidth(String(y), ctx.face(700), u) < widthOf(a, b) ? String(y) : '';
      sheet.text(xOf(a) + widthOf(a, b) / 2, Sheet.middle(box.y, box.y + tierH, ctx.face(700), u), label, { face: ctx.face(700), size: u, fill: theme.text, anchor: 'middle' });
    }
  }
  // Bütün tam sütunlara sığan ilk etiket biçimi seçilir; biçimler karışmaz
  const fits = (label, w) => textWidth(label, ctx.face(700), u * 0.9) + 1 <= w;
  const widest = Math.max(...ticks.map((t) => widthOf(t.from, t.to)));
  const full = ticks.filter((t) => widthOf(t.from, t.to) > widest * 0.85);
  const level = [0, 1, 2].find((i) => full.every((t) => t.labels[i] && fits(t.labels[i], widthOf(t.from, t.to)))) ?? 2;
  ticks.forEach((t) => {
    const w = widthOf(t.from, t.to);
    const label = t.labels.slice(level).find((l) => fits(l, w)) || '';
    sheet.text(xOf(t.from) + w / 2, Sheet.middle(box.y + headH - tierH, box.y + headH, ctx.face(700), u * 0.9), label, {
      face: ctx.face(700), size: u * 0.9, fill: theme.muted, anchor: 'middle'
    });
  });

  const entries = ctx.entries(start, end).filter((e) => !e.repeat || e.repeat.freq === 'yearly');
  const notes = ctx.notes(start, end);
  const series = digest(ctx, start, end).series.filter((e) => e.repeat.freq !== 'yearly');
  const used = new Set(entries.map((e) => e.categoryId));
  const categories = ctx.categories.filter((c) => used.has(c.id));
  const rowCats = categories.length ? categories : ctx.categories;
  const legendH = seriesLegend(sheet, ctx, box.x, 0, box.w, series, { draw: false });
  const top = box.y + headH;
  const available = box.h - headH - legendH;
  const laneH = u * 1.85;
  const pad = u * 0.5;

  const shape = (item) => {
    const face = ctx.face(item.entry?.milestone ? 700 : 400);
    const lab = textWidth(item.label, face, u * 0.95);
    const s = item.start < start ? start : item.start;
    const e = item.end > end ? end : item.end;
    const a = xOf(s);
    const w = widthOf(s, e);
    const point = !!item.note || w < u * 1.4 || (item.entry?.milestone && s === e);
    const sw = point ? u * 1.1 : w;
    const sx = point ? Math.max(x0, Math.min(a + w / 2 - sw / 2, right - sw)) : a;
    const inside = !point && lab + u * 1.2 <= sw;
    let lx = inside ? sx + u * 0.65 : sx + sw + u * 0.35;
    let room = inside ? sw - u : Math.min(lab + 0.1, right - lx);
    let l = sx;
    let r = inside ? sx + sw : lx + room;
    if (!inside && room < Math.min(lab, u * 10) && sx - x0 > right - lx) {
      room = Math.min(lab + 0.1, sx - x0 - u * 0.35);
      lx = sx - u * 0.35 - room;
      l = lx;
      r = sx + sw;
    }
    return { ...item, face, point, sx, sw, lx, room, l, r };
  };

  const rows = rowCats.map((cat) => ({
    cat,
    shapes: entries.filter((e) => e.categoryId === cat.id)
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((e) => shape({ key: e.key, entry: e, start: e.start, end: e.end, label: e.title }))
  }));
  if (notes.length) {
    rows.push({
      label: 'Tarihli notlar',
      shapes: [...notes].sort((a, b) => a.date.localeCompare(b.date))
        .map((n) => shape({ key: n.id, note: n, start: n.date, end: n.date, label: n.text }))
    });
  }
  // Az kategoride sayfa boş kalmasın: yazmak için boş satırlar
  const minRows = Math.max(rows.length, Math.min(8, Math.floor(available / (u * 4.5))));
  while (rows.length < minRows) rows.push({ shapes: [] });

  rows.forEach((row) => {
    const packed = packLanes(row.shapes.map((s) => ({ a: s.l, b: s.r + 0.8 })));
    row.lanes = packed.lanes;
    row.need = Math.max(1, packed.count) * laneH + pad * 2;
  });
  const needed = rows.reduce((sum, r) => sum + r.need, 0);
  if (needed <= available) {
    // Fazla yer eşit paylaştırılır; kısa satırlar önce büyür
    let target = available / rows.length;
    let big = rows.filter((r) => r.need > target);
    for (let i = 0; i < 4; i++) {
      const rest = rows.length - big.length;
      target = rest ? (available - big.reduce((s, r) => s + r.need, 0)) / rest : target;
      big = rows.filter((r) => r.need > target);
    }
    rows.forEach((r) => { r.h = Math.max(r.need, target); });
  } else {
    const minH = laneH + pad * 2;
    const extra = needed - rows.length * minH;
    const spare = Math.max(0, available - rows.length * minH);
    rows.forEach((r) => { r.h = Math.min(available / rows.length + 1e3, minH + (extra > 0 ? ((r.need - minH) / extra) * spare : 0)); });
    const sum = rows.reduce((s, r) => s + r.h, 0);
    if (sum > available) rows.forEach((r) => { r.h *= available / sum; });
  }

  let y = top;
  const gridBottom = top + rows.reduce((s, r) => s + r.h, 0);
  ticks.forEach((t) => sheet.line(xOf(t.from), box.y + headH - tierH, xOf(t.from), gridBottom, { stroke: theme.soft, sw: 0.2 }));
  sheet.line(right, box.y + headH - tierH, right, gridBottom, { stroke: theme.soft, sw: 0.2 });
  rule(sheet, ctx, box.x, top, right, top, true);

  rows.forEach((row) => {
    if (row.cat || row.label) {
      let tx = box.x + u * 0.2;
      const base = y + Math.min(row.h / 2, u * 1.9) + u * 0.35;
      if (row.cat) { marker(sheet, ctx, tx + u * 0.4, base - u * 0.35, u * 0.75, row.cat); tx += u * 1.3; }
      const lines = Sheet.wrap(row.cat?.name || row.label, ctx.face(700), u, x0 - tx - u * 0.5, row.h > u * 4 ? 2 : 1).lines;
      lines.forEach((line, i) => sheet.text(tx, base + i * u * 1.2, line, { face: ctx.face(700), size: u, fill: theme.text }));
    }
    const capacity = Math.max(0, Math.floor((row.h - pad) / laneH));
    let hidden = 0;
    row.shapes.forEach((s, i) => {
      const lane = row.lanes[i];
      if (lane >= capacity) { sheet.drop(s.key, s.label); hidden += 1; return; }
      const ly = y + pad + lane * laneH;
      const h = laneH - 0.5;
      const color = s.note ? s.note.color : row.cat?.color;
      if (s.point) {
        if (s.entry?.milestone) diamond(sheet, s.sx + s.sw / 2, ly + h / 2, u * 1.1, ctx.rs.ink ? theme.text : color);
        else marker(sheet, ctx, s.sx + s.sw / 2, ly + h / 2, u * 0.85, s.note ? { color, index: 3 } : row.cat);
      } else {
        sheet.rect(s.sx, ly, s.sw, h, { fill: ctx.rs.ink ? theme.bg : tint(ctx, color), stroke: ctx.rs.ink ? theme.text : null, sw: 0.18, r: Math.min(theme.radius * 0.5, h * 0.3) });
        if (!ctx.rs.ink) sheet.rect(s.sx, ly, Math.min(0.9, s.sw * 0.2), h, { fill: color });
        if (s.entry?.milestone && s.sw > u * 3 && s.lx >= s.sx + s.sw) diamond(sheet, s.sx + u, ly + h / 2, u * 0.8, color);
      }
      sheet.text(s.lx, Sheet.middle(ly, ly + h, s.face, u * 0.95), Sheet.fit(s.label, s.face, u * 0.95, s.room), {
        face: s.face, size: u * 0.95, fill: theme.text, strike: !!s.entry?.completed
      });
    });
    moreLabel(sheet, ctx, right - u * 0.4, y + row.h - u * 0.35, hidden, { size: u * 0.8, anchor: 'end' });
    y += row.h;
    rule(sheet, ctx, box.x, y, right, y);
  });
  sheet.line(x0, top, x0, gridBottom, { stroke: theme.line, sw: 0.3 });
  if (legendH) seriesLegend(sheet, ctx, box.x, box.y + box.h - legendH + u * 0.3, box.w, series);
};
