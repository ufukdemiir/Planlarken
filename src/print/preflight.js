/**
 * Baskı öncesi kontrol: çıktıda eksik ya da sorunlu bir şey varsa, sorunu ve tek tıkla
 * çözümünü söyler. Hiçbir sorun yoksa "Baskıya hazır" der.
 * Dönüş: [{ id, tone: 'ok' | 'info' | 'warn', text, actions: [{ label, meta?, style? }] }]
 */
import { parseKey } from '../lib/dates.js';
import { allowedSplits, SPLITS } from '../lib/views.js';
import { RELIGIOUS_YEARS } from '../lib/holidays.js';
import { THEMES } from '../lib/style.js';

const MIN_READABLE_PT = 5.4;
const list = (names) => {
  const shown = names.slice(0, 3).map((n) => `“${n}”`);
  const rest = names.length - shown.length;
  return `${shown.join(', ')}${rest > 0 ? ` ve ${rest} öğe daha` : ''}`;
};

export const preflight = (data, doc) => {
  const { meta, style } = data;
  const out = [];
  const pages = doc.pages.length;

  if (doc.truncated) {
    out.push({
      id: 'truncated', tone: 'warn', actions: [],
      text: 'Aralık çok uzun olduğu için yalnızca ilk 400 sayfa üretildi. Daha kısa bir aralık seçin ya da sayfa bölmeyi kapatın.'
    });
  }

  if (doc.hidden.length) {
    const names = list(doc.hidden.map((h) => h.title));
    if (doc.view === 'habits') {
      out.push({ id: 'hidden', tone: 'info', actions: [], text: 'Alışkanlık sayfasında yalnızca alışkanlıklar gösterilir; görevleriniz diğer görünümlerde yer alır.' });
    } else if (meta.appendix) {
      out.push({ id: 'hidden', tone: 'info', actions: [], text: `${names} sayfaya sığmadı; “Ayrıntılı liste” sayfalarında yer alıyor.` });
    } else {
      const actions = [{ label: 'Ayrıntılı liste ekle', meta: { appendix: true } }];
      // Bir adım daha sık bölme (yıl → ay → hafta → gün); en kaba uygun olanı öner
      const order = ['year', 'month', 'week', 'day'];
      const finer = order.slice(meta.split === 'none' ? 0 : order.indexOf(meta.split) + 1)
        .find((s) => allowedSplits(meta.startDate, meta.endDate).includes(s));
      if (finer) actions.push({ label: SPLITS[finer].label, meta: { split: finer } });
      if (meta.paper !== 'A3') actions.push({ label: 'A3 kâğıt', meta: { paper: 'A3' } });
      if (style.textSize !== 'sm') actions.push({ label: 'Küçük yazı', style: { textSize: 'sm' } });
      out.push({ id: 'hidden', tone: 'warn', actions, text: `${names} sayfaya sığmadığı için basılmayacak.` });
    }
  }

  if (Number.isFinite(doc.minPt) && doc.minPt < MIN_READABLE_PT) {
    const actions = [];
    if (meta.paper !== 'A3') actions.push({ label: 'A3 kâğıt', meta: { paper: 'A3' } });
    actions.push({ label: 'Daha az sayfa bölme', meta: { split: 'none' } });
    out.push({
      id: 'small', tone: 'warn', actions: meta.split === 'none' ? actions.slice(0, 1) : actions,
      text: `En küçük yazı ${doc.minPt.toFixed(1).replace('.', ',')} punto; kâğıtta okumak zor olabilir.`
    });
  }

  if (THEMES[style.themeId]?.dark && !style.inkSaver && !style.blank) {
    out.push({
      id: 'ink', tone: 'info', actions: [{ label: 'Mürekkep tasarrufu', style: { inkSaver: true } }],
      text: 'Koyu şablon sayfanın tamamını boyar; yazıcıda çok mürekkep harcar.'
    });
  }

  if (style.showHolidays) {
    const a = parseKey(meta.startDate).y;
    const b = parseKey(meta.endDate).y;
    const first = RELIGIOUS_YEARS[0];
    const last = RELIGIOUS_YEARS[RELIGIOUS_YEARS.length - 1];
    if (a < first || b > last) {
      out.push({
        id: 'holidays', tone: 'info', actions: [],
        text: `Dinî bayramlar yalnızca ${first}–${last} arası için bilinir; sabit tarihli resmî tatiller her yıl gösterilir.`
      });
    }
  }

  if (!out.some((o) => o.tone === 'warn')) {
    out.unshift({
      id: 'ready', tone: 'ok', actions: [],
      text: `Baskıya hazır · ${pages} sayfa ${meta.paper}${doc.logical !== pages ? ` (${doc.logical} sayfa, iki yan yana)` : ''}`
    });
  }
  return out;
};
