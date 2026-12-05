import { useRef } from 'react';
import {
  CalendarPlus, FileDown, FileImage, FileJson, FileSpreadsheet, Image as ImageIcon, Loader2, Printer,
  RotateCcw, Save, ShieldCheck, Trash2, Upload, Ruler, Info
} from 'lucide-react';
import { Seg, Switch, SectionTitle } from './ui';
import { PAPERS, MARGINS, BINDINGS } from '../../lib/style';
import { DPI_OPTIONS } from '../../print/output';

export const PrintTab = ({
  data, setData, doc, busy, dpi, setDpi, onExport, onPrint, onImportFile, onNewBlank, onLoadSample,
  autosave, setAutosave, onClearStored
}) => {
  const fileRef = useRef(null);
  const { meta } = data;
  const set = (p) => setData((d) => ({ ...d, meta: { ...d.meta, ...p } }));
  const anyBusy = !!busy;
  const pages = doc.pages.length;

  return (
    <>
      <div className="sec">
        <SectionTitle icon={FileDown} right={<span className="pill">{pages} sayfa</span>}>Çıktı al</SectionTitle>
        <div className="export-grid">
          <button type="button" className="export-main primary" disabled={anyBusy} onClick={() => onExport('pdf')}>
            {busy === 'pdf' ? <Loader2 size={22} className="spin" /> : <FileDown size={22} />}
            PDF indir
            <small>{busy === 'pdf' ? 'Hazırlanıyor…' : 'Vektör, yazıcıda keskin'}</small>
          </button>
          <button type="button" className="export-main" disabled={anyBusy} onClick={onPrint}>
            <Printer size={22} />
            Yazdır
            <small>Tarayıcı ile</small>
          </button>
        </div>
        <div className="row3">
          <button type="button" className="btn sm" disabled={anyBusy} onClick={() => onExport('png')}>
            {busy === 'png' ? <Loader2 size={14} className="spin" /> : <ImageIcon size={14} />} PNG
          </button>
          <button type="button" className="btn sm" disabled={anyBusy} onClick={() => onExport('jpeg')}>
            {busy === 'jpeg' ? <Loader2 size={14} className="spin" /> : <FileImage size={14} />} JPEG
          </button>
          <select className="select-sm" value={dpi} onChange={(e) => setDpi(Number(e.target.value))} aria-label="Görsel çözünürlüğü">
            {DPI_OPTIONS.map((v) => <option key={v} value={v}>{v} dpi</option>)}
          </select>
        </div>
        <p className="hint">PNG ve JPEG, önizlemede seçili sayfayı indirir. Ekran duvar kâğıdı için 150 dpi, baskı için 300 dpi yeterlidir.</p>
      </div>

      <div className="sec">
        <SectionTitle icon={Ruler}>Kâğıt</SectionTitle>
        <div className="field">
          <span>Boyut</span>
          <Seg label="Kâğıt boyutu" value={meta.paper} onChange={(v) => set({ paper: v, ...(v !== 'A5' ? { twoUp: false } : null) })} options={Object.entries(PAPERS).map(([k, p]) => ({ value: k, label: p.label }))} />
        </div>
        <div className="field">
          <span>Yön</span>
          <Seg label="Sayfa yönü" value={meta.orientation} onChange={(v) => set({ orientation: v })} options={[{ value: 'landscape', label: 'Yatay' }, { value: 'portrait', label: 'Dikey' }]} />
        </div>
        <div className="field">
          <span>Kenar boşluğu</span>
          <Seg label="Kenar boşluğu" value={meta.margin} onChange={(v) => set({ margin: v })} options={Object.entries(MARGINS).map(([k, m]) => ({ value: k, label: m.label }))} />
        </div>
        <div className="field">
          <span>Delgeç / ciltleme payı</span>
          <Seg label="Ciltleme payı" value={meta.binding} onChange={(v) => set({ binding: v })} options={Object.entries(BINDINGS).map(([k, l]) => ({ value: k, label: l }))} />
        </div>
        {meta.binding === 'left' && <Switch checked={meta.duplex} onChange={(v) => set({ duplex: v })}>Çift taraflı baskı (pay tek ve çift sayfada karşılıklı)</Switch>}
        {meta.paper === 'A5' && <Switch checked={meta.twoUp} onChange={(v) => set({ twoUp: v })}>A4’e iki A5 yan yana (kesim işaretli)</Switch>}
        <Switch checked={meta.appendix} onChange={(v) => set({ appendix: v })}>Sona “Ayrıntılı liste” sayfaları ekle</Switch>
      </div>

      <div className="sec">
        <SectionTitle icon={CalendarPlus}>Başka formatlar</SectionTitle>
        <div className="row3">
          <button type="button" className="btn sm" disabled={anyBusy} onClick={() => onExport('ics')} title="Google / Apple / Outlook Takvim; tekrarlar korunur"><CalendarPlus size={14} /> ICS</button>
          <button type="button" className="btn sm" disabled={anyBusy} onClick={() => onExport('csv')} title="Excel / Google Sheets"><FileSpreadsheet size={14} /> CSV</button>
          <button type="button" className="btn sm" disabled={anyBusy} onClick={() => onExport('json')} title="Yedekle ve sonra geri yükle"><FileJson size={14} /> JSON</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImportFile(f); e.target.value = ''; }} />
        <button type="button" className="btn block" onClick={() => fileRef.current?.click()}><Upload size={15} /> Yedek yükle (JSON)</button>
      </div>

      <div className="sec">
        <SectionTitle icon={Save}>Veriler</SectionTitle>
        <Switch checked={autosave} onChange={setAutosave}>Bu cihazda otomatik kaydet</Switch>
        <p className="hint">Açıkken planınız yalnızca bu tarayıcıda saklanır ve sayfayı yenileyince kaybolmaz. Kapalıysa hiçbir şey saklanmaz.</p>
        <div className="row2">
          <button type="button" className="btn sm" onClick={onNewBlank}><RotateCcw size={14} /> Boş plan</button>
          <button type="button" className="btn sm" onClick={onLoadSample}>Örnek plan</button>
        </div>
        <button type="button" className="btn sm danger block" onClick={onClearStored}><Trash2 size={14} /> Bu cihazdaki kayıtlı veriyi sil</button>
      </div>

      <div className="tip-card">
        <Info size={18} />
        <div>
          <b>Yazıcıda doğru boyut için</b>
          <p>Yazdırma penceresinde ölçeği <b>%100 / Gerçek boyut</b>, kenar boşluklarını <b>Yok</b> seçin. En güvenilir yol PDF’i indirip PDF okuyucudan yazdırmaktır.</p>
        </div>
      </div>

      <div className="privacy-card">
        <ShieldCheck size={18} />
        <div><b>Ücretsiz ve veri toplamaz.</b> Hesap, sunucu ya da takip yok. Girdiğiniz her şey yalnızca sizin cihazınızda kalır.</div>
      </div>
    </>
  );
};
