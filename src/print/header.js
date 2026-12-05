/**
 * Sayfa başlığı ve alt bilgi. Başlık yalnızca işe yarayanı yazar: dönemin adı (ya da
 * kullanıcının başlığı), alt başlık ve sayfada gerçekten bulunan kategoriler.
 */
import { Sheet } from './sheet.js';
import { textWidth } from './fonts.js';
import { marker } from './parts.js';
import { mix } from '../lib/style.js';
import { MONTHS, parseKey, fmtWeekday, spanDays, toKey, isoWeek } from '../lib/dates.js';

const URL_TEXT = 'ufukdemiir.github.io/Planlarken';

const caps = (ctx, text) => (ctx.theme.caps ? text.toLocaleUpperCase('tr-TR') : text);

/** Kategorileri verilen genişlikte satırlara böler */
const legendLines = (ctx, items, maxW, maxLines = 3) => {
  const { u } = ctx;
  const size = u * 0.95;
  const gap = u * 1.5;
  const lines = [];
  let line = { items: [], width: 0 };
  items.forEach((cat) => {
    const name = Sheet.fit(cat.name, ctx.face(400), size, maxW - u * 1.2);
    const width = u * 1.15 + textWidth(name, ctx.face(400), size);
    const next = line.items.length ? line.width + gap + width : width;
    if (line.items.length && next > maxW) {
      lines.push(line);
      line = { items: [], width: 0 };
    }
    line.width = line.items.length ? line.width + gap + width : width;
    line.items.push({ cat, name, width });
  });
  if (line.items.length) lines.push(line);
  return lines.slice(0, maxLines);
};

const drawLegend = (sheet, ctx, x, base, line, color) => {
  const { u } = ctx;
  let cx = x;
  line.items.forEach(({ cat, name, width }) => {
    marker(sheet, ctx, cx + u * 0.4, base - u * 0.32, u * 0.75, cat);
    sheet.text(cx + u * 1.15, base, name, { face: ctx.face(400), size: u * 0.95, fill: color });
    cx += width + u * 1.5;
  });
};

/** Başlık renkleri: "blok" başlıkta yazı zemine ters döner */
const palette = (ctx) => {
  const { theme, rs } = ctx;
  if (theme.header === 'block' && !rs.ink) {
    return { title: theme.bg, muted: mix(theme.bg, theme.text, 0.2), holiday: theme.bg, filled: true };
  }
  return { title: theme.text, muted: theme.muted, holiday: theme.holiday, filled: false };
};

/** Şablonun ayırıcı süsü. `y` başlık içeriğinin bittiği yer */
const decorate = (sheet, ctx, box, y, accentW) => {
  const { theme, u } = ctx;
  const x2 = box.x + box.w;
  const kind = theme.header;
  if (kind === 'dashed') {
    sheet.line(box.x, y, x2, y, { stroke: theme.line, sw: 0.45, dash: [1.8, 1.2] });
  } else if (kind === 'double') {
    sheet.rect(box.x, y - 0.6, box.w, 1.3, { fill: theme.accent });
    sheet.line(box.x, y + 1.7, x2, y + 1.7, { stroke: theme.text, sw: 0.25 });
    return 1.8;
  } else if (kind === 'block') {
    if (ctx.rs.ink) sheet.rect(box.x, y - 0.5, box.w, 1.1, { fill: theme.text });
  } else {
    sheet.line(box.x, y, x2, y, { stroke: theme.line, sw: 0.3 });
    const w = Math.max(u * 5, Math.min(accentW, box.w * 0.3));
    const ax = ctx.rs.align === 'right' ? x2 - w : ctx.rs.align === 'center' ? box.x + (box.w - w) / 2 : box.x;
    sheet.rect(ax, y - 0.55, w, 1.1, { fill: theme.accent });
  }
  return 0;
};

/**
 * Standart başlık: { title, aside, subtitle, legend }.
 * Sol/sağ hizada başlık bir yanda, dönem ve kategoriler karşı yanda durur.
 */
