import {
  MONTHS, WEEKDAYS_SHORT, monthsBetween, daysInMonth, toKey, parseKey, addDays,
  weekdayIndex, startOfWeek, overlaps
} from '../../lib/dates';
import { Chip, NoteTag } from './common';
import { packLanes, byTime } from '../../lib/layout';

const Week = ({ weekStart, monthFirst, monthLast, rangeStart, rangeEnd, items, notes, catMap, showWeekend, roomy }) => {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const active = (d) => d >= monthFirst && d <= monthLast && d >= rangeStart && d <= rangeEnd;
  const aStart = days.find(active);
  const aEnd = [...days].reverse().find(active);
  if (!aStart) return null;

  // Bu haftaya düşen çubuk parçaları
  const segs = items
    .filter((it) => overlaps(it, aStart, aEnd))
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || b.endDate.localeCompare(a.endDate))
    .map((it) => {
      const s = it.startDate > aStart ? it.startDate : aStart;
      const e = it.endDate < aEnd ? it.endDate : aEnd;
      return {
        it,
        c0: weekdayIndex(s),
        c1: weekdayIndex(e),
        contL: it.startDate < aStart,
        contR: it.endDate > aEnd
      };
    });
  const { lanes, count } = packLanes(segs.map((g) => ({ start: g.c0, end: g.c1 + 1 })));

  return (
    <div className="wk" data-pb>
      <div className="wk-bg">
        {days.map((d, i) => (
          <div key={d} className={`wk-cell${!active(d) ? ' off' : ''}${showWeekend && i >= 5 && active(d) ? ' wkend' : ''}`} />
        ))}
      </div>
      <div className="wk-nums">
        {days.map((d) => (
          <div key={d} className="wk-num">{active(d) ? parseKey(d).d : ''}</div>
        ))}
      </div>
      {segs.length > 0 && (
        <div className="wk-bars" style={{ gridTemplateRows: `repeat(${count}, auto)` }}>
          {segs.map((g, i) => (
            <div key={g.it.id} style={{ gridColumn: `${g.c0 + 1} / ${g.c1 + 2}`, gridRow: lanes[i] + 1, padding: '0 2px', minWidth: 0 }}>
              <Chip
                item={g.it}
                cat={catMap[g.it.categoryId]}
                contL={g.contL}
                contR={g.contR}
                showTime={!g.contL}
                wrap={roomy && g.c0 === g.c1}
              />
            </div>
          ))}
        </div>
      )}
      <div className="wk-notes">
        {days.map((d) => (
          <div key={d} className="wk-notecell">
            {active(d) && notes.filter((n) => n.date === d).sort(byTime).map((n) => <NoteTag key={n.id} note={n} />)}
          </div>
        ))}
      </div>
    </div>
  );
};

const Month = ({ y, m, rangeStart, rangeEnd, items, notes, catMap, showWeekend, roomy }) => {
  const first = toKey(y, m, 1);
  const last = toKey(y, m, daysInMonth(y, m));
  const weeks = [];
  let ws = startOfWeek(first);
  while (ws <= last) {
    weeks.push(ws);
    ws = addDays(ws, 7);
  }
  return (
    <section className="mo" data-pb>
      <h3 className="mo-title">
        {MONTHS[m]} <span className="mo-year">{y}</span>
      </h3>
      <div className="mo-head">
        {WEEKDAYS_SHORT.map((w, i) => (
          <div key={w} className={i >= 5 ? 'we' : ''}>{w}</div>
        ))}
      </div>
      <div className="mo-weeks">
        {weeks.map((w) => (
          <Week
            key={w}
            weekStart={w}
            monthFirst={first}
            monthLast={last}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            items={items}
            notes={notes}
            catMap={catMap}
            showWeekend={showWeekend}
            roomy={roomy}
          />
        ))}
      </div>
    </section>
  );
};

const weeksIn = (y, m) => Math.ceil((weekdayIndex(toKey(y, m, 1)) + daysInMonth(y, m)) / 7);

export const MonthView = ({ meta, items, notes, catMap, size, showWeekend }) => {
  const months = monthsBetween(meta.startDate, meta.endDate);
  const n = months.length;
  const cols = size.landscape ? (n <= 3 ? n : n === 4 ? 2 : 3) : (n <= 2 ? 1 : 2);

  // Hücre genişliği: dar hücrelerde yazılar sarılmaz (harf harf kırılmasın)
  const gap = 24;
  const cellW = ((size.wPx - 80 - (cols - 1) * gap) / cols) / 7;
  const roomy = cellW >= 62;

  // Hafta satırı yüksekliği: aylar sayfaya sığacak şekilde (en az 52 px)
  const rowsOfMonths = Math.ceil(n / cols);
  const maxWeeks = Math.max(...months.map(({ y, m }) => weeksIn(y, m)));
  const wkMin = Math.max(52, Math.min(150, Math.floor((size.hPx - 262 - rowsOfMonths * 64) / (rowsOfMonths * maxWeeks))));

  return (
    <div
      className={`months${n >= 3 ? ' dense' : ''}${roomy ? '' : ' narrow'}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, '--wk-min': `${wkMin}px` }}
    >
      {months.map(({ y, m }) => (
        <Month
          key={`${y}-${m}`}
          y={y}
          m={m}
          rangeStart={meta.startDate}
          rangeEnd={meta.endDate}
          items={items}
          notes={notes}
          catMap={catMap}
          showWeekend={showWeekend}
          roomy={roomy}
        />
      ))}
    </div>
  );
};
