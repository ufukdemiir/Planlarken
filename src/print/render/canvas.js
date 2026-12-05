/**
 * Çizim listesini canvas'a çizer (PNG / JPEG çıktısı).
 * Koordinatlar tek tek piksele çevrilir; küçük yazılar bulanıklaşmaz.
 */
import { splitRuns, textWidth } from '../fonts.js';

const fontOf = (face, px) => `${px}px "plk-${face}", sans-serif`;

const paint = (c, op, k) => {
  if (op.fill) {
    c.fillStyle = op.fill;
    c.fill();
  }
  if (op.stroke) {
    c.strokeStyle = op.stroke;
    c.lineWidth = op.sw * k;
    c.setLineDash(op.dash ? op.dash.map((v) => v * k) : []);
    c.stroke();
  }
};

const roundedPath = (c, x, y, w, h, r) => {
  c.beginPath();
  if (!r) { c.rect(x, y, w, h); return; }
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};

/** `k`: milimetre başına piksel */
export const drawSheet = (c, sheet, k) => {
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  sheet.ops.forEach((op) => {
    if (op.t === 'rect') {
      roundedPath(c, op.x * k, op.y * k, op.w * k, op.h * k, op.r * k);
      paint(c, op, k);
    } else if (op.t === 'line') {
      c.beginPath();
      c.moveTo(op.x1 * k, op.y1 * k);
      c.lineTo(op.x2 * k, op.y2 * k);
      c.lineCap = op.cap || 'butt';
      paint(c, { stroke: op.stroke, sw: op.sw, dash: op.dash }, k);
      c.lineCap = 'butt';
    } else if (op.t === 'circle') {
      c.beginPath();
      c.arc(op.cx * k, op.cy * k, op.r * k, 0, Math.PI * 2);
      paint(c, op, k);
    } else if (op.t === 'poly') {
      c.beginPath();
      op.points.forEach(([x, y], i) => (i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k)));
      c.closePath();
      paint(c, op, k);
    } else if (op.t === 'text') {
      let x = op.anchor === 'middle' ? op.x - op.width / 2 : op.anchor === 'end' ? op.x - op.width : op.x;
      c.fillStyle = op.fill;
      splitRuns(op.s, op.face).forEach((run) => {
        const width = textWidth(run.s, run.face, op.size);
        c.font = fontOf(run.face, op.size * k);
        if ('fontKerning' in c) c.fontKerning = 'none';
        if (width > 0) c.fillText(run.s, x * k, op.y * k, run.raster ? width * k : undefined);
        x += width;
      });
    }
  });
  c.setLineDash([]);
};

/** PDF'e görsel olarak basılacak karakterler (emoji) için küçük PNG üretir */
export const rasterText = (text, size, fill, width) => {
  const k = 14; // ≈ 350 dpi
  const canvas = document.createElement('canvas');
  const height = size * 1.4;
  const ascent = size * 1.05;
  canvas.width = Math.max(1, Math.ceil(width * k));
  canvas.height = Math.max(1, Math.ceil(height * k));
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.font = `${size * k}px sans-serif`;
  c.fillStyle = fill;
  c.textBaseline = 'alphabetic';
  c.fillText(text, 0, ascent * k, canvas.width);
  return { data: canvas.toDataURL('image/png'), height, ascent };
};