const standard = (sheet, ctx, box, info) => {
  const { u, rs } = ctx;
  const color = palette(ctx);
  const unit = u / rs.body.scale;
  const face = ctx.titleFace(700);
  const subSize = u * 1.12;
  const asideSize = u * 1.35;
  const center = rs.align === 'center';
  const right = rs.align === 'right';
  const pad = color.filled ? u * 1.3 : 0;
  const x = box.x + pad;
  const w = box.w - pad * 2;

  const raw = caps(ctx, info.title);
  const full = unit * 3.2 * rs.title.scale;
  const min = unit * 2.2 * rs.title.scale;
  const asideW = info.aside ? textWidth(info.aside, ctx.face(400), asideSize) : 0;
  let aside = info.aside;
  const room = center || !aside ? w : w - asideW - u * 3;
  let titleSize = Sheet.shrink(raw, face, full, room, min);
  // Başlık çok uzunsa dönem adı alt satıra iner
  let below = '';
  if (aside && !center && textWidth(raw, face, titleSize) > room + 0.1) {
    below = aside;
    aside = '';
    titleSize = Sheet.shrink(raw, face, full, w, min);
  }
  const title = Sheet.fit(raw, face, titleSize, aside && !center ? room : w);
  const titleW = textWidth(title, face, titleSize);
  const titleBase = box.y + pad * 0.7 + titleSize * 0.82;
  const rowH = u * 1.85;
  const firstBase = titleBase + rowH * 1.02;

  const subtitle = [below, info.subtitle].filter(Boolean);
  let bottom = titleBase + titleSize * 0.22;

  if (center) {
    const mid = box.x + box.w / 2;
    sheet.text(mid, titleBase, title, { face, size: titleSize, fill: color.title, anchor: 'middle' });
    let y = firstBase;
    [info.aside, info.subtitle].filter(Boolean).forEach((line) => {
      sheet.text(mid, y, Sheet.fit(line, ctx.face(400), subSize, w), { face: ctx.face(400), size: subSize, fill: color.muted, anchor: 'middle' });
      bottom = y + u * 0.35;
      y += rowH;
    });
    legendLines(ctx, info.legend, w).forEach((line) => {
      drawLegend(sheet, ctx, mid - line.width / 2, y, line, color.title);
      bottom = y + u * 0.35;
      y += rowH;
    });
  } else {
    const edge = right ? x + w : x;
    const other = right ? x : x + w;
    sheet.text(edge, titleBase, title, { face, size: titleSize, fill: color.title, anchor: right ? 'end' : 'start' });
    let subW = 0;
    subtitle.forEach((line, i) => {
      const y = firstBase + i * rowH;
      const text = Sheet.fit(line, ctx.face(400), subSize, w * 0.62);
      subW = Math.max(subW, sheet.text(edge, y, text, { face: ctx.face(400), size: subSize, fill: color.muted, anchor: right ? 'end' : 'start' }));
      bottom = Math.max(bottom, y + u * 0.35);
    });
    if (aside) sheet.text(other, titleBase, aside, { face: ctx.face(400), size: asideSize, fill: color.muted, anchor: right ? 'start' : 'end' });

    if (info.legend.length) {
      const single = legendLines(ctx, info.legend, 1e6)[0];
      let lines;
      let row;
      // Karşı taraf boşsa kategoriler başlık satırında durur
      if (!aside && single.width <= w - titleW - u * 4 && info.legend.length) {
        lines = [single];
        row = 0;
      } else {
        const free = w - subW - u * 3;
        row = subtitle.length && free < w * 0.38 ? subtitle.length + 1 : 1;
        lines = legendLines(ctx, info.legend, subtitle.length && row === 1 ? free : w);
      }
      // Alt başlık ve dönem yoksa kategoriler başlığın altına, aynı hizaya gelir
      const follow = row > 0 && !subtitle.length && !aside;
      lines.forEach((line, i) => {
        const at = row + i;
        const y = at === 0 ? titleBase : firstBase + (at - 1) * rowH;
        const toEnd = follow ? right : !right;
        drawLegend(sheet, ctx, toEnd ? x + w - line.width : x, y, line, color.title);
        bottom = Math.max(bottom, y + u * 0.35);
      });
    }
  }
  return { bottom: bottom + pad * 0.55, accentW: titleW };
};

