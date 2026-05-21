export default function FormsPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Forms</h1>
      <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
        Build custom forms. Submissions flow into your inbox.
      </p>
      <div className="card p-12 text-center">
        <div className="text-4xl mb-3" style={{ opacity: 0.3 }}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin: '0 auto' }}>
            <rect x="8" y="4" width="32" height="40" rx="4" stroke="var(--text-muted)" strokeWidth="2" />
            <path d="M16 16h16M16 24h16M16 32h12" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Coming Soon
        </h2>
        <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
          Design custom forms with a drag-and-drop builder, embed them anywhere, and manage all submissions from your inbox.
        </p>
      </div>
    </div>
  );
}
