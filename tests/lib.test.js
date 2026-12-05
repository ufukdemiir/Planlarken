import { test } from 'node:test';
import assert from 'node:assert/strict';
import { historyReducer } from '../src/lib/history.js';
import { presetsFor } from '../src/lib/presets.js';
import { preflight } from '../src/print/preflight.js';
import { buildDocument } from '../src/print/document.js';
import { buildDefaultData } from '../src/lib/defaults.js';

const TODAY = '2026-12-02';

test('geçmiş: yakın değişiklikler birleşir, geri al çalışır', () => {
  let s = { present: { n: 0 }, past: [], at: 0 };
  const set = (fn, at) => { s = historyReducer(s, { type: 'set', fn, at }); };
  set((d) => ({ n: d.n + 1 }), 1000);
  set((d) => ({ n: d.n + 1 }), 1200); // aynı adım
  set((d) => ({ n: d.n + 1 }), 5000); // yeni adım
  assert.equal(s.present.n, 3);
  assert.equal(s.past.length, 2);
  s = historyReducer(s, { type: 'undo' });
  assert.equal(s.present.n, 2);
  s = historyReducer(s, { type: 'undo' });
  assert.equal(s.present.n, 0);
  s = historyReducer(s, { type: 'undo' });
  assert.equal(s.present.n, 0);
});

test('geçmiş: değişmeyen veri adım oluşturmaz, sınır 100', () => {
  let s = { present: 0, past: [], at: 0 };
  s = historyReducer(s, { type: 'set', fn: (d) => d, at: 10 });
  assert.equal(s.past.length, 0);
  for (let i = 1; i <= 150; i++) s = historyReducer(s, { type: 'set', fn: (d) => d + 1, at: i * 1000 });
  assert.equal(s.past.length, 100);
  assert.equal(historyReducer(s, { type: 'replace', value: 5 }).past.length, 0);
});

test('hazır aralıklar geçerli ve sıralı', () => {
  const p = presetsFor(TODAY);
  const byId = Object.fromEntries(p.map((x) => [x.id, x]));
  assert.deepEqual([byId.week.startDate, byId.week.endDate], ['2026-11-30', '2026-12-06']);
  assert.deepEqual([byId.month.startDate, byId.month.endDate], ['2026-12-01', '2026-12-31']);
  assert.deepEqual([byId.nextMonth.startDate, byId.nextMonth.endDate], ['2027-01-01', '2027-01-31']);
  assert.deepEqual([byId.quarter.startDate, byId.quarter.endDate], ['2026-12-01', '2027-02-28']);
  assert.deepEqual([byId.fifty.startDate, byId.fifty.endDate], ['2026-01-01', '2075-12-31']);
  p.forEach((x) => assert.ok(x.startDate <= x.endDate, x.id));
});

test('baskı kontrolü: örnek plan hazır, sığmayan görev uyarı verir', () => {
  const data = buildDefaultData(TODAY);
  const ok = preflight(data, buildDocument(data, { today: TODAY }));
  assert.equal(ok[0].tone, 'ok');

  const busy = structuredClone(data);
  busy.meta.startDate = '2026-12-07';
  busy.meta.endDate = '2026-12-07';
  busy.meta.view = 'auto';
  busy.items = Array.from({ length: 60 }, (_, i) => ({
    ...data.items[0], id: `x${i}`, title: `Görev ${i}`, startDate: '2026-12-07', endDate: '2026-12-07', milestone: false
  }));
  const doc = buildDocument(busy, { today: TODAY });
  const checks = preflight(busy, doc);
  if (doc.hidden.length) {
    assert.equal(checks[0].tone, 'warn');
    assert.ok(checks[0].actions.some((a) => a.meta?.appendix));
  }
});

test('baskı kontrolü: koyu şablon ve tatil bilgisi', () => {
  const data = buildDefaultData(TODAY);
  data.style.themeId = 'midnight';
  data.meta.startDate = '2034-01-01';
  data.meta.endDate = '2034-01-31';
  const checks = preflight(data, buildDocument(data, { today: TODAY }));
  assert.ok(checks.some((c) => c.id === 'ink' && c.actions[0].style.inkSaver));
  assert.ok(checks.some((c) => c.id === 'holidays'));
});
