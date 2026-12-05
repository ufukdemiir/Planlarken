/**
 * Yıl tablosu. 15 yıla kadar her yıl geniş bir satırdır ve işler çubuk olarak çizilir.
 * Daha uzun dönemler (50, 100 yıl) kare ızgaraya dönüşür; işler numaralanıp yandaki listede açıklanır.
 */
import { Sheet } from '../sheet.js';
import { textWidth } from '../fonts.js';
import { parseKey, toKey, daysInMonth, MONTHS_SHORT } from '../../lib/dates.js';
import { mix, readableOn } from '../../lib/style.js';
import {
  marker, diamond, catOf, tint, rule, frame, digest, seriesLegend, heading, moreLabel
} from '../parts.js';

const WIDE_MAX = 15;

/** Yıl içindeki konum: 0 (1 Ocak başı) … 12 (31 Aralık sonu) */
const position = (key, end = false) => {
  const { y, m, d } = parseKey(key);
  return m + (d - (end ? 0 : 1)) / daysInMonth(y, m);
};

const yearItems = (ctx, from, to) => {
  const entries = ctx.entries(from, to).filter((e) => !e.repeat || e.repeat.freq === 'yearly');
  return [
    ...entries.map((e) => ({ key: e.key, entry: e, start: e.start, end: e.end, label: e.title })),
    ...ctx.notes(from, to).map((n) => ({ key: n.id, note: n, start: n.date, end: n.date, label: n.text }))
  ].sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end));
};

const repeating = (ctx, page) => digest(ctx, page.from, page.to).series.filter((e) => e.repeat.freq !== 'yearly');

const colorOf = (ctx, item) => (item.note ? item.note.color : catOf(ctx, item.entry)?.color || ctx.theme.muted);

const wide = (sheet, ctx, box, page, years) => {
  const { u, theme } = ctx;
  const labelW = u * 6.5;
  const mw = (box.w - labelW) / 12;
  const headH = u * 2.1;
  const series = repeating(ctx, page);
  const legendH = seriesLegend(sheet, ctx, box.x, 0, box.w, series, { draw: false });
  const top = box.y + headH;
  const rowH = (box.h - headH - legendH) / years.length;
  const laneH = u * 1.7;
  const x0 = box.x + labelW;
  const right = box.x + box.w;

  MONTHS_SHORT.forEach((name, i) => {
    sheet.text(x0 + mw * (i + 0.5), box.y + headH * 0.65, name, { face: ctx.face(700), size: u * 0.95, fill: theme.muted, anchor: 'middle' });
  });

  years.forEach((year, r) => {
    const y = top + r * rowH;
    const first = toKey(year, 0, 1);
    const last = toKey(year, 11, 31);
    const from = first > page.from ? first : page.from;
    const to = last < page.to ? last : page.to;
    if (from > first) sheet.rect(x0, y, position(from) * mw, rowH, { fill: theme.shade });
    if (to < last) sheet.rect(x0 + position(to, true) * mw, y, (12 - position(to, true)) * mw, rowH, { fill: theme.shade });
    if (ctx.rs.s.markPast && ctx.today > from) {
      const until = ctx.today > last ? 12 : position(ctx.today);
      sheet.rect(x0, y, until * mw, rowH, { fill: mix(theme.bg, theme.line, 0.22) });
    }
    for (let m = 1; m < 12; m++) sheet.line(x0 + m * mw, y, x0 + m * mw, y + rowH, { stroke: theme.soft, sw: 0.18 });
    const size = Math.min(u * 2.1, rowH * 0.42);
    sheet.text(box.x + u * 0.2, Sheet.middle(y, y + Math.min(rowH, size * 2.4), ctx.titleFace(700), size), String(year), {
      face: ctx.titleFace(700), size, fill: theme.text
    });

    const items = yearItems(ctx, from, to);
    const capacity = Math.max(0, Math.floor((rowH - u * 0.5) / laneH));
    const placed = Array.from({ length: capacity }, () => []);
    let hidden = 0;
    items.forEach((item) => {
      const s = item.start < from ? from : item.start;
      const e = item.end > to ? to : item.end;
      const a = x0 + position(s) * mw;
      const b = x0 + position(e, true) * mw;
      const face = ctx.face(item.entry?.milestone ? 700 : 400);
      const lab = textWidth(item.label, face, u * 0.95);
      const point = b - a < u * 1.4;
      const w = Math.max(b - a, u * 1.1);
      const start = point ? Math.min((a + b) / 2 - u * 0.55, right - u * 1.1) : a;
      const inside = !point && lab + u * 1.2 <= w;
      let lx = inside ? start + u * 0.6 : start + w + u * 0.35;
      let room = inside ? w - u * 0.9 : Math.min(lab + 0.1, right - lx);
      let left = start;
      let end = inside ? start + w : lx + room;
      // Sağda yer yoksa etiket şeklin soluna alınır
      if (!inside && room < Math.min(lab, u * 9) && start - x0 > right - lx) {
        room = Math.min(lab + 0.1, start - x0 - u * 0.35);
        lx = start - u * 0.35 - room;
        left = lx;
        end = start + w;
      }
      const lane = placed.findIndex((list) => list.every(([p, q]) => left >= q + 0.4 || end + 0.4 <= p));
      if (lane === -1) { sheet.drop(item.key, item.label); hidden += 1; return; }
      placed[lane].push([left, end]);
      const ly = y + u * 0.3 + lane * laneH;
      const h = laneH - 0.45;
      const color = colorOf(ctx, item);
      if (point) {
        if (item.entry?.milestone) diamond(sheet, start + u * 0.55, ly + h / 2, u * 1.05, ctx.rs.ink ? theme.text : color);
        else marker(sheet, ctx, start + u * 0.55, ly + h / 2, u * 0.8, item.note ? { color, index: 3 } : catOf(ctx, item.entry));
      } else {
        sheet.rect(start, ly, w, h, { fill: ctx.rs.ink ? theme.bg : tint(ctx, color), stroke: ctx.rs.ink ? theme.text : null, sw: 0.18, r: Math.min(theme.radius * 0.5, h * 0.3) });
        if (!ctx.rs.ink) sheet.rect(start, ly, Math.min(0.8, w * 0.2), h, { fill: color });
      }
      sheet.text(lx, Sheet.middle(ly, ly + h, face, u * 0.95), Sheet.fit(item.label, face, u * 0.95, room), {
        face, size: u * 0.95, fill: theme.text, strike: !!item.entry?.completed
      });
    });
    moreLabel(sheet, ctx, right - u * 0.4, y + rowH - u * 0.35, hidden, { size: u * 0.8, anchor: 'end' });
    rule(sheet, ctx, box.x, y, right, y, true);
  });

  const bottom = top + rowH * years.length;
  rule(sheet, ctx, box.x, bottom, right, bottom, true);
  sheet.line(x0, top, x0, bottom, { stroke: theme.line, sw: 0.3 });
  sheet.line(right, top, right, bottom, { stroke: theme.line, sw: 0.2 });
  if (legendH) seriesLegend(sheet, ctx, box.x, bottom + u * 0.3, box.w, series);
};

