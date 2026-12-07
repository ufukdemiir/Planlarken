/**
 * Plan verisinden baskıya hazır sayfaları üretir. Çıktı yalnızca çizim listesidir:
 * önizleme, yazdırma, PDF ve görsel aynı listeyi çizdiği için birbirinin aynısıdır.
 */
import { Sheet, shiftOp } from './sheet.js';
import { drawHeader, drawFooter, footerHeight, weekText } from './header.js';
import { heading, writingArea, lineStep, digest } from './parts.js';
import { day } from './layouts/day.js';
import { days } from './layouts/days.js';
import { hours } from './layouts/hours.js';
import { calendar } from './layouts/calendar.js';
import { months } from './layouts/months.js';
import { linear } from './layouts/linear.js';
import { years } from './layouts/years.js';
import { timeline } from './layouts/timeline.js';
import { habits } from './layouts/habits.js';
import { agenda, agendaBlocks } from './layouts/agenda.js';
import { resolveStyle, getPageSize, MARGINS, BINDING_MM } from '../lib/style.js';
import { resolveView, resolveSplit, autoView } from '../lib/views.js';
import { expandItems } from '../lib/recur.js';
import { holidaysBetween } from '../lib/holidays.js';
import {
  todayKey, eachDay, addDays, startOfWeek, weekdayIndex, spanDays, monthsBetween, parseKey, toKey,
  daysInMonth, periodLabel
} from '../lib/dates.js';

const LAYOUTS = { day, days, hours, calendar, months, linear, years, timeline, habits };

/** Tarayıcıyı kilitlememek için üst sınır */
export const MAX_PAGES = 400;

/** Yerleşimlerin kullandığı ortak bağlam */
export const createContext = (data, today = todayKey()) => {
  const rs = resolveStyle(data.style, data.meta);
  const categories = data.categories.map((c, index) => ({ ...c, index }));
  const { blank, showDone, showNotes, showHolidays } = rs.s;
  // Başlığı boş öğeler hiçbir yerleşimi bozmasın: tek noktada adlandırılır
  const items = blank ? [] : data.items.filter((i) => showDone || !i.completed)
    .map((i) => (i.title?.trim() ? i : { ...i, title: 'Adsız' }));
  const notes = blank || !showNotes ? [] : data.notes.map((n) => (n.text?.trim() ? n : { ...n, text: '…' }));
  const byYear = new Map();

  return {
    meta: data.meta,
    rs,
    theme: rs.theme,
    u: rs.u,
    today,
    face: (weight = 400) => rs.body.faces[weight],
    titleFace: (weight = 700) => rs.title.faces[weight],
    cats: new Map(categories.map((c) => [c.id, c])),
    categories,
    habits: data.habits || [],
    entries: (from, to) => expandItems(items, from, to),
    notes: (from, to) => notes.filter((n) => n.date >= from && n.date <= to),
    holiday: (date) => {
      if (!showHolidays) return null;
      const year = date.slice(0, 4);
      if (!byYear.has(year)) byYear.set(year, holidaysBetween(`${year}-01-01`, `${year}-12-31`));
      return byYear.get(year).get(date) || null;
    },
    holidays: (from, to) => (showHolidays ? holidaysBetween(from, to) : new Map())
  };
};

/** Hangi sayfanın hangi dönemi hangi görünümle göstereceği */
export const planPages = (meta) => {
  const a = meta.startDate;
  const b = meta.endDate;
  const split = resolveSplit(meta);
  const view = resolveView(meta);
  const clip = (from, to) => ({ from: from > a ? from : a, to: to < b ? to : b });
  const main = (range, extra = {}) => ({ role: 'main', view, ...range, ...extra });
  let pages = [];

  if (split === 'day') {
    pages = eachDay(a, b, MAX_PAGES).map((d) => main({ from: d, to: d }));
  } else if (split === 'week') {
    for (let week = startOfWeek(a); week <= b && pages.length < MAX_PAGES; week = addDays(week, 7)) {
      const end = addDays(week, 6);
      pages.push(main(clip(week, end), { gridFrom: week, gridTo: end }));
    }
  } else if (split === 'month') {
    pages = monthsBetween(a, b).map(({ y, m }) => {
      const first = toKey(y, m, 1);
      const last = toKey(y, m, daysInMonth(y, m));
      return main(clip(first, last), { gridFrom: first, gridTo: last });
    });
  } else if (split === 'year') {
    for (let y = parseKey(a).y; y <= parseKey(b).y; y++) {
      pages.push(main(clip(toKey(y, 0, 1), toKey(y, 11, 31))));
    }
  } else {
    pages = [main({ from: a, to: b })];
  }

  // Bölünmüş planlarda en başa tüm dönemi gösteren bir özet sayfa
  if (meta.overview && split !== 'none') {
    pages.unshift({ role: 'overview', view: autoView(a, b), from: a, to: b });
  }
  return { view, split, pages };
};

