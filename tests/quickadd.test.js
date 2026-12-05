import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQuick } from '../src/lib/quickadd.js';

// 29 Kasım 2026 Pazar
const today = '2026-11-29';
const categories = [
  { id: 'is', name: 'İş & Kariyer' },
  { id: 'sag', name: 'Sağlık & Spor' },
  { id: 'kis', name: 'Kişisel' },
  { id: 'fin', name: 'Finans' }
];
const parse = (text, extra) => parseQuick(text, { today, categories, ...extra });

/** [girdi, beklenen alanlar] */
const CASES = [
  ['yarın 14:00 diş randevusu #sağlık', { title: 'Diş randevusu', startDate: '2026-11-30', startTime: '14:00', categoryId: 'sag' }],
  ['bugün market alışverişi', { title: 'Market alışverişi', startDate: today }],
  ['öbür gün anneyi ara', { title: 'Anneyi ara', startDate: '2026-12-01' }],
  ['5 aralık düğün', { title: 'Düğün', startDate: '2026-12-05', endDate: '2026-12-05' }],
  ["5 Aralık'ta düğün", { title: 'Düğün', startDate: '2026-12-05' }],
  ['15 ocak sınav !', { title: 'Sınav', startDate: '2027-01-15', milestone: true }],
  ['proje teslimi 15 Ocak 2028 !', { title: 'Proje teslimi', startDate: '2028-01-15', milestone: true }],
  ['3-9 ağustos tatil', { title: 'Tatil', startDate: '2027-08-03', endDate: '2027-08-09' }],
  ['3–9 Ağustos 2027 yaz kampı', { title: 'Yaz kampı', startDate: '2027-08-03', endDate: '2027-08-09' }],
  ['28 aralık - 3 ocak yılbaşı tatili', { title: 'Yılbaşı tatili', startDate: '2026-12-28', endDate: '2027-01-03' }],
  ['28-30 kasım fuar', { title: 'Fuar', startDate: '2026-11-28', endDate: '2026-11-30' }],
  ['20.12 konser', { title: 'Konser', startDate: '2026-12-20', startTime: '' }],
  ['15/01/2027 vize başvurusu', { title: 'Vize başvurusu', startDate: '2027-01-15' }],
  ['20.12 - 24.12 envanter sayımı', { title: 'Envanter sayımı', startDate: '2026-12-20', endDate: '2026-12-24' }],
  ['yarın 14.30 toplantı', { title: 'Toplantı', startDate: '2026-11-30', startTime: '14:30' }],
  ['yarın saat 15 toplantı', { title: 'Toplantı', startTime: '15:00' }],
  ["yarın saat 15'te toplantı", { title: 'Toplantı', startTime: '15:00' }],
  ['cuma 14:00-15:30 ekip toplantısı #iş', { title: 'Ekip toplantısı', startDate: '2026-12-04', startTime: '14:00', endTime: '15:30', categoryId: 'is' }],
  ['saat 14-16 arası ders', { title: 'Ders', startTime: '14:00', endTime: '16:00' }],
  ['akşam 8 sinema', { title: 'Sinema', startTime: '20:00' }],
  ['sabah 7 buçukta koşu', { title: 'Koşu', startTime: '07:30' }],
  ['öğleden sonra 3 kahve', { title: 'Kahve', startTime: '15:00' }],
  ['haftaya salı kontrol', { title: 'Kontrol', startDate: '2026-12-01' }],
  ['gelecek cuma sunum', { title: 'Sunum', startDate: '2026-12-04' }],
  ['pazartesi günü fatura', { title: 'Fatura', startDate: '2026-11-30' }],
  ['pazar kahvaltısı', { title: 'Pazar kahvaltısı', startDate: today }],
  ['cumartesi piknik', { title: 'Piknik', startDate: '2026-12-05' }],
  ['3 gün sonra kargo takibi', { title: 'Kargo takibi', startDate: '2026-12-02' }],
  ['2 hafta sonra diş kontrolü', { title: 'Diş kontrolü', startDate: '2026-12-13' }],
  ['her gün 20 sayfa kitap', { title: '20 sayfa kitap', repeat: { freq: 'daily' } }],
  ['her salı ve perşembe 07:30 koşu #spor', { title: 'Koşu', startDate: '2026-12-01', startTime: '07:30', categoryId: 'sag', repeat: { freq: 'weekly', days: [1, 3] } }],
  ['her pazartesi, çarşamba ve cuma yüzme', { title: 'Yüzme', repeat: { freq: 'weekly', days: [0, 2, 4] } }],
  ['salıları İngilizce dersi', { title: 'İngilizce dersi', startDate: '2026-12-01', repeat: { freq: 'weekly', days: [1] } }],
  ['hafta içi 09:00 günlük toplantı', { title: 'Günlük toplantı', repeat: { freq: 'weekly', days: [0, 1, 2, 3, 4] } }],
  ["her ayın 5'i kira ödemesi #finans", { title: 'Kira ödemesi', startDate: '2026-12-05', categoryId: 'fin', repeat: { freq: 'monthly' } }],
  ['her yıl 12 mart doğum günü', { title: 'Doğum günü', startDate: '2027-03-12', repeat: { freq: 'yearly' } }],
  ["her cuma 18:00 gitar kursu 30 haziran'a kadar", { title: 'Gitar kursu', startDate: '2026-12-04', repeat: { freq: 'weekly', days: [4], until: '2027-06-30' } }],
  ['her gün meditasyon aralık sonuna kadar', { title: 'Meditasyon', repeat: { freq: 'daily', until: '2026-12-31' } }],
  ["15 aralık'a kadar rapor", { title: 'Rapor', startDate: today, endDate: '2026-12-15' }],
  ['not: yarın süt al', { kind: 'note', title: 'Süt al', startDate: '2026-11-30' }],
  ['ders çalış #okul', { title: 'Ders çalış', newCategory: 'Okul', categoryId: '' }],
  ['Acil!', { title: 'Acil', milestone: true }],
  ['5 km koşu', { title: '5 km koşu', startTime: '' }],
  ['3. bölümü oku', { title: '3. bölümü oku', startTime: '' }]
];

