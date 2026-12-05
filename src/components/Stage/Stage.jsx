import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileDown, Loader2, Printer, Undo2, FileText } from 'lucide-react';
import { SheetSvg } from '../../print/render/SheetSvg';
import { preflight } from '../../print/preflight';
import { periodLabel, shiftRange, spanText } from '../../lib/dates';
import { Preflight } from './Preflight';

const PX_PER_MM = 96 / 25.4;
const ZOOMS = [
  { id: 'fit', label: 'Sığdır' },
  { id: 'width', label: 'Genişliğe sığdır' },
  { id: 'real', label: 'Gerçek boyut' }
];

/** Dar ekranda önizleme sayfanın genişliğine göre büyür, alt alta kaydırılır */
const useStacked = () => {
  const query = '(max-width: 960px)';
  const [stacked, setStacked] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const read = () => setStacked(mq.matches);
    mq.addEventListener('change', read);
    return () => mq.removeEventListener('change', read);
  }, []);
  return stacked;
};

const useSize = (ref) => {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const read = () => setSize({ w: node.clientWidth, h: node.clientHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);
  return size;
};

export const Stage = ({ data, setData, doc, today, undo, canUndo, busy, onPrint, onPdf, notify, index, setIndex }) => {
  const { meta, style } = data;
  const [zoom, setZoom] = useState('fit');
  const frameRef = useRef(null);
  const size = useSize(frameRef);
  const stacked = useStacked();

  const count = doc.pages.length;
  const at = Math.min(index, count - 1);
  const page = doc.pages[at];
  const checks = useMemo(() => preflight(data, doc), [data, doc]);

  // Aralık değişince ilk sayfaya dön
  useEffect(() => { setIndex(0); }, [meta.startDate, meta.endDate, meta.view, meta.split, setIndex]);

  const apply = (action) => setData((d) => ({
    ...d,
    meta: { ...d.meta, ...action.meta },
    style: { ...d.style, ...action.style }
  }));

  const shift = (dir) => setData((d) => ({ ...d, meta: { ...d.meta, ...shiftRange(d.meta.startDate, d.meta.endDate, dir) } }));
  const toToday = () => setData((d) => {
    let { startDate, endDate } = d.meta;
    if (startDate <= today && endDate >= today) return d;
    const dir = today > endDate ? 1 : -1;
    for (let i = 0; i < 800 && !(startDate <= today && endDate >= today); i++) {
      ({ startDate, endDate } = shiftRange(startDate, endDate, dir));
    }
    return { ...d, meta: { ...d.meta, startDate, endDate } };
  });

  const { w, h } = page.sheet;
  const pad = 36;
  const availW = Math.max(120, size.w - pad);
  const availH = Math.max(120, size.h - pad);
  const mode = stacked && zoom === 'fit' ? 'width' : zoom;
  const k = mode === 'real' ? PX_PER_MM
    : mode === 'width' ? availW / w
      : Math.min(availW / w, availH / h);
  const pageStyle = { width: Math.round(w * k), height: Math.round(h * k) };
  const containsToday = meta.startDate <= today && meta.endDate >= today;

  return (
    <section className="stage" aria-label="Sayfa önizlemesi">
      <div className="stage-bar">
        <div className="period">
          <button type="button" className="icon-btn sm" onClick={() => shift(-1)} aria-label="Önceki dönem" title="Önceki dönem"><ChevronLeft size={18} /></button>
          <div className="period-label" aria-live="polite">
            <b>{periodLabel(meta.startDate, meta.endDate)}</b>
            <small>{spanText(meta.startDate, meta.endDate)}</small>
          </div>
          <button type="button" className="icon-btn sm" onClick={() => shift(1)} aria-label="Sonraki dönem" title="Sonraki dönem"><ChevronRight size={18} /></button>
          <button type="button" className="btn sm" onClick={toToday} disabled={containsToday} title="Bugünü içeren döneme git">Bugün</button>
        </div>

        <div className="stage-tools">
          <button
            type="button" className={`chip-toggle${style.blank ? ' on' : ''}`} aria-pressed={style.blank}
            title="İçeriği gizle; çıktıyı elle doldurmak için boş sayfa"
            onClick={() => setData((d) => ({ ...d, style: { ...d.style, blank: !d.style.blank } }))}
          >
            <FileText size={14} /> Boş sayfa
          </button>
          <button type="button" className="icon-btn sm" onClick={undo} disabled={!canUndo} aria-label="Geri al" title="Geri al (Ctrl+Z)"><Undo2 size={16} /></button>
          <button type="button" className="btn" onClick={onPrint} disabled={!!busy} aria-label="Yazdır"><Printer size={16} /> <span className="lbl-hide">Yazdır</span></button>
          <button type="button" className="btn primary" onClick={onPdf} disabled={!!busy}>
            {busy === 'pdf' ? <Loader2 size={16} className="spin" /> : <FileDown size={16} />} PDF indir
          </button>
        </div>
      </div>

      <Preflight checks={checks} onApply={(a) => { apply(a); notify?.('Düzenlendi.'); }} />

      <div className={`frame zoom-${mode}`} ref={frameRef}>
        <div className="paper" style={pageStyle}>
          <SheetSvg sheet={page.sheet} title={`Sayfa ${at + 1} / ${count}: ${page.label}`} />
        </div>
      </div>

      <div className="pager">
        <div className="pager-nav">
          <button type="button" className="icon-btn sm" disabled={at === 0} onClick={() => setIndex(at - 1)} aria-label="Önceki sayfa"><ChevronLeft size={16} /></button>
          {count > 1 ? (
            <select value={at} onChange={(e) => setIndex(Number(e.target.value))} aria-label="Sayfa seç">
              {doc.pages.map((p, i) => <option key={i} value={i}>{i + 1} / {count} · {p.label}</option>)}
            </select>
          ) : <span className="pager-single">Tek sayfa · {doc.paper.w > doc.paper.h ? 'yatay' : 'dikey'}</span>}
          <button type="button" className="icon-btn sm" disabled={at >= count - 1} onClick={() => setIndex(at + 1)} aria-label="Sonraki sayfa"><ChevronRight size={16} /></button>
        </div>
        <select className="zoom-select" value={zoom} onChange={(e) => setZoom(e.target.value)} aria-label="Yakınlaştırma">
          {ZOOMS.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
        </select>
      </div>
    </section>
  );
};
