import { eachDay, fmtWeekday, parseKey, MONTHS_SHORT, weekdayIndex, overlaps } from '../../lib/dates';
import { Chip, NoteTag } from './common';
import { byTime } from '../../lib/layout';

export const DaysView = ({ meta, items, notes, catMap, size, showWeekend }) => {
  const days = eachDay(meta.startDate, meta.endDate, 62);
  const n = days.length;
  const rows = size.landscape ? false : n <= 8;
  const cols = rows ? 1 : size.landscape ? (n <= 4 ? n : n <= 8 ? 4 : 7) : 2;
  // Gün kutuları sayfayı dolduracak şekilde yükseklik hesabı (başlık/alt bilgi payı düşülür)
  const rowCount = rows ? n : Math.ceil(n / cols);
  const minH = Math.max(rows ? 78 : 96, Math.min(460, Math.floor((size.hPx - 330) / rowCount) - 10));

  return (
    <div className={`days${rows ? ' rows' : ''}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {days.map((d) => {
        const { d: dd, m } = parseKey(d);
        const dayItems = items.filter((it) => overlaps(it, d, d)).sort(byTime);
        const dayNotes = notes.filter((nt) => nt.date === d).sort(byTime);
        const wkend = showWeekend && weekdayIndex(d) >= 5;
        return (
          <div key={d} className={`day${wkend ? ' wkend' : ''}`} style={{ minHeight: minH }} data-pb>
            <div className="day-head">
              <span className="day-num">{dd}</span>
              <span className="day-lbl">
                <b>{fmtWeekday(d)}</b>
                <i>{MONTHS_SHORT[m]}</i>
              </span>
            </div>
            <div className="day-body">
              {dayItems.map((it) => (
                <Chip
                  key={it.id}
                  item={it}
                  cat={catMap[it.categoryId]}
                  contL={it.startDate < d}
                  contR={it.endDate > d}
                  showTime={it.startDate === d}
                  wrap
                  extra={it.notes && it.startDate === d ? <em className="chip-note">{it.notes}</em> : null}
                />
              ))}
              {dayNotes.map((nt) => <NoteTag key={nt.id} note={nt} />)}
            </div>
          </div>
        );
      })}
    </div>
  );
};
