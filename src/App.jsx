import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Eye, Gift, Pencil } from 'lucide-react';

import { Header } from './components/Header';
import { Panel } from './components/Panel/Panel';
import { Stage } from './components/Stage/Stage';
import { PrintRoot } from './components/Stage/PrintRoot';
import { About, Footer } from './components/About';
import { UsageModal, DisclaimerModal, LinksModal, BookmarkModal } from './components/Modals/Modals';

import { buildBlankData, buildDefaultData } from './lib/defaults';
import { clearStoredData, loadData, loadPrefs, sanitizeData, saveData, savePrefs } from './lib/storage';
import { exportCsv, exportIcs, exportJson, fileBase } from './lib/exporters';
import { todayKey } from './lib/dates';
import { useHistory } from './lib/history';
import { buildDocument } from './print/document';
import { facesIn } from './print/render/pdf';
import { downloadImage, downloadPdf, preloadFaces } from './print/output';

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

const initialTheme = (prefs) => {
  if (prefs.theme) return prefs.theme;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

const isTyping = (el) => !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

export default function App() {
  const [prefs, setPrefs] = useState(loadPrefs);
  const { data, setData, undo, canUndo } = useHistory(loadData);
  const [today, setToday] = useState(todayKey);
  const [theme, setTheme] = useState(() => initialTheme(loadPrefs()));
  const [tab, setTab] = useState('plan');
  const [mobileView, setMobileView] = useState('edit');
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(null);
  const [dpi, setDpi] = useState(300);
  const [index, setIndex] = useState(0);
  const [printing, setPrinting] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const deferred = useDeferredValue(data);
  const doc = useMemo(() => buildDocument(deferred, { today }), [deferred, today]);
  const docRef = useRef(doc);
  const dataRef = useRef(data);
  useEffect(() => { docRef.current = doc; dataRef.current = data; });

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
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme);
  }, [theme]);

  // Sekme günler sonra tekrar açılırsa "bugün" güncellenir
  useEffect(() => {
    const refresh = () => setToday(todayKey());
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  // Yazı tipleri hazır olsun: ilk çizimde yedek yazı tipine düşülmesin
  useEffect(() => { preloadFaces(facesIn(doc.pages)); }, [doc]);

  /* ─── Geri al ─── */
  const onUndo = useCallback(() => { undo(); notify('Geri alındı.'); }, [undo, notify]);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !isTyping(e.target)) {
        e.preventDefault();
        onUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onUndo]);

  /* ─── Yazdırma: sayfalar yalnızca yazdırma sırasında oluşturulur ─── */
  useEffect(() => {
    let title = '';
    const before = () => {
      title = document.title;
      document.title = fileBase(dataRef.current.meta); // yazdırma penceresi bu adı dosya adı olarak önerir
      flushSync(() => setPrinting(true));
    };
    const after = () => {
      if (title) document.title = title;
      setPrinting(false);
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);

  const onPrint = async () => {
    await preloadFaces(facesIn(docRef.current.pages));
    window.print();
  };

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
      setBusy(kind);
      const current = deferred === data ? doc : buildDocument(data, { today });
      if (kind === 'pdf') {
        await downloadPdf(current, data.meta);
        notify(`PDF indirildi (${current.pages.length} sayfa).`);
      } else {
        const actual = await downloadImage(current, Math.min(index, current.pages.length - 1), data.meta, { format: kind, dpi });
        notify(`${kind === 'png' ? 'PNG' : 'JPEG'} indirildi (${actual} dpi).`);
      }
    } catch (err) {
      console.error(err);
      notify('Çıktı oluşturulamadı. Çözünürlüğü düşürüp tekrar deneyin.');
    } finally {
      setBusy(null);
    }
  };

  /* ─── İçe aktarma / sıfırlama (geri alınabilir) ─── */
  const onImportFile = async (file) => {
    if (file.size > MAX_IMPORT_BYTES) { notify('Dosya çok büyük (en fazla 5 MB).'); return; }
    try {
      const parsed = sanitizeData(JSON.parse(await file.text()));
      if (!parsed) { notify('Geçersiz yedek dosyası.'); return; }
      setData(() => parsed);
      notify('Yedek yüklendi.');
    } catch {
      notify('Dosya okunamadı. Planlarken’den indirilen bir JSON seçin.');
    }
  };

  const onNewBlank = () => {
    if (window.confirm('Mevcut plan silinip boş bir plan açılacak. Devam edilsin mi?')) {
      setData((d) => ({ ...buildBlankData(), style: d.style }));
      setTab('plan');
      notify('Boş plan açıldı. “Geri al” ile önceki plana dönebilirsiniz.');
    }
  };
  const onLoadSample = () => {
    if (window.confirm('Mevcut plan silinip örnek plan yüklenecek. Devam edilsin mi?')) {
      setData(() => buildDefaultData());
      notify('Örnek plan yüklendi.');
    }
  };
  const onClearStored = () => {
    if (window.confirm('Bu tarayıcıdaki kayıtlı plan silinsin mi? (Ekrandaki plan sayfa yenilenene kadar açık kalır.)')) {
      clearStoredData();
      notify('Kayıtlı veri silindi.');
    }
  };

  const showView = (v) => {
    setMobileView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const printProps = {
    doc, busy, dpi, setDpi, onExport, onPrint, onImportFile, onNewBlank, onLoadSample,
    autosave: prefs.autosave, setAutosave, onClearStored
  };

  return (
    <>
      <div className={`app ${mobileView === 'edit' ? 'm-hide-stage' : 'm-hide-panel'}`}>
        <Header theme={theme} onToggleTheme={toggleTheme} onOpen={setModal} />

        <div className="mobile-note"><Gift size={14} aria-hidden="true" /> Ücretsiz · Hesap yok · Verileriniz yalnızca cihazınızda</div>

        <div className="layout">
          <Panel tab={tab} setTab={setTab} data={data} setData={setData} today={today} notify={notify} printProps={printProps} />
          <Stage
            data={data} setData={setData} doc={doc} today={today} undo={onUndo} canUndo={canUndo} busy={busy}
            onPrint={onPrint} onPdf={() => onExport('pdf')} notify={notify} index={index} setIndex={setIndex}
          />
        </div>

        <About />
        <Footer />

        <nav className="mobile-bar" aria-label="Görünüm">
          <button type="button" className={mobileView === 'edit' ? 'on' : ''} onClick={() => showView('edit')}><Pencil size={16} /> Düzenle</button>
          <button type="button" className={mobileView === 'preview' ? 'on' : ''} onClick={() => showView('preview')}><Eye size={16} /> Önizleme</button>
        </nav>

        <UsageModal open={modal === 'usage'} onClose={() => setModal(null)} />
        <DisclaimerModal open={modal === 'disclaimer'} onClose={() => setModal(null)} />
        <LinksModal open={modal === 'links'} onClose={() => setModal(null)} />
        <BookmarkModal open={modal === 'bookmark'} onClose={() => setModal(null)} />

        {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
      </div>
      <PrintRoot doc={doc} active={printing} />
    </>
  );
}
