import { AlignCenter, AlignLeft, AlignRight, Palette, SlidersHorizontal, Type, Eye } from 'lucide-react';
import { Field, Seg, Switch, SectionTitle } from './ui';
import {
  THEMES, ACCENTS, FONTS, TEXT_SIZES, BORDER_STYLES, PATTERNS, defaultStyle
} from '../../lib/style';

const ThemeCard = ({ id, t, on, onPick }) => (
  <button type="button" className={`theme-card${on ? ' on' : ''}`} onClick={() => onPick(id)} aria-pressed={on}>
    <span className="th-prev" style={{ background: t.bg }}>
      <i style={{ width: '58%', background: t.header === 'block' ? t.accent : t.text, height: 6 }} />
      <i style={{ width: '90%', background: t.border }} />
      <i style={{ width: '72%', background: t.accent, opacity: 0.85 }} />
    </span>
    <b>{t.label}</b>
    <small>{t.desc}</small>
  </button>
);

export const DesignTab = ({ data, setData }) => {
  const st = { ...defaultStyle, ...data.style };
  const set = (patch) => setData((d) => ({ ...d, style: { ...d.style, ...patch } }));
  const theme = THEMES[st.themeId] || THEMES.minimalist;
  const currentAccent = (st.accent || theme.accent).toUpperCase();
  const isPreset = ACCENTS.some((a) => a.value.toUpperCase() === currentAccent);

  return (
    <>
      <div className="sec">
        <SectionTitle icon={Palette}>Şablon</SectionTitle>
        <div className="theme-grid">
          {Object.entries(THEMES).map(([id, t]) => (
            <ThemeCard key={id} id={id} t={t} on={st.themeId === id} onPick={(v) => set({ themeId: v, accent: null })} />
          ))}
        </div>
        <p className="hint">Şablon seçmek vurgu rengini şablonun varsayılanına döndürür; sonra istediğiniz rengi seçebilirsiniz.</p>
      </div>

      <div className="sec">
        <SectionTitle icon={Palette}>Vurgu rengi</SectionTitle>
        <div className="swatches" role="radiogroup" aria-label="Vurgu rengi">
          {ACCENTS.map((a) => (
            <button
              key={a.value} type="button" role="radio" aria-checked={currentAccent === a.value.toUpperCase()}
              className={`swatch${currentAccent === a.value.toUpperCase() ? ' on' : ''}`}
              style={{ background: a.value }} title={a.label} aria-label={a.label}
              onClick={() => set({ accent: a.value })}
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
          <Seg
            label="Yazı boyutu" value={st.textSize} onChange={(v) => set({ textSize: v })}
            options={Object.entries(TEXT_SIZES).map(([k, s]) => ({ value: k, label: s.label }))}
          />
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
        <SectionTitle icon={SlidersHorizontal}>Çerçeve ve zemin</SectionTitle>
        <div className="row2">
          <Field label="Çizgi stili">
            <select value={st.borderStyle} onChange={(e) => set({ borderStyle: e.target.value })}>
              <option value="theme">Şablona göre</option>
              {Object.entries(BORDER_STYLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Zemin deseni">
            <select value={st.pattern} onChange={(e) => set({ pattern: e.target.value })}>
              {Object.entries(PATTERNS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
        </div>
        <Field label={`Elle yazma çizgileri: ${st.writeArea === 0 ? 'yok' : st.writeArea}`}>
          <input
            type="range" min={0} max={12} step={1} value={st.writeArea}
            onChange={(e) => set({ writeArea: Number(e.target.value) })}
            style={{ accentColor: 'var(--ui-accent)', padding: 0, border: 0, background: 'transparent' }}
          />
        </Field>
      </div>

      <div className="sec">
        <SectionTitle icon={Eye}>Sayfada göster</SectionTitle>
        <Switch checked={st.showLegend} onChange={(v) => set({ showLegend: v })}>Kategori göstergesi</Switch>
        <Switch checked={st.showNotes} onChange={(v) => set({ showNotes: v })}>Yapışkan notlar</Switch>
        <Switch checked={st.showDone} onChange={(v) => set({ showDone: v })}>Tamamlananlar (üstü çizili)</Switch>
        <Switch checked={st.highlightWeekend} onChange={(v) => set({ highlightWeekend: v })}>Hafta sonu vurgusu</Switch>
        <Switch checked={st.showFooter} onChange={(v) => set({ showFooter: v })}>Alt bilgi</Switch>
      </div>
    </>
  );
};
