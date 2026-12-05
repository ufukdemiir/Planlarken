/**
 * Yazı ölçüleri. Genişlikler metrics.json'dan okunur; böylece yerleşim tarayıcıya
 * bağlı kalmadan hesaplanır ve ekran, yazdırma, PDF ve görsel çıktıları aynı olur.
 */
import metrics from './fonts/metrics.json' with { type: 'json' };

export const FACE_IDS = Object.keys(metrics);
const FALLBACK = (face) => (face.endsWith('400') ? 'inter-400' : 'inter-700');

export const capHeight = (face) => metrics[face].cap / 1000;
export const hasGlyph = (face, code) => metrics[face].w[code] !== undefined;

/**
 * Metni yazı tipine göre parçalara ayırır:
 *  - harf seçili yüzde yoksa Inter'e düşülür (örn. ₺),
 *  - hiçbirinde yoksa (emoji vb.) parça `raster` işaretlenir; PDF'e görsel olarak basılır.
 */
export const splitRuns = (str, face) => {
  const runs = [];
  for (const ch of String(str)) {
    const code = ch.codePointAt(0);
    let f = face;
    let raster = false;
    if (!hasGlyph(face, code)) {
      if (hasGlyph(FALLBACK(face), code)) f = FALLBACK(face);
      else raster = true;
    }
    const last = runs[runs.length - 1];
    if (last && last.face === f && last.raster === raster) last.s += ch;
    else runs.push({ s: ch, face: f, raster });
  }
  return runs;
};

const charWidth = (code, face) => {
  const w = metrics[face].w[code] ?? metrics[FALLBACK(face)].w[code];
  if (w !== undefined) return w;
  // Görünmeyen birleştiriciler yer kaplamaz; emoji ve diğerleri yaklaşık 1,25 em
  if (code === 0x200d || (code >= 0xfe00 && code <= 0xfe0f) || (code >= 0x1f3fb && code <= 0x1f3ff)) return 0;
  return 1250;
};

/** `size` em boyu (mm) için metin genişliği (mm) */
export const textWidth = (str, face, size) => {
  let total = 0;
  for (const ch of String(str)) total += charWidth(ch.codePointAt(0), face);
  return (total * size) / 1000;
};
