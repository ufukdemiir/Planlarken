/**
 * Ayrıntılı liste (ek sayfalar): sayfaya sığmayan hiçbir şey kaybolmasın diye
 * dönemdeki tüm görev ve notlar tarih sırasıyla yazılır.
 */
import { Sheet } from '../sheet.js';
import { fmtWeekday, parseKey, MONTHS, fmtShort } from '../../lib/dates.js';
import { repeatText } from '../../lib/recur.js';
import { checkbox, marker, catOf, heading, digest, timeLabel } from '../parts.js';

export const agendaBlocks = (ctx, page) => {
  const { u, theme } = ctx;
  const { singles, series, notes } = digest(ctx, page.from, page.to);
  const groups = new Map();
  const add = (date, row) => groups.set(date, [...(groups.get(date) || []), row]);
  singles.forEach((e) => add(e.start < page.from ? page.from : e.start, {
    entry: e, title: e.title, time: timeLabel(e, true),
    extra: [e.end !== e.start ? `${fmtShort(e.start)} – ${fmtShort(e.end)}` : '', e.notes].filter(Boolean).join(' · ')
  }));
  notes.forEach((n) => add(n.date, { note: n, title: n.text, time: n.time }));

  const row = (data) => ({
    height: (w) => {
      const tw = w - u * 3.4;
      const face = ctx.face(data.entry?.milestone ? 700 : 400);
      const title = data.time ? `${data.time} ${data.title}` : data.title;
      const a = Sheet.wrap(title, face, u, tw, 3).lines.length;
      const b = data.extra ? Sheet.wrap(data.extra, ctx.face(400), u * 0.88, tw, 3).lines.length : 0;
      return a * u * 1.35 + b * u * 1.2 + u * 0.55;
    },
    draw: (sheet, x, y, w) => {
      const tw = w - u * 3.4;
      const face = ctx.face(data.entry?.milestone ? 700 : 400);
      const title = data.time ? `${data.time} ${data.title}` : data.title;
      checkbox(sheet, ctx, x, y + u * 0.2, u * 1.05, !!data.entry?.completed);
      marker(sheet, ctx, x + u * 2.2, y + u * 0.72, u * 0.7, data.note ? { color: data.note.color, index: 3 } : catOf(ctx, data.entry));
      let cy = y + u * 1.05;
      Sheet.wrap(title, face, u, tw, 3).lines.forEach((line) => {
        sheet.text(x + u * 3.3, cy, line, { face, size: u, fill: theme.text, strike: !!data.entry?.completed });
        cy += u * 1.35;
      });
      if (data.extra) {
        Sheet.wrap(data.extra, ctx.face(400), u * 0.88, tw, 3).lines.forEach((line) => {
          sheet.text(x + u * 3.3, cy - u * 0.12, line, { face: ctx.face(400), size: u * 0.88, fill: theme.muted });
          cy += u * 1.2;
        });
      }
    }
  });

  const title = (label, color = theme.accent) => ({
    keep: true,
    height: () => u * 2.3,
    draw: (sheet, x, y, w) => {
      sheet.text(x, y + u * 1.55, Sheet.fit(label, ctx.face(700), u * 1.08, w), { face: ctx.face(700), size: u * 1.08, fill: color });
      sheet.line(x, y + u * 2.05, x + w, y + u * 2.05, { stroke: theme.line, sw: 0.25 });
    }
  });

  const blocks = [];
  if (series.length) {
    blocks.push(title('Tekrarlayanlar'));
    series.forEach((e) => blocks.push(row({ entry: e, title: e.title, time: timeLabel(e, true), extra: [repeatText(e), e.notes].filter(Boolean).join(' · ') })));
  }
  [...groups.keys()].sort().forEach((date) => {
    const { d, m, y } = parseKey(date);
    const holiday = ctx.holiday(date);
    blocks.push(title(`${d} ${MONTHS[m]} ${y}, ${fmtWeekday(date)}${holiday ? ` · ${holiday.short}` : ''}`, holiday ? theme.holiday : theme.accent));
    groups.get(date).sort((a, b) => (a.time || '').localeCompare(b.time || '')).forEach((r) => blocks.push(row(r)));
  });
  return blocks;
};

/** Blokları sütunlara akıtır; sığmayanları geri döndürür */
export const agenda = (sheet, ctx, box, blocks) => {
  const { u } = ctx;
  const cols = Math.max(1, Math.min(3, Math.floor(box.w / (u * 28))));
  const gap = u * 3;
  const w = (box.w - gap * (cols - 1)) / cols;
  if (!blocks.length) {
    heading(sheet, ctx, box.x, box.y, box.w, 'Bu dönemde kayıtlı görev ya da not yok');
    return [];
  }
  let i = 0;
  for (let c = 0; c < cols && i < blocks.length; c++) {
    const x = box.x + c * (w + gap);
    let y = box.y;
    while (i < blocks.length) {
      const block = blocks[i];
      const h = block.height(w);
      // Başlık sütun sonunda tek başına kalmasın
      const need = block.keep && blocks[i + 1] ? h + blocks[i + 1].height(w) : h;
      if (y + need > box.y + box.h && y > box.y) break;
      block.draw(sheet, x, y, w);
      y += h;
      i += 1;
    }
  }
  return blocks.slice(i);
};
