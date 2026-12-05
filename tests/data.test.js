import { test } from 'node:test';
import assert from 'node:assert/strict';
import { holidaysBetween, holidayRuns, RELIGIOUS_YEARS } from '../src/lib/holidays.js';
import { sanitizeData } from '../src/lib/storage.js';
import { expandItems, cleanRepeat, repeatText } from '../src/lib/recur.js';
import { addDays, addMonths, diffDays, isValidKey, isoWeek, shiftRange, periodLabel } from '../src/lib/dates.js';

/* ─── Tatiller ─── */

test('sabit tatiller her yıl, bayramlar yalnızca bilinen yıllarda', () => {
  const y2026 = holidaysBetween('2026-01-01', '2026-12-31');
  assert.ok(y2026.has('2026-01-01') && y2026.has('2026-04-23') && y2026.has('2026-10-29'));
  assert.equal(y2026.get('2026-03-20').parts[0].group, 'Ramazan Bayramı');
  assert.ok(y2026.has('2026-05-27') && y2026.has('2026-05-30'));
  assert.equal(y2026.get('2026-05-26').half, true, 'Kurban arifesi yarım gün');
  assert.deepEqual(RELIGIOUS_YEARS, [2026, 2027, 2028, 2029, 2030]);
  const y2040 = holidaysBetween('2040-01-01', '2040-12-31');
  assert.equal([...y2040.values()].some((h) => /Bayramı \d|Ramazan B\./.test(h.short)), false);
  assert.ok(y2040.has('2040-10-29'));
});

test('ardışık bayram günleri tek şerit olur', () => {
  const runs = holidayRuns(holidaysBetween('2027-03-01', '2027-03-31'));
  assert.deepEqual(runs.map((r) => [r.from, r.to, r.name]), [['2027-03-09', '2027-03-11', 'Ramazan Bayramı']]);
});

/* ─── Tarihler ve tekrar ─── */

test('tarih yardımcıları', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
  assert.equal(diffDays('2026-12-01', '2026-12-31'), 30);
  assert.equal(isValidKey('2026-02-29'), false);
  assert.equal(isValidKey('2028-02-29'), true);
  assert.equal(isoWeek('2026-12-31'), 53);
  assert.equal(isoWeek('2027-01-04'), 1);
  assert.deepEqual(shiftRange('2026-12-01', '2026-12-31', 1), { startDate: '2027-01-01', endDate: '2027-01-31' });
  assert.deepEqual(shiftRange('2026-12-07', '2026-12-13', -1), { startDate: '2026-11-30', endDate: '2026-12-06' });
  assert.equal(periodLabel('2026-12-01', '2026-12-31'), 'Aralık 2026');
});

const item = (extra) => ({ id: 'a', title: 'x', categoryId: 'c', startDate: '2026-12-01', endDate: '2026-12-01', startTime: '', endTime: '', milestone: false, completed: false, notes: '', repeat: null, ...extra });
const starts = (it, from, to) => expandItems([it], from, to).map((o) => o.start);

