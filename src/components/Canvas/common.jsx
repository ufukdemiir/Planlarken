import { hexA } from '../../lib/style';

export const Diamond = ({ color, size = '0.62em' }) => (
  <span className="dia" style={{ background: color, width: size, height: size }} />
);

/** Görev / hedef şeridi */
export const Chip = ({ item, cat, contL = false, contR = false, showTime = true, wrap = false, extra = null, style }) => {
  const c = cat?.color || '#9CA3AF';
  const radius = 'calc(var(--radius) * 0.45)';
  return (
    <div
      className={`chip${item.completed ? ' done' : ''}${wrap ? ' wrap' : ''}`}
      style={{
        background: hexA(c, 0.18),
        borderLeft: contL ? 'none' : `3px solid ${c}`,
        borderTopLeftRadius: contL ? 0 : radius,
        borderBottomLeftRadius: contL ? 0 : radius,
        borderTopRightRadius: contR ? 0 : radius,
        borderBottomRightRadius: contR ? 0 : radius,
        ...style
      }}
    >
      {item.milestone && <Diamond color={c} />}
      <span className="chip-t">
        {showTime && item.startTime ? <b className="chip-time">{item.startTime}</b> : null}
        {item.title}
        {extra}
      </span>
    </div>
  );
};

/** Yapışkan not */
export const NoteTag = ({ note, style }) => (
  <div className="note" style={{ background: note.color, ...style }}>
    {note.time ? <b className="note-time">{note.time}</b> : null}
    <span>{note.text}</span>
  </div>
);
