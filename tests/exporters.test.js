import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildIcs, buildCsv, recurrence, fold } from '../src/lib/exporters.js';

const base = { meta: { title: 'Test, planı' }, categories: [{ id: 'c1', name: 'İş' }], notes: [] };
const item = (extra) => ({ id: 'a1', title: 'Koşu', categoryId: 'c1', startDate: '2026-12-01', endDate: '2026-12-01', startTime: '', endTime: '', milestone: false, completed: false, notes: '', repeat: null, ...extra });
const ics = (items, notes = []) => buildIcs({ ...base, items, notes }, new Date('2026-12-02T10:00:00Z'));

test('tekrarsız tüm gün görev: DTEND bir gün sonradır', () => {
  const out = ics([item({ endDate: '2026-12-03' })]);
  assert.match(out, /DTSTART;VALUE=DATE:20261201\r\nDTEND;VALUE=DATE:20261204/);
  assert.doesNotMatch(out, /RRULE/);
});

test('saatli görev ve bitiş yoksa 1 saat', () => {
  const out = ics([item({ startTime: '09:30' })]);
  assert.match(out, /DTSTART:20261201T093000\r\nDTEND:20261201T103000/);
});

test('haftalık tekrar: DTSTART ilk eşleşen güne kayar', () => {
  // 1 Aralık 2026 Salı; kural yalnızca Cuma
  const r = recurrence(item({ repeat: { freq: 'weekly', days: [4] } }));
  assert.equal(r.first, '2026-12-04');
  assert.equal(r.rule, 'FREQ=WEEKLY;BYDAY=FR');
  const out = ics([item({ repeat: { freq: 'weekly', days: [0, 2, 4], until: '2027-06-30' } })]);
  assert.match(out, /DTSTART;VALUE=DATE:20261202/);
  assert.match(out, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20270630\r\n/);
});

test('saatli tekrarda UNTIL saat içerir', () => {
  const out = ics([item({ startTime: '07:00', repeat: { freq: 'daily', until: '2026-12-31' } })]);
  assert.match(out, /RRULE:FREQ=DAILY;UNTIL=20261231T235959/);
});

test('aylık tekrar: 31. gün kısa aylarda ayın sonuna düşer', () => {
  assert.equal(recurrence(item({ startDate: '2026-12-31', repeat: { freq: 'monthly' } })).rule, 'FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1');
  assert.equal(recurrence(item({ startDate: '2026-12-29', repeat: { freq: 'monthly' } })).rule, 'FREQ=MONTHLY;BYMONTHDAY=28,29;BYSETPOS=-1');
  assert.equal(recurrence(item({ startDate: '2026-12-05', repeat: { freq: 'monthly' } })).rule, 'FREQ=MONTHLY;BYMONTHDAY=5');
});

test('29 Şubat yıllık tekrarı', () => {
  assert.equal(recurrence(item({ startDate: '2028-02-29', repeat: { freq: 'yearly' } })).rule, 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1');
});

test('çok günlü tekrar süresini korur', () => {
  const out = ics([item({ startDate: '2026-12-01', endDate: '2026-12-02', repeat: { freq: 'monthly' } })]);
  assert.match(out, /DTSTART;VALUE=DATE:20261201\r\nDTEND;VALUE=DATE:20261203/);
});

test('özel karakterler kaçırılır, satırlar 75 oktette katlanır', () => {
  const out = ics([item({ title: 'Ç;ğ,ş ' + 'ü'.repeat(60), notes: 'a\nb' })]);
  assert.ok(out.includes('SUMMARY:Ç\\;ğ\\,ş'));
  assert.match(out, /DESCRIPTION:a\\nb/);
  out.split('\r\n').forEach((line) => assert.ok(new TextEncoder().encode(line).length <= 75, line));
  assert.equal(fold('x'.repeat(10)), 'x'.repeat(10));
});

test('boş veri: ICS ve CSV üretilmez', () => {
  assert.equal(ics([]), null);
  assert.equal(buildCsv({ ...base, items: [], notes: [] }), null);
});

test('CSV: formül enjeksiyonu engellenir, Tekrar sütunu yazılır', () => {
  const csv = buildCsv({ ...base, items: [item({ title: '=HYPERLINK("x")', repeat: { freq: 'weekly', days: [0, 1, 2, 3, 4], until: '2027-01-31' } })], notes: [{ id: 'n', date: '2026-12-01', time: '', text: '@evil', color: 'yellow' }] });
  assert.ok(csv.startsWith('﻿'));
  assert.match(csv, /"'=HYPERLINK/);
  assert.match(csv, /"'@evil"/);
  assert.match(csv, /"Hafta içi","2027-01-31"/);
});

test('ICS enjeksiyonu: tek başına CR ve kimlik içindeki satır sonları etkisiz', () => {
  const out = ics([item({ id: 'a3\r\nATTACH:http://evil', title: 'Lone\rATTENDEE:evil', notes: 'x\u0000y z' })]);
  assert.doesNotMatch(out, /\rATTENDEE|\nATTACH|\r(?!\n)/);
  assert.match(out, /UID:a3__ATTACH_http___evil@planlarken/);
  assert.ok(out.split('\r\n').every((l) => !/^(ATTENDEE|ATTACH):/.test(l)));
});
