import { MINT_CONFIG } from '../mint-config';
import { getAllApps } from '../all-apps';

const DEFAULT_LEGAL = [
  { label: 'Privacy Policy', href: '/privacy.html' },
  { label: 'Terms of Use', href: '/terms.html' },
  { label: 'Contact', href: '/contact.html' },
];

/**
 * Shared Mint footer with trust pages, suite cross-links and a support link.
 */
export default function MintFooter({
  brand = 'Mint',
  description = 'Free, privacy-first browser tools for developers, creators and everyday workflows.',
  legalLinks = DEFAULT_LEGAL,
  tools,
  showTools = true,
}) {
  const year = new Date().getFullYear();
  const visibleTools = tools ?? getAllApps();

  return (
    <footer className="mint-footer">
      <div className="mint-footer-inner">
        <div className="mint-footer-brand">
          <a className="mint-brand" href="/" aria-label={`${brand} home`}>
            <span className="mint-brand-mark" aria-hidden="true">
              {brand.slice(0, 1).toUpperCase()}
            </span>
            <span className="mint-brand-text">
              <strong>{brand}</strong>
              <span>Part of the Mint suite</span>
            </span>
          </a>
          <p>{description}</p>
        </div>

        {showTools && (
          <div>
            <h4>All Projects</h4>
            <ul>
              {visibleTools.map((tool) => (
                <li key={tool.name}>
                  <a href={tool.url} target="_blank" rel="noopener noreferrer">
                    {tool.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h4>Trust</h4>
          <ul>
            {legalLinks.map((link) => (
              <li key={link.label}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
            <li>
              <a href={`${MINT_CONFIG.portfolioUrl}#contact`} target="_blank" rel="noopener noreferrer">
                Work with me
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4>Support</h4>
          <ul>
            {MINT_CONFIG.donateUrl ? (
              <li>
                <a href={MINT_CONFIG.donateUrl} target="_blank" rel="noopener noreferrer">
                  Buy me a coffee
                </a>
              </li>
            ) : (
              <li>
                <a href={`mailto:${MINT_CONFIG.sponsorEmail}?subject=Support%20the%20Mint%20suite`}>
                  Support the project
                </a>
              </li>
            )}
            <li>
              <a href={`mailto:${MINT_CONFIG.sponsorEmail}?subject=Sponsorship%20enquiry`}>
                Sponsor a tool
              </a>
            </li>
            <li>
              <a href={MINT_CONFIG.githubUrl} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mint-footer-bottom">
        <span>
          &copy; {year} {brand}. All rights reserved.
        </span>
        <span>
          Made with <span className="mint-heart">&#10084;</span> in India
        </span>
      </div>
    </footer>
  );
}
