import { MINT_CONFIG } from '../mint-config';

/**
 * Native sponsor / affiliate card. Keep it useful, labelled and relevant.
 * Always pass rel="sponsored" through the rendered link automatically.
 *
 * @param {{
 *   title?: string,
 *   description?: string,
 *   href?: string,
 *   cta?: string,
 *   tag?: string,
 *   icon?: string,
 *   disclosure?: string
 * }} props
 */
export default function SponsorCard({
  title = 'Sponsor this tool',
  description = 'Put your developer product in front of thousands of people who already use browser utilities every day.',
  href,
  cta = 'Become a sponsor',
  tag = 'Sponsored',
  icon = '\u2728',
  disclosure = 'Sponsored placement. We only show tools we would use ourselves.',
}) {
  const url = href || `mailto:${MINT_CONFIG.sponsorEmail}?subject=Sponsorship%20for%20a%20Mint%20tool`;
  const external = /^https?:\/\//i.test(url);

  return (
    <aside className="mint-sponsor" aria-label="Sponsor">
      <span className="mint-sponsor-icon" aria-hidden="true">{icon}</span>
      <div className="mint-sponsor-body">
        <p className="mint-sponsor-title">
          {title} <span className="mint-badge mint-badge--accent">{tag}</span>
        </p>
        <p className="mint-sponsor-text">{description}</p>
        <a
          className="mint-btn mint-btn--secondary mint-btn--sm"
          href={url}
          {...(external ? { target: '_blank', rel: 'sponsored noopener noreferrer' } : {})}
        >
          {cta}
        </a>
        {disclosure && <p className="mint-disclosure" style={{ margin: '8px 0 0' }}>{disclosure}</p>}
      </div>
    </aside>
  );
}
