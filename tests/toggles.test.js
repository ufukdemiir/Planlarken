/**
 * "Sayfada göster" anahtarları ve şablonlar gerçekten sayfayı değiştirmeli.
 * SHOW_OPTION_VIEWS tablosu (arayüzde etkisiz seçenekleri soluklaştırır) gerçek çıktıyla birebir uyumlu olmalı.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDocument } from '../src/print/document.js';
import { buildDefaultData } from '../src/lib/defaults.js';
import { THEMES } from '../src/lib/style.js';
import { VIEWS, SHOW_OPTION_VIEWS } from '../src/lib/views.js';

const BASE = buildDefaultData('2026-12-02');
const TODAY = '2027-01-05';
const RANGE = {
  day: ['2027-01-01', '2027-01-01'], days: ['2026-12-28', '2027-01-10'], hours: ['2026-12-28', '2027-01-03'],
  calendar: ['2027-01-01', '2027-01-31'], months: ['2026-12-01', '2027-02-28'], linear: ['2026-12-01', '2027-02-28'],
  years: ['2026-01-01', '2028-12-31'], timeline: ['2026-12-01', '2027-02-28'], habits: ['2026-12-01', '2026-12-31']
};
const mk = (id, title, s, e, st, c, done) => ({
  id, title, categoryId: BASE.categories[c].id, startDate: s, endDate: e, startTime: st, endTime: '',
  milestone: false, completed: !!done, notes: '', repeat: null
});
const items = [
  mk('a', 'Rapor teslimi', '2026-12-08', '2026-12-08', '', 0, true), mk('b', 'Toplantı', '2026-12-09', '2026-12-09', '10:00', 1),
  mk('c', 'Tatil', '2026-12-24', '2026-12-26', '', 2), mk('d', 'Eski görev', '2026-12-02', '2026-12-03', '', 0, true),
  mk('e', 'Yeni yıl', '2027-01-02', '2027-01-02', '', 1), mk('g', 'Yılbaşı', '2027-01-01', '2027-01-01', '09:00', 1, true)
];
const notes = [
  { id: 'n1', date: '2027-01-01', time: '', text: 'Önemli not', color: '#FDE68A' },
  { id: 'n2', date: '2026-12-10', time: '', text: 'Hediye al', color: '#BFDBFE' }
];

const build = (view, style = {}, meta = {}) => buildDocument({
  ...structuredClone(BASE), items, notes,
  meta: { ...BASE.meta, startDate: RANGE[view][0], endDate: RANGE[view][1], view, split: 'none', paper: 'A4', orientation: 'landscape', overview: false, appendix: false, ...meta },
  style: { ...BASE.style, showHolidays: true, highlightWeekend: true, showNotes: true, showDone: true, markPast: true, showLegend: true, showFooter: true, ...style }
}, { today: TODAY });
const sig = (doc) => JSON.stringify(doc.pages.map((p) => p.sheet.ops));
const texts = (doc) => doc.pages.flatMap((p) => p.sheet.ops.filter((o) => o.t === 'text').map((o) => o.s));

for (const key of Object.keys(SHOW_OPTION_VIEWS)) {
  for (const view of Object.keys(VIEWS)) {
    const expected = SHOW_OPTION_VIEWS[key].includes(view);
    test(`${key} / ${view}: ${expected ? 'sayfayı değiştirir' : 'etkisizdir'}`, () => {
      const changed = sig(build(view, { [key]: true })) !== sig(build(view, { [key]: false }));
      assert.equal(changed, expected, expected ? 'anahtar sayfayı değiştirmiyor' : 'tabloda etkisiz görünen anahtar sayfayı değiştiriyor');
    });
  }
}

test('Notlar kapalıyken hiçbir "Notlar" bölümü çizilmez', () => {
  const short = { startDate: '2027-01-01', endDate: '2027-01-03' };
  for (const [view, extra, meta] of [['day', {}, {}], ['days', {}, short], ['habits', {}, {}], ['calendar', { writeArea: 5 }, {}]]) {
    const on = texts(build(view, { showNotes: true, ...extra }, meta));
    const off = texts(build(view, { showNotes: false, ...extra }, meta));
    assert.ok(on.includes('Notlar'), `${view}: Notlar açıkken başlık olmalı`);
    assert.ok(!off.includes('Notlar'), `${view}: Notlar kapalıyken başlık kalmamalı`);
    assert.ok(!off.some((t) => t.includes('Önemli not') || t.includes('Hediye al')), `${view}: tarihli notlar da kalkmalı`);
  }
});

test('her şablon her görünümde çizilir ve şablonlar birbirinden farklıdır', () => {
  for (const view of Object.keys(VIEWS)) {
    const seen = new Map();
    for (const themeId of Object.keys(THEMES)) {
      const doc = build(view, { themeId, accent: null, inkSaver: false });
      assert.ok(doc.pages.length >= 1, `${themeId}/${view}: sayfa üretilmedi`);
      assert.ok(doc.pages[0].sheet.ops.length > 20, `${themeId}/${view}: sayfa boş`);
      const s = sig(doc);
      assert.ok(!seen.has(s), `${view}: ${themeId} ile ${seen.get(s)} aynı çıktıyı veriyor`);
      seen.set(s, themeId);
    }
  }
});

test('hiçbir sayfada birden fazla "Notlar" bölümü çizilmez', () => {
  const ranges = { days: [['2027-01-01', '2027-01-03'], ['2026-12-28', '2027-01-10']] };
  for (const view of Object.keys(VIEWS)) {
    for (const [from, to] of ranges[view] || [RANGE[view]]) {
      for (const writeArea of [0, 6]) {
        for (const paper of ['A4', 'A5']) {
          const doc = build(view, { writeArea }, { startDate: from, endDate: to, paper });
          doc.pages.forEach((p, i) => {
            const heads = p.sheet.ops.filter((o) => o.t === 'text' && o.s === 'Notlar').length;
            assert.ok(heads <= 1, `${view} ${paper} yazmaÇizgisi=${writeArea} sayfa ${i + 1}: ${heads} adet "Notlar" başlığı`);
          });
        }
      }
    }
  }
});

test('yazma çizgileri açıkken görünümün kendi Notlar alanının yerine geçer', () => {
  for (const [view, meta] of [['day', {}], ['days', { startDate: '2027-01-01', endDate: '2027-01-03' }], ['habits', {}]]) {
    const own = texts(build(view, { writeArea: 0 }, meta)).filter((t) => t === 'Notlar').length;
    const manual = texts(build(view, { writeArea: 6 }, meta)).filter((t) => t === 'Notlar').length;
    assert.equal(own, 1, `${view}: kendi Notlar alanı varsayılan olarak çizilmeli`);
    assert.equal(manual, 1, `${view}: yazma çizgileri açıkken de tek Notlar alanı olmalı`);
  }
});
