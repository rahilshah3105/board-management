import { MINT_CONFIG } from '../mint-config';

/**
 * Non-intrusive support / donation card.
 * Add one or more real links in MINT_CONFIG.donateUrl or via `methods`.
 *
 * @param {{
 *   title?: string,
 *   description?: string,
 *   methods?: Array<{ label: string, href: string, icon?: string }>,
 *   compact?: boolean
 * }} props
 */
export default function DonateCard({
  title = 'Keep the tools free',
  description = 'No paywalls, no forced sign-ups. If a tool saved you time, you can chip in for hosting, domains and new features.',
  methods,
  compact = false,
}) {
  const links = methods || (MINT_CONFIG.donateUrl
    ? [{ label: 'Buy me a coffee', href: MINT_CONFIG.donateUrl, icon: '\u2615' }]
    : [{ label: 'Email me to arrange support', href: `mailto:${MINT_CONFIG.sponsorEmail}?subject=Supporting%20the%20Mint%20suite`, icon: '\u2709' }]);

  return (
    <section className="mint-donate" aria-label="Support this project">
      <h3>{title}</h3>
      {!compact && <p>{description}</p>}
      <div className="mint-donate-methods">
        {links.map((method) => (
          <a
            key={method.label}
            className="mint-btn mint-btn--secondary mint-btn--sm"
            href={method.href}
            {...(/^https?:\/\//i.test(method.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {method.icon ? `${method.icon} ` : ''}
            {method.label}
          </a>
        ))}
      </div>
    </section>
  );
}
