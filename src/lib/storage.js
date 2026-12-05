import { buildDefaultData, defaultMeta, SCHEMA_VERSION } from './defaults.js';
import { isValidKey } from './dates.js';
import { cleanRepeat } from './recur.js';
import { VIEWS, SPLITS } from './views.js';
import { defaultStyle, THEMES, PAPERS, MARGINS, BINDINGS, TEXT_SIZES, BORDER_STYLES, PATTERNS, ALIGNS, FONTS } from './style.js';

const DATA_KEY = 'planlarken_v3';
const LEGACY_KEY = 'planlarken_v2';
const PREFS_KEY = 'planlarken_prefs';

// Kimlikler dışa aktarılan dosyalara (ICS UID) yazılır: yalnızca güvenli karakterler
const safeId = (v) => String(v).replace(/[^\w.-]/g, '_').slice(0, 64) || 'id';
const str = (v, max = 400) => (typeof v === 'string' ? v.slice(0, max) : '');
const time = (v) => (/^\d{1,2}:\d{2}$/.test(v || '') ? v : '');
const hex = (v, fallback) => (/^#[0-9a-fA-F]{6}$/.test(v || '') ? v : fallback);
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);
// Eski sürümlerdeki görünüm adları
const VIEW_ALIASES = { hour: 'day', month: 'calendar' };

/**
 * Dışarıdan gelen (localStorage, JSON içe aktarma, eski sürüm) verileri
 * güvenli ve eksiksiz bir plana dönüştürür. Geçersizse null döner.
 */
export const sanitizeData = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const fallback = buildDefaultData();

  // v2 uyumluluğu: projectMeta → meta
  const m = raw.meta || raw.projectMeta;
  const cats = raw.categories;
  const its = raw.items;
  if (!m || !Array.isArray(cats) || !Array.isArray(its)) return null;

  let startDate = isValidKey(m.startDate) ? m.startDate : fallback.meta.startDate;
  let endDate = isValidKey(m.endDate) ? m.endDate : fallback.meta.endDate;
  if (endDate < startDate) endDate = startDate;

  const meta = {
    title: str(m.title, 120),
    subtitle: str(m.subtitle, 200),
    startDate,
    endDate,
    startTime: time(m.startTime) || '08:00',
    endTime: time(m.endTime) || '20:00',
    paper: oneOf(m.paper, Object.keys(PAPERS), defaultMeta.paper),
    orientation: m.orientation === 'portrait' ? 'portrait' : 'landscape',
    view: oneOf(VIEW_ALIASES[m.view] || m.view, Object.keys(VIEWS), 'auto'),
    split: oneOf(m.split, Object.keys(SPLITS), 'none'),
    margin: oneOf(m.margin, Object.keys(MARGINS), 'normal'),
    binding: oneOf(m.binding, Object.keys(BINDINGS), 'none'),
    duplex: m.duplex === true,
    twoUp: m.twoUp === true,
    overview: m.overview === true,
    appendix: m.appendix === true
  };

  const categories = cats
    .filter((c) => c && c.id)
    .map((c) => ({ id: safeId(c.id), name: str(c.name, 60).trim() || 'Kategori', color: hex(c.color, '#F97316') }));
  if (categories.length === 0) categories.push(...fallback.categories.slice(0, 1));
  const catIds = new Set(categories.map((c) => c.id));

  const items = its
    .filter((i) => i && i.id && isValidKey(i.startDate))
    .map((i) => {
      const s = i.startDate;
      const e = isValidKey(i.endDate) && i.endDate >= s ? i.endDate : s;
      return {
        id: safeId(i.id),
        title: str(i.title, 160).trim() || 'Adsız',
        startDate: s,
        endDate: e,
        startTime: time(i.startTime),
        endTime: time(i.endTime),
        categoryId: catIds.has(safeId(i.categoryId)) ? safeId(i.categoryId) : categories[0].id,
        milestone: !!i.milestone,
        completed: !!i.completed,
        notes: str(i.notes, 600),
        repeat: cleanRepeat(i.repeat, s)
      };
    });

  const notes = (Array.isArray(raw.notes) ? raw.notes : [])
    .filter((n) => n && n.id && isValidKey(n.date))
    .map((n) => ({
      id: safeId(n.id),
      date: n.date,
      time: time(n.time),
      text: str(n.text, 300).trim() || '…',
      color: hex(n.color, '#FDE68A')
    }));

  const habits = (Array.isArray(raw.habits) ? raw.habits : [])
    .filter((h) => h && h.id && str(h.name).trim())
    .slice(0, 40)
    .map((h) => ({ id: safeId(h.id), name: str(h.name, 60).trim() }));

  const st = raw.style && typeof raw.style === 'object' ? raw.style : {};
  const style = {};
  Object.entries(defaultStyle).forEach(([key, def]) => {
    style[key] = typeof def === 'boolean' ? (typeof st[key] === 'boolean' ? st[key] : def) : (st[key] ?? def);
  });
  if (!THEMES[style.themeId]) style.themeId = defaultStyle.themeId;
  const choices = {
    textSize: Object.keys(TEXT_SIZES),
    borderStyle: ['theme', ...Object.keys(BORDER_STYLES)],
    pattern: Object.keys(PATTERNS),
    titleAlign: Object.keys(ALIGNS),
    titleFont: ['theme', ...Object.keys(FONTS)],
    bodyFont: ['theme', ...Object.keys(FONTS)]
  };
  Object.entries(choices).forEach(([key, list]) => { style[key] = oneOf(style[key], list, defaultStyle[key]); });
  if (style.accent && !/^#[0-9a-fA-F]{6}$/.test(style.accent)) style.accent = null;
  style.writeArea = Math.max(0, Math.min(12, Number(style.writeArea) || 0));
  style.modules = Object.fromEntries(
    Object.keys(defaultStyle.modules).map((k) => [k, st.modules?.[k] !== false])
  );

  return { version: SCHEMA_VERSION, meta, categories, items, notes, habits, style };
};

/* ─── Tercihler (yalnızca "otomatik kaydet" anahtarı) ─── */

export const loadPrefs = () => {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    return { autosave: p.autosave !== false, theme: p.theme === 'dark' || p.theme === 'light' ? p.theme : null };
  } catch {
    return { autosave: true, theme: null };
  }
};

export const savePrefs = (prefs) => {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* depolama kapalı olabilir */ }
};

/* ─── Plan verisi ─── */

export const loadData = () => {
  if (!loadPrefs().autosave) return buildDefaultData();
  try {
    const raw = localStorage.getItem(DATA_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return buildDefaultData();
    return sanitizeData(JSON.parse(raw)) || buildDefaultData();
  } catch {
    return buildDefaultData();
  }
};

export const saveData = (data) => {
  try { localStorage.setItem(DATA_KEY, JSON.stringify(data)); } catch { /* dolu / kapalı */ }
};

export const clearStoredData = () => {
  try {
    localStorage.removeItem(DATA_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch { /* noop */ }
};