const headerInfo = (ctx, plan, split) => {
  const { meta } = ctx;
  const custom = meta.title.trim();
  const subtitle = meta.subtitle.trim();

  const legend = () => {
    if (!ctx.rs.s.showLegend || plan.view === 'habits' || plan.view === 'timeline') return [];
    // Boş sayfada renk anahtarı olarak bütün kategoriler durur
    if (ctx.rs.s.blank) return ctx.categories;
    const used = new Set(ctx.entries(plan.from, plan.to).map((e) => e.categoryId));
    return ctx.categories.filter((c) => used.has(c.id));
  };

  if (plan.view === 'day') {
    return { date: plan.from, title: custom, subtitle, legend: legend() };
  }

  // Aylık ve haftalık bölmede başlık, çizilen tam ayı / haftayı adlandırır
  const from = split === 'month' || split === 'week' ? plan.gridFrom || plan.from : plan.from;
  const to = split === 'month' || split === 'week' ? plan.gridTo || plan.to : plan.to;
  const period = split === 'year' && plan.role === 'main' ? String(parseKey(plan.from).y) : periodLabel(from, to);
  const week = spanDays(from, to) === 7 && weekdayIndex(from) === 0 ? weekText(from) : '';

  if (custom) {
    const aside = week ? `${period}, ${week}` : period;
    return { title: custom, aside: plan.role === 'overview' ? `Genel bakış, ${period}` : aside, subtitle, legend: legend() };
  }
  return { title: period, aside: plan.role === 'overview' ? 'Genel bakış' : week, subtitle, legend: legend() };
};

/** Sayfa numarasına göre kenar boşlukları (cilt payı çift taraflıda yer değiştirir) */
export const pageBox = (meta, number) => {
  const size = getPageSize(meta);
  const m = (MARGINS[meta.margin] || MARGINS.normal).mm;
  const back = meta.duplex && number % 2 === 0;
  const left = m + (meta.binding === 'left' && !back ? BINDING_MM : 0);
  const rightPad = m + (meta.binding === 'left' && back ? BINDING_MM : 0);
  const top = m + (meta.binding === 'top' ? BINDING_MM : 0);
  return { x: left, y: top, w: size.w - left - rightPad, h: size.h - top - m };
};

const newSheet = (ctx, meta) => {
  const size = getPageSize(meta);
  const sheet = new Sheet(size.w, size.h);
  if (ctx.theme.bg.toUpperCase() !== '#FFFFFF') sheet.rect(0, 0, size.w, size.h, { fill: ctx.theme.bg });
  return sheet;
};

/** Başlık, gövde ve isteğe bağlı not satırlarıyla tek bir sayfa */
const drawPage = (ctx, plan, info, number) => {
  const sheet = newSheet(ctx, ctx.meta);
  const box = pageBox(ctx.meta, number);
  const top = drawHeader(sheet, ctx, box, info);
  const bottom = box.y + box.h - footerHeight(ctx);
  const area = { x: box.x, y: top, w: box.w, h: bottom - top };

  const lines = plan.role === 'agenda' || !ctx.rs.s.showNotes ? 0 : ctx.rs.s.writeArea;
  if (lines > 0) {
    const step = lineStep(ctx);
    const headH = ctx.u * 1.7;
    const count = Math.min(lines, Math.max(0, Math.floor((area.h * 0.35 - headH) / step)));
    if (count > 0) {
      const h = headH + count * step;
      const y = bottom - h;
      heading(sheet, ctx, box.x, y, box.w, 'Notlar');
      writingArea(sheet, ctx, box.x, y + headH - ctx.u * 0.2, box.w, count * step + 0.1, {
        pattern: ctx.rs.pattern === 'none' ? 'lines' : ctx.rs.pattern, step
      });
      area.h -= h + ctx.u * 1.2;
    }
  }
  return { sheet, area, box };
};

