import { useEffect } from 'react';
import { faqJsonLd } from '../seo';
import { getSuiteUrl } from '../all-apps';

/**
 * Indexable help content shown below a tool.
 * This is the main fix for "thin content" ad-network rejections.
 *
 * @param {{
 *   id?: string,
 *   eyebrow?: string,
 *   title?: string,
 *   intro?: string,
 *   sections?: Array<{ heading: string, body: any }>,
 *   faqs?: Array<{ q: string, a: string }>,
 *   related?: Array<{ label: string, href: string }>
 * }} props
 */
export default function ToolGuide({
  id = 'guide',
  eyebrow = 'Guide',
  title,
  intro,
  sections = [],
  faqs = [],
  related = [],
}) {
  useEffect(() => {
    if (!faqs.length || typeof document === 'undefined') return undefined;
    const scriptId = 'mint-faq-jsonld';
    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = scriptId;
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(faqJsonLd(faqs));
    return () => {
      if (script && script.parentNode) script.parentNode.removeChild(script);
    };
  }, [faqs]);

  const suiteUrl = getSuiteUrl();
  const relatedLinks = related.some((link) => link.href === suiteUrl || /#tools$/.test(link.href))
    ? related
    : [...related, { label: `Browse all 11 apps`, href: suiteUrl, allApps: true }];

  return (
    <section className="mint-guide" id={id} aria-labelledby={`${id}-title`}>
      <div className="mint-container">
        <div className="mint-guide-inner">
          {eyebrow && <span className="mint-eyebrow">{eyebrow}</span>}
          {title && <h2 id={`${id}-title`}>{title}</h2>}
          {intro && <p>{intro}</p>}

          {sections.map((section) => (
            <div key={section.heading}>
              <h3>{section.heading}</h3>
              {typeof section.body === 'string' ? <p>{section.body}</p> : section.body}
            </div>
          ))}

          {faqs.length > 0 && (
            <>
              <h3>Frequently asked questions</h3>
              <div className="mint-faq">
                {faqs.map((faq) => (
                  <details key={faq.q}>
                    <summary>{faq.q}</summary>
                    <p>{faq.a}</p>
                  </details>
                ))}
              </div>
            </>
          )}

          {relatedLinks.length > 0 && (
            <>
              <h3>Related Mint tools</h3>
              <div className="mint-related">
                {relatedLinks.map((link) => (
                  <a
                    key={link.href}
                    className="mint-btn mint-btn--secondary mint-btn--sm"
                    href={link.href}
                    target={link.allApps ? '_blank' : undefined}
                    rel={link.allApps ? 'noopener noreferrer' : undefined}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
