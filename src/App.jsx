import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Gift, Pencil } from 'lucide-react';

import { Header } from './components/Header';
import { Panel } from './components/Panel/Panel';
import { Preview } from './components/Canvas/Preview';
import { About, Footer } from './components/About';
import { UsageModal, DisclaimerModal, LinksModal, BookmarkModal } from './components/Modals/Modals';

import { buildBlankData, buildDefaultData } from './lib/defaults';
import { clearStoredData, loadData, loadPrefs, sanitizeData, saveData, savePrefs } from './lib/storage';
import { exportCsv, exportIcs, exportImage, exportJson, exportPdf } from './lib/exporters';
import { getPageSize, THEMES } from './lib/style';

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

const initialTheme = (prefs) => {
  if (prefs.theme) return prefs.theme;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export default function App() {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [data, setData] = useState(loadData);
  const [theme, setTheme] = useState(() => initialTheme(loadPrefs()));
  const [tab, setTab] = useState('plan');
  const [mobileView, setMobileView] = useState('edit');
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(null);
  const [scale, setScale] = useState(3);
  const [pages, setPages] = useState(1);
  const [toast, setToast] = useState('');
  const pageRef = useRef(null);
  const toastTimer = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  }, []);

  // Otomatik kayıt (yalnızca kullanıcı izin verdiyse, yalnızca bu tarayıcıya)
  useEffect(() => {
    if (prefs.autosave) saveData(data);
  }, [data, prefs.autosave]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme);
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    const p = { ...prefs, theme: next };
    setPrefs(p);
    savePrefs(p);
  };

  const setAutosave = (on) => {
    const p = { ...prefs, autosave: on };
    setPrefs(p);
    savePrefs(p);
    if (!on) clearStoredData();
    notify(on ? 'Otomatik kayıt açıldı (yalnızca bu tarayıcıda).' : 'Otomatik kayıt kapatıldı; kayıtlı veri silindi.');
  };

  /* ─── Dışa aktarma ─── */
  const onExport = async (kind) => {
    try {
      if (kind === 'json') { exportJson(data); return; }
      if (kind === 'csv') { if (!exportCsv(data)) notify('Dışa aktarılacak görev ya da not yok.'); return; }
      if (kind === 'ics') { if (!exportIcs(data)) notify('Takvime aktarılacak görev ya da not yok.'); return; }
      const root = pageRef.current;
      if (!root) { notify('Önizleme hazır değil, lütfen tekrar deneyin.'); return; }
      setBusy(kind);
      if (kind === 'pdf') await exportPdf(root, data, scale);
      else await exportImage(root, data, kind, scale);
      notify(kind === 'pdf' ? 'PDF indirildi.' : kind === 'png' ? 'PNG indirildi.' : 'JPEG indirildi.');
    } catch (err) {
      console.error(err);
      notify('Çıktı oluşturulamadı. Çözünürlüğü düşürüp tekrar deneyin.');
    } finally {
      setBusy(null);
    }
  };

  const onPrint = () => window.print();

  /* ─── İçe aktarma / sıfırlama ─── */
  const onImportFile = async (file) => {
    if (file.size > MAX_IMPORT_BYTES) { notify('Dosya çok büyük (en fazla 5 MB).'); return; }
    try {
      const parsed = sanitizeData(JSON.parse(await file.text()));
      if (!parsed) { notify('Geçersiz yedek dosyası.'); return; }
      setData(parsed);
      notify('Yedek yüklendi.');
    } catch {
      notify('Dosya okunamadı. Planlarken’den indirilen bir JSON seçin.');
    }
  };

  const onNewBlank = () => {
    if (window.confirm('Mevcut plan silinip boş bir plan açılacak. Devam edilsin mi?')) {
      const blank = buildBlankData();
      setData({ ...blank, style: data.style });
      setTab('plan');
    }
  };
  const onLoadSample = () => {
    if (window.confirm('Mevcut plan silinip örnek plan yüklenecek. Devam edilsin mi?')) {
      setData(buildDefaultData());
    }
  };
  const onClearStored = () => {
    if (window.confirm('Bu tarayıcıdaki kayıtlı plan silinsin mi? (Ekrandaki plan sayfa yenilenene kadar açık kalır.)')) {
      clearStoredData();
      notify('Kayıtlı veri silindi.');
    }
  };

  const size = getPageSize(data.meta);
  const pageBg = (THEMES[data.style.themeId] || THEMES.minimalist).bg;
  const exportProps = {
    busy, pages, scale, setScale, onExport, onPrint, onImportFile, onNewBlank, onLoadSample,
    autosave: prefs.autosave, setAutosave, onClearStored
  };

  const showView = (v) => {
    setMobileView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={mobileView === 'edit' ? 'm-hide-stage' : 'm-hide-panel'}>
      {/* Yazdırma kâğıdı: tarayıcı yazdırma penceresi seçili boyut ve yönü kullanır */}
      <style>{`
        @page { size: ${size.wMm}mm ${size.hMm}mm; margin: ${pages > 1 ? '8mm 0' : '0'}; }
        @media print {
          html, body { background: ${pageBg} !important; }
          #page-root { width: ${size.wMm}mm !important; min-height: ${pages > 1 ? 0 : size.hMm - 1}mm !important; }
        }
      `}</style>

      <Header theme={theme} onToggleTheme={toggleTheme} onOpen={setModal} />

      <div className="mobile-note no-print"><Gift size={14} aria-hidden="true" /> Ücretsiz · Hesap yok · Verileriniz yalnızca cihazınızda</div>

      <div className="layout">
        <Panel tab={tab} setTab={setTab} data={data} setData={setData} exportProps={exportProps} />
        <Preview data={data} pageRef={pageRef} onPages={setPages} />
      </div>

      <About />
      <Footer />

      <nav className="mobile-bar no-print" aria-label="Görünüm">
        <button type="button" className={mobileView === 'edit' ? 'on' : ''} onClick={() => showView('edit')}><Pencil size={16} /> Düzenle</button>
        <button type="button" className={mobileView === 'preview' ? 'on' : ''} onClick={() => showView('preview')}><Eye size={16} /> Önizleme</button>
      </nav>

      <UsageModal open={modal === 'usage'} onClose={() => setModal(null)} />
      <DisclaimerModal open={modal === 'disclaimer'} onClose={() => setModal(null)} />
      <LinksModal open={modal === 'links'} onClose={() => setModal(null)} />
      <BookmarkModal open={modal === 'bookmark'} onClose={() => setModal(null)} />

      {toast && <div className="toast no-print" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}
