import { CircleCheck, Info, TriangleAlert } from 'lucide-react';

const ICONS = { ok: CircleCheck, info: Info, warn: TriangleAlert };

export const Preflight = ({ checks, onApply }) => (
  <div className="pre" role="status" aria-live="polite">
    {checks.map((c) => {
      const Icon = ICONS[c.tone];
      return (
        <div key={c.id} className={`pre-row ${c.tone}`}>
          <Icon size={16} aria-hidden="true" />
          <span className="pre-text">{c.text}</span>
          {c.actions.length > 0 && (
            <span className="pre-actions">
              {c.actions.map((a) => (
                <button type="button" key={a.label} className="chip-btn" onClick={() => onApply(a)}>{a.label}</button>
              ))}
            </span>
          )}
        </div>
      );
    })}
  </div>
);
