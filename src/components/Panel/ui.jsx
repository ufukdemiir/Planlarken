export const Field = ({ label, children, className = '' }) => (
  <label className={`field ${className}`}>
    <span>{label}</span>
    {children}
  </label>
);

/** disabled: seçenek bu durumda sayfayı etkilemez (note nedenini söyler); info: açık anahtarın altında bilgi notu */
export const Switch = ({ checked, onChange, children, disabled = false, note = '', info = '' }) => (
  <label className={`switch${disabled ? ' off' : ''}`} title={disabled ? note : undefined}>
    <span>
      {children}
      {(disabled ? note : info) && <small className="switch-note">{disabled ? note : info}</small>}
    </span>
    <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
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
