import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { Page } from './Page';
import { getPageSize } from '../../lib/style';
import { computePages } from '../../lib/exporters';
import { resolveView, VIEW_LABELS, spanText, fmtRange } from '../../lib/dates';

const ZOOMS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5];

/**
 * Sayfayı kâğıt boyutunda (sabit piksel) çizer, ekrana sığacak şekilde ölçekler.
 * `pageRef` dışa aktarma için gerçek (ölçeksiz) sayfa öğesini gösterir.
 */
export const Preview = ({ data, pageRef, onPages }) => {
  const frameRef = useRef(null);
  const [frameW, setFrameW] = useState(900);
  const [pageH, setPageH] = useState(0);
  const [zoom, setZoom] = useState('fit');
  const [pages, setPages] = useState(1);
  const size = getPageSize(data.meta);

  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => {
      const cs = getComputedStyle(el);
      setFrameW(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Sayfa içeriği uzadıkça yüksekliği ve sayfa sayısını güncelle
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return undefined;
    const measure = () => {
      setPageH(el.offsetHeight);
      const n = computePages(el, size).length;
      setPages(n);
      onPages?.(n);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pageRef, size.wPx, size.hPx, onPages, data]); // eslint-disable-line react-hooks/exhaustive-deps

  const fitScale = Math.min(1, Math.max(0.2, frameW / size.wPx));
  const scale = zoom === 'fit' ? fitScale : zoom;
  const shownH = Math.max(pageH, size.hPx);

  const step = useCallback((dir) => {
    const cur = zoom === 'fit' ? fitScale : zoom;
    const next = dir > 0 ? ZOOMS.find((z) => z > cur + 0.01) : [...ZOOMS].reverse().find((z) => z < cur - 0.01);
    if (next) setZoom(next);
  }, [zoom, fitScale]);

  const view = resolveView(data.meta);

  return (
    <div className="stage">
      <div className="stage-bar no-print">
        <div className="meta">
          <b>{VIEW_LABELS[view]}</b>
          <span>·</span>
          <span>{fmtRange(data.meta.startDate, data.meta.endDate)}</span>
          <span>·</span>
          <span>{spanText(data.meta.startDate, data.meta.endDate)}</span>
          <span>·</span>
          <span>{data.meta.paper} {size.landscape ? 'Yatay' : 'Dikey'}{pages > 1 ? ` · ${pages} sayfa` : ''}</span>
        </div>
        <div className="zoom">
          <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => step(-1)} aria-label="Uzaklaştır" title="Uzaklaştır"><ZoomOut size={16} /></button>
          <button className="btn sm" onClick={() => setZoom('fit')} style={{ minWidth: 62 }} title="Ekrana sığdır">
            <Maximize2 size={13} /> {Math.round(scale * 100)}%
          </button>
          <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => step(1)} aria-label="Yakınlaştır" title="Yakınlaştır"><ZoomIn size={16} /></button>
        </div>
      </div>

      <div className="frame" ref={frameRef}>
        <div className="frame-in" style={{ width: size.wPx * scale, height: shownH * scale }}>
          <div className="scaler" style={{ width: size.wPx, transform: `scale(${scale})` }}>
            <Page ref={pageRef} data={data} />
          </div>
        </div>
      </div>
    </div>
  );
};
