import { useState } from 'react';
import { Check, Flag, ListChecks, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import { Field, Switch, SectionTitle, Seg } from '../ui';
import { cleanRepeat, repeatText } from '../../../lib/recur';
import { defaultDay, fmtShort, isValidKey, MIN_YEAR, MAX_YEAR, timeToMin, overlaps, WEEKDAYS_MINI, WEEKDAYS, weekdayIndex } from '../../../lib/dates';
import { newId } from '../../../lib/defaults';

const emptyItem = (categoryId) => ({ title: '', categoryId, startDate: '', endDate: '', startTime: '', endTime: '', milestone: false, notes: '', repeat: null });
const BOUNDS = { min: `${MIN_YEAR}-01-01`, max: `${MAX_YEAR}-12-31` };
const range = (a, b) => (a === b ? fmtShort(a) : `${fmtShort(a)} – ${fmtShort(b)}`);
const FREQ_OPTIONS = [
  { value: 'none', label: 'Yok' },
  { value: 'daily', label: 'Günlük' },
  { value: 'weekly', label: 'Haftalık' },
  { value: 'monthly', label: 'Aylık' },
  { value: 'yearly', label: 'Yıllık' }
];

const RepeatEditor = ({ value, start, onChange }) => {
  const freq = value?.freq || 'none';
  const setFreq = (f) => {
    if (f === 'none') onChange(null);
    else onChange({ freq: f, ...(f === 'weekly' ? { days: value?.days?.length ? value.days : [weekdayIndex(start)] } : null), ...(value?.until ? { until: value.until } : null) });
  };
  const toggleDay = (i) => {
    const days = value.days || [];
    const next = days.includes(i) ? days.filter((d) => d !== i) : [...days, i];
    if (next.length) onChange({ ...value, days: next.sort((a, b) => a - b) });
  };
  return (
    <div className="repeat">
      <span className="lbl"><Repeat size={12} /> Tekrar</span>
      <Seg value={freq} onChange={setFreq} options={FREQ_OPTIONS} label="Tekrar sıklığı" />
      {freq === 'weekly' && (
        <div className="chip-btns" role="group" aria-label="Tekrarlanacak günler">
          {WEEKDAYS_MINI.map((d, i) => (
            <button
              key={d} type="button" title={WEEKDAYS[i]} aria-label={WEEKDAYS[i]} aria-pressed={value.days.includes(i)}
              className={`chip-btn day${value.days.includes(i) ? ' on' : ''}`} onClick={() => toggleDay(i)}
            >
              {d}
            </button>
          ))}
        </div>
      )}
      {freq !== 'none' && (
        <Field label="Şu tarihe kadar (isteğe bağlı)">
          <input type="date" value={value.until || ''} {...BOUNDS} min={start} onChange={(e) => onChange({ ...value, until: e.target.value || undefined })} />
        </Field>
      )}
    </div>
  );
};

export const ItemsSection = ({ data, setData, today }) => {
  const { meta, categories, items } = data;
  const [form, setForm] = useState(() => emptyItem(categories[0]?.id));
  const [editId, setEditId] = useState(null);
  const [open, setOpen] = useState(false);
  const f = (p) => setForm((s) => ({ ...s, ...p }));

  const fallback = defaultDay(meta, today);
  const catOf = (id) => categories.find((c) => c.id === id) || categories[0];
  const start = form.startDate || fallback;
  const end = form.endDate && form.endDate >= start ? form.endDate : start;
  const catId = categories.some((c) => c.id === form.categoryId) ? form.categoryId : categories[0]?.id;

  const reset = () => { setForm(emptyItem(catId)); setEditId(null); };

  const submit = (e) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title || !isValidKey(start) || !isValidKey(end)) return;
    const hasTime = timeToMin(form.startTime) !== null;
    const item = {
      id: editId || newId('it'),
      title: title.slice(0, 160),
      startDate: start,
      endDate: end,
      startTime: hasTime ? form.startTime : '',
      endTime: hasTime && timeToMin(form.endTime) !== null ? form.endTime : '',
      categoryId: catId,
      milestone: form.milestone,
      completed: editId ? items.find((i) => i.id === editId)?.completed || false : false,
      notes: form.notes.trim().slice(0, 600),
      repeat: cleanRepeat(form.repeat, start)
    };
    setData((d) => ({ ...d, items: editId ? d.items.map((i) => (i.id === editId ? item : i)) : [...d.items, item] }));
    reset();
  };

  const edit = (it) => {
    setEditId(it.id);
    setOpen(true);
    setForm({ title: it.title, categoryId: it.categoryId, startDate: it.startDate, endDate: it.endDate, startTime: it.startTime, endTime: it.endTime, milestone: it.milestone, notes: it.notes, repeat: it.repeat || null });
  };

  const sorted = [...items].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title, 'tr'));

  return (
    <div className="sec">
      <SectionTitle icon={ListChecks} right={<span className="pill">{items.length} görev</span>}>Görevler</SectionTitle>

      <details className="more" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>{editId ? 'Görevi düzenle' : 'Ayrıntılı görev ekle'}</summary>
        <form onSubmit={submit} className="form-stack">
          <Field label="Başlık *">
            <input type="text" value={form.title} maxLength={160} placeholder="Örn. Proje teslimi, maraton, doğum günü…" onChange={(e) => f({ title: e.target.value })} />
          </Field>
          <Field label="Kategori">
            <select value={catId} onChange={(e) => f({ categoryId: e.target.value })}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <div className="row2">
            <Field label="Başlangıç">
              <input type="date" value={start} {...BOUNDS} onChange={(e) => f({ startDate: e.target.value })} />
            </Field>
            <Field label="Bitiş">
              <input type="date" value={end} {...BOUNDS} min={start} onChange={(e) => f({ endDate: e.target.value })} />
            </Field>
          </div>
          <div className="row2">
            <Field label="Saat (isteğe bağlı)">
              <input type="time" value={form.startTime} step={900} onChange={(e) => f({ startTime: e.target.value })} />
            </Field>
            <Field label="Bitiş saati">
              <input type="time" value={form.endTime} step={900} disabled={!form.startTime} onChange={(e) => f({ endTime: e.target.value })} />
            </Field>
          </div>
          <RepeatEditor value={form.repeat} start={start} onChange={(repeat) => f({ repeat })} />
          <Field label="Not (isteğe bağlı)">
            <textarea rows={2} value={form.notes} maxLength={600} placeholder="Ayrıntı, yer, hatırlatma…" onChange={(e) => f({ notes: e.target.value })} />
          </Field>
          <Switch checked={form.milestone} onChange={(v) => f({ milestone: v })}>
            <span className="inline-ic"><Flag size={14} /> Kilometre taşı (önemli tarih)</span>
          </Switch>
          <div className="btn-row">
            <button className="btn primary" type="submit" style={{ flex: 1 }}>
              {editId ? <><Check size={15} /> Kaydet</> : <><Plus size={15} /> Plana ekle</>}
            </button>
            {editId && <button className="btn" type="button" onClick={reset}>Vazgeç</button>}
          </div>
        </form>
      </details>

      {sorted.length > 0 ? (
        <div className="list" role="list">
          {sorted.map((it) => {
            const c = catOf(it.categoryId);
            const inRange = it.repeat ? it.startDate <= meta.endDate && (!it.repeat.until || it.repeat.until >= meta.startDate) : overlaps(it, meta.startDate, meta.endDate);
            return (
              <div key={it.id} role="listitem" className={`li${it.completed ? ' done' : ''}${editId === it.id ? ' editing' : ''}`}>
                <button
                  type="button" className={`check${it.completed ? ' on' : ''}`} aria-pressed={it.completed}
                  aria-label={it.completed ? 'Tamamlandı işaretini kaldır' : 'Tamamlandı olarak işaretle'}
                  onClick={() => setData((d) => ({ ...d, items: d.items.map((x) => (x.id === it.id ? { ...x, completed: !x.completed } : x)) }))}
                >
                  {it.completed && <Check size={13} strokeWidth={3} />}
                </button>
                <span className="dot" style={{ background: c?.color }} />
                <div className="txt">
                  <b>{it.milestone ? '◆ ' : ''}{it.title}</b>
                  <small>
                    {range(it.startDate, it.endDate)}{it.startTime ? ` · ${it.startTime}${it.endTime ? `–${it.endTime}` : ''}` : ''}
                    {it.repeat ? ` · ${repeatText(it)}` : ''}
                    {!inRange && ' · aralık dışında'}
                  </small>
                </div>
                <button type="button" className="mini" title="Düzenle" aria-label={`${it.title} öğesini düzenle`} onClick={() => edit(it)}><Pencil size={14} /></button>
                <button
                  type="button" className="mini del" title="Sil" aria-label={`${it.title} öğesini sil`}
                  onClick={() => { setData((d) => ({ ...d, items: d.items.filter((x) => x.id !== it.id) })); if (editId === it.id) reset(); }}
                ><Trash2 size={14} /></button>
              </div>
            );
          })}
        </div>
      ) : <p className="hint">Henüz görev yok. Yukarıdaki satıra yazarak başlayın.</p>}
    </div>
  );
};
