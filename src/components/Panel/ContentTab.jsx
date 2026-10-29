import { useState } from 'react';
import { Check, Flag, ListChecks, Pencil, Plus, StickyNote, Tag, Trash2, X } from 'lucide-react';
import { Field, Switch, SectionTitle } from './ui';
import { CATEGORY_COLORS, NOTE_COLORS } from '../../lib/style';
import { fmtShort, fmtLong, isValidKey, MIN_YEAR, MAX_YEAR, timeToMin, overlaps } from '../../lib/dates';
import { newId } from '../../lib/defaults';

const emptyItem = (catId) => ({ title: '', categoryId: catId, startDate: '', endDate: '', startTime: '', endTime: '', milestone: false, notes: '' });
const emptyNote = () => ({ text: '', date: '', time: '', color: NOTE_COLORS[0] });

const rangeLabel = (a, b) => (a === b ? fmtShort(a) : `${fmtShort(a)} – ${fmtShort(b)}`);
const dateBounds = { min: `${MIN_YEAR}-01-01`, max: `${MAX_YEAR}-12-31` };

/* ───────────── Kategoriler ───────────── */

const Categories = ({ data, setData, confirmFn }) => {
  const [name, setName] = useState('');
  const cats = data.categories;

  const add = (e) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    const used = new Set(cats.map((c) => c.color.toLowerCase()));
    const color = CATEGORY_COLORS.find((c) => !used.has(c.toLowerCase())) || CATEGORY_COLORS[cats.length % CATEGORY_COLORS.length];
    setData((d) => ({ ...d, categories: [...d.categories, { id: newId('cat'), name: n.slice(0, 60), color }] }));
    setName('');
  };

  const patch = (id, p) => setData((d) => ({ ...d, categories: d.categories.map((c) => (c.id === id ? { ...c, ...p } : c)) }));

  const remove = (c) => {
    if (cats.length <= 1) return;
    const count = data.items.filter((i) => i.categoryId === c.id).length;
    if (count > 0 && !confirmFn(`"${c.name}" kategorisindeki ${count} görev de silinecek. Devam edilsin mi?`)) return;
    setData((d) => ({
      ...d,
      categories: d.categories.filter((x) => x.id !== c.id),
      items: d.items.filter((i) => i.categoryId !== c.id)
    }));
  };

  return (
    <div className="sec">
      <SectionTitle icon={Tag}>Kategoriler</SectionTitle>
      <div className="cat-pills">
        {cats.map((c) => (
          <span key={c.id} className="cat-pill">
            <input type="color" value={c.color} aria-label={`${c.name} rengi`} onChange={(e) => patch(c.id, { color: e.target.value.toUpperCase() })} />
            <input
              type="text"
              value={c.name}
              maxLength={60}
              aria-label="Kategori adı"
              size={Math.max(5, Math.min(22, c.name.length))}
              onChange={(e) => patch(c.id, { name: e.target.value })}
              onBlur={(e) => { if (!e.target.value.trim()) patch(c.id, { name: 'Kategori' }); }}
              style={{ border: 0, background: 'transparent', font: 'inherit', fontWeight: 600, padding: 0, outline: 'none', minWidth: 0 }}
            />
            {cats.length > 1 && (
              <button type="button" className="mini del" title="Kategoriyi sil" aria-label={`${c.name} kategorisini sil`} onClick={() => remove(c)}>
                <X size={13} />
              </button>
            )}
          </span>
        ))}
      </div>
      <form onSubmit={add} style={{ display: 'flex', gap: 8 }}>
        <input
          className="input"
          type="text"
          value={name}
          maxLength={60}
          placeholder="Yeni kategori adı…"
          aria-label="Yeni kategori adı"
          onChange={(e) => setName(e.target.value)}
          style={{ flex: 1, padding: '9px 11px', fontSize: 14, background: 'var(--ui-bg)', border: '1px solid var(--ui-border)', borderRadius: 10 }}
        />
        <button className="btn" type="submit"><Plus size={15} /> Ekle</button>
      </form>
    </div>
  );
};

/* ───────────── Görevler ───────────── */