for (const [input, expected] of CASES) {
  test(input, () => {
    const result = parse(input);
    for (const [key, value] of Object.entries(expected)) assert.deepEqual(result[key], value, `${key}: ${JSON.stringify(result)}`);
  });
}

test('tarih yazılmazsa plan aralığındaki varsayılan gün kullanılır', () => {
  const r = parse('rapor hazırla', { fallback: '2026-12-01' });
  assert.equal(r.startDate, '2026-12-01');
  assert.equal(r.dated, false);
});

test('boş ve garip girdiler hata vermez', () => {
  for (const s of ['', '   ', '#', '!', '99.99', '31 şubat', '25:99', 'her', '😀 parti yarın', '-'.repeat(50)]) {
    const r = parse(s);
    assert.ok(r.startDate && r.endDate >= r.startDate, s);
  }
  assert.equal(parse('😀 parti yarın').title, '😀 parti');
});

test('"her ayın 31\'i" 31 çeken bir ayda başlar (tekrar günü başlangıçtan alınır)', () => {
  const r = parseQuick("her ayın 31'i fatura", { today: '2027-02-01', categories });
  assert.equal(r.startDate, '2027-03-31');
  assert.deepEqual(r.repeat, { freq: 'monthly' });
  assert.equal(parseQuick("her ayın 30'u", { today: '2027-01-31', categories }).startDate, '2027-03-30');
  assert.equal(parseQuick("her ayın 5'i", { today: '2026-12-06', categories }).startDate, '2027-01-05');
});

test('süren tarih aralığı yazılış biçiminden bağımsız aynı yılda kalır', () => {
  const at = '2026-11-29';
  const a = parseQuick('28-30 kasım fuar', { today: at, categories });
  const b = parseQuick('28 kasım - 30 kasım fuar', { today: at, categories });
  assert.deepEqual([b.startDate, b.endDate], [a.startDate, a.endDate]);
  assert.deepEqual([b.startDate, b.endDate], ['2026-11-28', '2026-11-30']);
  const c = parseQuick('28 kasım - 5 aralık fuar', { today: '2026-12-03', categories });
  assert.deepEqual([c.startDate, c.endDate], ['2026-11-28', '2026-12-05']);
  const d = parseQuick('28 aralık - 3 ocak tatil', { today: '2026-11-29', categories });
  assert.deepEqual([d.startDate, d.endDate], ['2026-12-28', '2027-01-03']);
});

test('gün bölümlü saat aralıkları', () => {
  const t = (s) => { const r = parseQuick(s, { today: '2026-12-03', categories }); return [r.startTime, r.endTime]; };
  assert.deepEqual(t('sabah 9-12 toplantı'), ['09:00', '12:00']);
  assert.deepEqual(t('akşam 6-9 yemek'), ['18:00', '21:00']);
  assert.deepEqual(t('öğleden sonra 12-2 ders'), ['12:00', '14:00']);
  assert.deepEqual(t('sabah 10-11 koşu'), ['10:00', '11:00']);
});

test('çok uzun girdi hızlı işlenir', () => {
  const t0 = Date.now();
  parseQuick('a---b '.repeat(20000), { today, categories });
  parseQuick('a ,,,b'.repeat(20000), { today, categories });
  assert.ok(Date.now() - t0 < 500, 'çok yavaş');
});
