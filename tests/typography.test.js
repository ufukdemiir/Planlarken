/**
 * Yazı düzeni: sözcükler ortadan bölünmez; takvimde birden çok güne yayılan şeritler
 * hücre çizgileriyle kesilmez (çizgiler şeritten ve yazıdan önce, yani altta çizilir).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sheet } from '../src/print/sheet.js';
import { textWidth } from '../src/print/fonts.js';
import { buildDocument } from '../src/print/document.js';
import { buildDefaultData } from '../src/lib/defaults.js';

test('dar kutuda sözcük ortadan bölünmez', () => {
  const title = 'Anneannemin doğum günü yemeği';
  for (const width of [8, 10, 12, 15, 20, 30]) {
    for (const lines of [1, 2, 3, 4]) {
      const { lines: out } = Sheet.wrap(title, 'inter-400', 2.2, width, lines);
      for (const ln of out) {
        const words = ln.replace(/…$/, '').split(' ');
        // Her sözcük ya tam bir sözcüktür ya da "…" ile biten bir kısaltmadır
        words.forEach((w, k) => {
          const whole = title.split(' ').includes(w);
          const last = k === words.length - 1 && ln.endsWith('…');
          assert.ok(whole || last || w === '', `"${ln}" (genişlik ${width}, ${lines} satır): "${w}" bölünmüş`);
        });
        assert.ok(textWidth(ln, 'inter-400', 2.2) <= width + 0.01 || ln === '…', `"${ln}" kutuya sığmıyor`);
      }
    }
  }
});

test('çok uzun sözcük kısaltılır ve sonraki sözcükler kaybolmaz', () => {
  const { lines, cut } = Sheet.wrap('Pneumonoultramicroscopicsilicovolcano kontrol', 'inter-400', 2.2, 14, 3);
  assert.equal(cut, true);
  assert.ok(lines[0].endsWith('…'));
  assert.ok(lines.join(' ').includes('kontrol'));
});

test('takvimde ızgara çizgileri şeritlerin ve yazıların altında kalır', () => {
  const base = buildDefaultData('2026-12-01');
  const data = structuredClone(base);
  data.items = [{
    id: 'w1', title: 'Müşteri sunumu hazırlığı ve toplantı notları', categoryId: data.categories[0].id,
    startDate: '2026-12-08', endDate: '2026-12-11', startTime: '', endTime: '', milestone: false, completed: false, notes: '', repeat: null
  }];
  data.notes = [];
  data.meta = { ...data.meta, startDate: '2026-12-01', endDate: '2026-12-31', view: 'calendar', paper: 'A4', orientation: 'landscape', overview: false, appendix: false };
  const { pages } = buildDocument(data, { today: '2026-11-29' });
  const ops = pages[0].sheet.ops;
  const label = ops.findIndex((o) => o.t === 'text' && o.s.includes('Müşteri'));
  assert.ok(label > 0, 'şerit etiketi çizilmeli');
  const x = ops[label].x;
  // Etiketin dikey aralığında, yatayda şeridin içinde kalan dikey çizgiler etiketten önce çizilmiş olmalı
  const crossing = ops
    .map((o, i) => ({ o, i }))
    .filter(({ o }) => o.t === 'line' && o.x1 === o.x2 && o.x1 > x && o.y1 < ops[label].y && o.y2 > ops[label].y);
  assert.ok(crossing.length >= 1, 'etiketin altından en az bir hücre çizgisi geçmeli');
  for (const { i } of crossing) assert.ok(i < label, 'hücre çizgisi etiketten sonra çizilmiş: yazıyı keser');
});

test('saatli görünümde çakışma yalnızca kendi kümesini daraltır', () => {
  const data = structuredClone(buildDefaultData('2026-12-01'));
  const mk = (id, title, startTime, endTime) => ({
    id, title, categoryId: data.categories[0].id, startDate: '2026-12-08', endDate: '2026-12-08',
    startTime, endTime, milestone: false, completed: false, notes: '', repeat: null
  });
  data.items = [mk('a', 'Birinci', '10:00', '11:00'), mk('b', 'İkinci', '10:00', '11:00'), mk('c', 'Üçüncü', '10:30', '11:30'), mk('d', 'Öğle sonrası toplantısı', '15:00', '16:00')];
  data.notes = [];
  data.meta = { ...data.meta, startDate: '2026-12-07', endDate: '2026-12-09', view: 'hours', split: 'none', paper: 'A5', orientation: 'portrait', overview: false, appendix: false };
  const { pages } = buildDocument(data, { today: '2026-11-29' });
  const texts = pages[0].sheet.ops.filter((o) => o.t === 'text').map((o) => o.s);
  assert.ok(texts.includes('Öğle sonrası toplantısı'), 'yalnız başına duran görev tam genişlikte, başlığı kısaltılmadan çizilmeli');
});
