import { useEffect, useRef, useState } from 'react';
import { useMintTheme } from './MintTheme';

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function MenuIcon({ open }) {
  return open ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  );
}

/**
 * Shared Mint header.
 *
 * links: [{ label, href?, onClick?, active? }]
 * Use href for real pages and onClick for in-app tabs.
 */
export default function MintHeader({
  brand = 'Mint',
  tagline = 'Free web tools',
  links = [],
  homeHref = '/',
  logo,
  theme: controlledTheme,
  onToggleTheme,
  actions,
}) {
  const { theme: contextTheme, toggleTheme } = useMintTheme();
  const theme = controlledTheme || contextTheme;
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menuOpen]);

  const handleTheme = () => {
    if (onToggleTheme) onToggleTheme();
    else toggleTheme();
  };

  return (
    <header className="mint-header">
      <div className="mint-header-inner">
        <a className="mint-brand" href={homeHref} aria-label={`${brand} home`}>
          {logo ? (
            <img src={logo} alt="" width="36" height="36" style={{ borderRadius: 10, objectFit: 'contain' }} />
          ) : (
            <span className="mint-brand-mark" aria-hidden="true">
              {brand.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="mint-brand-text">
            <strong>{brand}</strong>
            <span>{tagline}</span>
          </span>
        </a>

        {links.length > 0 && (
          <nav ref={navRef} className={`mint-nav${menuOpen ? ' is-open' : ''}`} aria-label="Primary">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href || '#'}
                className={`mint-nav-link${link.active ? ' is-active' : ''}`}
                onClick={(event) => {
                  if (link.onClick) {
                    event.preventDefault();
                    link.onClick();
                  }
                  setMenuOpen(false);
                }}
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}

        <div className="mint-header-actions">
          {actions}
          <button
            type="button"
            className="mint-icon-btn"
            onClick={handleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          {links.length > 0 && (
            <button
              type="button"
              className="mint-icon-btn mint-menu-btn"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              <MenuIcon open={menuOpen} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
