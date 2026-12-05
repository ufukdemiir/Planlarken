/**
 * Tarayıcıda PDF ve görsel çıktısı: yazı tipi yükleme, indirme.
 * Ağır kütüphane (jsPDF) yalnızca PDF istenince yüklenir.
 */
import { drawSheet, rasterText } from './render/canvas.js';
import { facesIn, renderPdf } from './render/pdf.js';
import { downloadBlob, fileBase } from '../lib/exporters.js';

const urls = import.meta.glob('./fonts/*.ttf', { query: '?url', import: 'default', eager: true });
const cache = new Map();

const toBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};

/** jsPDF'e gömülecek TTF dosyası (base64) */
export const loadFontFile = (face) => {
  if (!cache.has(face)) {
    const url = urls[`./fonts/${face}.ttf`];
    const job = fetch(url)
      .then((r) => { if (!r.ok) throw new Error(`Yazı tipi yüklenemedi: ${face}`); return r.arrayBuffer(); })
      .then(toBase64);
    job.catch(() => cache.delete(face));
    cache.set(face, job);
  }
  return cache.get(face);
};

/** Ekranda ve canvas'ta çizmeden önce yazı yüzlerinin hazır olmasını bekler */
export const preloadFaces = async (faces) => {
  if (!document.fonts?.load) return;
  try {
    await Promise.all(faces.map((face) => document.fonts.load(`16px "plk-${face}"`)));
  } catch { /* yazı tipi yüklenemese de sistem yazısıyla devam */ }
};

export const DPI_OPTIONS = [150, 300, 400];
const MAX_SIDE = 12000;
const MAX_AREA = 120e6;

export const pdfBlob = async (doc, title) => {
  const { jsPDF } = await import('jspdf');
  const pdf = await renderPdf(doc, { jsPDF, loadFont: loadFontFile, raster: rasterText, title });
  return pdf.output('blob');
};

export const downloadPdf = async (doc, meta) => {
  const blob = await pdfBlob(doc, meta.title || 'Planlarken');
  downloadBlob(blob, `${fileBase(meta)}.pdf`);
};

const toBlob = (canvas, type, quality) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Görsel oluşturulamadı; çözünürlüğü düşürmeyi deneyin.'))), type, quality);
  });

/** Bir sayfayı PNG ya da JPEG olarak indirir; çok büyük istekler tarayıcı sınırına göre küçültülür */
export const downloadImage = async (doc, index, meta, { format = 'png', dpi = 300 } = {}) => {
  const page = doc.pages[index];
  if (!page) throw new Error('Sayfa bulunamadı');
  await preloadFaces(facesIn([page]));
  const { w, h } = page.sheet;
  const wanted = dpi / 25.4;
  const k = Math.min(wanted, MAX_SIDE / Math.max(w, h), Math.sqrt(MAX_AREA / (w * h)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(h * k);
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Tarayıcı görsel oluşturamıyor');
  c.fillStyle = '#FFFFFF';
  c.fillRect(0, 0, canvas.width, canvas.height);
  drawSheet(c, page.sheet, k);
  const jpeg = format === 'jpeg';
  const blob = await toBlob(canvas, jpeg ? 'image/jpeg' : 'image/png', jpeg ? 0.95 : undefined);
  const number = doc.pages.length > 1 ? `-${String(index + 1).padStart(2, '0')}` : '';
  downloadBlob(blob, `${fileBase(meta)}${number}.${jpeg ? 'jpg' : 'png'}`);
  return Math.round(k * 25.4);
};
