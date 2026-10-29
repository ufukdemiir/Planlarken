import {
  spanDays, diffDays, parseKey, toKey, daysInMonth, MONTHS, MONTHS_SHORT, overlaps, monthsBetween
} from '../../lib/dates';
import { hexA } from '../../lib/style';
import { Diamond } from './common';
import { packLanes } from '../../lib/layout';

const LABEL_W = 124;

/** Aralığa göre tik birimi: ay → çeyrek → yıl → 5 yıl → on yıl */
const pickUnit = (total) => {
  if (total <= 430) return 'month';
  if (total <= 1830) return 'quarter';
  if (total <= 7400) return 'year';
  if (total <= 22000) return 'year5';
  return 'decade';
};

const buildTicks = (start, end, unit) => {
  const s = parseKey(start);
  const e = parseKey(end);
  const out = [];
  // labels: tercih sırasına göre aday etiketler (sığan ilk etiket kullanılır)
  const push = (from, to, labels) => {
    const a = from < start ? start : from;
    const b = to > end ? end : to;
    if (a <= b) out.push({ from: a, to: b, labels });
  };

  if (unit === 'month') {
    monthsBetween(start, end).forEach(({ y, m }) => {
      push(toKey(y, m, 1), toKey(y, m, daysInMonth(y, m)), [MONTHS[m], MONTHS_SHORT[m], MONTHS_SHORT[m][0]]);
    });
  } else if (unit === 'quarter') {
    for (let y = s.y; y <= e.y; y++) {
      for (let q = 0; q < 4; q++) {
        const m0 = q * 3;
        push(toKey(y, m0, 1), toKey(y, m0 + 2, daysInMonth(y, m0 + 2)), [`${MONTHS_SHORT[m0]}–${MONTHS_SHORT[m0 + 2]}`, `Ç${q + 1}`]);
      }
    }
  } else if (unit === 'year') {
    for (let y = s.y; y <= e.y; y++) push(toKey(y, 0, 1), toKey(y, 11, 31), [String(y), `'${String(y).slice(2)}`]);
  } else {
    // 5 yıllık / on yıllık dilimler aralığın başlangıç yılına hizalanır
    const size = unit === 'year5' ? 5 : 10;
    for (let y = s.y; y <= e.y; y += size) {
      const last = Math.min(y + size - 1, e.y);
      push(toKey(y, 0, 1), toKey(y + size - 1, 11, 31), last === y ? [String(y)] : [`${y}–${last}`, String(y)]);
    }
  }
  return out;
};

const textW = (str, base) => String(str).length * base * 0.56;

