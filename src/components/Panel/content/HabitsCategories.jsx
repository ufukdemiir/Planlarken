import { useState } from 'react';
import { CircleCheckBig, Plus, Tag, X } from 'lucide-react';
import { SectionTitle } from '../ui';
import { CATEGORY_COLORS } from '../../../lib/style';
import { newId } from '../../../lib/defaults';

const ghost = { border: 0, background: 'transparent', font: 'inherit', fontWeight: 600, padding: 0, outline: 'none', minWidth: 0 };

export const HabitsSection = ({ data, setData }) => {
  const [name, setName] = useState('');
  const { habits } = data;
  const add = (e) => {
    e.preventDefault();
    const n = name.trim();
    if (!n || habits.length >= 20) return;
    setData((d) => ({ ...d, habits: [...d.habits, { id: newId('hb'), name: n.slice(0, 60) }] }));
    setName('');
  };
  const patch = (id, p) => setData((d) => ({ ...d, habits: d.habits.map((h) => (h.id === id ? { ...h, ...p } : h)) }));
  return (
    <div className="sec">
      <SectionTitle icon={CircleCheckBig} right={<span className="pill">{habits.length} alışkanlık</span>}>Alışkanlıklar</SectionTitle>
      <p className="hint">“Alışkanlık takibi” düzeninde her gün için bir işaret kutusu olarak basılır.</p>
      {habits.length > 0 && (
        <div className="cat-pills">
          {habits.map((h) => (
            <span key={h.id} className="cat-pill">
              <input
                type="text" value={h.name} maxLength={60} aria-label="Alışkanlık adı" size={Math.max(6, Math.min(24, h.name.length))}
                onChange={(e) => patch(h.id, { name: e.target.value })} style={ghost}
              />
              <button type="button" className="mini del" title="Sil" aria-label={`${h.name} alışkanlığını sil`} onClick={() => setData((d) => ({ ...d, habits: d.habits.filter((x) => x.id !== h.id) }))}><X size={13} /></button>
            </span>
          ))}
        </div>
      )}
      <form onSubmit={add} className="btn-row">
        <input className="input" type="text" value={name} maxLength={60} placeholder="Örn. 2 litre su, 20 sayfa kitap…" aria-label="Yeni alışkanlık" onChange={(e) => setName(e.target.value)} />
        <button className="btn" type="submit"><Plus size={15} /> Ekle</button>
      </form>
    </div>
  );
};

export const CategoriesSection = ({ data, setData }) => {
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
    if (count > 0 && !window.confirm(`“${c.name}” kategorisindeki ${count} görev de silinecek. Devam edilsin mi?`)) return;
    setData((d) => ({ ...d, categories: d.categories.filter((x) => x.id !== c.id), items: d.items.filter((i) => i.categoryId !== c.id) }));
  };
  return (
    <div className="sec">
      <SectionTitle icon={Tag}>Kategoriler</SectionTitle>
      <div className="cat-pills">
        {cats.map((c) => (
          <span key={c.id} className="cat-pill">
            <input type="color" value={c.color} aria-label={`${c.name} rengi`} onChange={(e) => patch(c.id, { color: e.target.value.toUpperCase() })} />
            <input
              type="text" value={c.name} maxLength={60} aria-label="Kategori adı" size={Math.max(5, Math.min(22, c.name.length))}
              onChange={(e) => patch(c.id, { name: e.target.value })}
              onBlur={(e) => { if (!e.target.value.trim()) patch(c.id, { name: 'Kategori' }); }}
              style={ghost}
            />
            {cats.length > 1 && (
              <button type="button" className="mini del" title="Kategoriyi sil" aria-label={`${c.name} kategorisini sil`} onClick={() => remove(c)}><X size={13} /></button>
            )}
          </span>
        ))}
      </div>
      <form onSubmit={add} className="btn-row">
        <input className="input" type="text" value={name} maxLength={60} placeholder="Yeni kategori adı…" aria-label="Yeni kategori adı" onChange={(e) => setName(e.target.value)} />
        <button className="btn" type="submit"><Plus size={15} /> Ekle</button>
      </form>
    </div>
  );
};
