import { CircleHelp, ShieldAlert, Link2, Bookmark, Sun, Moon, Gift } from 'lucide-react';

const IconBtn = ({ onClick, label, children }) => (
  <button type="button" className="icon-btn" onClick={onClick} title={label} aria-label={label}>
    {children}
  </button>
);

export const Header = ({ theme, onToggleTheme, onOpen }) => (
  <header className="topbar no-print">
    <div className="topbar-in">
      <a className="brand" href="./" aria-label="Planlarken ana sayfa">
        <span className="brand-mark" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
            <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
            <path d="m9 15 2 2 4-4.5" />
          </svg>
        </span>
        <span style={{ minWidth: 0 }}>
          <h1>Planlarken</h1>
          <p>Yazdırılabilir zaman haritası</p>
        </span>
      </a>

      <div className="top-actions">
        <span className="free-pill" title="Tamamen ücretsiz, veri toplamaz">
          <Gift size={13} aria-hidden="true" />
          <span className="t">Ücretsiz · Veri saklamaz</span>
        </span>
        <span className="sep-v" />
        <IconBtn onClick={() => onOpen('usage')} label="Nasıl Kullanılır?"><CircleHelp size={19} /></IconBtn>
        <IconBtn onClick={() => onOpen('disclaimer')} label="Sorumluluk Reddi"><ShieldAlert size={19} /></IconBtn>
        <IconBtn onClick={() => onOpen('links')} label="Geliştirici ve Diğer Uygulamalar"><Link2 size={19} /></IconBtn>
        <IconBtn onClick={() => onOpen('bookmark')} label="Yer İmine Ekle"><Bookmark size={19} /></IconBtn>
        <span className="sep-v" />
        <IconBtn onClick={onToggleTheme} label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}>
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </IconBtn>
      </div>
    </div>
  </header>
);
