import { addDays, parseKey, toKey, daysInMonth, todayKey } from './dates';
import { defaultStyle } from './style';

export const SCHEMA_VERSION = 3;

export const newId = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Örnek veri: bugüne göre hesaplanır, böylece ilk açılışta her zaman "güncel" görünür */
export const buildDefaultData = () => {
  const today = todayKey();
  const { y, m } = parseKey(today);
  const start = toKey(y, m, 1);
  const end = toKey(y, m, daysInMonth(y, m));
  const at = (n) => addDays(start, n);

  const categories = [
    { id: 'cat_is', name: 'İş & Kariyer', color: '#F97316' },
    { id: 'cat_saglik', name: 'Sağlık & Spor', color: '#10B981' },
    { id: 'cat_kisisel', name: 'Kişisel', color: '#6366F1' },
    { id: 'cat_finans', name: 'Finans', color: '#EC4899' }
  ];

  const base = { completed: false, notes: '', startTime: '', endTime: '' };
  const items = [
    { ...base, id: 'it_1', title: 'Proje teslimi', startDate: at(19), endDate: at(19), categoryId: 'cat_is', milestone: true, notes: 'Son kontrol listesi hazır olsun' },
    { ...base, id: 'it_2', title: 'Online sertifika programı', startDate: at(3), endDate: at(24), categoryId: 'cat_is', milestone: false },
    { ...base, id: 'it_3', title: 'Koşu antrenmanı', startDate: start, endDate: end, categoryId: 'cat_saglik', milestone: false },
    { ...base, id: 'it_4', title: 'Bütçe gözden geçirme', startDate: at(25), endDate: at(25), categoryId: 'cat_finans', milestone: true },
    { ...base, id: 'it_5', title: 'Aile buluşması', startDate: at(14), endDate: at(14), categoryId: 'cat_kisisel', milestone: false, startTime: '13:00', endTime: '16:00' }
  ];

  const notes = [
    { id: 'nt_1', date: at(4), time: '14:30', text: 'Diş randevusu', color: '#FDE68A' },
    { id: 'nt_2', date: at(11), time: '', text: 'Annemi ara', color: '#FBCFE8' }
  ];

  return {
    version: SCHEMA_VERSION,
    meta: {
      title: 'Planım',
      subtitle: 'Küçük adımlar, büyük sonuçlar.',
      startDate: start,
      endDate: end,
      startTime: '08:00',
      endTime: '20:00',
      paper: 'A4',
      orientation: 'landscape',
      view: 'auto'
    },
    categories,
    items,
    notes,
    style: { ...defaultStyle }
  };
};

/** Boş bir plan (sıfırla / yeni plan) */
export const buildBlankData = () => {
  const d = buildDefaultData();
  return { ...d, meta: { ...d.meta, title: '', subtitle: '' }, items: [], notes: [] };
};
