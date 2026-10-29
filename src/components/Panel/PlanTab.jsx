import { CalendarRange, FileText, LayoutGrid } from 'lucide-react';
import { Field, Seg, SectionTitle } from './ui';
import { PAPERS } from '../../lib/style';
import {
  isValidKey, todayKey, addDays, addMonths, startOfWeek, parseKey, toKey, daysInMonth,
  getAllowedViews, getAutoView, VIEW_LABELS, spanDays, spanText, timeToMin, minToTime, MIN_YEAR, MAX_YEAR
} from '../../lib/dates';

const monthStart = (key) => { const { y, m } = parseKey(key); return toKey(y, m, 1); };
const monthEnd = (key) => { const { y, m } = parseKey(key); return toKey(y, m, daysInMonth(y, m)); };

/** Hızlı aralık seçenekleri: bugüne göre hesaplanır */
const PRESETS = [
  { id: 'h1', label: '1 saat' },
  { id: 'd1', label: 'Bugün' },
  { id: 'w1', label: 'Bu hafta' },
  { id: 'w2', label: '2 hafta' },
  { id: 'm1', label: 'Bu ay' },
  { id: 'm3', label: '3 ay' },
  { id: 'm6', label: '6 ay' },
  { id: 'y1', label: 'Bu yıl' },
  { id: 'y5', label: '5 yıl' },
  { id: 'y10', label: '10 yıl' },
  { id: 'y50', label: '50 yıl' }
];

const applyPreset = (id) => {
  const t = todayKey();
  const { y } = parseKey(t);
  switch (id) {
    case 'h1': {
      const now = new Date();
      const startMin = Math.min(22 * 60, (now.getHours() + 1) * 60);
      return { startDate: t, endDate: t, startTime: minToTime(startMin), endTime: minToTime(startMin + 60) };
    }
    case 'd1': return { startDate: t, endDate: t, startTime: '08:00', endTime: '20:00' };
    case 'w1': { const s = startOfWeek(t); return { startDate: s, endDate: addDays(s, 6) }; }
    case 'w2': { const s = startOfWeek(t); return { startDate: s, endDate: addDays(s, 13) }; }
    case 'm1': return { startDate: monthStart(t), endDate: monthEnd(t) };
    case 'm3': return { startDate: monthStart(t), endDate: monthEnd(addMonths(monthStart(t), 2)) };
    case 'm6': return { startDate: monthStart(t), endDate: monthEnd(addMonths(monthStart(t), 5)) };
    case 'y1': return { startDate: toKey(y, 0, 1), endDate: toKey(y, 11, 31) };
    case 'y5': return { startDate: toKey(y, 0, 1), endDate: toKey(y + 4, 11, 31) };
    case 'y10': return { startDate: toKey(y, 0, 1), endDate: toKey(y + 9, 11, 31) };
    case 'y50': return { startDate: toKey(y, 0, 1), endDate: toKey(y + 49, 11, 31) };
    default: return {};
  }
};

const VIEW_SHORT = { auto: 'Otomatik', hour: 'Saatlik', days: 'Günlük', month: 'Aylık', timeline: 'Çizelge' };

