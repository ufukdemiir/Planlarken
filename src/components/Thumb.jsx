import { memo, useMemo } from 'react';
import { buildDocument } from '../print/document';
import { SheetSvg } from '../print/render/SheetSvg';

/**
 * Gerçek sayfanın küçük hâli. `patch` ile planın bir kısmı değiştirilerek
 * "bu görünümle / bu şablonla nasıl görünür" önizlenir.
 */
export const Thumb = memo(function Thumb({ data, patch, today, className = '' }) {
  const sheet = useMemo(() => {
    const next = {
      ...data,
      meta: { ...data.meta, ...patch?.meta },
      style: { ...data.style, ...patch?.style }
    };
    try {
      return buildDocument(next, { today, limit: 1 }).pages[0]?.sheet || null;
    } catch {
      return null;
    }
  }, [data, patch, today]);

  if (!sheet) return <span className={`thumb empty ${className}`} aria-hidden="true" />;
  return (
    <span className={`thumb ${className}`} style={{ aspectRatio: `${sheet.w} / ${sheet.h}` }}>
      <SheetSvg sheet={sheet} />
    </span>
  );
});
