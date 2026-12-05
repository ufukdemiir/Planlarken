/**
 * Saatli hafta: 2–7 gün yan yana, satırlar saat. Üstte tüm gün süren işler.
 */
import { Sheet } from '../sheet.js';
import { textWidth } from '../fonts.js';
import { eachDay, parseKey, weekdayIndex, minToTime, timeToMin, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/dates.js';
import { chip, noteTag, moreLabel, frame, rule, isWeekend, dayColor, byDayOrder, packLanes } from '../parts.js';
import { clockWindow, slotMinutes } from './day.js';

export const hours = (sheet, ctx, box, page) => {
  const { u, theme } = ctx;
  const list = eachDay(page.gridFrom || page.from, page.gridTo || page.to, 7);
  const { start, end } = clockWindow(ctx.meta);
  const labelW = u * 4.2;
  const cw = (box.w - labelW) / list.length;
  const headH = u * 3.6;
  const rowH = u * 1.75;

  const perDay = list.map((date) => {
    const active = date >= page.from && date <= page.to;
    const entries = active ? ctx.entries(date, date).sort(byDayOrder) : [];
    const notes = active ? ctx.notes(date, date) : [];
    const inside = (t) => { const m = timeToMin(t); return m !== null && m >= start && m < end; };
    const timed = entries.filter((e) => e.start === date && e.end === date && inside(e.startTime));
    const timedNotes = notes.filter((n) => inside(n.time));
    return {
      date,
      active,
      timed,
      timedNotes,
      allDay: [
        ...entries.filter((e) => !timed.includes(e)).map((entry) => ({ entry })),
        ...notes.filter((n) => !timedNotes.includes(n)).map((note) => ({ note }))
      ]
    };
  });

  const allRows = Math.min(4, Math.max(1, ...perDay.map((d) => d.allDay.length)));
  const allH = allRows * rowH + u * 0.6;
  const gridTop = box.y + headH + allH;
  const gridH = box.y + box.h - gridTop;
  const total = end - start;
  const slot = slotMinutes(total, gridH);
  const count = Math.ceil(total / slot);
  const perMin = gridH / (count * slot);

  perDay.forEach((d, i) => {
    const x = box.x + labelW + i * cw;
    if (!d.active) sheet.rect(x, box.y, cw, box.h, { fill: theme.shade });
    else if (isWeekend(ctx, d.date)) sheet.rect(x, box.y, cw, headH, { fill: theme.shade });
    const { d: num } = parseKey(d.date);
    const numFace = ctx.titleFace(700);
    const wi = weekdayIndex(d.date);
    sheet.text(x + u * 0.7, box.y + headH * 0.72, String(num), {
      face: numFace, size: u * 2.2, fill: d.active ? dayColor(ctx, d.date) : theme.muted
    });
    const numW = textWidth(String(num), numFace, u * 2.2) + u * 1.5;
    const room = cw - numW - u * 0.8;
    const long = Sheet.fit(WEEKDAYS[wi], ctx.face(700), u, room);
    const holiday = ctx.holiday(d.date);
    sheet.text(x + numW, box.y + headH * (holiday ? 0.45 : 0.65), long.endsWith('…') ? WEEKDAYS_SHORT[wi] : long, {
      face: ctx.face(700), size: u, fill: d.active ? theme.text : theme.muted
    });
    if (holiday) {
      sheet.text(x + numW, box.y + headH * 0.78, Sheet.fit(holiday.short, ctx.face(700), u * 0.82, room), {
        face: ctx.face(700), size: u * 0.82, fill: theme.holiday
      });
    }

    const overflow = d.allDay.length > allRows;
    const visible = overflow ? allRows - 1 : d.allDay.length;
    d.allDay.slice(0, visible).forEach((row, k) => {
      const y = box.y + headH + u * 0.3 + k * rowH;
      if (row.note) noteTag(sheet, ctx, x + 0.5, y, cw - 1, rowH - 0.4, row.note, { size: u * 0.9 });
      else {
        chip(sheet, ctx, x + 0.5, y, cw - 1, rowH - 0.4, row.entry, {
          size: u * 0.92, contL: row.entry.start < d.date, contR: row.entry.end > d.date, showTime: row.entry.start === d.date
        });
      }
    });
    if (overflow) {
      d.allDay.slice(visible).forEach((row) => sheet.drop(row.entry?.key || row.note.id, row.entry?.title || row.note.text));
      moreLabel(sheet, ctx, x + u * 0.7, box.y + headH + u * 0.3 + visible * rowH + u * 1.1, d.allDay.length - visible);
    }
  });

  for (let k = 0; k <= count; k++) {
    const t = Math.min(end, start + k * slot);
    const y = gridTop + (t - start) * perMin;
    const major = t % 60 === 0 || slot >= 60;
    if (major) rule(sheet, ctx, box.x + labelW, y, box.x + box.w, y);
    else sheet.line(box.x + labelW, y, box.x + box.w, y, { stroke: theme.soft, sw: 0.15, dash: [0.8, 0.8] });
    if (major || gridH / count >= u * 1.4) {
      // İlk ve son etiket kenar çizgilerinin üstüne binmesin
      const base = k === 0 ? y + u * 0.95 : k === count ? y - u * 0.3 : y + u * 0.32;
      sheet.text(box.x + labelW - u * 0.6, base, minToTime(t), {
        face: ctx.face(major ? 700 : 400), size: u * (major ? 0.92 : 0.8), fill: major ? theme.text : theme.muted, anchor: 'end'
      });
    }
  }
  rule(sheet, ctx, box.x, box.y + headH, box.x + box.w, box.y + headH, true);
  rule(sheet, ctx, box.x, gridTop, box.x + box.w, gridTop, true);
  frame(sheet, ctx, box.x, box.y, box.w, box.h, { r: 0, strong: true });
  for (let i = 0; i < list.length; i++) rule(sheet, ctx, box.x + labelW + i * cw, box.y, box.x + labelW + i * cw, box.y + box.h);
  ['Tüm', 'gün'].forEach((word, i) => {
    sheet.text(box.x + labelW / 2, box.y + headH + allH / 2 - u * 0.15 + i * u, word, { face: ctx.face(400), size: u * 0.82, fill: theme.muted, anchor: 'middle' });
  });

  const minDur = Math.ceil((u * 1.7) / perMin);
  perDay.forEach((d, i) => {
    const events = [
      ...d.timed.map((entry) => {
        const s = timeToMin(entry.startTime);
        let e = timeToMin(entry.endTime);
        if (e === null || e <= s) e = s + Math.max(30, slot);
        return { entry, s, e: Math.min(e, end) };
      }),
      ...d.timedNotes.map((note) => ({ note, s: timeToMin(note.time), e: timeToMin(note.time) + minDur }))
    ];
    const boxes = events.map((ev) => {
      const a = Math.max(start, Math.min(ev.s, end - minDur));
      return { a, b: Math.max(ev.e, a + minDur) };
    });
    const { lanes, count: laneCount } = packLanes(boxes);
    const shown = Math.min(cw > u * 24 ? 3 : 2, Math.max(1, laneCount));
    const laneW = (cw - 1) / shown;
    events.forEach((ev, k) => {
      if (lanes[k] >= shown) { sheet.drop(ev.entry?.key || ev.note.id, ev.entry?.title || ev.note.text); return; }
      const x = box.x + labelW + i * cw + 0.5 + lanes[k] * laneW;
      const y = gridTop + (boxes[k].a - start) * perMin + 0.2;
      const h = Math.max(u * 1.5, (boxes[k].b - boxes[k].a) * perMin - 0.4);
      const lines = Math.max(1, Math.min(4, Math.floor((h - u * 0.35) / (u * 1.15))));
      if (ev.note) noteTag(sheet, ctx, x, y, laneW - 0.4, h, ev.note, { size: u * 0.9, lines });
      else chip(sheet, ctx, x, y, laneW - 0.4, h, ev.entry, { size: u * 0.92, lines });
    });
  });
};
