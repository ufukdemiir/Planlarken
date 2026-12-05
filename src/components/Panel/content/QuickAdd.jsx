import { useMemo, useState } from 'react';
import { CornerDownLeft, Sparkles, TriangleAlert } from 'lucide-react';
import { parseQuick } from '../../../lib/quickadd';
import { cleanRepeat, repeatText } from '../../../lib/recur';
import { fmtShort, fmtWeekday } from '../../../lib/dates';
import { newId } from '../../../lib/defaults';
import { CATEGORY_COLORS, NOTE_COLORS } from '../../../lib/style';
import { SectionTitle } from '../ui';
import { defaultDay } from '../../../lib/dates';

const EXAMPLES = [
  'yarın 14:00 diş randevusu #sağlık',
  'her salı ve perşembe 07:30 koşu',
  '3-9 ağustos tatil',
  'her ayın 5’i kira ödemesi',
  'cuma 18:00 sunum !',
  'not: annemi ara'
];

export const QuickAdd = ({ data, setData, today, notify }) => {
  const [text, setText] = useState('');
  const { meta, categories } = data;
  const fallback = defaultDay(meta, today);

  const parsed = useMemo(
    () => (text.trim() ? parseQuick(text, { today, fallback, categories }) : null),
    [text, today, fallback, categories]
  );
  const ready = !!parsed?.title;
  const outside = parsed && (parsed.endDate < meta.startDate || parsed.startDate > meta.endDate);
  const category = parsed && categories.find((c) => c.id === parsed.categoryId);

  const submit = (e) => {
    e.preventDefault();
    if (!ready) return;
    const p = parsed;
    setData((d) => {
      if (p.kind === 'note') {
        const note = { id: newId('nt'), date: p.startDate, time: p.startTime, text: p.title.slice(0, 300), color: NOTE_COLORS[d.notes.length % NOTE_COLORS.length] };
        return { ...d, notes: [...d.notes, note] };
      }
      let categoryId = d.categories.some((c) => c.id === p.categoryId) ? p.categoryId : d.categories[0]?.id;
      let cats = d.categories;
      if (p.newCategory) {
        const used = new Set(cats.map((c) => c.color.toLowerCase()));
        const color = CATEGORY_COLORS.find((c) => !used.has(c.toLowerCase())) || CATEGORY_COLORS[cats.length % CATEGORY_COLORS.length];
        const created = { id: newId('cat'), name: p.newCategory.slice(0, 60), color };
        cats = [...cats, created];
        categoryId = created.id;
      }
      const item = {
        id: newId('it'), title: p.title.slice(0, 160), categoryId, startDate: p.startDate, endDate: p.endDate,
        startTime: p.startTime, endTime: p.endTime, milestone: p.milestone, completed: false, notes: '',
        repeat: cleanRepeat(p.repeat, p.startDate)
      };
      return { ...d, categories: cats, items: [...d.items, item] };
    });
    notify(outside
      ? 'Eklendi; ama seçili aralığın dışında olduğu için bu sayfalarda görünmeyecek.'
      : parsed.kind === 'note' ? 'Not eklendi.' : 'Plana eklendi.');
    setText('');
  };

  const when = parsed && `${fmtShort(parsed.startDate)}${parsed.endDate !== parsed.startDate ? ` – ${fmtShort(parsed.endDate)}` : ` ${fmtWeekday(parsed.startDate)}`}`;

  return (
    <div className="sec">
      <SectionTitle icon={Sparkles}>Hızlı ekle</SectionTitle>
      <form onSubmit={submit} className="quick">
        <div className="quick-box">
          <input
            type="text" value={text} maxLength={200} aria-label="Hızlı ekle" autoComplete="off" spellCheck="false"
            placeholder="Örn. yarın 14:00 diş randevusu #sağlık"
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" className="btn primary sm" disabled={!ready} aria-label="Plana ekle"><CornerDownLeft size={14} /> Ekle</button>
        </div>
        {parsed ? (
          <div className="quick-chips" aria-live="polite">
            <span className="qc kind">{parsed.kind === 'note' ? 'Not' : parsed.milestone ? '◆ Kilometre taşı' : 'Görev'}</span>
            <span className="qc title">{parsed.title || 'Başlık yazın'}</span>
            <span className="qc">{when}{parsed.dated ? '' : ' · varsayılan gün'}</span>
            {parsed.startTime && <span className="qc">{parsed.startTime}{parsed.endTime ? `–${parsed.endTime}` : ''}</span>}
            {parsed.repeat && <span className="qc">{repeatText({ repeat: parsed.repeat, startDate: parsed.startDate })}{parsed.repeat.until ? ` · ${fmtShort(parsed.repeat.until)}’a kadar` : ''}</span>}
            {category && <span className="qc"><i style={{ background: category.color }} />{category.name}</span>}
            {parsed.newCategory && <span className="qc"><i className="new" />Yeni kategori: {parsed.newCategory}</span>}
            {outside && <span className="qc warn"><TriangleAlert size={12} /> Seçili aralığın dışında</span>}
          </div>
        ) : (
          <div className="quick-examples">
            <span className="hint">Tarihi, saati, tekrarı ve kategoriyi tek satırda yazın:</span>
            <div className="chip-btns">
              {EXAMPLES.map((ex) => <button type="button" key={ex} className="chip-btn" onClick={() => setText(ex)}>{ex}</button>)}
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
