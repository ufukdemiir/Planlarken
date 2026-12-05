/**
 * Bir kâğıt sayfasının çizim listesi. Bütün koordinatlar milimetredir.
 * Yerleşimler yalnızca bu sınıfı kullanır; SVG, PDF ve canvas çiziciler `ops` listesini okur.
 *
 * İşlem türleri: rect · line · circle · poly · text
 */
import { textWidth, capHeight } from './fonts.js';

const ELLIPSIS = '…';
const MM_PER_PT = 25.4 / 72;

export class Sheet {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.ops = [];
    this.minPt = Infinity;   // sayfadaki en küçük yazı (baskı kontrolü)
    this.hidden = new Map(); // sığmayan içerik: anahtar → başlık
  }

  /** Sığmadığı için sayfada görünmeyen bir içeriği kaydeder */
  drop(key, title) { this.hidden.set(key, title); }

  rect(x, y, w, h, { fill = null, stroke = null, sw = 0.2, r = 0, dash = null } = {}) {
    if (w <= 0 || h <= 0 || (!fill && !stroke)) return;
    this.ops.push({ t: 'rect', x, y, w, h, fill, stroke, sw, r: Math.max(0, Math.min(r, w / 2, h / 2)), dash });
  }

  line(x1, y1, x2, y2, { stroke = '#000000', sw = 0.2, dash = null, cap = 'butt' } = {}) {
    this.ops.push({ t: 'line', x1, y1, x2, y2, stroke, sw, dash, cap });
  }

  circle(cx, cy, r, { fill = null, stroke = null, sw = 0.2 } = {}) {
    if (r <= 0) return;
    this.ops.push({ t: 'circle', cx, cy, r, fill, stroke, sw });
  }

  poly(points, { fill = null, stroke = null, sw = 0.2 } = {}) {
    this.ops.push({ t: 'poly', points, fill, stroke, sw });
  }

  /** `y` taban çizgisidir. anchor: start | middle | end */
  text(x, y, str, { face, size, fill = '#000000', anchor = 'start', strike = false }) {
    const s = String(str ?? '').replace(/\s+/g, ' ');
    if (!s.trim()) return 0;
    const width = textWidth(s, face, size);
    this.ops.push({ t: 'text', x, y, s, face, size, fill, anchor, width });
    this.minPt = Math.min(this.minPt, size / MM_PER_PT);
    if (strike) {
      const x0 = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
      const sy = y - capHeight(face) * size * 0.42;
      this.line(x0, sy, x0 + width, sy, { stroke: fill, sw: Math.max(0.15, size * 0.07) });
    }
    return width;
  }

  /** Büyük harf yüksekliği `y0`–`y1` aralığının ortasına gelecek taban çizgisi */
  static middle(y0, y1, face, size) { return (y0 + y1) / 2 + (capHeight(face) * size) / 2; }

  /** Metni genişliğe sığacak şekilde "…" ile kısaltır; hiç sığmıyorsa boş döner */
  static fit(str, face, size, maxW) {
    const s = String(str ?? '').replace(/\s+/g, ' ').trim();
    if (textWidth(s, face, size) <= maxW) return s;
    const chars = [...s];
    let lo = 0;
    let hi = chars.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (textWidth(chars.slice(0, mid).join('').trimEnd() + ELLIPSIS, face, size) <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return lo === 0 ? '' : chars.slice(0, lo).join('').trimEnd() + ELLIPSIS;
  }

  /**
   * Kısaltılmış bir etiketin hâlâ tanınır olup olmadığı: "wa…" gibi kırıntılar okunmaz.
   * Baştaki saat ("06:30 ", kırpılmış "09:0" dâhil) sayılmaz; kısaltılmamış metin her zaman okunur.
   */
  static legible(label) {
    const s = String(label ?? '');
    if (!s) return false;
    if (!s.endsWith(ELLIPSIS)) return true;
    const body = s.slice(0, -1).replace(/^\d{1,2}:\d{0,2}\s*/, '');
    return [...body.replace(/\s+/g, '')].length >= 3;
  }

  /** Genişliğe sığacak en büyük boyut (minSize'ın altına inmez) */
  static shrink(str, face, size, maxW, minSize) {
    const w = textWidth(str, face, size);
    return w <= maxW ? size : Math.max(minSize, (size * maxW) / w);
  }

  /**
   * Sözcüklere göre satırlara böler. İlk satır `firstW` genişliğinde olabilir
   * (saat etiketinden sonra başlayan başlıklar). Dönüş: { lines, cut }
   * İlk sözcük dar ilk satıra sığmıyorsa lines[0] boş kalır.
   */
  static wrap(str, face, size, maxW, maxLines = 2, firstW = maxW) {
    const words = String(str ?? '').trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    let i = 0;
    const widthNow = () => (lines.length === 0 ? firstW : maxW);
    while (i < words.length && lines.length < maxLines) {
      const next = line ? `${line} ${words[i]}` : words[i];
      if (textWidth(next, face, size) <= widthNow()) { line = next; i += 1; continue; }
      if (line) { lines.push(line); line = ''; continue; }
      if (lines.length === 0 && firstW < maxW && maxLines > 1 && textWidth(words[i], face, size) <= maxW) { lines.push(''); continue; }
      // Tek sözcük satırdan uzun
      if (lines.length === maxLines - 1) break;
      const chars = [...words[i]];
      let n = chars.length - 1;
      while (n > 1 && textWidth(chars.slice(0, n).join(''), face, size) > widthNow()) n -= 1;
      lines.push(chars.slice(0, n).join(''));
      words[i] = chars.slice(n).join('');
    }
    if (line && lines.length < maxLines) { lines.push(line); line = ''; }
    const cut = i < words.length || !!line;
    if (cut) {
      // Kalanı son satıra "…" ile sığdır
      const at = lines.length < maxLines ? lines.length : maxLines - 1;
      const rest = [lines[at], line, ...words.slice(i)].filter(Boolean).join(' ');
      lines[at] = Sheet.fit(rest, face, size, at === 0 ? firstW : maxW);
    }
    return { lines, cut };
  }
}

/** Bir çizim işlemini (dx, dy) kadar taşır (A4 üzerine ikili yerleşim için) */
export const shiftOp = (op, dx, dy) => {
  if (op.t === 'line') return { ...op, x1: op.x1 + dx, y1: op.y1 + dy, x2: op.x2 + dx, y2: op.y2 + dy };
  if (op.t === 'circle') return { ...op, cx: op.cx + dx, cy: op.cy + dy };
  if (op.t === 'poly') return { ...op, points: op.points.map(([x, y]) => [x + dx, y + dy]) };
  return { ...op, x: op.x + dx, y: op.y + dy };
};
