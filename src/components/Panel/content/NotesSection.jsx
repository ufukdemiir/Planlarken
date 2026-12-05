import { useState } from 'react';
import { Check, Pencil, Plus, StickyNote, Trash2 } from 'lucide-react';
import { Field, SectionTitle } from '../ui';
import { NOTE_COLORS } from '../../../lib/style';
import { defaultDay, fmtLong, isValidKey, MIN_YEAR, MAX_YEAR, timeToMin } from '../../../lib/dates';
import { newId } from '../../../lib/defaults';

const emptyNote = () => ({ text: '', date: '', time: '', color: NOTE_COLORS[0] });
const BOUNDS = { min: `${MIN_YEAR}-01-01`, max: `${MAX_YEAR}-12-31` };

export const NotesSection = ({ data, setData, today }) => {
  const { meta, notes } = data;
  const [form, setForm] = useState(emptyNote);
  const [editId, setEditId] = useState(null);
  const f = (p) => setForm((s) => ({ ...s, ...p }));
  const date = form.date || defaultDay(meta, today);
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
      <SectionTitle icon={StickyNote} right={<span className="pill">{notes.length} not</span>}>Tarihe / saate not</SectionTitle>
      <p className="hint">Belirli bir güne (isterseniz saate) not bırakın; sayfada o günün hücresinde görünür.</p>
      <form onSubmit={submit} className="form-stack">
        <Field label="Not *">
          <input type="text" value={form.text} maxLength={300} placeholder="Örn. Diş randevusu, annemi ara…" onChange={(e) => f({ text: e.target.value })} />
        </Field>
        <div className="row2">
          <Field label="Tarih"><input type="date" value={date} {...BOUNDS} onChange={(e) => f({ date: e.target.value })} /></Field>
          <Field label="Saat (isteğe bağlı)"><input type="time" value={form.time} step={900} onChange={(e) => f({ time: e.target.value })} /></Field>
        </div>
        <div className="swatches" role="radiogroup" aria-label="Not rengi">
          {NOTE_COLORS.map((c) => (
            <button
              key={c} type="button" role="radio" aria-checked={form.color === c} aria-label={`Not rengi ${c}`}
              className={`swatch${form.color === c ? ' on' : ''}`} style={{ background: c }} onClick={() => f({ color: c })}
            />
          ))}
        </div>
        <div className="btn-row">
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
              <span className="dot sq" style={{ background: n.color }} />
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
