/**
 * Çıktı sayfasının tasarım sistemi: temalar, yazı tipleri, vurgu renkleri,
 * kâğıt boyutları ve kullanıcı özelleştirmeleri.
 */

export const FONTS = {
  serif: { label: 'Klasik Serif', family: "'Playfair Display Variable', 'Playfair Display', Georgia, 'Times New Roman', serif" },
  sans: { label: 'Modern Sans', family: "'Inter Variable', 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif" },
  hand: { label: 'El Yazısı', family: "'Caveat Variable', 'Caveat', 'Segoe Print', 'Bradley Hand', cursive" },
  mono: { label: 'Daktilo', family: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, 'Courier New', monospace" }
};

export const THEMES = {
  minimalist: {
    label: 'Minimalist',
    desc: 'Temiz, ince çizgili, krem ve beyaz',
    bg: '#FFFFFF', text: '#1C1917', muted: '#78716C', border: '#E7E5E4', card: '#FAFAF9', weekend: '#FAF7F2',
    accent: '#F97316', header: 'line', radius: 8, titleFont: 'serif', bodyFont: 'sans', pattern: 'none', borderStyle: 'solid'
  },
  journal: {
    label: 'Bullet Journal',
    desc: 'Noktalı defter, elle çizilmiş his',
    bg: '#FBF7EE', text: '#33291B', muted: '#8A7557', border: '#C9B896', card: 'transparent', weekend: '#F4EDDC',
    accent: '#B4541A', header: 'dashed', radius: 3, titleFont: 'hand', bodyFont: 'mono', pattern: 'dots', borderStyle: 'dashed'
  },
  magazine: {
    label: 'Magazin',
    desc: 'Editoryal, koyu başlık bloğu, keskin köşeler',
    bg: '#FFFFFF', text: '#0B0B0B', muted: '#5B5B5B', border: '#1A1A1A', card: '#F5F5F5', weekend: '#F0F0F0',
    accent: '#111111', header: 'block', radius: 0, titleFont: 'serif', bodyFont: 'sans', pattern: 'none', borderStyle: 'solid'
  },
  nordic: {
    label: 'Nordik',
    desc: 'Sakin gri-mavi tonlar',
    bg: '#F2F6FA', text: '#1B2B3A', muted: '#66798C', border: '#CBD6E1', card: '#FFFFFF', weekend: '#E8EFF6',
    accent: '#2F6DB5', header: 'line', radius: 10, titleFont: 'sans', bodyFont: 'sans', pattern: 'none', borderStyle: 'solid'
  },
  forest: {
    label: 'Orman',
    desc: 'Toprak ve yeşil, organik',
    bg: '#F5F8F1', text: '#1E2D1E', muted: '#62795F', border: '#B8CBB4', card: '#FFFFFF', weekend: '#EAF1E4',
    accent: '#2F7A3E', header: 'line', radius: 12, titleFont: 'serif', bodyFont: 'sans', pattern: 'none', borderStyle: 'solid'
  },
  midnight: {
    label: 'Gece',
    desc: 'Koyu zemin, masaüstü/telefon duvar kâğıdı için',
    bg: '#14161C', text: '#ECEDF2', muted: '#9AA0AE', border: '#2E3340', card: '#1C1F27', weekend: '#191C23',
    accent: '#8B7CF6', header: 'line', radius: 10, titleFont: 'serif', bodyFont: 'sans', pattern: 'none', borderStyle: 'solid'
  }
};

export const ACCENTS = [
  { value: '#F97316', label: 'Turuncu' },
  { value: '#E11D48', label: 'Gül' },
  { value: '#C026D3', label: 'Mor-pembe' },
  { value: '#7C3AED', label: 'Mor' },
  { value: '#2563EB', label: 'Mavi' },
  { value: '#0891B2', label: 'Turkuaz' },
  { value: '#059669', label: 'Zümrüt' },
  { value: '#CA8A04', label: 'Hardal' },
  { value: '#B4541A', label: 'Toprak' },
  { value: '#111111', label: 'Siyah' }
];

export const TEXT_SIZES = {
  sm: { label: 'Küçük', base: 10.5, title: 26 },
  md: { label: 'Normal', base: 12, title: 30 },
  lg: { label: 'Büyük', base: 13.5, title: 34 }
};

export const BORDER_STYLES = { solid: 'Düz', dashed: 'Kesikli', dotted: 'Noktalı', none: 'Yok' };
export const PATTERNS = { theme: 'Temaya göre', none: 'Düz', dots: 'Nokta', lines: 'Çizgili', grid: 'Kareli' };
export const ALIGNS = { left: 'Sol', center: 'Orta', right: 'Sağ' };

export const PAPERS = {
  A4: { label: 'A4', w: 210, h: 297 },
  A3: { label: 'A3', w: 297, h: 420 },
  A5: { label: 'A5', w: 148, h: 210 },
  Letter: { label: 'Letter', w: 216, h: 279 }
};

export const MM_TO_PX = 96 / 25.4;

export const getPageSize = (meta) => {
  const p = PAPERS[meta.paper] || PAPERS.A4;
  const land = meta.orientation !== 'portrait';
  const wMm = land ? p.h : p.w;
  const hMm = land ? p.w : p.h;
  return { wMm, hMm, wPx: Math.round(wMm * MM_TO_PX), hPx: Math.round(hMm * MM_TO_PX), landscape: land };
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
  pattern: 'theme',
  showLegend: true,
  showFooter: true,
  showDone: true,
  showNotes: true,
  highlightWeekend: true,
  writeArea: 0             // sayfa altına eklenecek elle yazma çizgisi sayısı
};

/** Kullanıcı seçimlerini tema ile birleştirip sayfanın kullanacağı nihai değerleri üretir */
export const resolveStyle = (style) => {
  const s = { ...defaultStyle, ...(style || {}) };
  const theme = THEMES[s.themeId] || THEMES.minimalist;
  const size = TEXT_SIZES[s.textSize] || TEXT_SIZES.md;
  const titleKey = s.titleFont === 'theme' ? theme.titleFont : s.titleFont;
  const bodyKey = s.bodyFont === 'theme' ? theme.bodyFont : s.bodyFont;
  // El yazısı fontu aynı punto ile küçük göründüğü için biraz büyütülür
  const bodyBoost = bodyKey === 'hand' ? 1.18 : 1;
  const titleBoost = titleKey === 'hand' ? 1.2 : 1;
  return {
    theme,
    accent: s.accent || theme.accent,
    titleFamily: (FONTS[titleKey] || FONTS.serif).family,
    bodyFamily: (FONTS[bodyKey] || FONTS.sans).family,
    base: size.base * bodyBoost,
    titleSize: size.title * titleBoost,
    borderStyle: s.borderStyle === 'theme' ? theme.borderStyle : s.borderStyle,
    pattern: s.pattern === 'theme' ? theme.pattern : s.pattern,
    align: s.titleAlign,
    s
  };
};

/** #RRGGBB → rgba() (html2canvas, color-mix gibi yeni sözdizimlerini çözemediği için) */
export const hexA = (hex, alpha) => {
  const h = String(hex || '#000000').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  const n = parseInt(full.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

/** Zemin rengine göre okunabilir yazı rengi (siyah/beyaz) */
export const readableOn = (hex) => {
  const h = String(hex || '#000000').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  const n = parseInt(full.slice(0, 6), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#111111' : '#FFFFFF';
};
