/**
 * Yerleşimlerin ortak kullandığı çizim parçaları: ızgara çizgileri, yazma alanları,
 * kategori işaretleri, görev şeritleri, onay kutuları.
 */
import { Sheet } from './sheet.js';
import { textWidth } from './fonts.js';
import { weekdayIndex } from '../lib/dates.js';
import { repeatText } from '../lib/recur.js';
import { mix } from '../lib/style.js';

/* ─── Izgara ─── */

/** Kullanıcının "çizgi stili" seçimine göre yapısal çizgi; "Yok" ise null */
export const gridStroke = (ctx, strong = false) => {
  const style = ctx.rs.borderStyle;
  if (style === 'none') return null;
  const stroke = strong ? ctx.theme.line : mix(ctx.theme.line, ctx.theme.bg, 0.18);
  const sw = strong ? 0.35 : 0.22;
  if (style === 'dashed') return { stroke, sw, dash: [1.4, 0.9] };
  if (style === 'dotted') return { stroke, sw: sw + 0.18, dash: [0.01, 0.95], cap: 'round' };
  return { stroke, sw };
};

export const rule = (sheet, ctx, x1, y1, x2, y2, strong = false) => {
  const g = gridStroke(ctx, strong);
  if (g) sheet.line(x1, y1, x2, y2, g);
};

/** Çerçeve (isteğe bağlı dolgulu) */
export const frame = (sheet, ctx, x, y, w, h, { fill = null, r = ctx.theme.radius, strong = false } = {}) => {
  const g = gridStroke(ctx, strong);
  sheet.rect(x, y, w, h, { fill, r, stroke: g?.stroke ?? null, sw: g?.sw, dash: g?.dash ?? null });
};

/* ─── Yazma alanı ─── */

export const lineStep = (ctx) => Math.max(6, ctx.u * 2.35);

/** Elle yazmak için çizgili / noktalı / kareli alan */
export const writingArea = (sheet, ctx, x, y, w, h, { pattern = ctx.rs.pattern, step = lineStep(ctx) } = {}) => {
  if (pattern === 'none' || w <= 3 || h <= 3) return;
  const color = ctx.theme.soft;
  if (pattern === 'lines') {
    for (let ly = y + step; ly <= y + h + 0.01; ly += step) sheet.line(x, ly, x + w, ly, { stroke: color, sw: 0.2 });
    return;
  }
  const gap = 5;
  const cols = Math.floor(w / gap);
  const rows = Math.floor(h / gap);
  if (cols < 1 || rows < 1) return;
  const ox = x + (w - cols * gap) / 2;
  const oy = y + (h - rows * gap) / 2;
  if (pattern === 'dots') {
    const dot = mix(ctx.theme.line, ctx.theme.bg, 0.1);
    for (let j = 0; j <= rows; j++) {
      sheet.line(ox, oy + j * gap, ox + cols * gap + 0.02, oy + j * gap, { stroke: dot, sw: 0.45, dash: [0.01, gap - 0.01], cap: 'round' });
    }
    return;
  }
  const thin = mix(color, ctx.theme.bg, 0.25);
  for (let j = 0; j <= rows; j++) sheet.line(ox, oy + j * gap, ox + cols * gap, oy + j * gap, { stroke: thin, sw: 0.15 });
  for (let i = 0; i <= cols; i++) sheet.line(ox + i * gap, oy, ox + i * gap, oy + rows * gap, { stroke: thin, sw: 0.15 });
};

/* ─── Kategori işaretleri ─── */

/** Renkli baskıda renk, mürekkep tasarrufunda şekil kategoriyi anlatır */
export const marker = (sheet, ctx, cx, cy, size, cat) => {
  const r = size / 2;
  if (!ctx.rs.ink) { sheet.circle(cx, cy, r, { fill: cat?.color || ctx.theme.muted }); return; }
  const k = (cat?.index ?? 0) % 8;
  const black = ctx.theme.text;
  const outline = { fill: ctx.theme.bg, stroke: black, sw: Math.max(0.18, size * 0.14) };
  const solid = { fill: black };
  const tri = [[cx, cy - r], [cx + r, cy + r * 0.8], [cx - r, cy + r * 0.8]];
  if (k === 0) sheet.circle(cx, cy, r, solid);
  else if (k === 1) sheet.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7, solid);
  else if (k === 2) sheet.poly(tri, solid);
  else if (k === 3) sheet.circle(cx, cy, r * 0.85, outline);
  else if (k === 4) sheet.rect(cx - r * 0.8, cy - r * 0.8, r * 1.6, r * 1.6, outline);
  else if (k === 5) sheet.poly(tri, outline);
  else if (k === 6) {
    sheet.line(cx - r, cy, cx + r, cy, { stroke: black, sw: size * 0.28 });
    sheet.line(cx, cy - r, cx, cy + r, { stroke: black, sw: size * 0.28 });
  } else {
    sheet.line(cx - r * 0.75, cy - r * 0.75, cx + r * 0.75, cy + r * 0.75, { stroke: black, sw: size * 0.25 });
    sheet.line(cx - r * 0.75, cy + r * 0.75, cx + r * 0.75, cy - r * 0.75, { stroke: black, sw: size * 0.25 });
  }
};

