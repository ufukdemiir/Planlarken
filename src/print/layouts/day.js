/**
 * Gün sayfası: solda saat çizelgesi, sağda öncelikler, yapılacaklar,
 * alışkanlıklar ve notlar. Saat aralığı 1 saat bile olsa sayfayı tam doldurur.
 */
import { Sheet } from '../sheet.js';
import { timeToMin, minToTime } from '../../lib/dates.js';
import {
  chip, noteTag, checkbox, heading, moreLabel, writingArea, rule, byDayOrder, columnLayout, lineStep
} from '../parts.js';

/** Satırlar en az bu yükseklikte olsun ki içine yazılabilsin (mm) */
const MIN_SLOT = 6.4;

export const slotMinutes = (total, height) => {
  const finest = total <= 90 ? 5 : total <= 180 ? 10 : total <= 420 ? 15 : 30;
  const max = Math.max(1, Math.floor(height / MIN_SLOT));
  return [5, 10, 15, 30, 60, 120].find((s) => s >= finest && Math.ceil(total / s) <= max) || 180;
};

export const clockWindow = (meta) => {
  const start = timeToMin(meta.startTime) ?? 480;
  let end = timeToMin(meta.endTime) ?? 1200;
  if (end <= start) end = Math.min(1440, start + 60);
  return { start, end };
};

const schedule = (sheet, ctx, box, day, timed, notes) => {
  const { u } = ctx;
  const { start, end } = clockWindow(ctx.meta);
  const total = end - start;
  const head = heading(sheet, ctx, box.x, box.y, box.w, `Saat çizelgesi ${minToTime(start)}–${minToTime(end)}`);
  const top = box.y + head + u * 0.6;
  const h = box.y + box.h - top - u * 0.4;
  const slot = slotMinutes(total, h);
  const count = Math.ceil(total / slot);
  const rowH = h / count;
  const labelW = u * 4.2;
  const left = box.x + labelW;
  const perMin = rowH / slot;

  const labelEvery = Math.max(1, Math.ceil((u * 1.1) / rowH));
  for (let i = 0; i <= count; i++) {
    const t = Math.min(end, start + i * slot);
    const y = top + (t - start) * perMin;
    const major = t % 60 === 0 || slot >= 60;
    if (major) rule(sheet, ctx, left, y, box.x + box.w, y, true);
    else sheet.line(left, y, box.x + box.w, y, { stroke: ctx.theme.soft, sw: 0.18, dash: [0.8, 0.8] });
    if (i % labelEvery === 0 || major) {
      sheet.text(left - u * 0.6, y + u * 0.32, minToTime(t), {
        face: ctx.face(major ? 700 : 400), size: u * (major ? 0.98 : 0.86), fill: major ? ctx.theme.text : ctx.theme.muted, anchor: 'end'
      });
    }
  }
  sheet.line(left, top, left, top + h, { stroke: ctx.theme.line, sw: 0.25 });

  const minDur = Math.ceil((u * 1.75) / perMin);
  const events = [];
  const outside = [];
  timed.forEach((it) => {
    const s = timeToMin(it.startTime);
    let e = timeToMin(it.endTime);
    if (e === null || e <= s) e = s + Math.max(30, slot);
    if (e <= start || s >= end) { outside.push(it); return; }
    events.push({ it, s: Math.max(s, start), e: Math.min(e, end) });
  });
  const looseNotes = [];
  notes.forEach((n) => {
    const s = timeToMin(n.time);
    if (s === null || s < start || s >= end) looseNotes.push(n);
    else events.push({ n, s, e: Math.min(end, s + minDur) });
  });
  // Pencerenin sonuna yakın kısa etkinlikler yukarı kaydırılır
  const boxes = events.map((ev) => {
    const a = Math.min(ev.s, end - minDur);
    return { a: Math.max(start, a), b: Math.max(ev.e, a + minDur) };
  });
  const place = columnLayout(boxes, 4);
  const trackX = left + 0.8;
  const trackW = box.x + box.w - trackX;
  events.forEach((ev, i) => {
    const { lane, shown, span } = place[i];
    if (lane >= shown) { sheet.drop(ev.it?.key || ev.n.id, ev.it?.title || ev.n.text); return; }
    const laneW = trackW / shown;
    const y = top + (boxes[i].a - start) * perMin + 0.25;
    const height = Math.max(u * 1.6, (boxes[i].b - boxes[i].a) * perMin - 0.5);
    const x = trackX + lane * laneW;
    const w = laneW * span - 0.8;
    const lines = Math.max(1, Math.floor((height - u * 0.4) / (u * 1.22)));
    if (ev.n) noteTag(sheet, ctx, x, y, w, height, ev.n, { size: u, lines });
    else {
      chip(sheet, ctx, x, y, w, height, ev.it, {
        size: u * 1.05, lines: Math.min(3, lines), withEnd: true, note: true
      });
    }
  });
  return { outside, looseNotes };
};

const rows = (sheet, ctx, x, y, w, height, entries, rowH) => {
  const { u, theme } = ctx;
  const count = Math.max(0, Math.floor(height / rowH));
  const overflow = entries.length > count;
  const visible = overflow ? Math.max(0, count - 1) : entries.length;
  for (let i = 0; i < count; i++) {
    const top = y + i * rowH;
    const base = top + rowH - u * 0.55;
    const entry = i < visible ? entries[i] : null;
    if (entry || !overflow || i < visible) {
      checkbox(sheet, ctx, x, base - u * 0.95, u * 1.05, !!entry?.completed);
      sheet.line(x + u * 1.7, top + rowH, x + w, top + rowH, { stroke: theme.soft, sw: 0.2 });
    }
    if (entry) {
      const face = ctx.face(entry.milestone ? 700 : 400);
      const label = entry.startTime ? `${entry.startTime} ${entry.title}` : entry.title;
      sheet.text(x + u * 1.8, base, Sheet.fit(label, face, u, w - u * 1.9), {
        face, size: u, fill: entry.completed ? theme.muted : theme.text, strike: entry.completed
      });
    }
  }
  if (overflow) {
    entries.slice(visible).forEach((e) => sheet.drop(e.key, e.title));
    moreLabel(sheet, ctx, x + u * 1.8, y + count * rowH - u * 0.5, entries.length - visible);
  }
};

