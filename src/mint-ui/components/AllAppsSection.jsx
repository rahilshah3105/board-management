import { getAllApps } from '../all-apps';

/**
 * Self-contained Apps surface that works inside any of the 11 sites,
 * including apps that do not load the shared Mint stylesheet.
 *
 * `compact` renders a footer-friendly expandable list; the default renders
 * the full card grid.
 */
export default function AllAppsSection({
  id = 'all-apps',
  title = 'All Projects',
  intro = 'Every active project in the workspace, with a working link in this environment.',
  compact = false,
  showIntro = true,
}) {
  const apps = getAllApps();
  const headingId = `${id}-title`;

  const sectionStyle = {
    color: 'var(--text-color, var(--text-primary, inherit))',
    padding: '28px 20px',
  };

  const cardStyle = {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
    padding: '14px 16px',
    borderRadius: '12px',
    border: '1px solid var(--border-color, var(--border-light, rgba(148,163,184,0.35)))',
    background: 'var(--bg-card, rgba(148,163,184,0.10))',
    color: 'inherit',
    textDecoration: 'none',
    transition: 'transform 140ms ease, border-color 140ms ease',
  };

  const nameStyle = {
    display: 'block',
    fontWeight: 700,
    fontSize: '0.95rem',
    lineHeight: 1.25,
    marginBottom: '4px',
  };

  const metaStyle = {
    display: 'block',
    fontSize: '0.72rem',
    fontWeight: 600,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    opacity: 0.7,
    marginBottom: '6px',
  };

  const descStyle = {
    display: 'block',
    fontSize: '0.82rem',
    lineHeight: 1.45,
    opacity: 0.78,
  };

  const dotStyle = {
    flex: '0 0 auto',
    width: '10px',
    height: '10px',
    marginTop: '5px',
    borderRadius: '999px',
    boxShadow: '0 0 0 4px rgba(148,163,184,0.14)',
  };

  if (compact) {
    return (
      <details id={id} data-all-apps="compact" style={{ ...sectionStyle, padding: '12px 0' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>{title} ({apps.length})</summary>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '8px 14px',
            marginTop: '12px',
          }}
        >
          {apps.map((app) => (
            <a
              key={app.name}
              data-app={app.name}
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', fontSize: '0.82rem', textDecoration: 'none', opacity: 0.85 }}
            >
              {app.name}
            </a>
          ))}
        </div>
      </details>
    );
  }

  return (
    <section id={id} data-all-apps="section" aria-labelledby={headingId} style={sectionStyle}>
      <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
        <span
          style={{
            display: 'inline-block',
            fontSize: '0.72rem',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            opacity: 0.7,
            marginBottom: '8px',
          }}
        >
          The full workspace
        </span>
        <h2 id={headingId} style={{ fontSize: '1.6rem', margin: '0 0 8px', fontWeight: 800 }}>
          {title}
        </h2>
        {showIntro && (
          <p style={{ margin: '0 0 20px', opacity: 0.75, lineHeight: 1.6, maxWidth: '760px' }}>
            {intro}
          </p>
        )}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '12px',
          }}
        >
          {apps.map((app) => (
            <a
              key={app.name}
              data-app={app.name}
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              style={cardStyle}
              onMouseEnter={(event) => {
                event.currentTarget.style.borderColor = app.color;
                event.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.borderColor = 'var(--border-color, var(--border-light, rgba(148,163,184,0.35)))';
                event.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <span style={{ ...dotStyle, background: app.color }} aria-hidden="true" />
              <span>
                <span style={nameStyle}>{app.name}</span>
                <span style={{ ...metaStyle, color: app.color }}>{app.tag}</span>
                <span style={descStyle}>{app.description}</span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
