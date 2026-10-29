import Papa from 'papaparse';
import { getPageSize, THEMES } from './style';
import { addDays, timeToMin, minToTime } from './dates';

/* ─────────────── Yardımcılar ─────────────── */

export const slugify = (text) =>
  String(text || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 50);

export const fileBase = (meta) => `planlarken-${slugify(meta.title) || 'plan'}`;

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

/* ─────────────── Sayfa bölme ─────────────── */

/** Öğenin kök elemana göre dikey konumu (CSS dönüşümlerinden etkilenmez) */
const offsetWithin = (node, root) => {
  let y = 0;
  let n = node;
  while (n && n !== root) {
    y += n.offsetTop;
    n = n.offsetParent;
  }
  return n === root ? y : null;
};

const PAGE_MARGIN = 26; // devam sayfalarında üst/alt boşluk (css px)

/**
 * Uzun çıktıyı kâğıt boyunca sayfalara böler; kesimleri mümkün olduğunca
 * [data-pb] öğelerinin (hafta, gün, satır…) başlangıcına denk getirir.
 * Dönüş: [{ y0, y1 }] (css px, kök elemana göre)
 */
export const computePages = (root, size) => {
  const H = root.offsetHeight;
  // Tek kâğıda sığıyorsa bölme (1-2 px tolerans)
  if (H <= size.hPx + 2) return [{ y0: 0, y1: H }];
  const cands = new Set();
  root.querySelectorAll('[data-pb]').forEach((el) => {
    const y = offsetWithin(el, root);
    if (y !== null && y > 0) cands.add(Math.round(y));
  });
  const sorted = [...cands].sort((a, b) => a - b);

  const pages = [];
  let y = 0;
  let guard = 0;
  while (y < H - 2 && guard++ < 200) {
    const cap = pages.length === 0 ? size.hPx - PAGE_MARGIN : size.hPx - PAGE_MARGIN * 2;
    const limit = y + cap;
    if (limit >= H) { pages.push({ y0: y, y1: H }); break; }
    let cut = null;
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (sorted[i] <= limit && sorted[i] > y + cap * 0.4) { cut = sorted[i]; break; }
    }
    if (cut === null) cut = limit;
    pages.push({ y0: y, y1: cut });
    y = cut;
  }
  return pages.length ? pages : [{ y0: 0, y1: H }];
};

/* ─────────────── Raster (PNG / JPEG / PDF) ─────────────── */

const fontsReady = async () => {
  try {
    if (document.fonts?.ready) await document.fonts.ready;
  } catch { /* yazı tipleri yüklenemese de devam */ }
  await new Promise((r) => setTimeout(r, 60));
};

const pickScale = (wanted, w, h) => {
  const maxSide = 16000;
  const maxArea = 130e6;
  return Math.max(1, Math.min(wanted, maxSide / h, maxSide / w, Math.sqrt(maxArea / (w * h))));
};

/** Sayfayı (ölçeksiz, tam boyutta) bir canvas'a çizer */
export const capturePage = async (root, scale = 3) => {
  const { default: html2canvas } = await import('html2canvas');
  await fontsReady();
  const w = root.offsetWidth;
  const h = root.offsetHeight;
  const s = pickScale(scale, w, h);
  const canvas = await html2canvas(root, {
    scale: s,
    backgroundColor: null,
    useCORS: true,
    logging: false,
    onclone: (doc) => {
      // Önizleme ölçeklemesinden bağımsız, gerçek boyutta çiz
      const clone = doc.getElementById('page-root');
      if (!clone) return;
      doc.body.innerHTML = '';
      doc.body.style.cssText = 'margin:0;padding:0;background:transparent;';
      doc.body.appendChild(clone);
    }
  });
  return { canvas, scale: s, w, h };
};

const toBlob = (canvas, type, quality) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Görsel oluşturulamadı'))), type, quality);
  });

export const exportImage = async (root, data, format, scale) => {
  const { canvas } = await capturePage(root, scale);
  if (format === 'jpeg') {
    // JPEG şeffaflığı desteklemez: tema zemin rengiyle birleştir
    const flat = document.createElement('canvas');
    flat.width = canvas.width;
    flat.height = canvas.height;
    const ctx = flat.getContext('2d');
    ctx.fillStyle = (THEMES[data.style.themeId] || THEMES.minimalist).bg;
    ctx.fillRect(0, 0, flat.width, flat.height);
    ctx.drawImage(canvas, 0, 0);
    downloadBlob(await toBlob(flat, 'image/jpeg', 0.95), `${fileBase(data.meta)}.jpg`);
  } else {
    downloadBlob(await toBlob(canvas, 'image/png'), `${fileBase(data.meta)}.png`);
  }
};

const hexToRgb = (hex) => {
  const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const exportPdf = async (root, data, scale) => {
  const { jsPDF } = await import('jspdf');
  const size = getPageSize(data.meta);
  const { canvas, w } = await capturePage(root, scale);
  const k = canvas.width / w; // css px → canvas px
  const pages = computePages(root, size);
  const mmPerPx = size.wMm / size.wPx;
  const bg = hexToRgb((THEMES[data.style.themeId] || THEMES.minimalist).bg);

  const doc = new jsPDF({
    orientation: size.landscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [size.wMm, size.hMm],
    compress: true
  });
  doc.setProperties({ title: data.meta.title || 'Planlarken', creator: 'Planlarken — ufukdemiir.github.io/Planlarken' });

  pages.forEach((p, i) => {
    if (i > 0) doc.addPage([size.wMm, size.hMm], size.landscape ? 'landscape' : 'portrait');
    doc.setFillColor(...bg);
    doc.rect(0, 0, size.wMm, size.hMm, 'F');

    const sy = Math.round(p.y0 * k);
    const sh = Math.max(1, Math.min(canvas.height - sy, Math.round((p.y1 - p.y0) * k)));
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = sh;
    const ctx = slice.getContext('2d');
    ctx.fillStyle = (THEMES[data.style.themeId] || THEMES.minimalist).bg;
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);

    const topMm = i === 0 ? 0 : PAGE_MARGIN * mmPerPx;
    doc.addImage(slice.toDataURL('image/jpeg', 0.95), 'JPEG', 0, topMm, size.wMm, (p.y1 - p.y0) * mmPerPx, undefined, 'FAST');
  });

  doc.save(`${fileBase(data.meta)}.pdf`);
};

