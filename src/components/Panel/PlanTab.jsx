import { useDeferredValue, useMemo } from 'react';
import { CalendarRange, LayoutTemplate, Type } from 'lucide-react';
import { Field, Switch, SectionTitle } from './ui';
import { Thumb } from '../Thumb';
import { presetsFor } from '../../lib/presets';
import { isValidKey, MIN_YEAR, MAX_YEAR, spanText } from '../../lib/dates';
import { VIEWS, SPLITS, allowedSplits, allowedViews, autoView, resolveSplit, resolveView, splitCount, usesClock } from '../../lib/views';

const BOUNDS = { min: `${MIN_YEAR}-01-01`, max: `${MAX_YEAR}-12-31` };

export const PlanTab = ({ data, setData, today }) => {
  const { meta } = data;
  const deferred = useDeferredValue(data);
  const presets = useMemo(() => presetsFor(today), [today]);
  const view = resolveView(meta);
  const split = resolveSplit(meta);
  const views = allowedViews(meta);
  const recommended = autoView(meta.startDate, meta.endDate);
  const splits = allowedSplits(meta.startDate, meta.endDate);
  const active = presets.find((p) => p.startDate === meta.startDate && p.endDate === meta.endDate);

  const patchMeta = (p) => setData((d) => ({ ...d, meta: { ...d.meta, ...p } }));
  const setRange = (key, value) => {
    if (!isValidKey(value)) return;
    setData((d) => {
      const m = { ...d.meta, [key]: value };
      if (m.endDate < m.startDate) m[key === 'startDate' ? 'endDate' : 'startDate'] = value;
      return { ...d, meta: m };
    });
  };
  const choosePreset = (p) => patchMeta({ startDate: p.startDate, endDate: p.endDate, view: 'auto', split: 'none' });

  return (
    <>
      <div className="sec">
        <SectionTitle icon={CalendarRange} right={<span className="pill">{spanText(meta.startDate, meta.endDate)}</span>}>Zaman aralığı</SectionTitle>
        <div className="chip-btns" role="group" aria-label="Hazır aralıklar">
          {presets.map((p) => (
            <button
              key={p.id} type="button" className={`chip-btn${active?.id === p.id ? ' on' : ''}`}
              aria-pressed={active?.id === p.id} onClick={() => choosePreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="row2">
          <Field label="Başlangıç">
            <input type="date" value={meta.startDate} {...BOUNDS} onChange={(e) => setRange('startDate', e.target.value)} />
          </Field>
          <Field label="Bitiş">
            <input type="date" value={meta.endDate} {...BOUNDS} min={meta.startDate} onChange={(e) => setRange('endDate', e.target.value)} />
          </Field>
        </div>
        {usesClock(view) && (
          <div className="row2">
            <Field label="Günün başlangıcı"><input type="time" value={meta.startTime} step={3600} onChange={(e) => e.target.value && patchMeta({ startTime: e.target.value })} /></Field>
            <Field label="Günün bitişi"><input type="time" value={meta.endTime} step={3600} onChange={(e) => e.target.value && patchMeta({ endTime: e.target.value })} /></Field>
          </div>
        )}
      </div>

      <div className="sec">
        <SectionTitle icon={LayoutTemplate} right={meta.view !== 'auto' ? <button type="button" className="link-btn" onClick={() => patchMeta({ view: 'auto' })}>Otomatik seç</button> : null}>
          Sayfa düzeni
        </SectionTitle>
        <div className="view-grid" role="radiogroup" aria-label="Sayfa düzeni">
          {views.map((v) => (
            <button
              key={v} type="button" role="radio" aria-checked={view === v}
              className={`view-card${view === v ? ' on' : ''}`} onClick={() => patchMeta({ view: v })}
            >
              <Thumb data={deferred} today={today} patch={{ meta: { view: v } }} />
              <b>{VIEWS[v].label}{v === recommended && split === 'none' ? <em>Önerilen</em> : null}</b>
              <small>{VIEWS[v].hint}</small>
            </button>
          ))}
        </div>
        {splits.length > 1 && (
          <Field label="Sayfalara böl">
            <select value={split} onChange={(e) => patchMeta({ split: e.target.value })}>
              {splits.map((s) => (
                <option key={s} value={s}>{SPLITS[s].label}{s !== 'none' ? ` (${splitCount(meta.startDate, meta.endDate, s)} sayfa)` : ''}</option>
              ))}
            </select>
          </Field>
        )}
        {split !== 'none' && (
          <Switch checked={meta.overview} onChange={(v) => patchMeta({ overview: v })}>Başa “genel bakış” sayfası ekle</Switch>
        )}
      </div>

      <div className="sec">
        <SectionTitle icon={Type}>Başlık</SectionTitle>
        <Field label="Başlık">
          <input type="text" value={meta.title} maxLength={120} placeholder="Boş bırakırsanız dönemin adı yazılır" onChange={(e) => patchMeta({ title: e.target.value })} />
        </Field>
        <Field label="Alt başlık (isteğe bağlı)">
          <input type="text" value={meta.subtitle} maxLength={200} placeholder="Örn. Hedeflerim, Yaz dönemi…" onChange={(e) => patchMeta({ subtitle: e.target.value })} />
        </Field>
      </div>
    </>
  );
};
