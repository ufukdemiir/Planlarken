/**
 * Türkiye resmî tatilleri.
 * Millî bayramlar sabittir (2429 sayılı Kanun). Dinî bayram tarihleri her yıl değiştiği için
 * yalnızca tek tek kontrol edilen yıllar tabloda yer alır; tabloda olmayan yıllarda
 * sayfada sadece sabit tarihli tatiller gösterilir.
 */
import { addDays, toKey, parseKey } from './dates.js';

// [ay (1-12), gün, ad, kısa ad, geçerli olduğu ilk yıl, yarım gün]
const FIXED = [
  [1, 1, 'Yılbaşı', 'Yılbaşı', 1936],
  [4, 23, 'Ulusal Egemenlik ve Çocuk Bayramı', '23 Nisan', 1921],
  [5, 1, 'Emek ve Dayanışma Günü', '1 Mayıs', 2009],
  [5, 19, 'Atatürk’ü Anma, Gençlik ve Spor Bayramı', '19 Mayıs', 1938],
  [7, 15, 'Demokrasi ve Millî Birlik Günü', '15 Temmuz', 2017],
  [8, 30, 'Zafer Bayramı', 'Zafer B.', 1926],
  [10, 28, 'Cumhuriyet Bayramı arifesi', 'Arife', 1925, true],
  [10, 29, 'Cumhuriyet Bayramı', 'Cumhuriyet B.', 1923]
];

/** Yıl → [Ramazan Bayramı 1. günü, Kurban Bayramı 1. günü] (Diyanet takvimi) */
export const RELIGIOUS = {
  2026: ['2026-03-20', '2026-05-27'],
  2027: ['2027-03-09', '2027-05-16'],
  2028: ['2028-02-26', '2028-05-05'],
  2029: ['2029-02-14', '2029-04-24'],
  2030: ['2030-02-04', '2030-04-13']
};

export const RELIGIOUS_YEARS = Object.keys(RELIGIOUS).map(Number);

const ofYear = (y) => {
  const list = FIXED.filter((f) => y >= f[4]).map(([m, d, name, short, , half]) => ({
    date: toKey(y, m - 1, d), name, short, half: !!half, group: name, title: short
  }));
  const feast = RELIGIOUS[y];
  if (feast) {
    [['Ramazan Bayramı', 'Ramazan B.', 3, feast[0]], ['Kurban Bayramı', 'Kurban B.', 4, feast[1]]]
      .forEach(([name, short, days, first]) => {
        list.push({ date: addDays(first, -1), name: `${name} arifesi`, short: 'Arife', half: true, group: `${name} arifesi`, title: 'Arife' });
        for (let i = 0; i < days; i++) {
          list.push({ date: addDays(first, i), name: `${name} ${i + 1}. gün`, short: `${short} ${i + 1}`, half: false, group: name, title: name });
        }
      });
  }
  return list;
};

/**
 * [from, to] içindeki tatiller: Map<tarih, { short, name, half, parts }>
 * Aynı güne iki tatil denk gelirse adlar birleştirilir; `parts` her birini ayrı tutar.
 */
export const holidaysBetween = (from, to) => {
  const map = new Map();
  for (let y = parseKey(from).y; y <= parseKey(to).y; y++) {
    ofYear(y)
      .filter((h) => h.date >= from && h.date <= to)
      .forEach((h) => {
        const prev = map.get(h.date);
        const part = { group: h.group, title: h.title, half: h.half };
        if (!prev) map.set(h.date, { short: h.short, name: h.name, half: h.half, parts: [part] });
        else {
          map.set(h.date, {
            short: prev.half && !h.half ? h.short : `${prev.short} · ${h.short}`,
            name: `${prev.name}, ${h.name}`,
            half: prev.half && h.half,
            parts: [...prev.parts, part]
          });
        }
      });
  }
  return map;
};

/**
 * Art arda süren tatili tek parçaya toplar (listelerde ve duvar planında
 * "Ramazan Bayramı" üç ayrı etiket yerine bir şerit olur). Yarım günler atlanır.
 * Dönüş: [{ from, to, name, short }]
 */
export const holidayRuns = (map) => {
  const runs = [];
  const open = new Map();
  [...map.keys()].sort().forEach((date) => {
    map.get(date).parts.filter((p) => !p.half).forEach((p) => {
      const run = open.get(p.group);
      if (run && addDays(run.to, 1) === date) { run.to = date; return; }
      const next = { from: date, to: date, name: p.group, short: p.title };
      open.set(p.group, next);
      runs.push(next);
    });
  });
  return runs;
};