export const diamond = (sheet, cx, cy, size, color) => {
  const r = size / 2;
  sheet.poly([[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]], { fill: color });
};

/* ─── Görev şeridi ─── */

export const catOf = (ctx, entry) => ctx.cats.get(entry.categoryId);

export const timeLabel = (entry, withEnd = false) => {
  if (!entry.startTime) return '';
  return withEnd && entry.endTime ? `${entry.startTime}–${entry.endTime}` : entry.startTime;
};

export const tint = (ctx, color) => mix(ctx.theme.bg, color, ctx.theme.dark ? 0.34 : 0.17);

/**
 * Görev kutusu. Başlık gerekirse `lines` satıra sarılır.
 * contL / contR: görev bu kutunun solundan / sağından devam ediyor.
 */
export const chip = (sheet, ctx, x, y, w, h, entry, {
  size = ctx.u, lines = 1, showTime = true, withEnd = false, contL = false, contR = false, note = false
} = {}) => {
  const cat = catOf(ctx, entry);
  const color = cat?.color || '#9CA3AF';
  const { theme } = ctx;
  const r = Math.min(theme.radius * 0.6, h * 0.3);
  const bar = Math.min(0.9, w * 0.08);
  const fill = ctx.rs.ink ? theme.bg : tint(ctx, color);

  if (ctx.rs.ink) {
    sheet.rect(x, y, w, h, { fill, r, stroke: theme.text, sw: entry.milestone ? 0.45 : 0.18 });
  } else {
    sheet.rect(x, y, w, h, { fill, r: contL || contR ? 0 : r });
    if (!contL) sheet.rect(x, y, bar, h, { fill: color });
  }

  const fg = entry.completed ? theme.muted : theme.text;
  const lh = size * 1.22;
  let tx = x + (contL ? 0.7 : bar + 0.8);
  const first = Sheet.middle(y, y + Math.min(h, lh + size * 0.45), ctx.face(400), size);
  if (ctx.rs.ink && !contL && w > size * 5) {
    marker(sheet, ctx, tx + size * 0.3, first - size * 0.34, size * 0.58, cat);
    tx += size * 0.85;
  }
  if (entry.milestone && w > size * 2.5) {
    diamond(sheet, tx + size * 0.34, first - size * 0.34, size * 0.68, ctx.rs.ink ? theme.text : color);
    tx += size * 0.9;
  }

  const right = x + w - 0.5;
  const time = showTime ? timeLabel(entry, withEnd) : '';
  const face = ctx.face(entry.milestone ? 700 : 400);
  const room = right - tx;
  let timeW = time && room > size * 5 ? textWidth(time, ctx.face(700), size * 0.9) + size * 0.4 : 0;
  let titleLines = Sheet.wrap(entry.title, face, size, room, lines, room - timeW).lines;
  // Başlık saatten önemlidir: saat yüzünden başlıktan "ab…" kalacaksa saat çizilmez
  if (timeW && (!titleLines[0] || (titleLines[0].endsWith('…') && titleLines[0].length <= 4))) {
    timeW = 0;
    titleLines = Sheet.wrap(entry.title, face, size, room, lines, room).lines;
  }
  if (timeW) sheet.text(tx, first, time, { face: ctx.face(700), size: size * 0.9, fill: fg });
  // Kutu çok darsa başlığı biraz küçülterek en azından bir parça göster
  let titleSize = size;
  if (lines === 1 && !titleLines[0] && !timeW) {
    titleSize = size * 0.85;
    titleLines = [Sheet.fit(entry.title, face, titleSize, room)];
  }
  // Başlıktan okunur bir şey kalmadıysa (kutu aşırı dar) öğe "görünmeyenler" listesine yazılır
  if (!contL && !Sheet.legible(titleLines[0] ?? '')) sheet.drop(entry.key || entry.id, entry.title);
  titleLines.forEach((ln, i) => {
    if (ln) sheet.text(i === 0 ? tx + timeW : tx, first + i * lh, ln, { face, size: titleSize, fill: fg, strike: entry.completed });
  });

  if (note && entry.notes) {
    const used = Math.max(1, titleLines.length);
    const space = Math.floor((y + h - (first + (used - 1) * lh) - size * 0.4) / lh);
    if (space >= 1) {
      Sheet.wrap(entry.notes, ctx.face(400), size * 0.86, room, space).lines.forEach((ln, i) => {
        sheet.text(tx, first + (used + i) * lh, ln, { face: ctx.face(400), size: size * 0.86, fill: theme.muted });
      });
    }
  }
};

