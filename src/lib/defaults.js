import { addDays, todayKey, monthStart, monthEnd, startOfWeek } from './dates.js';
import { defaultStyle } from './style.js';

export const SCHEMA_VERSION = 4;

export const newId = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const defaultMeta = {
  title: '',
  subtitle: '',
  startTime: '08:00',
  endTime: '20:00',
  paper: 'A4',
  orientation: 'landscape',
  view: 'auto',
  split: 'none',
  margin: 'normal',
  binding: 'none',
  duplex: false,
  twoUp: false,
  overview: false,
  appendix: false
};

/** Örnek veri: bugüne göre hesaplanır, böylece ilk açılışta her zaman "güncel" görünür */
export const buildDefaultData = (today = todayKey()) => {
  const start = monthStart(today);
  const end = monthEnd(today);
  const firstMonday = startOfWeek(addDays(start, 6));
  const at = (n) => addDays(start, n);

  const categories = [
    { id: 'cat_is', name: 'İş & Kariyer', color: '#F97316' },
    { id: 'cat_saglik', name: 'Sağlık & Spor', color: '#10B981' },
    { id: 'cat_kisisel', name: 'Kişisel', color: '#6366F1' },
    { id: 'cat_finans', name: 'Finans', color: '#EC4899' }
  ];

  const base = { completed: false, notes: '', startTime: '', endTime: '', repeat: null, milestone: false };
  const item = (id, title, categoryId, startDate, extra = {}) =>
    ({ ...base, id, title, categoryId, startDate, endDate: startDate, ...extra });

  const items = [
    item('it_1', 'Proje teslimi', 'cat_is', at(19), { milestone: true, notes: 'Son kontrol listesi hazır olsun' }),
    item('it_2', 'Online sertifika programı', 'cat_is', at(7), { endDate: at(17) }),
    item('it_3', 'Koşu antrenmanı', 'cat_saglik', addDays(firstMonday, 1), {
      startTime: '07:30', endTime: '08:15', repeat: { freq: 'weekly', days: [1, 3] }
    }),
    item('it_4', 'Bütçe gözden geçirme', 'cat_finans', at(25), { milestone: true }),
    item('it_5', 'Aile buluşması', 'cat_kisisel', at(13), { startTime: '13:00', endTime: '16:00' }),
    item('it_6', 'Haftalık değerlendirme', 'cat_is', addDays(firstMonday, 4), {
      startTime: '17:00', endTime: '17:45', repeat: { freq: 'weekly', days: [4] }
    })
  ];

  const notes = [
    { id: 'nt_1', date: at(3), time: '14:30', text: 'Diş randevusu', color: '#FDE68A' },
    { id: 'nt_2', date: at(11), time: '', text: 'Annemi ara', color: '#FBCFE8' }
  ];

  const habits = [
    { id: 'hb_1', name: 'Su iç (2 L)' },
    { id: 'hb_2', name: '20 sayfa kitap' },
    { id: 'hb_3', name: '30 dk yürüyüş' }
  ];

  return {
    version: SCHEMA_VERSION,
    meta: { ...defaultMeta, startDate: start, endDate: end },
    categories,
    items,
    notes,
    habits,
    style: { ...defaultStyle, modules: { ...defaultStyle.modules } }
  };
};

/** Boş bir plan: aralık ve tasarım korunmadan, içerik olmadan */
export const buildBlankData = (today = todayKey()) => {
  const d = buildDefaultData(today);
  return { ...d, items: [], notes: [], habits: [] };
};
