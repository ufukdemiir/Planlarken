/**
 * Hangi zaman aralığında hangi sayfa görünümleri ve sayfa bölme seçenekleri anlamlıdır.
 */
import { spanDays, monthsBetween, parseKey, startOfWeek, diffDays } from './dates.js';

export const VIEWS = {
  day: { label: 'Gün sayfası', hint: 'Saat çizelgesi, öncelikler, yapılacaklar' },
  days: { label: 'Gün kutuları', hint: 'Her güne geniş bir yazma alanı' },
  hours: { label: 'Saatli hafta', hint: 'Günler yan yana, saat saat' },
  calendar: { label: 'Takvim', hint: 'Klasik hafta satırlı takvim' },
  months: { label: 'Ay blokları', hint: 'Küçük takvimler ve altında liste' },
  linear: { label: 'Duvar planı', hint: 'Her ay bir şerit; tüm dönem tek bakışta' },
  years: { label: 'Yıl tablosu', hint: 'Her yıl bir satır, uzun vadeli plan' },
  timeline: { label: 'Zaman çizelgesi', hint: 'Kategorilere göre çubuklar' },
  habits: { label: 'Alışkanlık takibi', hint: 'Gün gün işaretlenecek kutular' }
};

/**
 * "Sayfada göster" seçeneklerinin hangi görünümlerde sayfayı değiştirdiği.
 * Arayüz bunu etkisiz seçenekleri soluklaştırmak için kullanır; tests/toggles.test.js gerçek
 * çıktıyla karşılaştırarak bu tablonun doğruluğunu denetler.
 */
const ALL_VIEWS = Object.keys(VIEWS);
export const SHOW_OPTION_VIEWS = {
  showHolidays: ['day', 'days', 'hours', 'calendar', 'months', 'linear'],
  highlightWeekend: ['days', 'hours', 'calendar', 'months', 'linear', 'habits'],
  showNotes: ALL_VIEWS,
  showDone: ALL_VIEWS.filter((v) => v !== 'habits'),
  markPast: ['years'],
  showLegend: ALL_VIEWS.filter((v) => v !== 'timeline' && v !== 'habits'),
  showFooter: ALL_VIEWS
};
export const SHOW_OPTION_NOTES = {
  showHolidays: 'Yıl tablosu, zaman çizelgesi ve alışkanlık görünümünde etkisiz',
  highlightWeekend: 'Gün sayfası, yıl tablosu ve zaman çizelgesinde etkisiz',
  markPast: 'Yalnızca yıl tablosunda çalışır',
  showDone: 'Alışkanlık görünümünde görev yok',
  showLegend: 'Bu görünümde kategori göstergesi yok'
};
export const showOptionApplies = (key, view) => (SHOW_OPTION_VIEWS[key] || ALL_VIEWS).includes(view);

const yearsBetween = (a, b) => parseKey(b).y - parseKey(a).y + 1;

const rangeViews = (a, b) => {
  const n = spanDays(a, b);
  if (n === 1) return ['day'];
  const months = monthsBetween(a, b).length;
  const out = [];
  if (n <= 14) out.push('days');
  if (n <= 7) out.push('hours');
  if (n <= 62) out.push('calendar');
  if (n >= 20 && months <= 18) out.push('months');
  if (n >= 28 && months <= 18) out.push('linear');
  if (n >= 320) out.push('years');
  if (n >= 8) out.push('timeline');
  if (n >= 5 && n <= 62) out.push('habits');
  return out;
};

/** Aralığa göre en kullanışlı görünüm */
export const autoView = (a, b) => {
  const n = spanDays(a, b);
  if (n === 1) return 'day';
  if (n <= 10) return 'days';
  if (n <= 45) return 'calendar';
  if (n <= 124) return 'months';
  if (monthsBetween(a, b).length <= 18) return 'linear';
  return 'years';
};

export const SPLITS = {
  none: { label: 'Tek sayfa' },
  day: { label: 'Her güne bir sayfa', views: ['day'] },
  week: { label: 'Her haftaya bir sayfa', views: ['days', 'hours', 'habits'] },
  month: { label: 'Her aya bir sayfa', views: ['calendar', 'habits', 'linear'] },
  year: { label: 'Her yıla bir sayfa', views: ['linear', 'months'] }
};

/** Bölme seçildiğinde oluşacak sayfa sayısı */
export const splitCount = (a, b, split) => {
  if (split === 'day') return spanDays(a, b);
  if (split === 'week') return Math.floor(diffDays(startOfWeek(a), b) / 7) + 1;
  if (split === 'month') return monthsBetween(a, b).length;
  if (split === 'year') return yearsBetween(a, b);
  return 1;
};

export const allowedSplits = (a, b) => {
  const n = spanDays(a, b);
  const months = monthsBetween(a, b).length;
  const years = yearsBetween(a, b);
  const out = ['none'];
  if (n >= 2 && n <= 92) out.push('day');
  if (n >= 8 && n <= 400) out.push('week');
  if (months >= 2 && months <= 36) out.push('month');
  if (years >= 2 && years <= 60) out.push('year');
  return out;
};

export const resolveSplit = (meta) =>
  (allowedSplits(meta.startDate, meta.endDate).includes(meta.split) ? meta.split : 'none');

export const allowedViews = (meta) => {
  const split = resolveSplit(meta);
  return split === 'none' ? rangeViews(meta.startDate, meta.endDate) : SPLITS[split].views;
};

export const resolveView = (meta) => {
  const allowed = allowedViews(meta);
  if (allowed.includes(meta.view)) return meta.view;
  return resolveSplit(meta) === 'none' ? autoView(meta.startDate, meta.endDate) : allowed[0];
};

/** Saat aralığı ayarının sayfayı etkilediği görünümler */
export const usesClock = (view) => view === 'day' || view === 'hours';
