/** Tek tıkla seçilen hazır zaman aralıkları */
import { addDays, addMonths, monthStart, monthEnd, startOfWeek, parseKey, toKey } from './dates.js';

export const presetsFor = (today) => {
  const { y } = parseKey(today);
  const week = startOfWeek(today);
  const month = monthStart(today);
  const range = (id, label, startDate, endDate) => ({ id, label, startDate, endDate });
  return [
    range('today', 'Bugün', today, today),
    range('week', 'Bu hafta', week, addDays(week, 6)),
    range('nextWeek', 'Gelecek hafta', addDays(week, 7), addDays(week, 13)),
    range('month', 'Bu ay', month, monthEnd(month)),
    range('nextMonth', 'Gelecek ay', addMonths(month, 1), monthEnd(addMonths(month, 1))),
    range('quarter', '3 ay', month, monthEnd(addMonths(month, 2))),
    range('half', '6 ay', month, monthEnd(addMonths(month, 5))),
    range('year', `${y}`, toKey(y, 0, 1), toKey(y, 11, 31)),
    range('nextYear', `${y + 1}`, toKey(y + 1, 0, 1), toKey(y + 1, 11, 31)),
    range('five', '5 yıl', toKey(y, 0, 1), toKey(y + 4, 11, 31)),
    range('fifty', '50 yıl', toKey(y, 0, 1), toKey(y + 49, 11, 31))
  ];
};