/** A5 sayfaları kesim işaretleriyle A4 üzerine ikişer yerleştirir */
const imposeTwoUp = (pages, meta) => {
  const a5 = getPageSize(meta);
  const stacked = a5.landscape;
  const paper = stacked ? { w: 210, h: 297 } : { w: 297, h: 210 };
  const half = stacked ? paper.h / 2 : paper.w / 2;
  const slack = (half - (stacked ? a5.h : a5.w)) / 2;
  const out = [];
  for (let i = 0; i < pages.length; i += 2) {
    const sheet = new Sheet(paper.w, paper.h);
    const pair = pages.slice(i, i + 2);
    pair.forEach((page, k) => {
      const dx = stacked ? (paper.w - a5.w) / 2 : k * half + slack;
      const dy = stacked ? k * half + slack : (paper.h - a5.h) / 2;
      page.sheet.ops.forEach((op) => sheet.ops.push(shiftOp(op, dx, dy)));
      sheet.minPt = Math.min(sheet.minPt, page.sheet.minPt);
    });
    const mark = { stroke: '#808080', sw: 0.2 };
    if (stacked) {
      sheet.line(0, half, 5, half, mark);
      sheet.line(paper.w - 5, half, paper.w, half, mark);
    } else {
      sheet.line(half, 0, half, 5, mark);
      sheet.line(half, paper.h - 5, half, paper.h, mark);
    }
    out.push({ sheet, label: pair.map((p) => p.label).join(' + ') });
  }
  return { pages: out, paper };
};

/**
 * @returns {{
 *   pages: {sheet: Sheet, label: string}[], paper: {w:number,h:number}, logical: number,
 *   view: string, split: string, hidden: {id:string,title:string}[], minPt: number, truncated: boolean
 * }}
 */
export const buildDocument = (data, { today = todayKey(), limit = Infinity } = {}) => {
  const ctx = createContext(data, today);
  const { meta } = ctx;
  const { view, split, pages: plans } = planPages(meta);
  const hidden = new Map();
  const built = [];

  plans.slice(0, Math.min(MAX_PAGES, limit)).forEach((plan) => {
    const number = built.length + 1;
    const { sheet, area, box } = drawPage(ctx, plan, headerInfo(ctx, plan, split), number);
    LAYOUTS[plan.view](sheet, ctx, area, plan);
    // Özet sayfanın sığdıramadıkları ayrıntı sayfalarında zaten vardır
    if (plan.role === 'main') {
      sheet.hidden.forEach((title, key) => hidden.set(String(key).split('@')[0], title));
    }
    const label = plan.role === 'overview' ? 'Genel bakış' : periodLabel(plan.from, plan.to);
    built.push({ sheet, box, label });
  });

  let truncated = plans.length > MAX_PAGES || (split === 'day' && spanDays(meta.startDate, meta.endDate) > MAX_PAGES);

  if (meta.appendix && !ctx.rs.s.blank && limit === Infinity) {
    const range = { from: meta.startDate, to: meta.endDate };
    const content = digest(ctx, range.from, range.to);
    let blocks = content.singles.length || content.series.length || content.notes.length ? agendaBlocks(ctx, range) : [];
    let part = 1;
    while (blocks.length) {
      if (built.length >= MAX_PAGES) { truncated = true; break; }
      const number = built.length + 1;
      const info = {
        title: 'Ayrıntılı liste', aside: periodLabel(range.from, range.to), subtitle: meta.title.trim(),
        legend: ctx.rs.s.showLegend ? ctx.categories : []
      };
      const { sheet, area, box } = drawPage(ctx, { role: 'agenda', view: 'agenda', ...range }, info, number);
      blocks = agenda(sheet, ctx, area, blocks);
      built.push({ sheet, box, label: `Ayrıntılı liste ${part}` });
      part += 1;
    }
  }

  built.forEach((page, i) => drawFooter(page.sheet, ctx, page.box, i + 1, built.length));
  const minPt = built.reduce((min, p) => Math.min(min, p.sheet.minPt), Infinity);

  const size = getPageSize(meta);
  const twoUp = meta.twoUp && meta.paper === 'A5';
  const imposed = twoUp ? imposeTwoUp(built, meta) : { pages: built.map(({ sheet, label }) => ({ sheet, label })), paper: { w: size.w, h: size.h } };

  return {
    ...imposed,
    logical: built.length,
    view,
    split,
    hidden: [...hidden].map(([id, title]) => ({ id, title })),
    minPt,
    truncated
  };
};