/** Bir görev kutusunun `maxLines` içinde kaç satır tutacağı */
export const chipLines = (ctx, w, entry, maxLines, { size = ctx.u, showTime = true, withEnd = false } = {}) => {
  const room = w - 2.2;
  const time = showTime ? timeLabel(entry, withEnd) : '';
  const timeW = time ? textWidth(time, ctx.face(700), size * 0.9) + size * 0.4 : 0;
  const face = ctx.face(entry.milestone ? 700 : 400);
  const extra = entry.milestone ? size * 0.9 : 0;
  return Math.max(1, Sheet.wrap(entry.title, face, size, room - extra, maxLines, room - extra - timeW).lines.length);
};

/** Yapışkan not */
export const noteTag = (sheet, ctx, x, y, w, h, note, { size = ctx.u * 0.95, lines = 1 } = {}) => {
  const { theme } = ctx;
  const fill = ctx.rs.ink ? theme.shade : theme.dark ? mix(theme.bg, note.color, 0.82) : note.color;
  const fg = ctx.rs.ink ? theme.text : '#2E2716';
  sheet.rect(x, y, w, h, { fill, r: Math.min(theme.radius * 0.5, h * 0.25), stroke: ctx.rs.ink ? theme.line : null, sw: 0.18 });
  const lh = size * 1.22;
  const first = Sheet.middle(y, y + Math.min(h, lh + size * 0.45), ctx.face(400), size);
  const label = note.time ? `${note.time} ${note.text}` : note.text;
  const wrapped = Sheet.wrap(label, ctx.face(400), size, w - 1.4, lines).lines;
  // Kutuya yalnızca "09:…" gibi bir kırıntı sığıyorsa yazılmaz; not "görünmeyenler" listesine girer
  if (!Sheet.legible(wrapped[0] ?? '')) { sheet.drop(note.id, note.text); return; }
  wrapped.forEach((ln, i) => {
    sheet.text(x + 0.8, first + i * lh, ln, { face: ctx.face(400), size, fill: fg });
  });
};

/* ─── Küçük parçalar ─── */

export const checkbox = (sheet, ctx, x, y, s, done = false) => {
  sheet.rect(x, y, s, s, { stroke: ctx.theme.line, sw: 0.3, r: Math.min(ctx.theme.radius * 0.4, s * 0.25) });
  if (done) {
    const stroke = ctx.theme.text;
    sheet.line(x + s * 0.2, y + s * 0.52, x + s * 0.43, y + s * 0.75, { stroke, sw: 0.4, cap: 'round' });
    sheet.line(x + s * 0.43, y + s * 0.75, x + s * 0.84, y + s * 0.24, { stroke, sw: 0.4, cap: 'round' });
  }
};

export const moreLabel = (sheet, ctx, x, y, n, { size = ctx.u * 0.85, anchor = 'start' } = {}) => {
  if (n > 0) sheet.text(x, y, `+${n} daha`, { face: ctx.face(700), size, fill: ctx.theme.accent, anchor });
};

/** Bölüm başlığı; kullanılan yüksekliği döndürür */
export const heading = (sheet, ctx, x, y, w, label) => {
  const size = ctx.u * 1.12;
  const base = y + size * 0.85;
  const used = sheet.text(x, base, label, { face: ctx.face(700), size, fill: ctx.theme.accent });
  if (w - used > 4) sheet.line(x + used + 2, base - size * 0.3, x + w, base - size * 0.3, { stroke: ctx.theme.soft, sw: 0.2 });
  return size * 1.35;
};

export const isWeekend = (ctx, day) => ctx.rs.s.highlightWeekend && weekdayIndex(day) >= 5;

/** Gün rakamının rengi: tatil (ve takvim yaprağında pazar) kırmızı */
export const dayColor = (ctx, day) => {
  const holiday = ctx.holiday(day);
  if (holiday && !holiday.half) return ctx.theme.holiday;
  if (ctx.rs.s.themeId === 'maarif' && weekdayIndex(day) === 6) return ctx.theme.holiday;
  return ctx.theme.text;
};