export const day = (sheet, ctx, box, page) => {
  const { u, theme } = ctx;
  const date = page.from;
  const modules = ctx.rs.s.modules;
  const entries = ctx.entries(date, date).sort(byDayOrder);
  const notes = ctx.notes(date, date);
  const timed = entries.filter((e) => e.startTime && e.start === date && e.end === date);
  const untimed = entries.filter((e) => !timed.includes(e));

  const hasSide = modules.priorities || modules.todos || modules.notes || (modules.habits && ctx.habits.length);
  const gap = u * 2.2;
  const leftW = hasSide ? (box.w - gap) * (box.w > box.h ? 0.57 : 0.55) : box.w;
  const { outside, looseNotes } = schedule(sheet, ctx, { x: box.x, y: box.y, w: leftW, h: box.h }, date, timed, notes);

  const todo = [...untimed, ...outside];
  if (!hasSide) { [...todo, ...looseNotes].forEach((e) => sheet.drop(e.key || e.id, e.title || e.text)); return; }

  const x = box.x + leftW + gap;
  const w = box.w - leftW - gap;
  const bottom = box.y + box.h;
  const rowH = Math.max(6.6, u * 2.5);
  let y = box.y;

  // Kilometre taşları öncelik listesine kendiliğinden yazılır
  const priorities = modules.priorities ? entries.filter((e) => e.milestone).slice(0, 3) : [];
  if (modules.priorities) {
    y += heading(sheet, ctx, x, y, w, 'Öncelikler');
    const h = rowH * 1.15;
    for (let i = 0; i < 3; i++) {
      const cy = y + h * i + h * 0.55;
      sheet.circle(x + u * 0.95, cy, u * 0.95, { stroke: theme.accent, sw: 0.35 });
      sheet.text(x + u * 0.95, Sheet.middle(cy - u, cy + u, ctx.face(700), u * 0.95), String(i + 1), {
        face: ctx.face(700), size: u * 0.95, fill: theme.accent, anchor: 'middle'
      });
      sheet.line(x + u * 2.5, y + h * (i + 1) - 0.4, x + w, y + h * (i + 1) - 0.4, { stroke: theme.soft, sw: 0.2 });
      const item = priorities[i];
      if (item) {
        const face = ctx.face(700);
        sheet.text(x + u * 2.6, y + h * (i + 1) - u * 0.7, Sheet.fit(item.title, face, u * 1.05, w - u * 2.7), {
          face, size: u * 1.05, fill: theme.text, strike: item.completed
        });
      }
    }
    y += h * 3 + u * 1.2;
  }

  const habits = modules.habits ? ctx.habits : [];
  const habitCols = w > u * 26 ? 2 : 1;
  const habitRows = Math.ceil(Math.min(habits.length, 12) / habitCols);
  const habitH = habitRows ? u * 1.5 + habitRows * u * 1.9 + u : 0;
  const todoList = todo.filter((e) => !priorities.some((p) => p.key === e.key));

  if (modules.todos) {
    const room = bottom - y - habitH;
    const share = modules.notes ? 0.55 : 1;
    const head = u * 1.5;
    const wanted = Math.max((room - head) * share, Math.min(room - head, (todoList.length + 1) * rowH));
    const height = Math.floor(Math.max(0, wanted) / rowH) * rowH;
    y += heading(sheet, ctx, x, y, w, 'Yapılacaklar');
    rows(sheet, ctx, x, y, w, height, todoList, rowH);
    y += height + u * 1.3;
  } else {
    todoList.forEach((e) => sheet.drop(e.key, e.title));
  }

  if (habitRows) {
    y += heading(sheet, ctx, x, y, w, 'Alışkanlıklar');
    const colW = w / habitCols;
    habits.slice(0, 12).forEach((habit, i) => {
      const hx = x + (i % habitCols) * colW;
      const hy = y + Math.floor(i / habitCols) * u * 1.9;
      checkbox(sheet, ctx, hx, hy + u * 0.15, u * 1.05);
      sheet.text(hx + u * 1.7, hy + u * 1.05, Sheet.fit(habit.name, ctx.face(400), u, colW - u * 2.2), {
        face: ctx.face(400), size: u, fill: theme.text
      });
    });
    habits.slice(12).forEach((habit) => sheet.drop(habit.id, habit.name));
    y += habitRows * u * 1.9 + u;
  }

  if (modules.notes && ctx.rs.s.showNotes && !ctx.rs.s.writeArea && bottom - y > u * 4) {
    y += heading(sheet, ctx, x, y, w, 'Notlar');
    const noteH = u * 1.9;
    looseNotes.forEach((n) => {
      if (y + noteH > bottom) { sheet.drop(n.id, n.text); return; }
      noteTag(sheet, ctx, x, y, w, noteH - 0.6, n, { size: u });
      y += noteH;
    });
    writingArea(sheet, ctx, x, y, w, bottom - y, { step: lineStep(ctx) });
  } else {
    looseNotes.forEach((n) => sheet.drop(n.id, n.text));
  }
};
