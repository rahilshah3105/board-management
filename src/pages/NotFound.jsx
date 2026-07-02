export default function NotFound() {
  return (
    <div style={{ padding: '32px 16px' }}>
      <div style={{ maxWidth: '540px', margin: '0 auto', border: '1px solid #d1d5db', borderRadius: '12px', background: '#fff', padding: '28px' }}>
        <div style={{ fontSize: '14px', fontWeight: 700, color: '#b91c1c', marginBottom: '8px' }}>404 Not Found</div>
        <h1 style={{ margin: 0, fontSize: '28px' }}>We could not find that page.</h1>
        <p style={{ margin: '12px 0 20px', color: '#4b5563' }}>The link may be incorrect or the page may have moved.</p>
        <a href="/" style={{ display: 'inline-block', padding: '10px 16px', border: '1px solid #cbd5e1', borderRadius: '8px', textDecoration: 'none', color: '#111827', background: '#f9fafb' }}>Back to Home</a>
      </div>
    </div>
  );
}