export const PlanTab = ({ data, setData }) => {
  const { meta } = data;
  const set = (patch) => setData((d) => ({ ...d, meta: { ...d.meta, ...patch } }));

  const setStart = (v) => {
    if (!isValidKey(v)) return;
    set({ startDate: v, endDate: meta.endDate < v ? v : meta.endDate });
  };
  const setEnd = (v) => {
    if (!isValidKey(v)) return;
    set({ endDate: v, startDate: meta.startDate > v ? v : meta.startDate });
  };
  const setTime = (key, v) => {
    if (timeToMin(v) === null) return;
    const next = { ...meta, [key]: v };
    // Bitiş, başlangıçtan önce kalmasın
    if (timeToMin(next.endTime) <= timeToMin(next.startTime)) {
      if (key === 'startTime') next.endTime = minToTime(Math.min(24 * 60 - 1, timeToMin(v) + 60));
      else next.startTime = minToTime(Math.max(0, timeToMin(v) - 60));
    }
    set({ startTime: next.startTime, endTime: next.endTime });
  };

  const single = spanDays(meta.startDate, meta.endDate) === 1;
  const allowed = getAllowedViews(meta.startDate, meta.endDate);
  const auto = getAutoView(meta.startDate, meta.endDate);
  const current = meta.view === 'auto' || !allowed.includes(meta.view) ? 'auto' : meta.view;

  return (
    <>
      <div className="sec">
        <SectionTitle icon={FileText}>Başlık</SectionTitle>
        <Field label="Plan başlığı">
          <input type="text" value={meta.title} maxLength={120} placeholder="Örn. 2027 Hedeflerim" onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Alt başlık (isteğe bağlı)">
          <input type="text" value={meta.subtitle} maxLength={200} placeholder="Kısa bir not ya da söz…" onChange={(e) => set({ subtitle: e.target.value })} />
        </Field>
      </div>

      <div className="sec">
        <SectionTitle icon={CalendarRange} right={<span className="pill">{spanText(meta.startDate, meta.endDate)}</span>}>
          Zaman aralığı
        </SectionTitle>
        <div className="chip-btns" aria-label="Hızlı aralık seçimi">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className="chip-btn" onClick={() => set(applyPreset(p.id))}>{p.label}</button>
          ))}
        </div>
        <div className="row2">
          <Field label="Başlangıç">
            <input type="date" value={meta.startDate} min={`${MIN_YEAR}-01-01`} max={`${MAX_YEAR}-12-31`} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="Bitiş">
            <input type="date" value={meta.endDate} min={`${MIN_YEAR}-01-01`} max={`${MAX_YEAR}-12-31`} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        {single && (
          <>
            <div className="row2">
              <Field label="Saat — başlangıç">
                <input type="time" value={meta.startTime} step={900} onChange={(e) => setTime('startTime', e.target.value)} />
              </Field>
              <Field label="Saat — bitiş">
                <input type="time" value={meta.endTime} step={900} onChange={(e) => setTime('endTime', e.target.value)} />
              </Field>
            </div>
            <p className="hint">Tek günlük aralıklarda saat dilimi de seçebilirsiniz; 1 saatlik bir program bile çıktı alabilirsiniz.</p>
          </>
        )}
        {!single && (
          <p className="hint">1 saatten 50+ yıla kadar her aralık desteklenir. Görünüm aralığa göre otomatik seçilir.</p>
        )}
      </div>

      <div className="sec">
        <SectionTitle icon={LayoutGrid}>Görünüm</SectionTitle>
        <Seg
          label="Görünüm"
          value={current}
          onChange={(v) => set({ view: v })}
          options={[
            { value: 'auto', label: VIEW_SHORT.auto, title: `Otomatik: ${VIEW_LABELS[auto]}` },
            ...['hour', 'days', 'month', 'timeline'].map((v) => ({
              value: v, label: VIEW_SHORT[v], disabled: !allowed.includes(v), title: VIEW_LABELS[v]
            }))
          ]}
        />
        <p className="hint">
          {current === 'auto' ? `Otomatik seçilen: ${VIEW_LABELS[auto]}.` : `Seçili: ${VIEW_LABELS[current]}.`}{' '}
          Bu aralık için uygun olmayan görünümler pasif gösterilir.
        </p>
      </div>

      <div className="sec">
        <SectionTitle>Kâğıt</SectionTitle>
        <div className="row2">
          <Field label="Boyut">
            <select value={meta.paper} onChange={(e) => set({ paper: e.target.value })}>
              {Object.entries(PAPERS).map(([k, p]) => (
                <option key={k} value={k}>{p.label} ({p.w}×{p.h} mm)</option>
              ))}
            </select>
          </Field>
          <div className="field">
            <span>Yön</span>
            <Seg
              label="Yön"
              value={meta.orientation}
              onChange={(v) => set({ orientation: v })}
              options={[{ value: 'landscape', label: 'Yatay' }, { value: 'portrait', label: 'Dikey' }]}
            />
          </div>
        </div>
      </div>
    </>
  );
};
