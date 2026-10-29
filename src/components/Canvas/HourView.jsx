import { fmtWeekday, fmtLong, timeToMin, minToTime, overlaps } from '../../lib/dates';
import { hexA } from '../../lib/style';
import { Chip, Diamond, NoteTag } from './common';
import { packLanes, byTime } from '../../lib/layout';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const HourView = ({ meta, items, notes, catMap, size }) => {
  const day = meta.startDate;
  const winStart = timeToMin(meta.startTime) ?? 480;
  let winEnd = timeToMin(meta.endTime) ?? 1200;
  if (winEnd <= winStart) winEnd = Math.min(1440, winStart + 60);
  const total = winEnd - winStart;

  // Izgara, sayfaya sığacak şekilde ölçeklenir (dakika başına piksel)
  const ppm = clamp((size.hPx - 330) / total, 0.55, 5);
  const step = total <= 120 ? 15 : total <= 360 ? 30 : 60; // çizgi aralığı (dk)
  const gridH = Math.round(total * ppm);

  const ticks = [];
  for (let t = Math.ceil(winStart / step) * step; t <= winEnd; t += step) ticks.push(t);

  const todays = items.filter((it) => overlaps(it, day, day));
  const timed = [];
  const allDay = [];
  todays.forEach((it) => {
    const s = timeToMin(it.startTime);
    if (it.startDate === day && it.endDate === day && s !== null) timed.push(it);
    else allDay.push(it);
  });

  const events = [];
  timed.forEach((it) => {
    const s = timeToMin(it.startTime);
    let e = timeToMin(it.endTime);
    if (e === null || e <= s) e = s + 30;
    if (e <= winStart || s >= winEnd) { allDay.push(it); return; }
    events.push({ kind: 'item', it, start: Math.max(s, winStart), end: Math.min(e, winEnd) });
  });

  const dayNotes = notes.filter((n) => n.date === day).sort(byTime);
  const looseNotes = [];
  dayNotes.forEach((n) => {
    const s = timeToMin(n.time);
    if (s === null || s < winStart || s >= winEnd) { looseNotes.push(n); return; }
    events.push({ kind: 'note', n, start: s, end: Math.min(winEnd, s + Math.ceil(30 / ppm)) });
  });

  // Görsel olarak çakışmayı önlemek için en az 24px yükseklik hesaba katılır
  const minMin = Math.ceil(24 / ppm);
  const { lanes, count } = packLanes(events.map((e) => ({ start: e.start, end: Math.max(e.end, e.start + minMin) })));

  return (
    <div className={`hv${size.landscape ? ' land' : ''}`}>
      <div className="hv-main">
        <div className="hv-day" data-pb>
          <b>{fmtWeekday(day)}</b>
          <span>{fmtLong(day)}</span>
          <em>{minToTime(winStart)} – {minToTime(winEnd)}</em>
        </div>
        <div className="hv-grid" style={{ height: gridH }} data-pb>
          {ticks.map((t) => (
            <div key={t} className={`hv-tick${t % 60 === 0 ? ' hr' : ''}`} style={{ top: (t - winStart) * ppm }}>
              <span>{minToTime(t)}</span>
            </div>
          ))}
          <div className="hv-track">
            {events.map((ev, i) => {
              const top = (ev.start - winStart) * ppm;
              const h = Math.max(24, (ev.end - ev.start) * ppm - 2);
              const w = 100 / count;
              const pos = { top, height: h, left: `${lanes[i] * w}%`, width: `calc(${w}% - 4px)` };
              if (ev.kind === 'note') {
                return <div key={ev.n.id} className="hv-ev" style={pos}><NoteTag note={ev.n} style={{ height: '100%' }} /></div>;
              }
              const cat = catMap[ev.it.categoryId];
              const c = cat?.color || '#9CA3AF';
              return (
                <div
                  key={ev.it.id}
                  className={`hv-ev hv-item${ev.it.completed ? ' done' : ''}`}
                  style={{ ...pos, background: hexA(c, 0.2), borderLeft: `4px solid ${c}` }}
                >
                  <div className="hv-ev-t">
                    {ev.it.milestone && <Diamond color={c} />} {ev.it.title}
                  </div>
                  <div className="hv-ev-m">
                    {ev.it.startTime}{ev.it.endTime ? ` – ${ev.it.endTime}` : ''}
                    {ev.it.notes && h > 44 ? ` · ${ev.it.notes}` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <aside className="hv-side">
        <div className="hv-box" data-pb>
          <h4>Gün boyu</h4>
          {allDay.length === 0 && <div className="hv-empty" />}
          {allDay.map((it) => (
            <Chip key={it.id} item={it} cat={catMap[it.categoryId]} showTime={false} wrap extra={it.notes ? <em className="chip-note">{it.notes}</em> : null} />
          ))}
        </div>
        <div className="hv-box hv-notes" data-pb>
          <h4>Notlar</h4>
          {looseNotes.map((n) => <NoteTag key={n.id} note={n} />)}
          <div className="hv-lines">
            {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
          </div>
        </div>
      </aside>
    </div>
  );
};