/** Gün içinde: önce tüm gün olanlar, sonra saate göre */
export const byDayOrder = (a, b) =>
  (a.startTime ? 1 : 0) - (b.startTime ? 1 : 0)
  || (a.startTime || '').localeCompare(b.startTime || '')
  || (b.milestone ? 1 : 0) - (a.milestone ? 1 : 0)
  || a.title.localeCompare(b.title, 'tr');

/** Aynı satıra sığmayan öğeleri şeritlere dizer. boxes: [{a, b}] → şerit numaraları */
export const packLanes = (boxes) => {
  const order = boxes.map((box, i) => i).sort((i, j) => boxes[i].a - boxes[j].a || boxes[j].b - boxes[i].b);
  const ends = [];
  const lanes = new Array(boxes.length).fill(0);
  order.forEach((i) => {
    let lane = ends.findIndex((end) => end <= boxes[i].a + 1e-6);
    if (lane === -1) { lane = ends.length; ends.push(0); }
    ends[lane] = boxes[i].b;
    lanes[i] = lane;
  });
  return { lanes, count: ends.length };
};

/**
 * Gün içi çakışan görevlerin yan yana yerleşimi. Çakışanlar bir "küme" oluşturur; genişlik yalnızca
 * kümenin en yoğun anına göre bölünür, günün başka saatlerindeki görevler dar kalmaz.
 * Yanında boş şerit olan görev yana doğru genişler. boxes: [{a, b}] → [{lane, shown, span}]
 * (lane >= shown ise görev sığmamıştır).
 */
export const columnLayout = (boxes, maxShown) => {
  const { lanes } = packLanes(boxes);
  const byStart = boxes.map((_, k) => k).sort((p, q) => boxes[p].a - boxes[q].a);
  const clusterOf = new Array(boxes.length).fill(0);
  const depth = [];
  let cluster = -1;
  let reach = -Infinity;
  byStart.forEach((k) => {
    if (boxes[k].a >= reach - 1e-6) { cluster += 1; reach = boxes[k].b; depth.push(0); } else reach = Math.max(reach, boxes[k].b);
    clusterOf[k] = cluster;
    depth[cluster] = Math.max(depth[cluster], lanes[k] + 1);
  });
  const meets = (p, q) => boxes[p].a < boxes[q].b - 1e-6 && boxes[q].a < boxes[p].b - 1e-6;
  return boxes.map((_, k) => {
    const shown = Math.min(maxShown, depth[clusterOf[k]]);
    let span = 1;
    while (
      lanes[k] + span < shown
      && !boxes.some((__, o) => o !== k && clusterOf[o] === clusterOf[k] && lanes[o] === lanes[k] + span && meets(k, o))
    ) span += 1;
    return { lane: lanes[k], shown, span };
  });
};

/* ─── Dönem özeti ─── */

/** Aralıktaki içerik: tek seferlik görevler, tekrarlayan seriler (bir kez) ve notlar */
export const digest = (ctx, from, to) => {
  const entries = ctx.entries(from, to);
  const series = new Map();
  entries.filter((e) => e.repeat).forEach((e) => { if (!series.has(e.id)) series.set(e.id, e); });
  return {
    singles: entries.filter((e) => !e.repeat),
    series: [...series.values()],
    notes: ctx.notes(from, to)
  };
};

export const seriesLabel = (entry) =>
  `${entry.title} (${repeatText(entry).toLocaleLowerCase('tr-TR')}${entry.startTime ? ` ${entry.startTime}` : ''})`;

/**
 * Tekrarlayan görevlerin açıklama satırı (yan yana akar).
 * `draw: false` ile yalnızca gereken yükseklik hesaplanır.
 */
export const seriesLegend = (sheet, ctx, x, y, w, series, { maxLines = 3, draw = true } = {}) => {
  const { u, theme } = ctx;
  if (!series.length) return 0;
  const face = ctx.face(400);
  const lh = u * 1.5;
  let cx = 0;
  let line = 0;
  for (let i = 0; i < series.length; i++) {
    const label = Sheet.fit(seriesLabel(series[i]), face, u * 0.9, w - u * 2);
    const width = textWidth(label, face, u * 0.9) + u * 2.4;
    if (cx > 0 && cx + width > w) { cx = 0; line += 1; }
    if (line >= maxLines) {
      if (draw) series.slice(i).forEach((e) => sheet.drop(e.id, e.title));
      break;
    }
    if (draw) {
      const base = y + line * lh + u * 1.05;
      marker(sheet, ctx, x + cx + u * 0.4, base - u * 0.3, u * 0.7, catOf(ctx, series[i]));
      sheet.text(x + cx + u * 1.1, base, label, { face, size: u * 0.9, fill: theme.text });
    }
    cx += width;
  }
  return Math.min(maxLines, line + 1) * lh + u * 0.3;
};
