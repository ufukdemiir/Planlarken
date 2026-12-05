/**
 * Çıktı sayfasının tasarım sistemi: şablonlar, yazı tipleri, vurgu renkleri,
 * kâğıt ve baskı ayarları. Tüm sayfa ölçüleri milimetredir.
 */

export const FONTS = {
  serif: { label: 'Klasik Serif', faces: { 400: 'serif-400', 600: 'serif-700', 700: 'serif-700' }, scale: 1 },
  sans: { label: 'Modern Sans', faces: { 400: 'inter-400', 600: 'inter-600', 700: 'inter-700' }, scale: 1 },
  // El yazısı fontu aynı punto ile küçük göründüğü için büyütülür
  hand: { label: 'El Yazısı', faces: { 400: 'hand-400', 600: 'hand-700', 700: 'hand-700' }, scale: 1.2 },
  mono: { label: 'Daktilo', faces: { 400: 'mono-400', 600: 'mono-700', 700: 'mono-700' }, scale: 0.9 },
  cond: { label: 'Dar ve Güçlü', faces: { 400: 'cond-400', 600: 'cond-700', 700: 'cond-700' }, scale: 1.05 }
};

/**
 * Renkler: line = baskıda görünür ızgara çizgisi, soft = yazma çizgisi,
 * shade = hafta sonu zemini, holiday = tatil rakamı.
 */
export const THEMES = {
  minimalist: {
    label: 'Minimalist',
    desc: 'Temiz, ince çizgili, bol beyaz',
    bg: '#FFFFFF', text: '#1C1917', muted: '#6B645E', line: '#B9B2A8', soft: '#D8D3CB', shade: '#F5F2ED',
    accent: '#E8590C', holiday: '#C92A2A', radius: 1.4, titleFont: 'serif', bodyFont: 'sans',
    header: 'rule', pattern: 'lines', borderStyle: 'solid'
  },
  journal: {
    label: 'Bullet Journal',
    desc: 'Noktalı defter, el yazısı başlık',
    bg: '#FBF7EE', text: '#33291B', muted: '#7A684B', line: '#B29C74', soft: '#C4B08A', shade: '#F3EAD6',
    accent: '#A94B14', holiday: '#A3201A', radius: 0.8, titleFont: 'hand', bodyFont: 'sans',
    header: 'dashed', pattern: 'dots', borderStyle: 'dashed'
  },
  magazine: {
    label: 'Magazin',
    desc: 'Koyu başlık bloğu, keskin köşeler',
    bg: '#FFFFFF', text: '#0B0B0B', muted: '#4F4F4F', line: '#4A4A4A', soft: '#C8C8C8', shade: '#EFEFEF',
    accent: '#111111', holiday: '#C1121F', radius: 0, titleFont: 'serif', bodyFont: 'sans',
    header: 'block', pattern: 'lines', borderStyle: 'solid'
  },
  maarif: {
    label: 'Takvim Yaprağı',
    desc: 'Saatli takvimden: kırmızı-siyah, iri rakam',
    bg: '#FFFDF8', text: '#161412', muted: '#5C554D', line: '#6A625A', soft: '#CFC6B8', shade: '#FBEDE6',
    accent: '#BF1622', holiday: '#BF1622', radius: 0, titleFont: 'cond', bodyFont: 'sans',
    header: 'double', pattern: 'lines', borderStyle: 'solid', caps: true
  },
  nordic: {
    label: 'Nordik',
    desc: 'Sakin gri-mavi tonlar',
    bg: '#F6F9FB', text: '#1B2B3A', muted: '#586B7E', line: '#A5B9CB', soft: '#CBD8E3', shade: '#E9F0F6',
    accent: '#2F6DB5', holiday: '#B23A48', radius: 2.2, titleFont: 'sans', bodyFont: 'sans',
    header: 'rule', pattern: 'lines', borderStyle: 'solid'
  },
  forest: {
    label: 'Orman',
    desc: 'Toprak ve yeşil, organik',
    bg: '#F8FAF5', text: '#1E2D1E', muted: '#556B52', line: '#9DB398', soft: '#C8D7C3', shade: '#ECF2E6',
    accent: '#2F7A3E', holiday: '#AE3B2B', radius: 2.4, titleFont: 'serif', bodyFont: 'sans',
    header: 'rule', pattern: 'lines', borderStyle: 'solid'
  },
  midnight: {
    label: 'Gece',
    desc: 'Koyu zemin, ekran duvar kâğıdı için',
    bg: '#14161C', text: '#ECEDF2', muted: '#A3A9B8', line: '#4A5062', soft: '#333948', shade: '#1D2029',
    accent: '#9B8CFF', holiday: '#FF8080', radius: 2.2, titleFont: 'serif', bodyFont: 'sans',
    header: 'rule', pattern: 'dots', borderStyle: 'solid', dark: true
  }
};

/** Mürekkep tasarrufu: her şablonu saf siyah-beyaza çevirir */
export const INK_SAVER = {
  bg: '#FFFFFF', text: '#000000', muted: '#3F3F3F', line: '#6E6E6E', soft: '#B4B4B4', shade: '#F0F0F0',
  accent: '#000000', holiday: '#000000', dark: false
};