test('tekrar: günlük, haftalık, aylık, yıllık ve bitiş tarihi', () => {
  assert.deepEqual(starts(item({ repeat: { freq: 'daily', until: '2026-12-03' } }), '2026-11-25', '2026-12-31'), ['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.deepEqual(starts(item({ repeat: { freq: 'weekly', days: [1, 3] } }), '2026-12-01', '2026-12-14'), ['2026-12-01', '2026-12-03', '2026-12-08', '2026-12-10']);
  assert.deepEqual(starts(item({ startDate: '2026-12-31', endDate: '2026-12-31', repeat: { freq: 'monthly' } }), '2026-12-01', '2027-04-30'), ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(starts(item({ startDate: '2028-02-29', endDate: '2028-02-29', repeat: { freq: 'yearly' } }), '2028-01-01', '2030-12-31'), ['2028-02-29', '2029-02-28', '2030-02-28']);
  assert.deepEqual(starts(item({}), '2026-12-02', '2026-12-31'), [], 'aralık dışındaki tekrarsız görev gelmez');
});

test('tekrar: kapsama ve metin', () => {
  // Önceki aydan başlayıp aralığa uzanan çok günlü tekrar aralığa girer
  const long = item({ startDate: '2026-11-30', endDate: '2026-12-02', repeat: { freq: 'monthly' } });
  assert.ok(starts(long, '2026-12-01', '2026-12-31').includes('2026-11-30'));
  assert.equal(repeatText(item({ repeat: { freq: 'weekly', days: [0, 1, 2, 3, 4] } })), 'Hafta içi');
  assert.equal(repeatText(item({ repeat: { freq: 'daily' } })), 'Her gün');
  assert.equal(cleanRepeat({ freq: 'bogus' }, '2026-12-01'), null);
  assert.deepEqual(cleanRepeat({ freq: 'weekly', days: [9, 'x', 2, 2] }, '2026-12-01'), { freq: 'weekly', days: [2] });
});

/* ─── Depolama / içe aktarma ─── */

test('eski sürüm (v2) verisi yeni şemaya taşınır', () => {
  const v2 = {
    projectMeta: { title: 'Eski', startDate: '2026-01-01', endDate: '2026-01-31', view: 'month', paper: 'A4', orientation: 'landscape' },
    categories: [{ id: 'k1', name: 'İş', color: '#FF0000' }],
    items: [{ id: 'i1', title: 'Rapor', categoryId: 'k1', startDate: '2026-01-05', endDate: '2026-01-06' }],
    notes: [{ id: 'n1', date: '2026-01-07', text: 'Not', color: '#FDE68A' }]
  };
  const out = sanitizeData(v2);
  assert.equal(out.meta.view, 'calendar');
  assert.equal(out.items[0].repeat, null);
  assert.ok(Array.isArray(out.habits));
  assert.equal(out.version, 4);
  assert.ok(out.style.themeId);
});

test('bozuk ya da zararlı içe aktarma temizlenir', () => {
  assert.equal(sanitizeData(null), null);
  assert.equal(sanitizeData({ meta: {}, categories: 'x', items: [] }), null);
  const out = sanitizeData({
    meta: { title: '<img src=x onerror=alert(1)>'.repeat(20), startDate: '2026-13-45', endDate: 'zzz', paper: 'A0', view: '__proto__', split: 'x' },
    categories: [{ id: 'c', name: 'a'.repeat(500), color: 'javascript:alert(1)' }],
    items: [
      { id: 'i', title: 'Y'.repeat(1000), categoryId: 'yok', startDate: '2026-02-30', endDate: '2026-02-01' },
      { id: 'j', title: 'Geçerli', categoryId: 'c', startDate: '2026-02-10', endDate: '2026-02-01', startTime: '25:99x', repeat: { freq: 'weekly', days: [1], until: 'bozuk' } }
    ],
    notes: [{ id: 'n', date: '2026-02-01', text: 'a'.repeat(900), color: 'red' }],
    style: { themeId: 'yok', accent: 'url(x)', writeArea: 999, textSize: 'huge' }
  });
  assert.ok(isValidKey(out.meta.startDate) && out.meta.endDate >= out.meta.startDate);
  assert.equal(out.meta.paper, 'A4');
  assert.equal(out.meta.view, 'auto');
  assert.ok(out.meta.title.length <= 120);
  assert.equal(out.categories[0].color, '#F97316');
  assert.ok(out.categories[0].name.length <= 60);
  assert.equal(out.items.length, 1, 'geçersiz tarihli görev atılır');
  assert.equal(out.items[0].endDate, '2026-02-10');
  assert.equal(out.items[0].startTime, '');
  assert.deepEqual(out.items[0].repeat, { freq: 'weekly', days: [1] });
  assert.equal(out.notes[0].color, '#FDE68A');
  assert.equal(out.style.accent, null);
  assert.equal(out.style.writeArea, 12);
  assert.equal(out.style.themeId, 'minimalist');
  assert.equal(out.style.textSize, 'md');
});
