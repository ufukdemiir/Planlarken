/**
 * Gün kutuları: 2–14 gün için her güne geniş bir yazma alanı.
 * Boş kalan kutular haftalık not ve alışkanlık alanına dönüşür.
 */
import { Sheet } from '../sheet.js';
import { eachDay, parseKey, fmtWeekday, MONTHS, WEEKDAYS_SHORT, WEEKDAYS_MINI, weekdayIndex } from '../../lib/dates.js';
import { mix } from '../../lib/style.js';
import {
  chip, chipLines, noteTag, checkbox, heading, moreLabel, writingArea, frame, rule,
  isWeekend, dayColor, byDayOrder, lineStep
} from '../parts.js';

export const dayGrid = (n, landscape) => {
  if (landscape) {
    // Üç güne kadar yana bir de öncelik / not sütunu sığar
    if (n <= 3) return { cols: n + 1, rows: 1 };
    if (n === 4) return { cols: 4, rows: 1 };
    if (n <= 7) return { cols: Math.ceil((n + 1) / 2), rows: 2 };
    if (n <= 10) return { cols: 5, rows: 2 };
    return { cols: 7, rows: 2 };
  }
  if (n <= 3) return { cols: 1, rows: n };
  return { cols: 2, rows: Math.ceil((n + (n % 2 ? 1 : 0)) / 2) };
};

const dayCell = (sheet, ctx, x, y, w, h, date, active) => {
  const { u, theme } = ctx;
  const pad = u * 0.7;
  const weekend = isWeekend(ctx, date);
  frame(sheet, ctx, x, y, w, h, { fill: !active ? theme.shade : null });
  const wide = w > u * 22;
  const numSize = u * (h < u * 14 ? 2.3 : 2.9);
  const headH = numSize * 1.22;
  if (weekend && active) sheet.rect(x + 0.2, y + 0.2, w - 0.4, headH - 0.2, { fill: theme.shade, r: theme.radius });
  rule(sheet, ctx, x, y + headH, x + w, y + headH);

  const { d, m } = parseKey(date);
  const numFace = ctx.titleFace(700);
  const base = Sheet.middle(y, y + headH, numFace, numSize);
  const color = !active ? theme.muted : dayColor(ctx, date);
  const numW = sheet.text(x + pad, base, String(d), { face: numFace, size: numSize, fill: color });
  const tx = x + pad + numW + u * 0.7;
  const room = x + w - tx - pad * 0.5;
  const name = fmtWeekday(date);
  const nameFace = ctx.face(700);
  const label = Sheet.shrink(name, nameFace, u * 1.1, room, u) <= u ? WEEKDAYS_SHORT[weekdayIndex(date)] : name;
  sheet.text(tx, y + headH * 0.46, Sheet.fit(label, nameFace, u * 1.05, room), { face: nameFace, size: u * 1.05, fill: active ? theme.text : theme.muted });
  const holiday = ctx.holiday(date);
  const sub = holiday ? (wide ? holiday.name : holiday.short) : MONTHS[m];
  sheet.text(tx, y + headH * 0.8, Sheet.fit(sub, ctx.face(holiday ? 700 : 400), u * 0.88, room), {
    face: ctx.face(holiday ? 700 : 400), size: u * 0.88, fill: holiday ? theme.holiday : theme.muted
  });

  const bx = x + pad * 0.7;
  const bw = w - pad * 1.4;
  let cy = y + headH + u * 0.5;
  const bottom = y + h - u * 0.4;
  if (!active) { writingArea(sheet, ctx, bx, cy, bw, bottom - cy); return; }

  const list = [
    ...ctx.entries(date, date).sort(byDayOrder).map((entry) => ({ entry })),
    ...ctx.notes(date, date).map((note) => ({ note }))
  ];
  const lh = u * 1.22;
  let shown = 0;
  for (const row of list) {
    const lines = row.note
      ? Sheet.wrap(row.note.time ? `${row.note.time} ${row.note.text}` : row.note.text, ctx.face(400), u * 0.95, bw - 1.4, 3).lines.length
      : chipLines(ctx, bw, row.entry, 2, { withEnd: wide });
    const noteLines = row.entry?.notes && row.entry.start === date && h > u * 18
      ? Math.min(2, Sheet.wrap(row.entry.notes, ctx.face(400), u * 0.86, bw - 3, 2).lines.length) : 0;
    const height = Math.max(1, lines + noteLines) * lh + u * 0.45;
    const reserve = list.length - shown > 1 ? u * 1.3 : 0;
    if (cy + height + reserve > bottom) break;
    if (row.note) noteTag(sheet, ctx, bx, cy, bw, height, row.note, { lines });
    else {
      chip(sheet, ctx, bx, cy, bw, height, row.entry, {
        lines, note: noteLines > 0, withEnd: wide,
        showTime: row.entry.start === date, contL: row.entry.start < date, contR: row.entry.end > date
      });
    }
    cy += height + u * 0.3;
    shown += 1;
  }
  if (shown < list.length) {
    list.slice(shown).forEach((row) => sheet.drop(row.entry?.key || row.note.id, row.entry?.title || row.note.text));
    moreLabel(sheet, ctx, bx + 0.5, cy + u * 0.8, list.length - shown);
    cy += u * 1.3;
  }
  writingArea(sheet, ctx, bx, cy - u * 0.2, bw, bottom - cy + u * 0.2);
};

