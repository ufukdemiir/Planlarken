/**
 * Çizim listesini vektör PDF'e yazar: yazılar seçilebilir kalır, her ölçekte keskin basılır.
 * jsPDF ve yazı tipi dosyaları dışarıdan verilir; böylece aynı kod testlerde de çalışır.
 */
import { splitRuns, textWidth } from '../fonts.js';

const PT_PER_MM = 72 / 25.4;

/** Bir belgede kullanılan bütün yazı yüzleri */
export const facesIn = (pages) => {
  const faces = new Set();
  pages.forEach(({ sheet }) => sheet.ops.forEach((op) => {
    if (op.t === 'text') splitRuns(op.s, op.face).forEach((run) => { if (!run.raster) faces.add(run.face); });
  }));
  return [...faces];
};

const style = (op) => (op.fill && op.stroke ? 'FD' : op.fill ? 'F' : 'S');

const applyPaint = (pdf, op) => {
  if (op.fill) pdf.setFillColor(op.fill);
  if (op.stroke) {
    pdf.setDrawColor(op.stroke);
    pdf.setLineWidth(op.sw);
  }
};

const drawText = (pdf, op, raster) => {
  let x = op.anchor === 'middle' ? op.x - op.width / 2 : op.anchor === 'end' ? op.x - op.width : op.x;
  splitRuns(op.s, op.face).forEach((run) => {
    const width = textWidth(run.s, run.face, op.size);
    if (!run.raster) {
      pdf.setFont(`plk-${run.face}`, 'normal');
      pdf.setFontSize(op.size * PT_PER_MM);
      pdf.setTextColor(op.fill);
      pdf.text(run.s, x, op.y);
    } else if (raster && width > 0) {
      // Emoji gibi karakterler küçük bir görsel olarak basılır
      const image = raster(run.s, op.size, op.fill, width);
      if (image) pdf.addImage(image.data, 'PNG', x, op.y - image.ascent, width, image.height, undefined, 'FAST');
    }
    x += width;
  });
};

const draw = (pdf, op, raster) => {
  if (op.t === 'text') { drawText(pdf, op, raster); return; }
  const dash = op.dash || null;
  if (dash) pdf.setLineDashPattern(dash, 0);
  if (op.t === 'line') {
    pdf.setDrawColor(op.stroke);
    pdf.setLineWidth(op.sw);
    if (op.cap === 'round') pdf.setLineCap('round');
    pdf.line(op.x1, op.y1, op.x2, op.y2);
    if (op.cap === 'round') pdf.setLineCap('butt');
  } else {
    applyPaint(pdf, op);
    if (op.t === 'rect') {
      if (op.r > 0) pdf.roundedRect(op.x, op.y, op.w, op.h, op.r, op.r, style(op));
      else pdf.rect(op.x, op.y, op.w, op.h, style(op));
    } else if (op.t === 'circle') {
      pdf.circle(op.cx, op.cy, op.r, style(op));
    } else if (op.t === 'poly') {
      const [first, ...rest] = op.points;
      let prev = first;
      const deltas = rest.map((p) => {
        const d = [p[0] - prev[0], p[1] - prev[1]];
        prev = p;
        return d;
      });
      pdf.lines(deltas, first[0], first[1], [1, 1], style(op), true);
    }
  }
  if (dash) pdf.setLineDashPattern([], 0);
};

/**
 * @param {{pages: {sheet: object}[], paper: {w:number, h:number}}} document
 * @param {{ jsPDF: Function, loadFont: (face:string) => Promise<string>, raster?: Function, title?: string }} deps
 */
export const renderPdf = async ({ pages, paper }, { jsPDF, loadFont, raster, title = 'Planlarken' }) => {
  const orientation = paper.w > paper.h ? 'landscape' : 'portrait';
  const pdf = new jsPDF({ unit: 'mm', format: [paper.w, paper.h], orientation, compress: true, putOnlyUsedFonts: true });
  pdf.setProperties({ title, creator: 'Planlarken (ufukdemiir.github.io/Planlarken)' });
  // "Gerçek boyut" önerisi: yazdırırken sayfa küçültülmesin
  pdf.viewerPreferences?.({ PrintScaling: 'None' });

  const faces = facesIn(pages);
  const files = await Promise.all(faces.map(loadFont));
  faces.forEach((face, i) => {
    pdf.addFileToVFS(`${face}.ttf`, files[i]);
    pdf.addFont(`${face}.ttf`, `plk-${face}`, 'normal');
  });

  pages.forEach(({ sheet }, i) => {
    if (i > 0) pdf.addPage([paper.w, paper.h], orientation);
    sheet.ops.forEach((op) => draw(pdf, op, raster));
  });
  return pdf;
};