const Items = ({ data, setData }) => {
  const { meta, categories, items } = data;
  const [form, setForm] = useState(() => emptyItem(categories[0]?.id));
  const [editId, setEditId] = useState(null);
  const f = (p) => setForm((s) => ({ ...s, ...p }));

  const catOf = (id) => categories.find((c) => c.id === id) || categories[0];
  const start = form.startDate || meta.startDate;
  const end = form.endDate || (form.startDate ? form.startDate : meta.startDate);
  const catId = categories.some((c) => c.id === form.categoryId) ? form.categoryId : categories[0].id;

  const reset = () => { setForm(emptyItem(catId)); setEditId(null); };

  const submit = (e) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title || !isValidKey(start) || !isValidKey(end)) return;
    const s = start;
    const en = end < s ? s : end;
    const item = {
      id: editId || newId('it'),
      title: title.slice(0, 160),
      startDate: s,
      endDate: en,
      startTime: timeToMin(form.startTime) !== null ? form.startTime : '',
      endTime: timeToMin(form.endTime) !== null && form.startTime ? form.endTime : '',
      categoryId: catId,
      milestone: form.milestone,
      completed: editId ? items.find((i) => i.id === editId)?.completed || false : false,
      notes: form.notes.trim().slice(0, 600)
    };
    setData((d) => ({ ...d, items: editId ? d.items.map((i) => (i.id === editId ? item : i)) : [...d.items, item] }));
    reset();
  };

  const edit = (it) => {
    setEditId(it.id);
    setForm({ title: it.title, categoryId: it.categoryId, startDate: it.startDate, endDate: it.endDate, startTime: it.startTime, endTime: it.endTime, milestone: it.milestone, notes: it.notes });
  };

  const sorted = [...items].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title, 'tr'));

  return (
    <div className="sec">
      <SectionTitle icon={ListChecks} right={<span className="pill">{items.length} görev</span>}>
        Görev / Hedef / Etkinlik
      </SectionTitle>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Field label={editId ? 'Başlık (düzenleniyor)' : 'Başlık *'}>
          <input type="text" value={form.title} maxLength={160} placeholder="Örn. Proje teslimi, maraton, doğum günü…" onChange={(e) => f({ title: e.target.value })} />
        </Field>
        <Field label="Kategori">
          <select value={catId} onChange={(e) => f({ categoryId: e.target.value })}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <div className="row2">
          <Field label="Başlangıç">
            <input type="date" value={start} {...dateBounds} onChange={(e) => f({ startDate: e.target.value, endDate: form.endDate && form.endDate < e.target.value ? e.target.value : form.endDate })} />
          </Field>
          <Field label="Bitiş">
            <input type="date" value={end} {...dateBounds} min={start} onChange={(e) => f({ endDate: e.target.value })} />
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
        <Field label="Not (isteğe bağlı)">
          <textarea rows={2} value={form.notes} maxLength={600} placeholder="Ayrıntı, yer, hatırlatma…" onChange={(e) => f({ notes: e.target.value })} />
        </Field>
        <Switch checked={form.milestone} onChange={(v) => f({ milestone: v })}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Flag size={14} /> Kilometre taşı (önemli tarih)</span>
        </Switch>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn primary" type="submit" style={{ flex: 1 }}>
            {editId ? <><Check size={15} /> Kaydet</> : <><Plus size={15} /> Plana ekle</>}
          </button>
          {editId && <button className="btn" type="button" onClick={reset}>Vazgeç</button>}
        </div>
      </form>

      {sorted.length > 0 && (
        <div className="list" role="list">
          {sorted.map((it) => {
            const c = catOf(it.categoryId);
            const inRange = overlaps(it, meta.startDate, meta.endDate);
            return (
              <div key={it.id} role="listitem" className={`li${it.completed ? ' done' : ''}${editId === it.id ? ' editing' : ''}`}>
                <button
                  type="button"
                  className={`check${it.completed ? ' on' : ''}`}
                  aria-label={it.completed ? 'Tamamlandı işaretini kaldır' : 'Tamamlandı olarak işaretle'}
                  aria-pressed={it.completed}
                  onClick={() => setData((d) => ({ ...d, items: d.items.map((x) => (x.id === it.id ? { ...x, completed: !x.completed } : x)) }))}
                >
                  {it.completed && <Check size={13} strokeWidth={3} />}
                </button>
                <span className="dot" style={{ background: c?.color }} />
                <div className="txt">
                  <b>{it.milestone ? '◆ ' : ''}{it.title}</b>
                  <small>
                    {rangeLabel(it.startDate, it.endDate)}{it.startTime ? ` · ${it.startTime}${it.endTime ? '–' + it.endTime : ''}` : ''}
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
      )}
    </div>
  );
};

/* ───────────── Notlar ───────────── */

const Notes = ({ data, setData }) => {
  const { meta, notes } = data;
  const [form, setForm] = useState(emptyNote);
  const [editId, setEditId] = useState(null);
  const f = (p) => setForm((s) => ({ ...s, ...p }));
  const date = form.date || meta.startDate;

  const reset = () => { setForm(emptyNote()); setEditId(null); };

  const submit = (e) => {
    e.preventDefault();
    const text = form.text.trim();
    if (!text || !isValidKey(date)) return;
    const note = { id: editId || newId('nt'), date, time: timeToMin(form.time) !== null ? form.time : '', text: text.slice(0, 300), color: form.color };
    setData((d) => ({ ...d, notes: editId ? d.notes.map((n) => (n.id === editId ? note : n)) : [...d.notes, note] }));
    reset();
  };

  const sorted = [...notes].sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));

  return (
    <div className="sec">
      <SectionTitle icon={StickyNote} right={<span className="pill">{notes.length} not</span>}>
        Tarihe / saate not
      </SectionTitle>
      <p className="hint" style={{ marginTop: -4 }}>Belirli bir güne (isterseniz saate) yapışkan not bırakın; sayfada o günün hücresinde görünür.</p>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Field label="Not *">
          <input type="text" value={form.text} maxLength={300} placeholder="Örn. Diş randevusu, annemi ara…" onChange={(e) => f({ text: e.target.value })} />
        </Field>
        <div className="row2">
          <Field label="Tarih">
            <input type="date" value={date} {...dateBounds} onChange={(e) => f({ date: e.target.value })} />
          </Field>
          <Field label="Saat (isteğe bağlı)">
            <input type="time" value={form.time} step={900} onChange={(e) => f({ time: e.target.value })} />
          </Field>
        </div>
        <div className="swatches" role="radiogroup" aria-label="Not rengi">
          {NOTE_COLORS.map((c) => (
            <button
              key={c} type="button" role="radio" aria-checked={form.color === c} aria-label={`Not rengi ${c}`}
              className={`swatch${form.color === c ? ' on' : ''}`} style={{ background: c }} onClick={() => f({ color: c })}
            />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn primary" type="submit" style={{ flex: 1 }}>
            {editId ? <><Check size={15} /> Kaydet</> : <><Plus size={15} /> Not ekle</>}
          </button>
          {editId && <button className="btn" type="button" onClick={reset}>Vazgeç</button>}
        </div>
      </form>

      {sorted.length > 0 && (
        <div className="list" role="list">
          {sorted.map((n) => (
            <div key={n.id} role="listitem" className={`li${editId === n.id ? ' editing' : ''}`}>
              <span className="dot" style={{ background: n.color, borderRadius: 3 }} />
              <div className="txt">
                <b>{n.text}</b>
                <small>{fmtLong(n.date)}{n.time ? ` · ${n.time}` : ''}{n.date < meta.startDate || n.date > meta.endDate ? ' · aralık dışında' : ''}</small>
              </div>
              <button type="button" className="mini" title="Düzenle" aria-label={`${n.text} notunu düzenle`} onClick={() => { setEditId(n.id); setForm({ text: n.text, date: n.date, time: n.time, color: n.color }); }}><Pencil size={14} /></button>
              <button type="button" className="mini del" title="Sil" aria-label={`${n.text} notunu sil`} onClick={() => { setData((d) => ({ ...d, notes: d.notes.filter((x) => x.id !== n.id) })); if (editId === n.id) reset(); }}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ContentTab = ({ data, setData }) => {
  const confirmFn = (msg) => window.confirm(msg);
  return (
    <>
      <Categories data={data} setData={setData} confirmFn={confirmFn} />
      <Items data={data} setData={setData} />
      <Notes data={data} setData={setData} />
    </>
  );
};
