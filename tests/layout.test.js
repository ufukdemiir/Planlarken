/**
 * Yerleşim motoru: farklı aralık, kâğıt, yön ve düzen birleşimlerinin hiçbirinde
 * sayı hatası, taşma ya da boş çizim olmamalı.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDocument } from '../src/print/document.js';
import { buildDefaultData } from '../src/lib/defaults.js';
import { addDays, diffDays } from '../src/lib/dates.js';
import { allowedSplits, allowedViews } from '../src/lib/views.js';

const TODAY = '2026-11-29';
const BASE = buildDefaultData('2026-12-01');
const RANGES = [
  ['2026-12-07', '2026-12-07'], ['2026-12-07', '2026-12-09'], ['2026-12-07', '2026-12-13'],
  ['2026-12-07', '2026-12-20'], ['2026-12-01', '2026-12-31'], ['2026-12-15', '2027-01-20'],
  ['2026-12-01', '2027-02-28'], ['2027-01-01', '2027-12-31'], ['2027-01-01', '2031-12-31'],
  ['2027-01-01', '2076-12-31'], ['2027-03-10', '2027-09-05']
];

const bounds = (op) => {
  if (op.t === 'line') return [op.x1, op.y1, op.x2, op.y2];
  if (op.t === 'circle') return [op.cx - op.r, op.cy - op.r, op.cx + op.r, op.cy + op.r];
  if (op.t === 'poly') return op.points.flat();
  if (op.t === 'rect') return [op.x, op.y, op.x + op.w, op.y + op.h];
  const left = op.anchor === 'middle' ? op.width / 2 : op.anchor === 'end' ? op.width : 0;
  const right = op.anchor === 'middle' ? op.width / 2 : op.anchor === 'end' ? 0 : op.width;
  return [op.x - left, op.y, op.x + right, op.y];
};

const busy = (data, a, b) => {
  const span = diffDays(a, b) + 1;
  for (let i = 0; i < 40; i++) {
    const s = addDays(a, (i * 7) % span);
    data.items.push({
      id: `x${i}`, title: `Uzunca bir görev başlığı numara ${i} 🚀`, categoryId: data.categories[i % 4].id,
      startDate: s, endDate: addDays(s, i % 5), startTime: i % 3 ? '' : '09:00', endTime: i % 3 ? '' : '10:30',
      completed: i % 7 === 0, milestone: i % 9 === 0, notes: i % 4 === 0 ? 'Ek açıklama' : '', repeat: null
    });
  }
};

const check = (doc, label) => {
  assert.ok(doc.pages.length > 0, `${label}: sayfa yok`);
  doc.pages.forEach(({ sheet }, pi) => {
    const { w, h } = sheet;
    sheet.ops.forEach((op) => {
      const n = bounds(op);
      assert.ok(n.every(Number.isFinite), `${label} s${pi + 1}: sayı hatası ${JSON.stringify(op).slice(0, 120)}`);
      for (let i = 0; i < n.length; i += 2) {
        assert.ok(n[i] >= -0.6 && n[i] <= w + 0.6 && n[i + 1] >= -0.6 && n[i + 1] <= h + 0.6, `${label} s${pi + 1}: taşma ${JSON.stringify(op).slice(0, 160)}`);
      }
      if (op.t === 'text') assert.ok(op.size > 0, `${label}: yazı boyutu`);
      if (op.t === 'rect') assert.ok(op.w > 0 && op.h > 0, `${label}: boş dikdörtgen`);
    });
  });
};

test('tüm aralık × kâğıt × yön × düzen birleşimleri geçerli çizim üretir', () => {
  let cases = 0;
  for (const [a, b] of RANGES) {
    for (const paper of ['A4', 'A3', 'A5']) {
      for (const orientation of ['landscape', 'portrait']) {
        const m0 = { ...BASE.meta, startDate: a, endDate: b, paper, orientation };
        for (const split of allowedSplits(a, b)) {
          for (const view of allowedViews({ ...m0, split })) {
            const data = structuredClone(BASE);
            data.meta = { ...m0, split, view };
            busy(data, a, b);
            check(buildDocument(data, { today: TODAY }), `${a}…${b} ${paper} ${orientation} ${view}/${split}`);
            cases++;
          }
        }
      }
    }
  }
  assert.ok(cases > 400, `yalnızca ${cases} birleşim denendi`);
});

test('ayrıntılı seçenekler: ciltleme, çift taraflı, iki yan yana, genel bakış, ek liste, Takvim Yaprağı şablonu', () => {
  for (const [a, b] of RANGES.slice(0, 8)) {
    const data = structuredClone(BASE);
    data.meta = {
      ...data.meta, startDate: a, endDate: b, paper: 'A5', twoUp: true, binding: 'left', duplex: true,
      overview: true, appendix: true, title: 'Yeni yıla hazırlık planım ve oldukça uzun bir başlık denemesi', subtitle: 'Alt başlık'
    };
    data.style = { ...data.style, themeId: 'maarif', writeArea: 4, titleAlign: 'center' };
    busy(data, a, b);
    check(buildDocument(data, { today: TODAY }), `${a}…${b} ayrıntılı`);
  }
});

test('boş sayfa modu ve sınır durumları', () => {
  const data = structuredClone(BASE);
  data.style.blank = true;
  data.items = []; data.notes = []; data.habits = [];
  check(buildDocument(data, { today: TODAY }), 'boş');
  const empty = structuredClone(BASE);
  empty.items = []; empty.notes = []; empty.categories = empty.categories.slice(0, 1);
  check(buildDocument(empty, { today: TODAY }), 'görevsiz');
});

test('sığmayan öğeler gizlenmez: raporlanır', () => {
  const data = structuredClone(BASE);
  data.meta = { ...data.meta, startDate: '2026-12-07', endDate: '2026-12-07', view: 'auto' };
  for (let i = 0; i < 80; i++) {
    data.items.push({ ...BASE.items[0], id: `k${i}`, title: `Görev ${i}`, startDate: '2026-12-07', endDate: '2026-12-07', startTime: '', endTime: '', repeat: null });
  }
  const doc = buildDocument(data, { today: TODAY });
  const seen = new Set(doc.pages.flatMap((p) => p.sheet.ops.filter((o) => o.t === 'text').map((o) => o.s)));
  for (let i = 0; i < 80; i++) {
    const shown = [...seen].some((s) => s.includes(`Görev ${i}`));
    const listed = doc.hidden.some((h) => h.title === `Görev ${i}`);
    assert.ok(shown || listed, `Görev ${i} ne çizildi ne de raporlandı`);
  }
});

test('aynı veri aynı çıktıyı üretir (kararlı)', () => {
  const a = buildDocument(BASE, { today: TODAY });
  const b = buildDocument(structuredClone(BASE), { today: TODAY });
  assert.equal(JSON.stringify(a.pages.map((p) => p.sheet.ops)), JSON.stringify(b.pages.map((p) => p.sheet.ops)));
});

test('boş / boşluklu başlıklı öğeler çökertmez (takvim, gün, saatli, ay blokları…)', () => {
  const odd = [
    { ...BASE.items[0], id: 'e1', title: '', startDate: '2026-12-07', endDate: '2026-12-07' },
    { ...BASE.items[0], id: 'e2', title: '   ', startDate: '2026-12-07', endDate: '2026-12-09', startTime: '09:00', endTime: '10:00' },
    { ...BASE.items[0], id: 'e3', title: '', startDate: '2026-12-01', endDate: '2026-12-31' }
  ];
  const notes = [{ id: 'n1', date: '2026-12-07', time: '', text: '', color: '#FDE68A' }];
  for (const view of ['calendar', 'days', 'hours', 'months', 'linear', 'years', 'timeline']) {
    for (const [a, b] of [['2026-12-07', '2026-12-13'], ['2026-12-01', '2026-12-31'], ['2026-12-01', '2027-02-28']]) {
      const data = structuredClone(BASE);
      data.items = odd; data.notes = notes;
      data.meta = { ...data.meta, startDate: a, endDate: b, view };
      check(buildDocument(data, { today: TODAY }), `boş başlık ${view} ${a}`);
    }
  }
});
