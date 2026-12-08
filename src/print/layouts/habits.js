/**
 * Alışkanlık takibi: satırlar alışkanlık, sütunlar gün. Boş satırlar elle doldurulur.
 */
import { Sheet } from '../sheet.js';
import { eachDay, parseKey, weekdayIndex, MONTHS, WEEKDAYS_SHORT, WEEKDAYS_MINI } from '../../lib/dates.js';
import { frame, rule, isWeekend, dayColor, heading, writingArea } from '../parts.js';

export const habits = (sheet, ctx, box, page) => {
  const { u, theme } = ctx;
  const all = eachDay(page.gridFrom || page.from, page.gridTo || page.to, 62);
  const portrait = box.h > box.w;
  // Dar kâğıtta bir bloğa en fazla 16 gün sığar
  const perBlock = box.w < u * 52 ? 16 : 31;
  const blocks = [];
  for (let i = 0; i < all.length; i += perBlock) blocks.push(all.slice(i, i + perBlock));
  const columns = Math.max(...blocks.map((b) => b.length));

  const notesH = !ctx.rs.s.showNotes || ctx.rs.s.writeArea || blocks.length > 2 ? 0 : Math.min(box.h * (portrait ? 0.2 : 0.16), u * 14);
  const gap = u * 1.6;
  const blockH = (box.h - notesH - gap * (blocks.length - 1) - (notesH ? gap : 0)) / blocks.length;
  const labelW = Math.min(box.w * 0.26, u * 15);
  const cw = (box.w - labelW) / columns;
  const headH = u * 3.4;
  const list = ctx.habits;
  const ideal = Math.max(u * 2.5, Math.min(u * 3.4, cw * 1.15));
  const rowCount = Math.max(1, Math.floor((blockH - headH) / ideal), Math.min(list.length, Math.floor((blockH - headH) / (u * 1.8))));
  const rowH = (blockH - headH) / rowCount;
  list.slice(rowCount).forEach((habit) => sheet.drop(habit.id, habit.name));

  blocks.forEach((dates, b) => {
    const y = box.y + b * (blockH + gap);
    const width = labelW + cw * dates.length;
    const a = parseKey(dates[0]);
    const z = parseKey(dates[dates.length - 1]);
    // Tek blokta ay adı sayfa başlığında zaten yazar
    const monthText = blocks.length === 1 ? 'Alışkanlık' : a.m === z.m ? MONTHS[a.m] : `${MONTHS[a.m]} – ${MONTHS[z.m]}`;
    sheet.text(box.x + u * 0.3, y + headH - u * 0.9, Sheet.fit(monthText, ctx.titleFace(700), u * 1.35, labelW - u), {
      face: ctx.titleFace(700), size: u * 1.35, fill: theme.text
    });
    dates.forEach((date, i) => {
      const x = box.x + labelW + i * cw;
      const active = date >= page.from && date <= page.to;
      if (!active || isWeekend(ctx, date)) sheet.rect(x, y, cw, blockH, { fill: theme.shade });
      sheet.text(x + cw / 2, y + u * 1.2, (cw > u * 2.2 ? WEEKDAYS_SHORT : WEEKDAYS_MINI)[weekdayIndex(date)], {
        face: ctx.face(400), size: Math.min(u * 0.82, cw * 0.42), fill: theme.muted, anchor: 'middle'
      });
      sheet.text(x + cw / 2, y + headH - u * 0.8, String(parseKey(date).d), {
        face: ctx.face(700), size: Math.min(u * 1.1, cw * 0.5), fill: active ? dayColor(ctx, date) : theme.muted, anchor: 'middle'
      });
      rule(sheet, ctx, x, y + headH, x, y + blockH);
    });
    for (let r = 0; r < rowCount; r++) {
      const ry = y + headH + r * rowH;
      rule(sheet, ctx, box.x, ry, box.x + width, ry);
      const habit = list[r];
      if (habit) {
        sheet.text(box.x + u * 0.5, Sheet.middle(ry, ry + rowH, ctx.face(700), u), Sheet.fit(habit.name, ctx.face(700), u, labelW - u), {
          face: ctx.face(700), size: u, fill: theme.text
        });
      }
      dates.forEach((date, i) => {
        if (date < page.from || date > page.to) return;
        sheet.circle(box.x + labelW + cw * (i + 0.5), ry + rowH / 2, Math.min(cw, rowH) * 0.27, { stroke: theme.line, sw: 0.22 });
      });
    }
    rule(sheet, ctx, box.x + labelW, y + headH, box.x + labelW, y + blockH, true);
    frame(sheet, ctx, box.x, y + headH, width, blockH - headH, { r: 0, strong: true });
  });

  if (notesH > u * 4) {
    let y = box.y + box.h - notesH;
    y += heading(sheet, ctx, box.x, y, box.w, 'Notlar');
    const entries = ctx.notes(page.from, page.to);
    entries.forEach((n) => sheet.drop(n.id, n.text));
    writingArea(sheet, ctx, box.x, y - u * 0.4, box.w, box.y + box.h - y + u * 0.4);
  }
  // Bu görünüm görevleri göstermez; baskı kontrolü bunu bildirir
  ctx.entries(page.from, page.to).forEach((e) => sheet.drop(e.key, e.title));
};