/* ─────────────── JSON ─────────────── */

export const exportJson = (data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  downloadBlob(blob, `${fileBase(data.meta)}.json`);
};

/* ─────────────── CSV ─────────────── */

// Excel/Sheets'te formül enjeksiyonunu önle
const safeCell = (v) => {
  const s = String(v ?? '');
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};

export const exportCsv = (data) => {
  const cat = Object.fromEntries(data.categories.map((c) => [c.id, c.name]));
  const rows = [
    ...data.items.map((i) => ({
      'Tür': 'Görev',
      'Başlık': safeCell(i.title),
      'Kategori': safeCell(cat[i.categoryId] || ''),
      'Başlangıç': i.startDate,
      'Bitiş': i.endDate,
      'Başlangıç Saati': i.startTime || '',
      'Bitiş Saati': i.endTime || '',
      'Kilometre Taşı': i.milestone ? 'Evet' : 'Hayır',
      'Tamamlandı': i.completed ? 'Evet' : 'Hayır',
      'Not': safeCell(i.notes)
    })),
    ...data.notes.map((n) => ({
      'Tür': 'Not',
      'Başlık': safeCell(n.text),
      'Kategori': '',
      'Başlangıç': n.date,
      'Bitiş': n.date,
      'Başlangıç Saati': n.time || '',
      'Bitiş Saati': '',
      'Kilometre Taşı': '',
      'Tamamlandı': '',
      'Not': ''
    }))
  ];
  if (rows.length === 0) return false;
  const csv = Papa.unparse(rows, { quotes: true });
  // UTF-8 BOM: Excel'in Türkçe karakterleri doğru okuması için
  downloadBlob(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }), `${fileBase(data.meta)}.csv`);
  return true;
};

/* ─────────────── ICS (takvim) ─────────────── */

const icsEscape = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// RFC 5545: 75 oktet sınırı — çok baytlı karakterleri bölmeden katla
const fold = (line) => {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 74) return line;
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > (out.length === 0 ? 74 : 73)) { out.push(cur); cur = ch; bytes = b; } else { cur += ch; bytes += b; }
  }
  out.push(cur);
  return out.join('\r\n ');
};

const compact = (d) => d.replace(/-/g, '');
const dt = (date, t) => `${compact(date)}T${t.replace(':', '')}00`;

export const exportIcs = (data) => {
  const cat = Object.fromEntries(data.categories.map((c) => [c.id, c.name]));
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Planlarken//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEscape(data.meta.title || 'Planlarken')}`
  ];

  const event = ({ uid, summary, start, end, allDay, description, category }) => {
    lines.push('BEGIN:VEVENT', `UID:${uid}@planlarken`, `DTSTAMP:${now}`);
    if (allDay) {
      lines.push(`DTSTART;VALUE=DATE:${compact(start)}`, `DTEND;VALUE=DATE:${compact(end)}`);
    } else {
      lines.push(`DTSTART:${start}`, `DTEND:${end}`);
    }
    lines.push(`SUMMARY:${icsEscape(summary)}`);
    if (category) lines.push(`CATEGORIES:${icsEscape(category)}`);
    if (description) lines.push(`DESCRIPTION:${icsEscape(description)}`);
    lines.push('END:VEVENT');
  };

  data.items.forEach((i) => {
    const s = timeToMin(i.startTime);
    const summary = `${i.milestone ? '◆ ' : ''}${i.title}`;
    if (s !== null) {
      let e = timeToMin(i.endTime);
      const sameDay = i.startDate === i.endDate;
      if (e === null || (sameDay && e <= s)) e = Math.min(24 * 60 - 1, s + 60);
      event({
        uid: i.id, summary, category: cat[i.categoryId], description: i.notes,
        start: dt(i.startDate, minToTime(s)), end: dt(i.endDate, minToTime(e)), allDay: false
      });
    } else {
      // Tüm gün etkinliklerinde DTEND "dahil değil" olduğundan bir gün eklenir
      event({ uid: i.id, summary, category: cat[i.categoryId], description: i.notes, start: i.startDate, end: addDays(i.endDate, 1), allDay: true });
    }
  });

  data.notes.forEach((n) => {
    const s = timeToMin(n.time);
    if (s !== null) {
      event({ uid: n.id, summary: n.text, start: dt(n.date, minToTime(s)), end: dt(n.date, minToTime(Math.min(24 * 60 - 1, s + 30))), allDay: false });
    } else {
      event({ uid: n.id, summary: n.text, start: n.date, end: addDays(n.date, 1), allDay: true });
    }
  });

  if (lines.length <= 6) return false;
  lines.push('END:VCALENDAR');
  const body = lines.map(fold).join('\r\n') + '\r\n';
  downloadBlob(new Blob([body], { type: 'text/calendar;charset=utf-8' }), `${fileBase(data.meta)}.ics`);
  return true;
};
