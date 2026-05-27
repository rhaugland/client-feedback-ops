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
          Post-launch ops for dev teams
        </p>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(36px, 5vw, 54px)', fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: 20 }}>
          <span style={{ color: dark }}>Make post-launch </span>
          <span style={{ color: accent }}>the best part.</span>
        </h1>
        <p style={{ fontSize: 18, color: muted, maxWidth: 600, margin: '0 auto 16px', lineHeight: 1.7 }}>
          One place for agencies to manage every client after handoff.
          One place for clients to see exactly what&#39;s happening with their product.
        </p>
        <p style={{ fontSize: 16, color: muted, maxWidth: 520, margin: '0 auto 40px', lineHeight: 1.7 }}>
          No black box. No &ldquo;we&#39;ll get back to you.&rdquo; Just clarity.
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
          After launch, everyone goes quiet.
        </h2>
        <p style={{ fontSize: 16, color: muted, maxWidth: 560, margin: '0 auto 40px', lineHeight: 1.8, textAlign: 'center' }}>
          You shipped the product. The client says thanks. Then... silence. Feedback trickles in across Slack, email, and calls.
          Clients wonder if anything is being worked on. Your team juggles spreadsheets across accounts.
          Nobody has a clear picture.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
          {[
            { label: 'Agencies feel', desc: 'Scattered. Feedback is everywhere — Slack, email, meetings. Each client is a different system. Nothing is prioritized.' },
            { label: 'Clients feel', desc: 'In the dark. They submitted feedback weeks ago. Did anyone read it? Is it being worked on? When will it ship?' },
          ].map((item) => (
            <div key={item.label} style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 12, padding: '24px 28px' }}>
              <p style={{ fontSize: 14, fontWeight: 600, color: dark, marginBottom: 8 }}>{item.label}</p>
              <p style={{ fontSize: 14, color: muted, lineHeight: 1.7 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Two sides */}
      <div style={{ padding: `${sectionGap}px 0`, borderTop: `1px solid ${cardBorder}` }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, textAlign: 'center' }}>Two sides, one platform</p>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, textAlign: 'center', marginBottom: 48, letterSpacing: '-0.02em' }}>
          Built for the agency. Loved by the client.
        </h2>

        {/* For agencies */}
        <div style={{ marginBottom: 48 }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700, color: dark, marginBottom: 20 }}>
            <span style={{ color: accent, marginRight: 8 }}>&#9670;</span>For agencies &amp; dev teams
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {[
              { title: 'One inbox, every client', desc: 'All feedback, support, and feature requests across every account — in one prioritized stream.' },
              { title: 'AI does the sorting', desc: 'Items are auto-triaged by difficulty, risk, and domain. You decide what to work on, not where to look.' },
              { title: 'Source of truth', desc: 'No more spreadsheets per client. One dashboard shows what matters most across your entire portfolio.' },
              { title: 'Ship and notify', desc: 'Mark items complete and your clients are automatically updated. Close the loop without writing an email.' },
            ].map((item) => (
              <div key={item.title} style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 12, padding: '20px 24px' }}>
                <p style={{ fontSize: 14, fontWeight: 600, color: dark, marginBottom: 6 }}>{item.title}</p>
                <p style={{ fontSize: 13, color: muted, lineHeight: 1.7 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* For clients */}
        <div>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700, color: dark, marginBottom: 20 }}>
            <span style={{ color: accent, marginRight: 8 }}>&#9670;</span>For their clients
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {[
              { title: 'Track it like a coffee order', desc: 'Submitted \u2192 Reviewing \u2192 Working on it \u2192 Done. Your clients see exactly where every request is, in real time.' },
              { title: 'No black box', desc: 'Clients get their own portal. They see what was received, what\'s prioritized, and what shipped — without asking.' },
              { title: 'Weekly updates, automatic', desc: 'AI-generated summaries show what was worked on, what shipped, and what\'s next. Clients feel informed, not ignored.' },
              { title: 'Give feedback in 10 seconds', desc: 'A lightweight widget on their product. Click, type, done. No logins, no ticket systems, no friction.' },
            ].map((item) => (
              <div key={item.title} style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 12, padding: '20px 24px' }}>
                <p style={{ fontSize: 14, fontWeight: 600, color: dark, marginBottom: 6 }}>{item.title}</p>
                <p style={{ fontSize: 13, color: muted, lineHeight: 1.7 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How it works */}
      <div style={{ padding: `${sectionGap}px 0`, borderTop: `1px solid ${cardBorder}` }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, textAlign: 'center' }}>How it works</p>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, textAlign: 'center', marginBottom: 48, letterSpacing: '-0.02em' }}>
          Five minutes to set up. Zero training needed.
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
          {[
            { step: '1', title: 'Drop in the widget', desc: 'One script tag on your client\'s site. They can submit feedback without logging in.' },
            { step: '2', title: 'AI triages everything', desc: 'Every item is classified by type, difficulty, risk, and domain — instantly.' },
            { step: '3', title: 'You work the board', desc: 'Drag items through stages: pondering, working, completed. One view across all clients.' },
            { step: '4', title: 'Clients see progress', desc: 'Their portal updates in real time. They track requests like packages — no wondering, no follow-up emails.' },
          ].map((item) => (
            <div key={item.step} style={{ textAlign: 'center' }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: accent, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, margin: '0 auto 12px' }}>{item.step}</div>
              <p style={{ fontSize: 14, fontWeight: 600, color: dark, marginBottom: 6 }}>{item.title}</p>
              <p style={{ fontSize: 13, color: muted, lineHeight: 1.7 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Why not the others */}
      <div style={{ padding: `${sectionGap}px 0`, borderTop: `1px solid ${cardBorder}` }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, textAlign: 'center' }}>Why Two Cents</p>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, textAlign: 'center', marginBottom: 16, letterSpacing: '-0.02em' }}>
          Other tools weren&#39;t built for this.
        </h2>
        <p style={{ fontSize: 15, color: muted, maxWidth: 520, margin: '0 auto 40px', lineHeight: 1.7, textAlign: 'center' }}>
          Project trackers are for your team. Support desks are for tickets. Feedback tools are for single products.
          None of them give your clients a window into the work.
        </p>
        <div style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 0, fontSize: 13 }}>
            {/* Header */}
            <div style={{ padding: '14px 20px', fontWeight: 600, color: dark, borderBottom: `1px solid ${cardBorder}` }} />
            <div style={{ padding: '14px 16px', fontWeight: 600, color: muted, borderBottom: `1px solid ${cardBorder}`, textAlign: 'center' }}>Feedback tools</div>
            <div style={{ padding: '14px 16px', fontWeight: 600, color: muted, borderBottom: `1px solid ${cardBorder}`, textAlign: 'center' }}>Project trackers</div>
            <div style={{ padding: '14px 16px', fontWeight: 600, color: accent, borderBottom: `1px solid ${cardBorder}`, textAlign: 'center' }}>Two Cents</div>
            {/* Rows */}
            {[
              ['Multi-client management', '\u2013', '\u2013', '\u2713'],
              ['Client-facing progress portal', '\u2013', '\u2013', '\u2713'],
              ['AI triage & prioritization', '\u2013', '\u2013', '\u2713'],
              ['Feedback collection widget', '\u2713', '\u2013', '\u2713'],
              ['Real-time order tracking for clients', '\u2013', '\u2013', '\u2713'],
              ['Auto weekly summaries', '\u2013', '\u2013', '\u2713'],
            ].map(([label, fb, pm, tc]) => (
              <div key={label} style={{ display: 'contents' }}>
                <div style={{ padding: '12px 20px', color: dark, borderBottom: `1px solid ${cardBorder}` }}>{label}</div>
                <div style={{ padding: '12px 16px', textAlign: 'center', color: fb === '\u2713' ? '#22C55E' : '#D1CBC5', borderBottom: `1px solid ${cardBorder}`, fontSize: 16 }}>{fb}</div>
                <div style={{ padding: '12px 16px', textAlign: 'center', color: pm === '\u2713' ? '#22C55E' : '#D1CBC5', borderBottom: `1px solid ${cardBorder}`, fontSize: 16 }}>{pm}</div>
                <div style={{ padding: '12px 16px', textAlign: 'center', color: tc === '\u2713' ? '#22C55E' : '#D1CBC5', borderBottom: `1px solid ${cardBorder}`, fontSize: 16 }}>{tc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div style={{ padding: `${sectionGap}px 0 80px`, textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: dark, marginBottom: 16, letterSpacing: '-0.02em' }}>
          Your clients deserve to see the work.
        </h2>
        <p style={{ fontSize: 16, color: muted, maxWidth: 480, margin: '0 auto 32px', lineHeight: 1.7 }}>
          Stop sending status updates. Start sharing progress. Make post-launch something clients look forward to.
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
        <span style={{ fontSize: 12, color: '#B8B3AE' }}>Two Cents &mdash; Post-launch ops for dev teams</span>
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
            {mode === 'login' ? 'Log in to your Two Cents dashboard.' : 'Start collecting feedback in minutes.'}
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
