export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="max-w-2xl text-center">
        <h1
          className="text-5xl md:text-6xl font-bold mb-6 tracking-tight"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Two Cents
        </h1>
        <p
          className="text-xl md:text-2xl mb-10 leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
        >
          Beautiful, actionable feedback — collected in seconds,
          <br className="hidden md:block" />
          understood in an instant.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <a
            href="/auth/signup"
            className="btn-primary px-8 py-3 text-base no-underline"
          >
            Get Started Free
          </a>
          <a
            href="/auth/login"
            className="inline-flex items-center justify-center px-8 py-3 text-base font-semibold rounded-lg border transition-all hover:-translate-y-px"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            Log In
          </a>
        </div>

        {/* Code snippet preview */}
        <div className="text-left mx-auto max-w-lg">
          <p
            className="text-xs font-medium uppercase tracking-wider mb-3 text-center"
            style={{ color: 'var(--text-muted)' }}
          >
            One line to integrate
          </p>
          <code className="code-block text-center">
            {'<script src="https://cdn.twocents.dev/v1/widget.js" data-key="pk_..." />'}
          </code>
        </div>
      </div>
    </main>
  );
}
