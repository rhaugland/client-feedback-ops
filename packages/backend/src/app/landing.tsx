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

/* ── Shared styles ─────────────────────────────────────────────── */

const accent = '#9B7ED8';
const textDark = '#2D2A26';
const textMid = '#6B6560';
const textLight = '#8A8580';
const border = '#EDE9E4';
const bg = '#FAF8F5';

const sectionStyle: React.CSSProperties = {
  maxWidth: 960,
  margin: '0 auto',
  padding: '0 24px',
};

/* ── Hero ──────────────────────────────────────────────────────── */

function Hero({ onLogin, onSignup }: { onLogin: () => void; onSignup: () => void }) {
  return (
    <>
      <div style={sectionStyle}>
        {/* Nav */}
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px 0' }}>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
            <span style={{ color: accent }}>Two</span>{' '}
            <span style={{ color: textMid }}>Cents</span>
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={onLogin}
              style={{ background: 'none', border: `1px solid ${border}`, borderRadius: 8, padding: '8px 20px', fontSize: 14, fontWeight: 500, color: textMid, cursor: 'pointer', fontFamily: 'var(--font-body)' }}
            >
              Log in
            </button>
            <button
              onClick={onSignup}
              style={{ background: accent, border: 'none', borderRadius: 8, padding: '8px 20px', fontSize: 14, fontWeight: 500, color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-body)' }}
            >
              Get started
            </button>
          </div>
        </nav>

        {/* Hero */}
        <div style={{ textAlign: 'center', padding: '80px 0 40px' }}>
          <div style={{
            display: 'inline-block',
            background: `${accent}14`,
            borderRadius: 99,
            padding: '6px 16px',
            fontSize: 13,
            fontWeight: 600,
            color: accent,
            marginBottom: 24,
            fontFamily: 'var(--font-body)',
          }}>
            Post-launch ops for dev teams
          </div>
          <h1 style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'clamp(36px, 5vw, 56px)',
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacing: '-0.03em',
            marginBottom: 20,
          }}>
            <span style={{ color: textDark }}>You shipped it.</span><br />
            <span style={{ color: accent }}>Now prove it&apos;s in good hands.</span>
          </h1>
          <p style={{ fontSize: 18, color: textLight, maxWidth: 560, margin: '0 auto 40px', lineHeight: 1.7 }}>
            The post-launch command center for software teams who build products for clients.
            Collect real feedback, triage it with AI, track every ticket, and give each client
            a live window into exactly what you&apos;re doing — no black box, no &quot;we&apos;ll get back to you.&quot;
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={onSignup}
              style={{
                background: accent,
                border: 'none',
                borderRadius: 10,
                padding: '14px 32px',
                fontSize: 16,
                fontWeight: 600,
                color: '#fff',
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
                boxShadow: `0 4px 16px ${accent}4D`,
                transition: 'transform 0.15s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              Start free
            </button>
            <button
              onClick={() => {
                const el = document.getElementById('how-it-works');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              style={{
                background: 'none',
                border: `1px solid ${border}`,
                borderRadius: 10,
                padding: '14px 32px',
                fontSize: 16,
                fontWeight: 600,
                color: textMid,
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
                transition: 'transform 0.15s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              See how it works
            </button>
          </div>
        </div>
      </div>

      {/* Problem statement */}
      <div style={{ background: '#fff', borderTop: `1px solid ${border}`, borderBottom: `1px solid ${border}`, padding: '60px 24px', marginTop: 40 }}>
        <div style={{ maxWidth: 720, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: textDark, marginBottom: 16 }}>
            Launch day is just the beginning.
          </h2>
          <p style={{ fontSize: 16, color: textLight, lineHeight: 1.7, maxWidth: 600, margin: '0 auto' }}>
            Your clients don&apos;t know what happens after handoff. Bugs get reported into Slack threads.
            Feature requests vanish into email chains. Nobody knows what&apos;s being worked on.
            Dev shops need a single pane of glass across every client — and clients need to see
            that their feedback is landing, being triaged, and getting built. Not a black box. A window.
          </p>
        </div>
      </div>

      {/* How it works */}
      <div id="how-it-works" style={{ ...sectionStyle, padding: '80px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: textDark, marginBottom: 12 }}>
            How it works
          </h2>
          <p style={{ fontSize: 16, color: textLight }}>
            One script tag. Instant feedback loop.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
          {[
            {
              step: '01',
              title: 'Drop in the widget',
              desc: 'One script tag on your client\'s site. Users tap a button to share feedback, report bugs, or send a note. Takes two minutes to install.',
            },
            {
              step: '02',
              title: 'AI triages everything',
              desc: 'Every submission is auto-categorized, tagged, sentiment-scored, and triaged by difficulty and risk. You see what matters first.',
            },
            {
              step: '03',
              title: 'Work it as a ticket',
              desc: 'Move items through stages — pondering, working, completed. Name them, assign them, comment internally. Your team sees one queue across all clients.',
            },
            {
              step: '04',
              title: 'Clients see everything',
              desc: 'Each client gets a branded portal showing exactly where their tickets sit, what\'s being worked on, and what shipped. Full transparency — zero status meetings.',
            },
          ].map((item) => (
            <div
              key={item.step}
              style={{
                background: '#fff',
                borderRadius: 14,
                padding: '28px 24px',
                border: `1px solid ${border}`,
              }}
            >
              <div style={{
                fontSize: 12,
                fontWeight: 700,
                color: accent,
                marginBottom: 12,
                fontFamily: 'var(--font-body)',
              }}>
                STEP {item.step}
              </div>
              <h3 style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 18,
                fontWeight: 700,
                color: textDark,
                marginBottom: 8,
              }}>
                {item.title}
              </h3>
              <p style={{ fontSize: 14, color: textLight, lineHeight: 1.6 }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Why Two Cents / differentiation */}
      <div style={{ background: '#fff', borderTop: `1px solid ${border}`, borderBottom: `1px solid ${border}`, padding: '80px 24px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: textDark, marginBottom: 12 }}>
              No black box. Full visibility.
            </h2>
            <p style={{ fontSize: 16, color: textLight, maxWidth: 520, margin: '0 auto' }}>
              Your clients see exactly what&apos;s happening. Your team sees everything across every client.
              Not a voting board. Not a helpdesk. A transparency layer for post-launch ops.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
            {[
              {
                title: 'Multi-project dashboard',
                desc: 'Every client project in one view. Filter, compare sentiment, spot patterns across your entire portfolio. No per-project switching.',
              },
              {
                title: 'AI-powered triage',
                desc: 'Feedback is categorized, tagged, deduped, and risk-scored automatically. Easy cosmetic fix or hard architectural change — you know before you click.',
              },
              {
                title: 'Live client portals',
                desc: 'Each client gets a branded portal showing their ticket queue position, what stage everything is at, and weekly progress summaries. They see the work happening — not silence.',
              },
              {
                title: 'Automatic ship notifications',
                desc: 'When you mark something shipped, the person who reported it gets notified with an AI-generated changelog. The loop closes itself — no manual follow-up.',
              },
              {
                title: 'Real feedback, not feature votes',
                desc: 'Your clients\' end users share what they actually think — in their own words. Raw signal from the people using the product, not curated wishlists.',
              },
              {
                title: 'Nothing hidden',
                desc: 'Ticket positions, stage changes, weekly summaries, cost breakdowns — everything is visible to the people who need it. Transparency is the default, not an upgrade.',
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  padding: '24px 0',
                  borderBottom: `1px solid ${border}`,
                }}
              >
                <h3 style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 16,
                  fontWeight: 700,
                  color: textDark,
                  marginBottom: 6,
                }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: 14, color: textLight, lineHeight: 1.6 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Comparison strip */}
      <div style={{ ...sectionStyle, padding: '80px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: textDark, marginBottom: 12 }}>
            The tools you know weren&apos;t built for this
          </h2>
          <p style={{ fontSize: 16, color: textLight, maxWidth: 520, margin: '0 auto' }}>
            Feedback tools serve product companies. Helpdesks serve support teams.
            Neither was designed for dev teams running post-launch ops across a client roster.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16,
          maxWidth: 720,
          margin: '0 auto',
        }}>
          {[
            { tool: 'Canny, Nolt', gap: 'Built for one product\'s backlog, priced per tracked user. Not for agencies.' },
            { tool: 'Jira, Linear', gap: 'Internal dev tracking. Your clients can\'t see progress or submit feedback.' },
            { tool: 'Intercom, Zendesk', gap: 'Support ticket queues. No AI triage, no client portal, no feedback loop.' },
          ].map((item) => (
            <div
              key={item.tool}
              style={{
                background: '#fff',
                borderRadius: 12,
                padding: '20px',
                border: `1px solid ${border}`,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 700, color: textDark, marginBottom: 6 }}>
                {item.tool}
              </div>
              <p style={{ fontSize: 13, color: textLight, lineHeight: 1.5 }}>
                {item.gap}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div style={{ background: textDark, padding: '80px 24px' }}>
        <div style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
            Your clients deserve to see the work, not just the invoice.
          </h2>
          <p style={{ fontSize: 16, color: '#B0ACA7', lineHeight: 1.7, marginBottom: 32 }}>
            Two Cents gives your dev team one place to manage every client&apos;s post-launch feedback,
            and gives every client a live portal that proves you&apos;re on it — not a black box
            with a monthly bill.
          </p>
          <button
            onClick={onSignup}
            style={{
              background: accent,
              border: 'none',
              borderRadius: 10,
              padding: '14px 36px',
              fontSize: 16,
              fontWeight: 600,
              color: '#fff',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              boxShadow: `0 4px 16px ${accent}4D`,
              transition: 'transform 0.15s',
            }}
            onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
            onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
          >
            Get started free
          </button>
        </div>
      </div>

      {/* Footer */}
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <span style={{ fontSize: 13, color: textLight }}>
          <span style={{ color: accent, fontWeight: 600 }}>Two</span>{' '}
          <span style={{ color: textMid, fontWeight: 600 }}>Cents</span>
          {' '}&middot; Post-launch ops for dev teams
        </span>
      </div>
    </>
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
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: textLight, fontSize: 13, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Back
        </button>

        <div style={{ marginBottom: 32 }}>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700 }}>
            <span style={{ color: accent }}>Two</span>{' '}
            <span style={{ color: textMid }}>Cents</span>
          </span>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, color: textMid, marginTop: 8 }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style={{ fontSize: 14, color: textLight, marginTop: 4 }}>
            {mode === 'login' ? 'Log in to your Two Cents dashboard.' : 'Start managing post-launch feedback in minutes.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {mode === 'signup' && (
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: textMid, marginBottom: 6 }}>Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 14, border: `1px solid ${border}`,
                  borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
                }}
              />
            </div>
          )}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: textMid, marginBottom: 6 }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
              style={{
                width: '100%', padding: '10px 14px', fontSize: 14, border: `1px solid ${border}`,
                borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: textMid, marginBottom: 6 }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'At least 6 characters' : 'Password'}
              required
              style={{
                width: '100%', padding: '10px 14px', fontSize: 14, border: `1px solid ${border}`,
                borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
              }}
            />
            {mode === 'login' && (
              <button
                type="button"
                onClick={onForgot}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: accent, fontSize: 12, fontWeight: 500, marginTop: 6, fontFamily: 'var(--font-body)', padding: 0 }}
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
              background: accent,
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

        <p style={{ textAlign: 'center', fontSize: 13, color: textLight, marginTop: 20 }}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            onClick={onSwitch}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: accent, fontWeight: 600, fontSize: 13, fontFamily: 'var(--font-body)' }}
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
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: textLight, fontSize: 13, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Back to login
        </button>

        <div style={{ marginBottom: 32 }}>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700 }}>
            <span style={{ color: accent }}>Two</span>{' '}
            <span style={{ color: textMid }}>Cents</span>
          </span>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, color: textMid, marginTop: 8 }}>
            Reset your password
          </h2>
          <p style={{ fontSize: 14, color: textLight, marginTop: 4 }}>
            {sent ? "Check your email for a reset link." : "Enter your email and we'll send you a reset link."}
          </p>
        </div>

        {!sent ? (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: textMid, marginBottom: 6 }}>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 14, border: `1px solid ${border}`,
                  borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
                }}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{
                background: accent, border: 'none', borderRadius: 8, padding: '12px 20px',
                fontSize: 15, fontWeight: 600, color: '#fff', cursor: loading ? 'wait' : 'pointer',
                fontFamily: 'var(--font-body)', opacity: loading ? 0.6 : 1, marginTop: 4,
              }}
            >
              {loading ? '...' : 'Send reset link'}
            </button>
          </form>
        ) : (
          <div style={{ background: '#F0EBFF', padding: '16px 20px', borderRadius: 10, fontSize: 14, color: textMid, lineHeight: 1.6 }}>
            If an account exists with that email, you&apos;ll receive a reset link shortly.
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
            <span style={{ color: accent }}>Two</span>{' '}
            <span style={{ color: textMid }}>Cents</span>
          </span>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, color: textMid, marginTop: 8 }}>
            {done ? 'Password updated' : 'Set a new password'}
          </h2>
        </div>

        {done ? (
          <div>
            <div style={{ background: '#F0EBFF', padding: '16px 20px', borderRadius: 10, fontSize: 14, color: textMid, lineHeight: 1.6, marginBottom: 20 }}>
              Your password has been reset. You can now log in.
            </div>
            <button
              onClick={onBack}
              style={{
                background: accent, border: 'none', borderRadius: 8, padding: '12px 20px',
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
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: textMid, marginBottom: 6 }}>New password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 14, border: `1px solid ${border}`,
                  borderRadius: 8, background: '#fff', outline: 'none', fontFamily: 'var(--font-body)',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: textMid, marginBottom: 6 }}>Confirm password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                required
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 14, border: `1px solid ${border}`,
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
                background: accent, border: 'none', borderRadius: 8, padding: '12px 20px',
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
