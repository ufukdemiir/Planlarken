/**
 * Klasik takvim: Pazartesiyle başlayan hafta satırları sayfayı doldurur.
 * Ay sınırında kesilmez; "2 hafta" iki yarım ay olarak değil, iki satır olarak görünür.
 */
import { Sheet } from '../sheet.js';
import {
  startOfWeek, addDays, diffDays, parseKey, weekdayIndex, MONTHS_SHORT, WEEKDAYS, WEEKDAYS_SHORT
} from '../../lib/dates.js';
import { chip, chipLines, noteTag, moreLabel, frame, rule, writingArea, isWeekend, dayColor, byDayOrder } from '../parts.js';

export const calendar = (sheet, ctx, box, page) => {
  const { u, theme } = ctx;
  const first = startOfWeek(page.gridFrom || page.from);
  const weeks = Math.floor(diffDays(first, page.gridTo || page.to) / 7) + 1;
  const cw = box.w / 7;
  const headH = u * 2.1;
  const rowH = (box.h - headH) / weeks;
  const gridTop = box.y + headH;

  for (let i = 0; i < 7; i++) {
    const long = WEEKDAYS[i];
    const label = cw > u * 11 ? long : WEEKDAYS_SHORT[i];
    sheet.text(box.x + cw * i + u * 0.7, box.y + u * 1.25, label, {
      face: ctx.face(700), size: u * 0.98, fill: i >= 5 ? theme.accent : theme.muted
    });
  }

  const numSize = Math.min(u * 1.9, Math.max(u * 1.05, rowH * 0.15));
  const numH = numSize * 1.25;
  const chipH = u * 1.62;
  const gap = u * 0.18;

  const weekOf = (w) => {
    const dates = Array.from({ length: 7 }, (_, i) => addDays(first, w * 7 + i));
    return { y: gridTop + w * rowH, dates, active: dates.map((d) => d >= page.from && d <= page.to) };
  };

  // Katmanlar altta üste: zemin → ızgara çizgileri → görev şeritleri ve yazılar.
  // Çizgiler şeritlerin altında kalır; birden çok güne yayılan bir şerit çizgilerle bölünmez.
  for (let w = 0; w < weeks; w++) {
    const { y, dates, active } = weekOf(w);
    dates.forEach((date, i) => {
      if (!active[i] || isWeekend(ctx, date)) sheet.rect(box.x + cw * i, y, cw, rowH, { fill: theme.shade });
    });
  }
  for (let w = 0; w <= weeks; w++) rule(sheet, ctx, box.x, gridTop + w * rowH, box.x + box.w, gridTop + w * rowH, true);
  for (let i = 1; i < 7; i++) rule(sheet, ctx, box.x + cw * i, gridTop, box.x + cw * i, box.y + box.h, true);

  for (let w = 0; w < weeks; w++) {
    const { y, dates, active } = weekOf(w);

    dates.forEach((date, i) => {
      const x = box.x + cw * i;
      const { d, m } = parseKey(date);
      const face = ctx.titleFace(700);
      const base = y + numSize * 0.98;
      const numW = sheet.text(x + u * 0.7, base, String(d), { face, size: numSize, fill: active[i] ? dayColor(ctx, date) : theme.muted });
      // Yeni ayın ilk günü ve takvimin ilk kutusu ay adını da gösterir
      let used = numW;
      if (d === 1 || (w === 0 && i === 0)) {
        used += sheet.text(x + u * 0.7 + numW + u * 0.35, base, MONTHS_SHORT[m], { face: ctx.face(700), size: u * 0.9, fill: theme.muted }) + u * 0.35;
      }
      const holiday = active[i] ? ctx.holiday(date) : null;
      const room = cw - used - u * 2;
      if (holiday && room > u * 2) {
        sheet.text(x + cw - u * 0.5, base, Sheet.fit(holiday.short, ctx.face(700), u * 0.8, room), {
          face: ctx.face(700), size: u * 0.8, fill: theme.holiday, anchor: 'end'
        });
      }
    });

    const from = dates.find((d, i) => active[i]);
    if (from) {
      const to = [...dates].reverse().find((d) => d >= page.from && d <= page.to);
      const capacity = Math.max(0, Math.floor((rowH - numH - u * 0.3) / (chipH + gap)));
      const taken = Array.from({ length: capacity }, () => new Array(7).fill(false));
      const hidden = new Array(7).fill(0);

      const segments = [
        ...ctx.entries(from, to).map((entry) => {
          const s = entry.start > from ? entry.start : from;
          const e = entry.end < to ? entry.end : to;
          return { entry, c0: weekdayIndex(s), c1: weekdayIndex(e) };
        }),
        ...ctx.notes(from, to).map((note) => ({ note, c0: weekdayIndex(note.date), c1: weekdayIndex(note.date) }))
      ].sort((a, b) =>
        // Uzun şeritler üste, tek günlükler saat sırasıyla altına
        (b.c1 - b.c0) - (a.c1 - a.c0)
        || (a.note ? 1 : 0) - (b.note ? 1 : 0)
        || (a.entry && b.entry ? byDayOrder(a.entry, b.entry) : 0)
        || a.c0 - b.c0);

      segments.forEach((seg) => {
        const single = seg.c0 === seg.c1;
        const width = cw * (seg.c1 - seg.c0 + 1) - u * 0.5;
        let span = 1;
        if (single && capacity >= 3) {
          if (seg.note) {
            const text = seg.note.time ? `${seg.note.time} ${seg.note.text}` : seg.note.text;
            span = Math.max(1, Sheet.wrap(text, ctx.face(400), u * 0.95, width - 1.4, 2).lines.length);
          } else span = chipLines(ctx, width, seg.entry, 2);
        }
        const free = (lane, n) => {
          for (let k = lane; k < lane + n; k++) {
            if (k >= capacity) return false;
            for (let c = seg.c0; c <= seg.c1; c++) if (taken[k][c]) return false;
          }
          return true;
        };
        const find = (n) => { for (let k = 0; k < capacity; k++) if (free(k, n)) return k; return -1; };
        let lane = find(span);
        if (lane === -1 && span > 1) { span = 1; lane = find(1); }
        if (lane === -1) {
          sheet.drop(seg.entry?.key || seg.note.id, seg.entry?.title || seg.note.text);
          for (let c = seg.c0; c <= seg.c1; c++) hidden[c] += 1;
          return;
        }
        for (let k = lane; k < lane + span; k++) for (let c = seg.c0; c <= seg.c1; c++) taken[k][c] = true;
        const x = box.x + cw * seg.c0 + u * 0.25;
        const cy = y + numH + lane * (chipH + gap);
        const height = span * chipH + (span - 1) * gap - (span > 1 ? u * 0.3 : 0);
        if (seg.note) noteTag(sheet, ctx, x, cy, width, height, seg.note, { lines: span });
        else {
          const contL = seg.entry.start < dates[seg.c0];
          const contR = seg.entry.end > dates[seg.c1];
          chip(sheet, ctx, x - (contL ? u * 0.25 : 0), cy, width + (contL ? u * 0.25 : 0) + (contR ? u * 0.25 : 0), height, seg.entry, {
            lines: span, contL, contR, showTime: !contL
          });
        }
      });

      dates.forEach((date, c) => {
        const x = box.x + cw * c;
        if (hidden[c]) moreLabel(sheet, ctx, x + cw - u * 0.5, y + rowH - u * 0.35, hidden[c], { size: u * 0.8, anchor: 'end' });
        // Yazma deseni yalnızca kullanıcı açıkça seçtiyse takvim kutularına uygulanır
        if (ctx.rs.patternChosen && active[c]) {
          const used = taken.reduce((max, lane, k) => (lane[c] ? k + 1 : max), 0);
          const top = y + numH + used * (chipH + gap);
          writingArea(sheet, ctx, x + u * 0.6, top, cw - u * 1.2, y + rowH - top - u * 0.4);
        }
      });
    }
  }

  frame(sheet, ctx, box.x, gridTop, box.w, box.h - headH, { r: 0, strong: true });
};
