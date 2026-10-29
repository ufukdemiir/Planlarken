import { forwardRef, useMemo } from 'react';
import { resolveStyle, getPageSize, hexA, readableOn } from '../../lib/style';
import { resolveView, fmtRange, spanText, VIEW_LABELS, overlaps } from '../../lib/dates';
import { HourView } from './HourView';
import { DaysView } from './DaysView';
import { MonthView } from './MonthView';
import { TimelineView } from './TimelineView';

// Nokta deseni: html2canvas radial-gradient döşemesini çizemediği için SVG döşeme kullanılır
const dotTile = (color) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='18' height='18'><circle cx='9' cy='9' r='1.15' fill='${color}' fill-opacity='0.7'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

const patternImage = (kind, color) => {
  if (kind === 'dots') return { backgroundImage: dotTile(color), backgroundSize: '18px 18px', backgroundRepeat: 'repeat' };
  if (kind === 'lines') return { backgroundImage: `linear-gradient(to bottom, transparent 23px, ${hexA(color, 0.35)} 24px)`, backgroundSize: '100% 24px' };
  if (kind === 'grid') {
    return {
      backgroundImage: `linear-gradient(${hexA(color, 0.28)} 1px, transparent 1px), linear-gradient(90deg, ${hexA(color, 0.28)} 1px, transparent 1px)`,
      backgroundSize: '20px 20px'
    };
  }
  return {};
};

/**
 * Yazdırılabilir/indirilebilir sayfa. Boyutu kâğıt ölçüsüne göre sabittir (96 dpi),
 * önizleme ölçeklemesi dışarıdaki <Preview> tarafından yapılır.
 */
export const Page = forwardRef(function Page({ data }, ref) {
  const { meta, categories, items, notes, style } = data;
  const rs = useMemo(() => resolveStyle(style), [style]);
  const size = getPageSize(meta);
  const view = resolveView(meta);
  const t = rs.theme;

  const catMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories]);

  const visItems = useMemo(
    () => items
      .filter((it) => overlaps(it, meta.startDate, meta.endDate))
      .filter((it) => style.showDone || !it.completed)
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || (a.startTime || '').localeCompare(b.startTime || '') || a.title.localeCompare(b.title, 'tr')),
    [items, meta.startDate, meta.endDate, style.showDone]
  );
  const visNotes = useMemo(
    () => (style.showNotes ? notes.filter((n) => n.date >= meta.startDate && n.date <= meta.endDate) : []),
    [notes, meta.startDate, meta.endDate, style.showNotes]
  );

  const blockText = readableOn(rs.accent);
  const vars = {
    '--bg': t.bg,
    '--text': t.text,
    '--muted': t.muted,
    '--border': t.border,
    '--card': t.card,
    '--weekend': t.weekend,
    '--accent': rs.accent,
    '--radius': `${t.radius}px`,
    '--bstyle': rs.borderStyle === 'none' ? 'solid' : rs.borderStyle,
    '--bwidth': rs.borderStyle === 'none' ? '0px' : '1px',
    '--ff-title': rs.titleFamily,
    '--note-ink': '#3B3320'
  };

  const viewProps = { meta, items: visItems, notes: visNotes, catMap, size, showWeekend: style.highlightWeekend };
  const title = meta.title.trim();

  return (
    <div
      ref={ref}
      id="page-root"
      className={`pg hd-${t.header} al-${rs.align}`}
      style={{
        ...vars,
        width: size.wPx,
        minHeight: size.hPx,
        fontSize: rs.base,
        fontFamily: rs.bodyFamily,
        backgroundColor: t.bg,
        color: t.text,
        ...patternImage(rs.pattern, t.border)
      }}
    >
      <header
        className="pg-head"
        data-pb
        style={t.header === 'block' ? { background: rs.accent, color: blockText } : { borderBottomColor: rs.accent }}
      >
        <div className="pg-titles">
          <div className="pg-eyebrow" style={t.header === 'block' ? { color: blockText, opacity: 0.8 } : { color: rs.accent }}>
            {/* Türkçe büyük harf (İ/I) doğru olsun diye CSS yerine JS ile */}
            {VIEW_LABELS[view].toLocaleUpperCase('tr-TR')}
          </div>
          <h1 className="pg-title" style={{ fontFamily: rs.titleFamily, fontSize: rs.titleSize, color: t.header === 'block' ? blockText : t.text }}>
            {title || <span className="pg-ph">Planım</span>}
          </h1>
          {meta.subtitle.trim() && (
            <p className="pg-sub" style={{ color: t.header === 'block' ? blockText : t.muted, opacity: t.header === 'block' ? 0.85 : 1 }}>
              {meta.subtitle}
            </p>
          )}
        </div>
        <div className="pg-when" style={{ color: t.header === 'block' ? blockText : t.muted }}>
          <div className="pg-range">{fmtRange(meta.startDate, meta.endDate)}</div>
          <div className="pg-span" style={{ color: t.header === 'block' ? blockText : rs.accent }}>
            {view === 'hour' ? `${meta.startTime} – ${meta.endTime}` : spanText(meta.startDate, meta.endDate)}
          </div>
        </div>
      </header>

      {style.showLegend && categories.length > 0 && (
        <div className="pg-legend" data-pb>
          {categories.map((c) => (
            <span key={c.id} className="pg-lg">
              <i style={{ background: c.color }} />
              {c.name}
            </span>
          ))}
        </div>
      )}

      <main className="pg-main">
        {view === 'hour' && <HourView {...viewProps} />}
        {view === 'days' && <DaysView {...viewProps} />}
        {view === 'month' && <MonthView {...viewProps} />}
        {view === 'timeline' && <TimelineView {...viewProps} categories={categories} base={rs.base} />}
      </main>

      {style.writeArea > 0 && (
        <section className="pg-write" data-pb>
          <h4>Notlar</h4>
          {Array.from({ length: style.writeArea }, (_, i) => <span key={i} />)}
        </section>
      )}

      {style.showFooter && (
        <footer className="pg-foot" data-pb>
          <span>Planlarken ile hazırlandı</span>
          <span>ufukdemiir.github.io/Planlarken</span>
        </footer>
      )}
    </div>
  );
});