export const TimelineView = ({ meta, items, notes, categories, size, base }) => {
  const { startDate: start, endDate: end } = meta;
  const total = spanDays(start, end);
  const trackW = size.wPx - 80 - LABEL_W;
  const unit = pickUnit(total);
  const ticks = buildTicks(start, end, unit);
  const left = (d) => (diffDays(start, d) / total) * 100;
  const seg = (a, b) => ({ left: `${left(a)}%`, width: `${((diffDays(a, b) + 1) / total) * 100}%` });
  const fit = (t) => {
    const wpx = ((diffDays(t.from, t.to) + 1) / total) * trackW;
    return t.labels.find((l) => textW(l, base) + 8 <= wpx) || '';
  };
  const laneH = Math.round(base * 1.95);

  // Üst başlık: ay/çeyrek birimlerinde yıl bantları
  const years = [];
  if (unit === 'month' || unit === 'quarter') {
    const ys = parseKey(start).y;
    const ye = parseKey(end).y;
    for (let y = ys; y <= ye; y++) {
      const a = toKey(y, 0, 1) < start ? start : toKey(y, 0, 1);
      const b = toKey(y, 11, 31) > end ? end : toKey(y, 11, 31);
      years.push({ y, a, b });
    }
  }

  const visible = items.filter((it) => overlaps(it, start, end));
  const used = new Set(visible.map((i) => i.categoryId));
  const catRows = categories.filter((c) => used.has(c.id));
  const rowsCats = catRows.length > 0 ? catRows : categories;

  // Bir satırdaki şekilleri (çubuk / işaret) hesapla
  const buildShapes = (list) => {
    const shapes = list.map((o) => {
      const gap = 6;
      if (o.kind === 'note') {
        const L = left(o.date) + (0.5 / total) * 100;
        const C = (L / 100) * trackW;
        const lab = textW(o.label, base) + gap;
        const flip = C + 6 + lab > trackW;
        return { ...o, center: L, flip, ext: flip ? [C - 6 - lab, C + 6] : [C - 6, C + 6 + lab] };
      }
      const s = o.item.startDate < start ? start : o.item.startDate;
      const e = o.item.endDate > end ? end : o.item.endDate;
      const l = left(s);
      const w = ((diffDays(s, e) + 1) / total) * 100;
      const L = (l / 100) * trackW;
      const W = (w / 100) * trackW;
      const lab = textW(o.item.title, base) + gap;
      const point = W < 12 || (o.item.milestone && s === e);
      if (point) {
        const C = L + W / 2;
        const flip = C + 7 + lab > trackW;
        return { ...o, point: true, center: l + w / 2, flip, ext: flip ? [C - 7 - lab, C + 7] : [C - 7, C + 7 + lab] };
      }
      const inside = lab + 12 <= W;
      if (inside) return { ...o, l, w, inside: true, ext: [L, L + W] };
      const flip = L + W + lab > trackW && L - lab > 0;
      return { ...o, l, w, inside: false, flip, ext: flip ? [L - lab, L + W] : [L, L + W + lab] };
    });
    const { lanes, count } = packLanes(shapes.map((s) => ({ start: s.ext[0], end: s.ext[1] + 4 })));
    return { shapes, lanes, count };
  };

  const rows = rowsCats.map((cat) => {
    const list = visible
      .filter((it) => it.categoryId === cat.id)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .map((item) => ({ kind: 'item', item, cat }));
    return { key: cat.id, cat, ...buildShapes(list) };
  });

  const noteList = notes
    .filter((n) => n.date >= start && n.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((n) => ({ kind: 'note', date: n.date, color: n.color, label: n.text, id: n.id }));
  if (noteList.length > 0) rows.push({ key: '__notes', cat: null, ...buildShapes(noteList) });

  return (
    <div className="tl">
      <div className="tl-head" style={{ paddingLeft: LABEL_W }}>
        {years.length > 0 && (
          <div className="tl-hrow">
            {years.map((y) => (
              <div key={y.y} className="tl-hc year" style={seg(y.a, y.b)}>{y.y}</div>
            ))}
          </div>
        )}
        <div className="tl-hrow">
          {ticks.map((t) => (
            <div key={t.from} className="tl-hc" style={seg(t.from, t.to)}>{fit(t)}</div>
          ))}
        </div>
      </div>

      <div className="tl-rows">
        <div className="tl-grid" style={{ left: LABEL_W }}>
          {ticks.map((t) => (
            <i key={t.from} style={{ left: `${left(t.from)}%` }} />
          ))}
        </div>

        {rows.map((r) => {
          const h = Math.max(laneH + 14, r.count * laneH + 14);
          return (
            <div key={r.key} className="tl-row" style={{ height: h }} data-pb>
              <div className="tl-label" style={{ width: LABEL_W }}>
                {r.cat ? <><span className="tl-dot" style={{ background: r.cat.color }} />{r.cat.name}</> : <>Notlar</>}
              </div>
              <div className="tl-track">
                {r.shapes.map((sh, i) => {
                  const top = 7 + r.lanes[i] * laneH;
                  if (sh.kind === 'note') {
                    return (
                      <div key={sh.id} className="tl-pt" style={{ left: `${sh.center}%`, top, height: laneH - 4 }}>
                        <span className="tl-note" style={{ background: sh.color }} />
                        <span className={`tl-out${sh.flip ? ' flip' : ''}`}>{sh.label}</span>
                      </div>
                    );
                  }
                  const c = r.cat.color;
                  const it = sh.item;
                  if (sh.point) {
                    return (
                      <div key={it.id} className={`tl-pt${it.completed ? ' done' : ''}`} style={{ left: `${sh.center}%`, top, height: laneH - 4 }}>
                        {it.milestone ? <Diamond color={c} size="0.95em" /> : <span className="tl-dotm" style={{ background: c }} />}
                        <span className={`tl-out${sh.flip ? ' flip' : ''}`}>{it.title}</span>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={it.id}
                      className={`tl-bar${it.completed ? ' done' : ''}`}
                      style={{ left: `${sh.l}%`, width: `${sh.w}%`, top, height: laneH - 4, background: hexA(c, 0.22), borderLeft: `3px solid ${c}` }}
                    >
                      {it.milestone && <Diamond color={c} />}
                      {sh.inside && <span className="tl-in">{it.title}</span>}
                      {!sh.inside && <span className={`tl-out${sh.flip ? ' flip' : ''}`}>{it.title}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
