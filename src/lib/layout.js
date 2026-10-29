/**
 * Çakışan öğeleri yan yana/üst üste dizmek için "şerit" (lane) paketleme.
 * Her öğe {start, end} (sayı) taşır; çakışmayanlar aynı şeride girer.
 * Dönüş: aynı sıradaki dizi, her öğeye `lane` eklenir + toplam şerit sayısı.
 */
export const packLanes = (events) => {
  const sorted = events.map((e, i) => ({ e, i })).sort((a, b) => a.e.start - b.e.start || b.e.end - a.e.end);
  const laneEnds = [];
  const lanes = new Array(events.length).fill(0);
  sorted.forEach(({ e, i }) => {
    let lane = laneEnds.findIndex((end) => end <= e.start);
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(e.end); } else { laneEnds[lane] = e.end; }
    lanes[i] = lane;
  });
  return { lanes, count: Math.max(1, laneEnds.length) };
};

export const byTime = (a, b) => (a.time || a.startTime || '99:99').localeCompare(b.time || b.startTime || '99:99');
