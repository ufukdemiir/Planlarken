import { createPortal } from 'react-dom';
import { SheetSvg } from '../../print/render/SheetSvg';

/**
 * Tarayıcının yazdırma penceresi için sayfalar. Yalnızca yazdırma sırasında oluşturulur;
 * `@page` kâğıt boyutunu belgeye göre ayarlar, kenar boşluğu sıfırdır (boşlukları sayfa kendisi çizer).
 */
export const PrintRoot = ({ doc, active }) => {
  if (!active) return null;
  const { w, h } = doc.paper;
  return createPortal(
    <div id="print-root">
      <style>{`@page { size: ${w}mm ${h}mm; margin: 0; }
        #print-root .print-page { width: ${w}mm; height: ${h - 0.1}mm; }`}</style>
      {doc.pages.map((page, i) => (
        <div className="print-page" key={i}>
          <SheetSvg sheet={page.sheet} />
        </div>
      ))}
    </div>,
    document.body
  );
};
