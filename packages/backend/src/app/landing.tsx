'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function LandingPage() {
  const [mode, setMode] = useState<'landing' | 'login' | 'signup' | 'forgot' | 'reset'>('landing');
  const [resetToken, setResetToken] = useState('');

  // Check URL for reset token on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('reset');
    if (token) {
      setResetToken(token);
      setMode('reset');
    } else if (params.get('invite')) {
      setMode('signup');
    }
  }, []);

  return (
    <div style={{ background: '#FAF8F5', minHeight: '100vh' }}>
      {mode === 'landing' && <Hero onLogin={() => setMode('login')} onSignup={() => setMode('signup')} />}
      {mode === 'login' && <AuthForm mode="login" onSwitch={() => setMode('signup')} onBack={() => setMode('landing')} onForgot={() => setMode('forgot')} />}
      {mode === 'signup' && <AuthForm mode="signup" onSwitch={() => setMode('login')} onBack={() => setMode('landing')} onForgot={() => setMode('forgot')} />}
      {mode === 'forgot' && <ForgotPasswordForm onBack={() => setMode('login')} />}
      {mode === 'reset' && <ResetPasswordForm token={resetToken} onBack={() => setMode('login')} />}
    </div>
  );
}

function Hero({ onLogin, onSignup }: { onLogin: () => void; onSignup: () => void }) {
  const accent = '#9B7ED8';
  const muted = '#8A8580';
  const dark = '#6B6560';
  const cardBg = '#fff';
  const cardBorder = '#EDE9E4';
  const sectionGap = 100;

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
      {/* Nav */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px 0' }}>
        <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
          <span style={{ color: accent }}>Two</span>{' '}
          <span style={{ color: dark }}>Cents</span>
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onLogin} style={{ background: 'none', border: `1px solid ${cardBorder}`, borderRadius: 8, padding: '8px 20px', fontSize: 14, fontWeight: 500, color: dark, cursor: 'pointer', fontFamily: 'var(--font-body)' }}>Log in</button>
          <button onClick={onSignup} style={{ background: accent, border: 'none', borderRadius: 8, padding: '8px 20px', fontSize: 14, fontWeight: 500, color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>Get started</button>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ textAlign: 'center', padding: '80px 0 60px' }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>
          The post-launch platform
        </p>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(36px, 5vw, 54px)', fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: 20 }}>
          <span style={{ color: dark }}>Your clients see </span>
          <span style={{ color: accent }}>what you see.</span>
        </h1>
        <p style={{ fontSize: 18, color: muted, maxWidth: 600, margin: '0 auto 16px', lineHeight: 1.7 }}>
          Two Cents is one shared view of everything happening after launch &mdash;
          feedback, bugs, costs, site health, and what&rsquo;s being worked on.
          You manage it. Your clients watch it happen.
        </p>
        <p style={{ fontSize: 16, color: muted, maxWidth: 520, margin: '0 auto 40px', lineHeight: 1.7 }}>
          No other tool gives both sides the same picture.
        </p>
        <button
          onClick={onSignup}
          style={{ background: accent, border: 'none', borderRadius: 10, padding: '14px 32px', fontSize: 16, fontWeight: 600, color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-body)', boxShadow: '0 4px 16px rgba(155, 126, 216, 0.3)', transition: 'transform 0.15s' }}
          onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
          onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
        >
          Get started free
        </button>
      </div>

      {/* The problem */}
      <div style={{ padding: `${sectionGap}px 0`, borderTop: `1px solid ${cardBorder}` }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, textAlign: 'center' }}>The problem</p>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, textAlign: 'center', marginBottom: 16, letterSpacing: '-0.02em' }}>
          Launching is the easy part.
        </h2>
        <p style={{ fontSize: 16, color: muted, maxWidth: 560, margin: '0 auto 40px', lineHeight: 1.8, textAlign: 'center' }}>
          After launch, everything splinters. Bugs get reported over text. Feedback lives in someone&rsquo;s inbox.
          Costs pile up with no visibility. Your client&rsquo;s site breaks at 2 AM and nobody knows until morning.
          You end up managing five tools just to keep one project running.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
          {[
            { label: 'You feel', desc: 'Scattered. Bug reports in Slack, feedback in email, costs in a spreadsheet, site status in a different dashboard. Each client is a different juggling act.' },
            { label: 'Your clients feel', desc: 'In the dark. They reported something three weeks ago. Is anyone working on it? What shipped? What broke? They have no idea.' },
          ].map((item) => (
            <div key={item.label} style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 12, padding: '24px 28px' }}>
              <p style={{ fontSize: 14, fontWeight: 600, color: dark, marginBottom: 8 }}>{item.label}</p>
              <p style={{ fontSize: 14, color: muted, lineHeight: 1.7 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* The loop — the thing nobody else does */}
      <div style={{ padding: `${sectionGap}px 0`, borderTop: `1px solid ${cardBorder}` }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, textAlign: 'center' }}>The closed loop</p>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, textAlign: 'center', marginBottom: 16, letterSpacing: '-0.02em' }}>
          Nothing falls through the cracks. Ever.
        </h2>
        <p style={{ fontSize: 16, color: muted, maxWidth: 560, margin: '0 auto 48px', lineHeight: 1.8, textAlign: 'center' }}>
          Most tools handle one piece &mdash; collect feedback, or track bugs, or manage projects.
          Two Cents connects the entire cycle so both sides always know what&rsquo;s happening.
        </p>

        {/* Loop visualization */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, maxWidth: 640, margin: '0 auto' }}>
          {[
            { label: 'Something comes in', detail: 'A bug report, a feature request, an error on the live site, a support question. It lands in your inbox automatically.', who: 'From their site', whoColor: accent },
            { arrow: true },
            { label: 'AI sorts it instantly', detail: 'Type, urgency, which project, who should handle it. You open your dashboard and everything is already organized.', who: 'Your dashboard', whoColor: dark },
            { arrow: true },
            { label: 'You work on it', detail: 'Move it through stages: pondering, working, done. Your client\'s portal updates in real time as you go.', who: 'Both sides see it', whoColor: accent },
            { arrow: true },
            { label: 'It ships. They know.', detail: 'Mark it complete and the client is notified automatically. The changelog updates. The loop closes. No email required.', who: 'Instant notification', whoColor: dark },
          ].map((item, i) => {
            if ('arrow' in item) {
              return (
                <div key={i} style={{ display: 'flex', justifyContent: 'center', padding: '4px 0' }}>
                  <svg width="16" height="24" viewBox="0 0 16 24" fill="none">
                    <path d="M8 0v20M3 16l5 5 5-5" stroke={cardBorder} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              );
            }
            return (
              <div key={i} style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 12, padding: '20px 24px', display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: `${accent}15`, color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, flexShrink: 0, marginTop: 2 }}>
                  {Math.floor(i / 2) + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <p style={{ fontSize: 15, fontWeight: 600, color: dark }}>{item.label}</p>
                    <span style={{ fontSize: 10, fontWeight: 600, color: item.whoColor, background: `${item.whoColor}10`, padding: '2px 8px', borderRadius: 99 }}>{item.who}</span>
                  </div>
                  <p style={{ fontSize: 13, color: muted, lineHeight: 1.7 }}>{item.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Split screen — the centerpiece */}
      <div style={{ padding: `${sectionGap}px 0`, borderTop: `1px solid ${cardBorder}` }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, textAlign: 'center' }}>Same project. Two windows.</p>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, textAlign: 'center', marginBottom: 16, letterSpacing: '-0.02em' }}>
          One platform, two experiences.
        </h2>
        <p style={{ fontSize: 16, color: muted, maxWidth: 520, margin: '0 auto 48px', lineHeight: 1.8, textAlign: 'center' }}>
          You and your client look at the same project from different sides.
          You see everything. They see exactly what they need to.
        </p>

        {/* Side-by-side panels */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          {/* Your side */}
          <div style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ background: `${accent}08`, padding: '16px 24px', borderBottom: `1px solid ${cardBorder}` }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>Your dashboard</p>
              <p style={{ fontSize: 13, color: muted }}>The full picture, every project</p>
            </div>
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                { title: 'Unified inbox', desc: 'Feedback, bugs, support, and site errors from every project in one stream. AI sorts by type and urgency.' },
                { title: 'Cost dashboard', desc: 'AI calls, API usage, and hosting costs per project per day. Set alerts before bills surprise you.' },
                { title: 'Site health', desc: 'JS errors and failed requests caught automatically. Know when something breaks before your client does.' },
                { title: 'Ship and notify', desc: 'Mark items done. Clients get notified. Changelog updates. The loop closes without you writing a word.' },
              ].map((item) => (
                <div key={item.title}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: dark, marginBottom: 3 }}>{item.title}</p>
                  <p style={{ fontSize: 12, color: muted, lineHeight: 1.6 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Their side */}
          <div style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ background: `${dark}08`, padding: '16px 24px', borderBottom: `1px solid ${cardBorder}` }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: dark, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>Their portal</p>
              <p style={{ fontSize: 13, color: muted }}>What your client sees</p>
            </div>
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                { title: 'Track like a package', desc: 'Submitted \u2192 Reviewing \u2192 Working on it \u2192 Done. Every request visible, every stage clear.' },
                { title: 'Branded portal', desc: 'Their own page with your logo and colors. What came in, what\'s in progress, what shipped.' },
                { title: 'Auto updates', desc: 'AI-generated changelogs and summaries so they always know what happened this week — without a meeting.' },
                { title: '10-second feedback', desc: 'A widget on their live site. Click, type, done. No logins, no tickets, no friction.' },
              ].map((item) => (
                <div key={item.title}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: dark, marginBottom: 3 }}>{item.title}</p>
                  <p style={{ fontSize: 12, color: muted, lineHeight: 1.6 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* The punchline */}
        <p style={{ fontSize: 15, color: dark, fontWeight: 600, textAlign: 'center', marginTop: 32, lineHeight: 1.7 }}>
          Same data. Same project. Two views built for two different jobs.
          <br />
          <span style={{ color: muted, fontWeight: 400 }}>That&rsquo;s the part nobody else does.</span>
        </p>
      </div>

      {/* How it works */}
      <div style={{ padding: `${sectionGap}px 0`, borderTop: `1px solid ${cardBorder}` }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, textAlign: 'center' }}>How it works</p>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, textAlign: 'center', marginBottom: 48, letterSpacing: '-0.02em' }}>
          Five minutes to set up. Nothing to learn.
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
          {[
            { step: '1', title: 'Add one script tag', desc: 'Drop it on your client\'s site. That one line powers the feedback widget, support inbox, and site monitoring.' },
            { step: '2', title: 'Everything flows in', desc: 'Feedback, bugs, errors, and costs all land in one dashboard. AI sorts them so you don\'t have to.' },
            { step: '3', title: 'Work and ship', desc: 'Move items through stages — pondering, working, done. When you ship, your client knows instantly.' },
            { step: '4', title: 'Clients stay in the loop', desc: 'They get a portal that updates in real time. No status meetings. No "where are we on this?" emails.' },
          ].map((item) => (
            <div key={item.step} style={{ textAlign: 'center' }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: accent, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, margin: '0 auto 12px' }}>{item.step}</div>
              <p style={{ fontSize: 14, fontWeight: 600, color: dark, marginBottom: 6 }}>{item.title}</p>
              <p style={{ fontSize: 13, color: muted, lineHeight: 1.7 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Who it's for */}
      <div style={{ padding: `${sectionGap}px 0`, borderTop: `1px solid ${cardBorder}` }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, textAlign: 'center' }}>Is this for me?</p>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, textAlign: 'center', marginBottom: 16, letterSpacing: '-0.02em' }}>
          Two Cents is for people who build things for other people.
        </h2>
        <p style={{ fontSize: 15, color: muted, maxWidth: 540, margin: '0 auto 40px', lineHeight: 1.7, textAlign: 'center' }}>
          If you launch products and then manage them for clients &mdash;
          agencies, freelancers, dev shops, internal platform teams &mdash;
          this is the tool you wish existed six months ago.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          {[
            { label: 'Great fit', items: ['Agencies managing multiple client projects', 'Freelancers who ship and support', 'Dev teams with client-facing products', 'Anyone tired of post-launch chaos'] },
            { label: 'Not the right fit', items: ['Internal-only tools with no clients', 'Pre-launch product development', 'Enterprise IT ticketing systems', 'You only need a survey or feedback form'] },
          ].map((col) => (
            <div key={col.label} style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 12, padding: '24px 28px' }}>
              <p style={{ fontSize: 14, fontWeight: 600, color: dark, marginBottom: 12 }}>{col.label}</p>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {col.items.map((item) => (
                  <li key={item} style={{ fontSize: 14, color: muted, lineHeight: 1.6, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <span style={{ color: col.label === 'Great fit' ? '#22C55E' : '#D1CBC5', fontSize: 16, lineHeight: '22px', flexShrink: 0 }}>
                      {col.label === 'Great fit' ? '\u2713' : '\u2013'}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Final CTA */}
      <div style={{ padding: `${sectionGap}px 0 80px`, textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, marginBottom: 16, letterSpacing: '-0.02em' }}>
          Stop managing the aftermath. Start running it.
        </h2>
        <p style={{ fontSize: 16, color: muted, maxWidth: 480, margin: '0 auto 32px', lineHeight: 1.7 }}>
          One dashboard, every project, both sides of the relationship. Five minutes to set up.
        </p>
        <button
          onClick={onSignup}
          style={{ background: accent, border: 'none', borderRadius: 10, padding: '14px 36px', fontSize: 16, fontWeight: 600, color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-body)', boxShadow: '0 4px 16px rgba(155, 126, 216, 0.3)', transition: 'transform 0.15s' }}
          onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
          onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
        >
          Get started free
        </button>
        <p style={{ fontSize: 12, color: '#B8B3AE', marginTop: 12 }}>Free to start. No credit card required.</p>
      </div>

      {/* Footer */}
      <div style={{ borderTop: `1px solid ${cardBorder}`, padding: '24px 0', textAlign: 'center' }}>
        <span style={{ fontSize: 12, color: '#B8B3AE' }}>Two Cents &mdash; Everything after &ldquo;it&rsquo;s live&rdquo;</span>
      </div>
    </div>
  );
}


function AuthForm({ mode, onSwitch, onBack, onForgot }: { mode: 'login' | 'signup'; onSwitch: () => void; onBack: () => void; onForgot: () => void }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`/api/v1/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name: name || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Something went wrong');
        return;
      }
      router.push(mode === 'signup' ? '/onboarding' : '/dashboard');
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 380 }}>
        <button
          onClick={onBack}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8A8580', fontSize: 13, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Back
        </button>

        <div style={{ marginBottom: 32 }}>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700 }}>
            <span style={{ color: '#9B7ED8' }}>Two</span>{' '}
            <span style={{ color: '#6B6560' }}>Cents</span>
          </span>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, color: '#6B6560', marginTop: 8 }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style={{ fontSize: 14, color: '#8A8580', marginTop: 4 }}>
            {mode === 'login' ? 'Log in to your Two Cents dashboard.' : 'Set up your post-launch dashboard in minutes.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {mode === 'signup' && (
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#6B6560', marginBottom: 6 }}>Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 14, border: '1px solid #EDE9E4',
                  borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
                }}
              />
            </div>
          )}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#6B6560', marginBottom: 6 }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
              style={{
                width: '100%', padding: '10px 14px', fontSize: 14, border: '1px solid #EDE9E4',
                borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#6B6560', marginBottom: 6 }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'At least 6 characters' : 'Password'}
              required
              style={{
                width: '100%', padding: '10px 14px', fontSize: 14, border: '1px solid #EDE9E4',
                borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
              }}
            />
            {mode === 'login' && (
              <button
                type="button"
                onClick={onForgot}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9B7ED8', fontSize: 12, fontWeight: 500, marginTop: 6, fontFamily: 'var(--font-body)', padding: 0 }}
              >
                Forgot password?
              </button>
            )}
          </div>

          {error && (
            <div style={{ background: '#FEE2E2', color: '#991B1B', fontSize: 13, fontWeight: 500, padding: '10px 14px', borderRadius: 8 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              background: '#9B7ED8',
              border: 'none',
              borderRadius: 8,
              padding: '12px 20px',
              fontSize: 15,
              fontWeight: 600,
              color: '#fff',
              cursor: loading ? 'wait' : 'pointer',
              fontFamily: 'var(--font-body)',
              opacity: loading ? 0.6 : 1,
              marginTop: 4,
            }}
          >
            {loading ? '...' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 13, color: '#8A8580', marginTop: 20 }}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            onClick={onSwitch}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9B7ED8', fontWeight: 600, fontSize: 13, fontFamily: 'var(--font-body)' }}
          >
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </div>
    </div>
  );
}

function ForgotPasswordForm({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 380 }}>
        <button
          onClick={onBack}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8A8580', fontSize: 13, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Back to login
        </button>

        <div style={{ marginBottom: 32 }}>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700 }}>
            <span style={{ color: '#9B7ED8' }}>Two</span>{' '}
            <span style={{ color: '#6B6560' }}>Cents</span>
          </span>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, color: '#6B6560', marginTop: 8 }}>
            Reset your password
          </h2>
          <p style={{ fontSize: 14, color: '#8A8580', marginTop: 4 }}>
            {sent ? "Check your email for a reset link." : "Enter your email and we'll send you a reset link."}
          </p>
        </div>

        {!sent ? (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#6B6560', marginBottom: 6 }}>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 14, border: '1px solid #EDE9E4',
                  borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
                }}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#9B7ED8', border: 'none', borderRadius: 8, padding: '12px 20px',
                fontSize: 15, fontWeight: 600, color: '#fff', cursor: loading ? 'wait' : 'pointer',
                fontFamily: 'var(--font-body)', opacity: loading ? 0.6 : 1, marginTop: 4,
              }}
            >
              {loading ? '...' : 'Send reset link'}
            </button>
          </form>
        ) : (
          <div style={{ background: '#F0EBFF', padding: '16px 20px', borderRadius: 10, fontSize: 14, color: '#6B6560', lineHeight: 1.6 }}>
            If an account exists with that email, you'll receive a reset link shortly.
          </div>
        )}
      </div>
    </div>
  );
}

function ResetPasswordForm({ token, onBack }: { token: string; onBack: () => void }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Something went wrong');
        return;
      }
      setDone(true);
      window.history.replaceState({}, '', '/');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ marginBottom: 32 }}>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700 }}>
            <span style={{ color: '#9B7ED8' }}>Two</span>{' '}
            <span style={{ color: '#6B6560' }}>Cents</span>
          </span>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, color: '#6B6560', marginTop: 8 }}>
            {done ? 'Password updated' : 'Set a new password'}
          </h2>
        </div>

        {done ? (
          <div>
            <div style={{ background: '#F0EBFF', padding: '16px 20px', borderRadius: 10, fontSize: 14, color: '#6B6560', lineHeight: 1.6, marginBottom: 20 }}>
              Your password has been reset. You can now log in.
            </div>
            <button
              onClick={onBack}
              style={{
                background: '#9B7ED8', border: 'none', borderRadius: 8, padding: '12px 20px',
                fontSize: 15, fontWeight: 600, color: '#fff', cursor: 'pointer',
                fontFamily: 'var(--font-body)', width: '100%',
              }}
            >
              Go to login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#6B6560', marginBottom: 6 }}>New password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 14, border: '1px solid #EDE9E4',
                  borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#6B6560', marginBottom: 6 }}>Confirm password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                required
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 14, border: '1px solid #EDE9E4',
                  borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
                }}
              />
            </div>

            {error && (
              <div style={{ background: '#FEE2E2', color: '#991B1B', fontSize: 13, fontWeight: 500, padding: '10px 14px', borderRadius: 8 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#9B7ED8', border: 'none', borderRadius: 8, padding: '12px 20px',
                fontSize: 15, fontWeight: 600, color: '#fff', cursor: loading ? 'wait' : 'pointer',
                fontFamily: 'var(--font-body)', opacity: loading ? 0.6 : 1, marginTop: 4,
              }}
            >
              {loading ? '...' : 'Reset password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
