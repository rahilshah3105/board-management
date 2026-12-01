import { useEffect, useRef } from 'react';

function loadAdSenseScript(client) {
  if (!client || typeof document === 'undefined') return;
  if (document.querySelector('script[data-mint-adsense="true"]')) return;

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
  script.setAttribute('crossorigin', 'anonymous');
  script.setAttribute('data-ad-client', client);
  script.setAttribute('data-mint-adsense', 'true');
  document.head.appendChild(script);
}

const PLACEHOLDER_VALUES = new Set(['1234567890', '0987654321', 'YOUR_PUBLISHER_ID', 'ca-pub-XXXXXXXXXXXXXXXX']);

function isValid(value) {
  return Boolean(value) && !PLACEHOLDER_VALUES.has(value) && !String(value).includes('YOUR_');
}

/**
 * One ad component for every Mint app.
 *
 * - Never opens popunders, redirects or overlays.
 * - Renders a clearly labelled, fixed-height slot so layout does not jump.
 * - Falls back to a house/sponsor card or a labelled placeholder.
 *
 * Usage (Vite):
 *   <AdSlot client={import.meta.env.VITE_ADSENSE_CLIENT_ID} slot={import.meta.env.VITE_ADSENSE_TOP_SLOT} />
 * Usage (CRA):
 *   <AdSlot client={process.env.REACT_APP_ADSENSE_CLIENT_ID} slot={process.env.REACT_APP_ADSENSE_TOP_SLOT} />
 */
export default function AdSlot({
  client,
  slot,
  format = 'auto',
  minHeight = 90,
  label = 'Advertisement',
  className = '',
  network = 'adsense',
  house = null,
  style,
}) {
  const adRef = useRef(null);
  const live = network === 'adsense' && isValid(client) && isValid(slot);

  useEffect(() => {
    if (!live || typeof window === 'undefined') return;
    loadAdSenseScript(client);
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      /* AdSense can fail silently in dev, with blockers, or before approval. */
    }
  }, [live, client, slot]);

  if (!live) {
    return (
      <div className={`mint-ad ${className}`.trim()} style={style} role="note" aria-label={label}>
        <span className="mint-ad-label">{label}</span>
        {house || (
          <div className="mint-ad-slot" style={{ minHeight }}>
            <strong>Space reserved for a relevant sponsor</strong>
            <span>No tracking, pop-ups or redirects. Ads load only after approval.</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`mint-ad ${className}`.trim()} style={style} aria-label={label}>
      <span className="mint-ad-label">{label}</span>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: 'block', minHeight, width: '100%' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}
