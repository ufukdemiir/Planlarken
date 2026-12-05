/**
 * Çizim listesini SVG olarak çizer (önizleme ve tarayıcıdan yazdırma).
 * viewBox milimetredir; böylece sayfa hangi boyutta gösterilirse gösterilsin aynı kalır.
 * JSX kullanmaz: testler bu dosyayı Node ile doğrudan çalıştırır.
 */
import { createElement as h, memo } from 'react';
import { splitRuns } from '../fonts.js';

export const fontFamily = (face) => `plk-${face}`;

const paint = (op) => ({
  fill: op.fill || 'none',
  ...(op.stroke ? { stroke: op.stroke, strokeWidth: op.sw } : null),
  ...(op.dash ? { strokeDasharray: op.dash.join(' ') } : null)
});

const element = (op, key) => {
  if (op.t === 'rect') {
    return h('rect', { key, x: op.x, y: op.y, width: op.w, height: op.h, rx: op.r || undefined, ...paint(op) });
  }
  if (op.t === 'line') {
    return h('line', {
      key, x1: op.x1, y1: op.y1, x2: op.x2, y2: op.y2, stroke: op.stroke, strokeWidth: op.sw,
      strokeDasharray: op.dash ? op.dash.join(' ') : undefined,
      strokeLinecap: op.cap === 'round' ? 'round' : undefined
    });
  }
  if (op.t === 'circle') return h('circle', { key, cx: op.cx, cy: op.cy, r: op.r, ...paint(op) });
  if (op.t === 'poly') return h('polygon', { key, points: op.points.map((p) => p.join(',')).join(' '), ...paint(op) });

  // Emoji gibi yazı tipinde olmayan karakterler tarayıcıya göre genişlik değiştirir;
  // hesaplanan genişliğe zorlanır
  const foreign = splitRuns(op.s, op.face).some((r) => r.raster);
  return h('text', {
    key, x: op.x, y: op.y, fill: op.fill, fontSize: op.size,
    fontFamily: `${fontFamily(op.face)}, ${fontFamily(op.face.endsWith('400') ? 'inter-400' : 'inter-700')}, sans-serif`,
    textAnchor: op.anchor === 'start' ? undefined : op.anchor,
    textLength: foreign ? op.width : undefined,
    lengthAdjust: foreign ? 'spacingAndGlyphs' : undefined
  }, op.s);
};

export const SheetSvg = memo(function SheetSvg({ sheet, title, className }) {
  return h(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: `0 0 ${sheet.w} ${sheet.h}`,
      className,
      role: title ? 'img' : undefined,
      'aria-label': title || undefined,
      'aria-hidden': title ? undefined : true,
      style: { display: 'block', fontKerning: 'none', fontVariantLigatures: 'none', textRendering: 'geometricPrecision', whiteSpace: 'pre' }
    },
    sheet.ops.map(element)
  );
});
