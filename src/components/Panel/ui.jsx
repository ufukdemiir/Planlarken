export const Field = ({ label, children, className = '' }) => (
  <label className={`field ${className}`}>
    <span>{label}</span>
    {children}
  </label>
);

export const Switch = ({ checked, onChange, children }) => (
  <label className="switch">
    <span>{children}</span>
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span className="track" aria-hidden="true" />
  </label>
);

/** Segmentli seçici. options: [{ value, label, icon?, disabled?, title? }] */
export const Seg = ({ value, onChange, options, label }) => (
  <div className="seg" role="radiogroup" aria-label={label}>
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        role="radio"
        aria-checked={value === o.value}
        className={value === o.value ? 'on' : ''}
        disabled={o.disabled}
        title={o.title || o.label}
        onClick={() => onChange(o.value)}
      >
        {o.icon}
        {o.label}
      </button>
    ))}
  </div>
);

export const SectionTitle = ({ icon: Icon, children, right }) => (
  <h3 style={{ justifyContent: 'space-between' }}>
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
      {Icon && <Icon size={16} />}
      {children}
    </span>
    {right}
  </h3>
);