export const ACCENTS = [
  { value: '#E8590C', label: 'Turuncu' },
  { value: '#E11D48', label: 'Gül' },
  { value: '#C026D3', label: 'Mor-pembe' },
  { value: '#7C3AED', label: 'Mor' },
  { value: '#2563EB', label: 'Mavi' },
  { value: '#0E7490', label: 'Turkuaz' },
  { value: '#047857', label: 'Zümrüt' },
  { value: '#A16207', label: 'Hardal' },
  { value: '#A94B14', label: 'Toprak' },
  { value: '#111111', label: 'Siyah' }
];

export const TEXT_SIZES = {
  sm: { label: 'Küçük', scale: 0.9 },
  md: { label: 'Normal', scale: 1 },
  lg: { label: 'Büyük', scale: 1.14 }
};

export const BORDER_STYLES = { solid: 'Düz', dashed: 'Kesikli', dotted: 'Noktalı', none: 'Yok' };
export const PATTERNS = { theme: 'Şablona göre', lines: 'Çizgili', dots: 'Noktalı', grid: 'Kareli', none: 'Boş' };
export const ALIGNS = { left: 'Sol', center: 'Orta', right: 'Sağ' };

export const PAPERS = {
  A4: { label: 'A4', w: 210, h: 297, scale: 1 },
  A3: { label: 'A3', w: 297, h: 420, scale: 1.3 },
  A5: { label: 'A5', w: 148, h: 210, scale: 0.84 },
  Letter: { label: 'Letter', w: 215.9, h: 279.4, scale: 1 }
};

export const MARGINS = {
  narrow: { label: 'Dar', mm: 6 },
  normal: { label: 'Normal', mm: 10 },
  wide: { label: 'Geniş', mm: 15 }
};
export const BINDINGS = { none: 'Yok', left: 'Sol kenar', top: 'Üst kenar' };
export const BINDING_MM = 12;

export const getPageSize = (meta) => {
  const p = PAPERS[meta.paper] || PAPERS.A4;
  const landscape = meta.orientation !== 'portrait';
  return { w: landscape ? p.h : p.w, h: landscape ? p.w : p.h, landscape, scale: p.scale };
};

export const NOTE_COLORS = ['#FDE68A', '#FBCFE8', '#BFDBFE', '#BBF7D0', '#FED7AA', '#DDD6FE'];
export const CATEGORY_COLORS = ['#F97316', '#10B981', '#6366F1', '#EC4899', '#F59E0B', '#3B82F6', '#8B5CF6', '#14B8A6', '#EF4444', '#84CC16', '#06B6D4', '#A855F7'];

export const defaultStyle = {
  themeId: 'minimalist',
  accent: null,            // null → temanın vurgu rengi
  titleFont: 'theme',
  bodyFont: 'theme',
  textSize: 'md',
  borderStyle: 'theme',
  titleAlign: 'left',
  pattern: 'theme',        // yazma alanlarının deseni
  inkSaver: false,
  blank: false,            // içeriği gizle: elle doldurmak için boş sayfa
  showLegend: true,
  showFooter: true,
  showDone: true,
  showNotes: true,
  highlightWeekend: true,
  showHolidays: true,
  markPast: false,         // yıl tablosunda geçen zamanı tara
  writeArea: 0,            // sayfa altına eklenecek elle yazma çizgisi sayısı
  modules: { priorities: true, todos: true, habits: true, notes: true } // gün sayfası bölümleri
};

const rgb = (hex) => {
  const h = String(hex || '#000000').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  const n = parseInt(full.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** a üzerine b'yi t oranında karıştırır (baskıda saydamlık yerine düz renk kullanılır) */
export const mix = (a, b, t) => {
  const A = rgb(a);
  const B = rgb(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};

/** Zemin rengine göre okunabilir yazı rengi (siyah/beyaz) */
export const readableOn = (hex) => {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#111111' : '#FFFFFF';
};

const PT = 25.4 / 72; // 1 punto = mm

/** Kullanıcı seçimlerini şablonla birleştirip sayfanın kullanacağı nihai değerleri üretir */
export const resolveStyle = (style, meta) => {
  const s = { ...defaultStyle, ...(style || {}) };
  s.modules = { ...defaultStyle.modules, ...(style?.modules || {}) };
  const base = THEMES[s.themeId] || THEMES.minimalist;
  let accent = s.accent || base.accent;
  // Koyu şablonda siyah vurgu görünmez olur
  if (base.dark && accent.toUpperCase() === '#111111') accent = base.accent;
  const theme = s.inkSaver ? { ...base, ...INK_SAVER } : { ...base, accent };
  const paper = PAPERS[meta?.paper] || PAPERS.A4;
  const size = TEXT_SIZES[s.textSize] || TEXT_SIZES.md;
  const titleKey = s.titleFont === 'theme' || !FONTS[s.titleFont] ? base.titleFont : s.titleFont;
  const bodyKey = s.bodyFont === 'theme' || !FONTS[s.bodyFont] ? base.bodyFont : s.bodyFont;
  return {
    theme,
    s,
    ink: !!s.inkSaver,
    title: FONTS[titleKey],
    body: FONTS[bodyKey],
    // u: gövde yazısının em boyu (mm). Sayfadaki tüm ölçüler bunun katıdır.
    u: 8.2 * PT * paper.scale * size.scale * FONTS[bodyKey].scale,
    borderStyle: s.borderStyle === 'theme' ? base.borderStyle : s.borderStyle,
    pattern: s.pattern === 'theme' ? base.pattern : s.pattern,
    patternChosen: s.pattern !== 'theme',
    align: s.titleAlign
  };
};