/** Gün sayfası: takvim yaprağı gibi iri gün rakamı, yanında ay ve gün adı */
const dated = (sheet, ctx, box, info) => {
  const { u, theme, rs } = ctx;
  const color = palette(ctx);
  const unit = u / rs.body.scale;
  const { date } = info;
  const { y, m, d } = parseKey(date);
  const holiday = ctx.holiday(date);
  const leaf = rs.s.themeId === 'maarif';
  const center = rs.align === 'center';
  const right = rs.align === 'right';
  const pad = color.filled ? u * 1.3 : 0;
  const x = box.x + pad;
  const w = box.w - pad * 2;

  const numFace = ctx.titleFace(700);
  const numSize = unit * 7 * rs.title.scale;
  const monthSize = unit * 2.25 * rs.title.scale;
  const number = String(d);
  const numW = textWidth(number, numFace, numSize);
  const month = caps(ctx, `${MONTHS[m]} ${y}`);
  const weekday = caps(ctx, fmtWeekday(date));
  const yearDay = leaf ? `Yılın ${spanDays(toKey(y, 0, 1), date)}. günü, ${spanDays(date, toKey(y, 11, 31)) - 1} gün kaldı` : '';
  const lines = [
    { text: month, face: numFace, size: monthSize, fill: color.title },
    { text: weekday, face: ctx.face(700), size: u * 1.35, fill: holiday && !holiday.half ? color.holiday : color.title },
    ...(holiday ? [{ text: holiday.name, face: ctx.face(400), size: u * 1.05, fill: color.holiday }] : []),
    ...(yearDay ? [{ text: yearDay, face: ctx.face(400), size: u * 0.9, fill: color.muted }] : [])
  ];
  const textMax = w * (center ? 0.6 : 0.52) - numW;
  const textW = Math.max(...lines.map((l) => Math.min(textMax, textWidth(l.text, l.face, l.size))));
  const groupW = numW + u * 1.5 + textW;
  const gx = center ? box.x + (box.w - groupW) / 2 : right ? x + w - groupW : x;
  const top = box.y + pad * 0.6;
  const numBase = top + numSize * 0.74;
  const dayFill = color.filled ? color.title : (holiday && !holiday.half) || (leaf && fmtWeekday(date) === 'Pazar') ? theme.holiday : theme.text;
  sheet.text(gx, numBase, number, { face: numFace, size: numSize, fill: dayFill });

  let cy = top + monthSize * 0.78;
  lines.forEach((line, i) => {
    if (i > 0) cy += line.size * (i === 1 ? 1.3 : 1.28);
    sheet.text(gx + numW + u * 1.5, cy, Sheet.fit(line.text, line.face, line.size, textMax), { face: line.face, size: line.size, fill: line.fill });
  });
  let bottom = Math.max(numBase + u * 0.3, cy + u * 0.35);

  const extra = [info.title, info.subtitle].filter(Boolean);
  if (center) {
    let line = bottom + u * 1.4;
    extra.forEach((text) => {
      sheet.text(box.x + box.w / 2, line, Sheet.fit(text, ctx.face(400), u * 1.15, w), { face: ctx.face(400), size: u * 1.15, fill: color.muted, anchor: 'middle' });
      bottom = line + u * 0.35;
      line += u * 1.8;
    });
    legendLines(ctx, info.legend, w).forEach((l) => {
      drawLegend(sheet, ctx, box.x + (box.w - l.width) / 2, line, l, color.title);
      bottom = line + u * 0.35;
      line += u * 1.8;
    });
  } else {
    const space = w - groupW - u * 3;
    const edge = right ? x : x + w;
    const anchor = right ? 'start' : 'end';
    let line = top + monthSize * 0.78;
    if (info.title) {
      const size = Sheet.shrink(info.title, numFace, unit * 2 * rs.title.scale, space, unit * 1.4);
      sheet.text(edge, line, Sheet.fit(caps(ctx, info.title), numFace, size, space), { face: numFace, size, fill: color.title, anchor });
      line += u * 1.9;
    }
    if (info.subtitle) {
      sheet.text(edge, line, Sheet.fit(info.subtitle, ctx.face(400), u * 1.1, space), { face: ctx.face(400), size: u * 1.1, fill: color.muted, anchor });
      line += u * 1.8;
    }
    const legend = legendLines(ctx, info.legend, space);
    // Kategoriler sağ sütunun altına yaslanır
    let ly = Math.max(line, numBase - (legend.length - 1) * u * 1.75);
    legend.forEach((l) => {
      drawLegend(sheet, ctx, right ? x : x + w - l.width, ly, l, color.title);
      bottom = Math.max(bottom, ly + u * 0.35);
      ly += u * 1.75;
    });
  }
  return { bottom: bottom + pad * 0.5, accentW: groupW };
};

/** Başlığı çizer ve gövdenin başlayabileceği y konumunu döndürür */
export const drawHeader = (sheet, ctx, box, info) => {
  const paint = info.date ? dated : standard;
  const filled = palette(ctx).filled;
  let bottom;
  let accentW;
  if (filled) {
    // Zemin, yüksekliği ölçmek için yapılan boş çizimden sonra en alta eklenir
    const probe = new Sheet(sheet.w, sheet.h);
    ({ bottom } = paint(probe, ctx, box, info));
    sheet.rect(box.x, box.y, box.w, bottom - box.y, { fill: ctx.theme.text });
    paint(sheet, ctx, box, info);
    return bottom + ctx.u * 1.1;
  }
  ({ bottom, accentW } = paint(sheet, ctx, box, info));
  const line = bottom + ctx.u * 0.45;
  const extra = decorate(sheet, ctx, box, line, accentW);
  return line + extra + ctx.u * 1.15;
};

export const footerHeight = (ctx) => (ctx.rs.s.showFooter ? ctx.u * 1.9 : 0);

export const drawFooter = (sheet, ctx, box, number, total) => {
  if (!ctx.rs.s.showFooter) return;
  const { u, theme } = ctx;
  const size = u * 0.8;
  const base = box.y + box.h - u * 0.15;
  const style = { face: ctx.face(400), size, fill: theme.muted };
  sheet.text(box.x, base, 'Planlarken ile hazırlandı', style);
  sheet.text(box.x + box.w, base, URL_TEXT, { ...style, anchor: 'end' });
  if (total > 1) sheet.text(box.x + box.w / 2, base, `${number} / ${total}`, { ...style, face: ctx.face(700), anchor: 'middle' });
};

export const weekText = (from) => `${isoWeek(from)}. hafta`;
