/**
 * Hiçbir öğe sessizce kaybolmamalı: aralıktaki her görev/not ya sayfada okunur biçimde çizilir
 * ya da `doc.hidden` listesinde (yani "sayfaya sığmadı" uyarısında ve ayrıntılı listede) yer alır.
 * Başlıklar "abc görev 12" biçiminde benzersiz bir 3 harflik ek taşır; sayfa metninde o ek aranır.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDocument } from '../src/print/document.js';
import { buildDefaultData } from '../src/lib/defaults.js';
import { addDays, diffDays } from '../src/lib/dates.js';
import { expandItems } from '../src/lib/recur.js';
import { Sheet } from '../src/print/sheet.js';

const TODAY = '2026-11-29';
const BASE = buildDefaultData('2026-12-01');

const token = (n) => {
  let s = '';
  let v = n + 17576;
  for (let i = 0; i < 3; i++) { s += String.fromCharCode(97 + (v % 26)); v = Math.floor(v / 26); }
  return s;
};

const population = (from, to, count) => {
  let seed = count * 7 + diffDays(from, to);
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const span = diffDays(from, to) + 1;
  const items = Array.from({ length: count }, (_, i) => {
    const start = addDays(from, Math.floor(rnd() * span));
    const len = rnd() < 0.6 ? 0 : Math.floor(rnd() * Math.min(span, 20));
    const timed = rnd() < 0.4;
    const h = 6 + Math.floor(rnd() * 14);
    return {
      id: `i${i}`, title: `${token(i)} görev başlığı ${i}`, categoryId: BASE.categories[i % 4].id,
      startDate: start, endDate: addDays(start, len),
      startTime: timed ? `${String(h).padStart(2, '0')}:${rnd() < 0.5 ? '00' : '30'}` : '',
      endTime: timed && rnd() < 0.5 ? `${String(h + 1).padStart(2, '0')}:30` : '',
      milestone: rnd() < 0.1, completed: false, notes: '',
      repeat: rnd() < 0.15 ? { freq: ['daily', 'weekly', 'monthly', 'yearly'][Math.floor(rnd() * 4)], days: [Math.floor(rnd() * 7)] } : null
    };
  });
  const notes = Array.from({ length: Math.floor(count / 4) }, (_, i) => ({
    id: `n${i}`, date: addDays(from, Math.floor(rnd() * span)), time: rnd() < 0.5 ? '09:00' : '',
    text: `${token(5000 + i)} not ${i}`, color: '#FDE68A'
  }));
  return { items, notes };
};

// [görünüm, bölme, kâğıt, yön, başlangıç, bitiş, adet]
const CASES = [
  ['hours', 'none', 'A4', 'portrait', '2026-12-07', '2026-12-13', 200],
  ['hours', 'week', 'A4', 'portrait', '2026-12-01', '2026-12-31', 200],
  ['linear', 'none', 'A4', 'landscape', '2026-12-01', '2026-12-31', 200],
  ['linear', 'month', 'A4', 'landscape', '2026-12-01', '2027-02-28', 200],
  ['linear', 'year', 'A4', 'portrait', '2027-01-01', '2031-12-31', 200],
  ['linear', 'year', 'A4', 'portrait', '2027-01-01', '2076-12-31', 200],
  ['days', 'none', 'A4', 'portrait', '2026-12-07', '2026-12-20', 200],
  ['calendar', 'month', 'A4', 'landscape', '2026-12-01', '2026-12-31', 200],
  ['day', 'none', 'A4', 'portrait', '2026-12-07', '2026-12-07', 200]
];

for (const [view, split, paper, orientation, from, to, count] of CASES) {
  test(`kayıp öğe yok: ${view}/${split} ${paper} ${orientation} ${from}..${to} (${count})`, () => {
    const { items, notes } = population(from, to, count);
    const meta = { ...BASE.meta, startDate: from, endDate: to, paper, orientation, view, split, overview: false, appendix: false };
    const doc = buildDocument({ ...structuredClone(BASE), items, notes, meta }, { today: TODAY });
    const text = doc.pages.map((p) => p.sheet.ops.filter((o) => o.t === 'text').map((o) => o.s).join('\n')).join('\n');
    const hidden = new Set(doc.hidden.map((h) => h.id));
    const inRange = new Set(expandItems(items, from, to).map((e) => e.id));
    const lost = [
      ...items.filter((i) => inRange.has(i.id) && !text.includes(token(Number(i.id.slice(1)))) && !hidden.has(i.id)).map((i) => i.id),
      ...notes.filter((n) => n.date >= from && n.date <= to && !text.includes(token(5000 + Number(n.id.slice(1)))) && !hidden.has(n.id)).map((n) => n.id)
    ];
    assert.deepEqual(lost, [], `${lost.length} öğe ne çizildi ne de "sığmadı" listesine yazıldı`);
  });
}

test('okunmaz kırıntılar tanınır', () => {
  assert.equal(Sheet.legible(''), false);
  assert.equal(Sheet.legible('wa…'), false);
  assert.equal(Sheet.legible('06:30 yb…'), false);
  assert.equal(Sheet.legible('09:0…'), false);
  assert.equal(Sheet.legible('Top…'), true);
  assert.equal(Sheet.legible('06:30 Top…'), true);
  assert.equal(Sheet.legible('Diş'), true);
});
