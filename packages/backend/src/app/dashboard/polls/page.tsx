export default function PollsPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Polls</h1>
      <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
        Create and manage polls. Responses flow into your inbox.
      </p>
      <div className="card p-12 text-center">
        <div className="text-4xl mb-3" style={{ opacity: 0.3 }}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin: '0 auto' }}>
            <rect x="6" y="10" width="9" height="28" rx="3" stroke="var(--text-muted)" strokeWidth="2" />
            <rect x="19.5" y="18" width="9" height="20" rx="3" stroke="var(--text-muted)" strokeWidth="2" />
            <rect x="33" y="4" width="9" height="34" rx="3" stroke="var(--text-muted)" strokeWidth="2" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Coming Soon
        </h2>
        <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
          Create embeddable polls, share them with a link, and watch responses roll into your inbox in real time.
        </p>
      </div>
    </div>
  );
}