const dense = (sheet, ctx, box, page, years) => {
  const { u, theme } = ctx;
  const items = yearItems(ctx, page.from, page.to);
  // Her yıl tekrar eden iş listede bir kez yer alır
  const keys = [];
  const numberOf = new Map();
  items.forEach((item) => {
    const id = item.entry?.id || item.note.id;
    if (!numberOf.has(id)) { keys.push(item); numberOf.set(id, keys.length); }
  });
  const series = repeating(ctx, page);
  const legendH = seriesLegend(sheet, ctx, box.x, 0, box.w, series, { draw: false });

  const landscape = box.w > box.h;
  const keyW = keys.length && landscape ? Math.max(box.w * 0.22, u * 18) : 0;
  const keyH = keys.length && !landscape ? Math.min(box.h * 0.24, u * 3 + Math.ceil(keys.length / 2) * u * 1.6) : 0;
  const gridW = box.w - (keyW ? keyW + u * 2 : 0);
  const gridH = box.h - keyH - legendH - (keyH ? u : 0);
  const headH = u * 1.7;
  const maxRows = Math.max(1, Math.floor((gridH - headH) / (u * 1.55)));
  const blocks = Math.max(landscape ? 2 : 1, Math.ceil(years.length / maxRows));
  const perBlock = Math.ceil(years.length / blocks);
  const gap = u * 1.8;
  const bw = (gridW - gap * (blocks - 1)) / blocks;
  const yearW = u * 3.4;
  const mw = (bw - yearW) / 12;
  const rowH = (gridH - headH) / perBlock;
  const numSize = Math.min(u * 0.82, rowH * 0.62, mw * 0.6);

  for (let b = 0; b < blocks; b++) {
    const chunk = years.slice(b * perBlock, (b + 1) * perBlock);
    if (!chunk.length) continue;
    const x = box.x + b * (bw + gap);
    for (let m = 0; m < 12; m++) {
      sheet.text(x + yearW + mw * (m + 0.5), box.y + headH * 0.65, String(m + 1), {
        face: ctx.face(700), size: Math.min(u * 0.75, mw * 0.55), fill: theme.muted, anchor: 'middle'
      });
    }
    chunk.forEach((year, r) => {
      const y = box.y + headH + r * rowH;
      const strong = year % 5 === 0;
      sheet.text(x + yearW - u * 0.5, Sheet.middle(y, y + rowH, ctx.face(700), Math.min(u * 0.92, rowH * 0.62)), String(year), {
        face: ctx.face(strong ? 700 : 400), size: Math.min(u * 0.92, rowH * 0.62), fill: strong ? theme.accent : theme.text, anchor: 'end'
      });
      for (let m = 0; m < 12; m++) {
        const first = toKey(year, m, 1);
        const last = toKey(year, m, daysInMonth(year, m));
        const cx = x + yearW + m * mw;
        const inRange = last >= page.from && first <= page.to;
        const here = inRange ? items.filter((it) => it.start <= last && it.end >= first) : [];
        if (!inRange) sheet.rect(cx, y, mw, rowH, { fill: theme.shade });
        else if (ctx.rs.s.markPast && last < ctx.today) sheet.rect(cx, y, mw, rowH, { fill: mix(theme.bg, theme.line, 0.3) });
        const covering = here.slice(0, 2);
        covering.forEach((it, i) => {
          const color = colorOf(ctx, it);
          const h = (rowH - 0.5) / covering.length;
          sheet.rect(cx + 0.25, y + 0.25 + i * h, mw - 0.5, h, {
            fill: ctx.rs.ink ? theme.shade : mix(theme.bg, color, theme.dark ? 0.55 : 0.42)
          });
        });
        const starting = here.filter((it) => it.start >= first);
        if (starting.length && numSize > 1) {
          const lead = starting.find((it) => it.entry?.milestone) || starting[0];
          const n = numberOf.get(lead.entry?.id || lead.note.id);
          const color = colorOf(ctx, lead);
          let fill = theme.text;
          if (lead.entry?.milestone) {
            const strongColor = ctx.rs.ink ? theme.text : color;
            sheet.rect(cx + 0.25, y + 0.25, mw - 0.5, rowH - 0.5, { fill: strongColor });
            fill = readableOn(strongColor);
          }
          const label = starting.length > 1 ? `${n}+` : String(n);
          const size = Sheet.shrink(label, ctx.face(700), numSize, mw - 0.4, numSize * 0.7);
          sheet.text(cx + mw / 2, Sheet.middle(y, y + rowH, ctx.face(700), size), label, { face: ctx.face(700), size, fill, anchor: 'middle' });
        }
        sheet.line(cx, y, cx, y + rowH, { stroke: theme.soft, sw: 0.15 });
      }
      rule(sheet, ctx, x + yearW, y, x + bw, y);
    });
    frame(sheet, ctx, x + yearW, box.y + headH, bw - yearW, rowH * chunk.length, { r: 0, strong: true });
  }

  if (keys.length) {
    const x = landscape ? box.x + gridW + u * 2 : box.x;
    const w = landscape ? keyW : box.w;
    let y = landscape ? box.y : box.y + gridH + u;
    const h = landscape ? gridH : keyH;
    y += heading(sheet, ctx, x, y, w, 'Numaralar') + u * 0.3;
    const cols = landscape ? 1 : 2;
    const colW = (w - (cols - 1) * u * 2) / cols;
    const lh = u * 1.6;
    const rows = Math.max(0, Math.floor((h - u * 2) / lh));
    const capacity = rows * cols;
    const overflow = keys.length > capacity;
    const visible = overflow ? Math.max(0, capacity - 1) : keys.length;
    const used = overflow ? rows : Math.ceil(visible / cols);
    keys.slice(0, visible).forEach((item, i) => {
      const kx = x + Math.floor(i / used) * (colW + u * 2);
      const base = y + (i % used) * lh + u * 1.05;
      sheet.text(kx + u * 1.5, base, String(i + 1), { face: ctx.face(700), size: u * 0.92, fill: theme.accent, anchor: 'end' });
      marker(sheet, ctx, kx + u * 2.2, base - u * 0.32, u * 0.65, item.note ? { color: item.note.color, index: 3 } : catOf(ctx, item.entry));
      const { y: iy, m: im } = parseKey(item.start);
      const when = `${MONTHS_SHORT[im]} ${iy}`;
      const face = ctx.face(item.entry?.milestone ? 700 : 400);
      const label = `${when}  ${item.label}${item.entry?.repeat ? ' (her yıl)' : ''}`;
      sheet.text(kx + u * 3, base, Sheet.fit(label, face, u * 0.92, colW - u * 3), { face, size: u * 0.92, fill: theme.text, strike: !!item.entry?.completed });
    });
    if (overflow) {
      keys.slice(visible).forEach((item) => sheet.drop(item.key, item.label));
      moreLabel(sheet, ctx, x + (cols - 1) * (colW + u * 2) + u * 3, y + (rows - 1) * lh + u * 1.05, keys.length - visible);
    }
  }
  if (legendH) seriesLegend(sheet, ctx, box.x, box.y + box.h - legendH + u * 0.3, box.w, series);
};

export const years = (sheet, ctx, box, page) => {
  const first = parseKey(page.from).y;
  const list = Array.from({ length: parseKey(page.to).y - first + 1 }, (_, i) => first + i);
  if (list.length <= WIDE_MAX) wide(sheet, ctx, box, page, list);
  else dense(sheet, ctx, box, page, list);
};
