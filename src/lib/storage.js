import { buildDefaultData, SCHEMA_VERSION } from './defaults';
import { isValidKey } from './dates';
import { defaultStyle, THEMES, PAPERS } from './style';

const DATA_KEY = 'planlarken_v3';
const LEGACY_KEY = 'planlarken_v2';
const PREFS_KEY = 'planlarken_prefs';

const str = (v, max = 400) => (typeof v === 'string' ? v.slice(0, max) : '');
const time = (v) => (/^\d{1,2}:\d{2}$/.test(v || '') ? v : '');
const hex = (v, fallback) => (/^#[0-9a-fA-F]{6}$/.test(v || '') ? v : fallback);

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
    paper: PAPERS[m.paper] ? m.paper : 'A4',
    orientation: m.orientation === 'portrait' ? 'portrait' : 'landscape',
    view: ['auto', 'hour', 'days', 'month', 'timeline'].includes(m.view) ? m.view : 'auto'
  };

  const categories = cats
    .filter((c) => c && c.id)
    .map((c) => ({ id: String(c.id), name: str(c.name, 60) || 'Kategori', color: hex(c.color, '#F97316') }));
  if (categories.length === 0) categories.push(...fallback.categories.slice(0, 1));
  const catIds = new Set(categories.map((c) => c.id));

  const items = its
    .filter((i) => i && i.id && isValidKey(i.startDate))
    .map((i) => {
      const s = i.startDate;
      const e = isValidKey(i.endDate) && i.endDate >= s ? i.endDate : s;
      return {
        id: String(i.id),
        title: str(i.title, 160) || 'Adsız',
        startDate: s,
        endDate: e,
        startTime: time(i.startTime),
        endTime: time(i.endTime),
        categoryId: catIds.has(i.categoryId) ? i.categoryId : categories[0].id,
        milestone: !!i.milestone,
        completed: !!i.completed,
        notes: str(i.notes, 600)
      };
    });

  const notes = (Array.isArray(raw.notes) ? raw.notes : [])
    .filter((n) => n && n.id && isValidKey(n.date))
    .map((n) => ({
      id: String(n.id),
      date: n.date,
      time: time(n.time),
      text: str(n.text, 300) || '…',
      color: hex(n.color, '#FDE68A')
    }));

  const st = raw.style && typeof raw.style === 'object' ? raw.style : {};
  const style = { ...defaultStyle, ...st };
  if (!THEMES[style.themeId]) style.themeId = defaultStyle.themeId;
  if (style.accent && !/^#[0-9a-fA-F]{6}$/.test(style.accent)) style.accent = null;
  style.writeArea = Math.max(0, Math.min(12, Number(style.writeArea) || 0));

  return { version: SCHEMA_VERSION, meta, categories, items, notes, style };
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
