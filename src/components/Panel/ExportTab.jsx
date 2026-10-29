import { useRef } from 'react';
import {
  CalendarPlus, Download, FileImage, FileJson, FileSpreadsheet, FileText, Image as ImageIcon, Loader2,
  Printer, RotateCcw, ShieldCheck, Trash2, Upload, Save
} from 'lucide-react';
import { Field, Switch, SectionTitle } from './ui';

const MainBtn = ({ kind, icon: Icon, title, sub, primary, busy, onExport }) => (
  <button type="button" className={`export-main${primary ? ' primary' : ''}`} disabled={!!busy} onClick={() => onExport(kind)}>
    {busy === kind ? <Loader2 size={22} className="spin" /> : <Icon size={22} />}
    {title}
    <small>{busy === kind ? 'Hazırlanıyor…' : sub}</small>
  </button>
);

export const ExportTab = ({
  busy, pages, scale, setScale, onExport, onPrint, onImportFile, onNewBlank, onLoadSample,
  autosave, setAutosave, onClearStored
}) => {
  const fileRef = useRef(null);
  const anyBusy = !!busy;

  return (
    <>
      <div className="sec">
        <SectionTitle icon={Download} right={pages > 1 ? <span className="pill">{pages} sayfa</span> : null}>Çıktı al</SectionTitle>
        <div className="export-grid">
          <MainBtn kind="pdf" icon={FileText} title="PDF" sub="Yazdırmaya hazır" primary busy={busy} onExport={onExport} />
          <MainBtn kind="png" icon={ImageIcon} title="PNG" sub="Net, yüksek çözünürlük" busy={busy} onExport={onExport} />
          <MainBtn kind="jpeg" icon={FileImage} title="JPEG" sub="Küçük dosya" busy={busy} onExport={onExport} />
          <button type="button" className="export-main" disabled={anyBusy} onClick={onPrint}>
            <Printer size={22} />
            Yazdır
            <small>Tarayıcı ile</small>
          </button>
        </div>
        <Field label="Görsel çözünürlüğü">
          <select value={scale} onChange={(e) => setScale(Number(e.target.value))}>
            <option value={2}>Standart (2×) — hızlı, ekran için</option>
            <option value={3}>Yüksek (3×) — baskı için önerilir</option>
            <option value={4}>Çok yüksek (4×) — büyük baskı / poster</option>
          </select>
        </Field>
        <p className="hint">
          PDF, PNG ve JPEG çıktıları tamamen tarayıcınızda üretilir. Uzun planlar PDF'te otomatik olarak birden çok sayfaya bölünür.
        </p>
      </div>

      <div className="sec">
        <SectionTitle icon={CalendarPlus}>Başka formatlar</SectionTitle>
        <div className="row3">
          <button type="button" className="btn sm" disabled={anyBusy} onClick={() => onExport('ics')} title="Google / Apple / Outlook Takvim"><CalendarPlus size={14} /> ICS</button>
          <button type="button" className="btn sm" disabled={anyBusy} onClick={() => onExport('csv')} title="Excel / Google Sheets"><FileSpreadsheet size={14} /> CSV</button>
          <button type="button" className="btn sm" disabled={anyBusy} onClick={() => onExport('json')} title="Yedekle ve sonra geri yükle"><FileJson size={14} /> JSON</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImportFile(f); e.target.value = ''; }} />
        <button type="button" className="btn block" onClick={() => fileRef.current?.click()}>
          <Upload size={15} /> Yedek yükle (JSON)
        </button>
      </div>

      <div className="sec">
        <SectionTitle icon={Save}>Veriler</SectionTitle>
        <Switch checked={autosave} onChange={setAutosave}>Bu cihazda otomatik kaydet</Switch>
        <p className="hint">
          Açıkken planınız yalnızca bu tarayıcıda (localStorage) saklanır ve sayfayı yenileyince kaybolmaz. Kapalıysa hiçbir şey saklanmaz.
        </p>
        <div className="row2">
          <button type="button" className="btn sm" onClick={onNewBlank}><RotateCcw size={14} /> Boş plan</button>
          <button type="button" className="btn sm" onClick={onLoadSample}>Örnek plan</button>
        </div>
        <button type="button" className="btn sm danger block" onClick={onClearStored}><Trash2 size={14} /> Bu cihazdaki kayıtlı veriyi sil</button>
      </div>

      <div className="privacy-card">
        <ShieldCheck size={18} />
        <div>
          <b>Ücretsiz ve veri toplamaz.</b> Hesap, sunucu ya da takip yok. Girdiğiniz her şey yalnızca sizin cihazınızda kalır.
        </div>
      </div>
    </>
  );
};