/** Dönem notları: öncelikler, alışkanlık işaretleri ve serbest alan */
const notesCell = (sheet, ctx, x, y, w, h, days) => {
  const { u, theme } = ctx;
  const pad = u * 0.9;
  frame(sheet, ctx, x, y, w, h, { fill: ctx.rs.ink ? null : mix(theme.bg, theme.accent, theme.dark ? 0.1 : 0.04) });
  const ix = x + pad;
  const iw = w - pad * 2;
  const bottom = y + h - pad * 0.6;
  let cy = y + pad * 0.7;
  const title = days.length === 7 ? 'Haftanın öncelikleri' : 'Öncelikler';
  cy += heading(sheet, ctx, ix, cy, iw, title);
  const rowH = lineStep(ctx);
  for (let i = 0; i < 3 && cy + rowH <= bottom; i++) {
    checkbox(sheet, ctx, ix, cy + rowH - u * 1.45, u * 1.05);
    sheet.line(ix + u * 1.7, cy + rowH - 0.4, ix + iw, cy + rowH - 0.4, { stroke: theme.soft, sw: 0.2 });
    cy += rowH;
  }
  cy += u;

  const habits = ctx.habits;
  const rowSize = u * 1.65;
  const room = Math.floor((bottom - cy - u * 4) / rowSize);
  const count = Math.min(habits.length, Math.max(0, room - 1));
  if (count > 0 && days.length <= 14) {
    const labelW = iw * (days.length > 7 ? 0.34 : 0.42);
    const cw = (iw - labelW) / days.length;
    cy += heading(sheet, ctx, ix, cy, iw, 'Alışkanlıklar');
    days.forEach((date, i) => {
      sheet.text(ix + labelW + cw * (i + 0.5), cy + u * 0.8, (cw > u * 2.2 ? WEEKDAYS_SHORT : WEEKDAYS_MINI)[weekdayIndex(date)], {
        face: ctx.face(700), size: u * 0.72, fill: theme.muted, anchor: 'middle'
      });
    });
    cy += u * 1.3;
    habits.slice(0, count).forEach((habit) => {
      sheet.text(ix, cy + rowSize * 0.68, Sheet.fit(habit.name, ctx.face(400), u * 0.92, labelW - u * 0.5), {
        face: ctx.face(400), size: u * 0.92, fill: theme.text
      });
      days.forEach((date, i) => {
        sheet.circle(ix + labelW + cw * (i + 0.5), cy + rowSize / 2, Math.min(cw, rowSize) * 0.32, { stroke: theme.line, sw: 0.25 });
      });
      cy += rowSize;
    });
    cy += u;
  }
  habits.slice(Math.max(0, count)).forEach((habit) => sheet.drop(habit.id, habit.name));

  if (ctx.rs.s.showNotes && !ctx.rs.s.writeArea && bottom - cy > u * 3) {
    cy += heading(sheet, ctx, ix, cy, iw, 'Notlar');
    writingArea(sheet, ctx, ix, cy - u * 0.4, iw, bottom - cy + u * 0.4);
  }
};

export const days = (sheet, ctx, box, page) => {
  // Haftalık bölmede hafta tam çizilir; aralık dışındaki günler soluk kalır
  const list = eachDay(page.gridFrom || page.from, page.gridTo || page.to, 14);
  const { cols, rows } = dayGrid(list.length, box.w > box.h);
  const gap = ctx.u * 0.9;
  const cw = (box.w - gap * (cols - 1)) / cols;
  const ch = (box.h - gap * (rows - 1)) / rows;
  list.forEach((date, i) => {
    const x = box.x + (i % cols) * (cw + gap);
    const y = box.y + Math.floor(i / cols) * (ch + gap);
    dayCell(sheet, ctx, x, y, cw, ch, date, date >= page.from && date <= page.to);
  });
  const spare = cols * rows - list.length;
  if (spare > 0) {
    const col = list.length % cols;
    const x = box.x + col * (cw + gap);
    const y = box.y + (rows - 1) * (ch + gap);
    notesCell(sheet, ctx, x, y, cw * spare + gap * (spare - 1), ch, list);
  }
};
