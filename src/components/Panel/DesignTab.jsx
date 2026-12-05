import { useDeferredValue } from 'react';
import { AlignCenter, AlignLeft, AlignRight, Eye, Palette, SlidersHorizontal, Type, Leaf, LayoutList } from 'lucide-react';
import { Field, Seg, Switch, SectionTitle } from './ui';
import { Thumb } from '../Thumb';
import { THEMES, ACCENTS, FONTS, TEXT_SIZES, BORDER_STYLES, PATTERNS, defaultStyle } from '../../lib/style';
import { resolveView } from '../../lib/views';

export const DesignTab = ({ data, setData, today }) => {
  const st = { ...defaultStyle, ...data.style, modules: { ...defaultStyle.modules, ...data.style.modules } };
  const deferred = useDeferredValue(data);
  const set = (patch) => setData((d) => ({ ...d, style: { ...d.style, ...patch } }));
  const theme = THEMES[st.themeId] || THEMES.minimalist;
  const currentAccent = (st.accent || theme.accent).toUpperCase();
  const isPreset = ACCENTS.some((a) => a.value.toUpperCase() === currentAccent);
  const view = resolveView(data.meta);

  return (
    <>
      <div className="sec">
        <SectionTitle icon={Palette}>Şablon</SectionTitle>
        <div className="theme-grid" role="radiogroup" aria-label="Şablon">
          {Object.entries(THEMES).map(([id, t]) => (
            <button
              key={id} type="button" role="radio" aria-checked={st.themeId === id}
              className={`theme-card${st.themeId === id ? ' on' : ''}`} onClick={() => set({ themeId: id, accent: null })}
            >
              <Thumb data={deferred} today={today} patch={{ style: { themeId: id, accent: null, inkSaver: false } }} />
              <b>{t.label}</b>
              <small>{t.desc}</small>
            </button>
          ))}
        </div>
        <p className="hint">Şablon seçmek vurgu rengini şablonun varsayılanına döndürür.</p>
      </div>

      <div className="sec">
        <SectionTitle icon={Palette}>Vurgu rengi</SectionTitle>
        <div className="swatches" role="radiogroup" aria-label="Vurgu rengi">
          {ACCENTS.map((a) => (
            <button
              key={a.value} type="button" role="radio" aria-checked={currentAccent === a.value.toUpperCase()}
              className={`swatch${currentAccent === a.value.toUpperCase() ? ' on' : ''}`}
              style={{ background: a.value }} title={a.label} aria-label={a.label} onClick={() => set({ accent: a.value })}
            />
          ))}
          <span className={`swatch custom${!isPreset ? ' on' : ''}`} title="Özel renk">
            <input type="color" value={currentAccent} aria-label="Özel vurgu rengi" onChange={(e) => set({ accent: e.target.value.toUpperCase() })} />
          </span>
        </div>
      </div>

      <div className="sec">
        <SectionTitle icon={Type}>Yazı</SectionTitle>
        <div className="row2">
          <Field label="Başlık yazı tipi">
            <select value={st.titleFont} onChange={(e) => set({ titleFont: e.target.value })}>
              <option value="theme">Şablona göre</option>
              {Object.entries(FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
            </select>
          </Field>
          <Field label="Metin yazı tipi">
            <select value={st.bodyFont} onChange={(e) => set({ bodyFont: e.target.value })}>
              <option value="theme">Şablona göre</option>
              {Object.entries(FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
            </select>
          </Field>
        </div>
        <div className="field">
          <span>Yazı boyutu</span>
          <Seg label="Yazı boyutu" value={st.textSize} onChange={(v) => set({ textSize: v })} options={Object.entries(TEXT_SIZES).map(([k, s]) => ({ value: k, label: s.label }))} />
        </div>
        <div className="field">
          <span>Başlık hizası</span>
          <Seg
            label="Başlık hizası" value={st.titleAlign} onChange={(v) => set({ titleAlign: v })}
            options={[
              { value: 'left', label: 'Sol', icon: <AlignLeft size={14} /> },
              { value: 'center', label: 'Orta', icon: <AlignCenter size={14} /> },
              { value: 'right', label: 'Sağ', icon: <AlignRight size={14} /> }
            ]}
          />
        </div>
      </div>

      <div className="sec">
        <SectionTitle icon={SlidersHorizontal}>Çizgi ve zemin</SectionTitle>
        <div className="row2">
          <Field label="Çizgi stili">
            <select value={st.borderStyle} onChange={(e) => set({ borderStyle: e.target.value })}>
              <option value="theme">Şablona göre</option>
              {Object.entries(BORDER_STYLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Yazma alanı deseni">
            <select value={st.pattern} onChange={(e) => set({ pattern: e.target.value })}>
              {Object.entries(PATTERNS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
        </div>
        <Field label={`Sayfa altına elle yazma çizgileri: ${st.writeArea === 0 ? 'yok' : st.writeArea}`}>
          <input type="range" min={0} max={12} step={1} value={st.writeArea} onChange={(e) => set({ writeArea: Number(e.target.value) })} className="range" />
        </Field>
        <Switch checked={st.inkSaver} onChange={(v) => set({ inkSaver: v })}>
          <span className="inline-ic"><Leaf size={14} /> Mürekkep tasarrufu (renkleri açar)</span>
        </Switch>
      </div>

      <div className="sec">
        <SectionTitle icon={Eye}>Sayfada göster</SectionTitle>
        <Switch checked={st.showHolidays} onChange={(v) => set({ showHolidays: v })}>Resmî tatiller ve bayramlar</Switch>
        <Switch checked={st.highlightWeekend} onChange={(v) => set({ highlightWeekend: v })}>Hafta sonu vurgusu</Switch>
        <Switch checked={st.showNotes} onChange={(v) => set({ showNotes: v })}>Notlar</Switch>
        <Switch checked={st.showDone} onChange={(v) => set({ showDone: v })}>Tamamlananlar (üstü çizili)</Switch>
        <Switch checked={st.markPast} onChange={(v) => set({ markPast: v })}>Geçen zamanı tara (yıl tablosu)</Switch>
        <Switch checked={st.showLegend} onChange={(v) => set({ showLegend: v })}>Kategori göstergesi</Switch>
        <Switch checked={st.showFooter} onChange={(v) => set({ showFooter: v })}>Alt bilgi ve sayfa numarası</Switch>
      </div>

      {view === 'day' && (
        <div className="sec">
          <SectionTitle icon={LayoutList}>Gün sayfası bölümleri</SectionTitle>
          <Switch checked={st.modules.priorities} onChange={(v) => set({ modules: { ...st.modules, priorities: v } })}>Öncelikler</Switch>
          <Switch checked={st.modules.todos} onChange={(v) => set({ modules: { ...st.modules, todos: v } })}>Yapılacaklar</Switch>
          <Switch checked={st.modules.habits} onChange={(v) => set({ modules: { ...st.modules, habits: v } })}>Alışkanlıklar</Switch>
          <Switch checked={st.modules.notes} onChange={(v) => set({ modules: { ...st.modules, notes: v } })}>Not alanı</Switch>
        </div>
      )}
    </>
  );
};
