import { getAllApps } from '../all-apps';

/**
 * Cross-linking hub for the whole Mint suite.
 * Use on portfolio and on a /tools page inside any app.
 */
export default function SuiteHub({
  id = 'tools',
  eyebrow = 'The Mint suite',
  title = 'Free tools that respect your privacy',
  intro = 'Every Mint tool runs in your browser, loads fast and keeps your data on your device. Pick the one that matches your workflow.',
  exclude = [],
  tools,
  columns,
}) {
  const visible = (tools ?? getAllApps()).filter((tool) => !exclude.includes(tool.name));

  return (
    <section className="mint-hub" id={id} aria-labelledby={`${id}-title`}>
      <div className="mint-container">
        {eyebrow && <span className="mint-eyebrow">{eyebrow}</span>}
        <h2 className="mint-h2" id={`${id}-title`}>{title}</h2>
        {intro && <p className="mint-lead">{intro}</p>}
        <div
          className="mint-hub-grid"
          style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
        >
          {visible.map((tool) => (
            <a
              key={tool.name}
              className="mint-hub-card"
              href={tool.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="mint-badge mint-badge--violet">{tool.tag}</span>
              <h3>{tool.name}</h3>
              <p>{tool.description}</p>
              <span className="mint-hub-link">Open tool &rarr;</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
