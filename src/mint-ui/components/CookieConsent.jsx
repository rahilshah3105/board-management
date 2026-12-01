import { useEffect, useState } from 'react';

const STORAGE_KEY = 'mint-cookie-consent';

/**
 * Minimal, non-blocking consent banner.
 * Third-party ad scripts stay in index.html; this records the choice and
 * links to the shared privacy page. Wire `onChange` if you add a CMP later.
 */
export default function CookieConsent({ privacyHref = '/privacy.html', onChange }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  const choose = (value) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* ignore */
    }
    setVisible(false);
    if (onChange) onChange(value);
  };

  if (!visible) return null;

  return (
    <div className="mint-cookie" role="dialog" aria-live="polite" aria-label="Cookie choices">
      <p>
        This site uses essential storage to remember your settings and may show ads from approved partners.
        Read the <a href={privacyHref}>privacy policy</a> for details.
      </p>
      <div className="mint-row" style={{ gap: 8 }}>
        <button type="button" className="mint-btn mint-btn--secondary mint-btn--sm" onClick={() => choose('essential')}>
          Essential only
        </button>
        <button type="button" className="mint-btn mint-btn--primary mint-btn--sm" onClick={() => choose('all')}>
          Accept
        </button>
      </div>
    </div>
  );
}
