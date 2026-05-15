'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function LandingPage() {
  const [mode, setMode] = useState<'landing' | 'login' | 'signup'>('landing');

  return (
    <div style={{ background: '#FAF8F5', minHeight: '100vh' }}>
      {mode === 'landing' && <Hero onLogin={() => setMode('login')} onSignup={() => setMode('signup')} />}
      {mode === 'login' && <AuthForm mode="login" onSwitch={() => setMode('signup')} onBack={() => setMode('landing')} />}
      {mode === 'signup' && <AuthForm mode="signup" onSwitch={() => setMode('login')} onBack={() => setMode('landing')} />}
    </div>
  );
}

function Hero({ onLogin, onSignup }: { onLogin: () => void; onSignup: () => void }) {
  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
      {/* Nav */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px 0' }}>
        <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
          <span style={{ color: '#9B7ED8' }}>Two</span>{' '}
          <span style={{ color: '#6B6560' }}>Cents</span>
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={onLogin}
            style={{ background: 'none', border: '1px solid #EDE9E4', borderRadius: 8, padding: '8px 20px', fontSize: 14, fontWeight: 500, color: '#6B6560', cursor: 'pointer', fontFamily: 'var(--font-body)' }}
          >
            Log in
          </button>
          <button
            onClick={onSignup}
            style={{ background: '#9B7ED8', border: 'none', borderRadius: 8, padding: '8px 20px', fontSize: 14, fontWeight: 500, color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-body)' }}
          >
            Get started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ textAlign: 'center', padding: '80px 0 60px' }}>
        <div style={{ display: 'inline-block', background: '#F0EBFF', borderRadius: 20, padding: '4px 14px', marginBottom: 20 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#9B7ED8', letterSpacing: '0.04em' }}>CLOSED-LOOP FEEDBACK</span>
        </div>
        <h1 style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'clamp(36px, 5vw, 56px)',
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacing: '-0.03em',
          marginBottom: 20,
        }}>
          <span style={{ color: '#6B6560' }}>Bye bye black box.</span>
          <br />
          <span style={{ color: '#9B7ED8' }}>Hello transparency.</span>
        </h1>
        <p style={{ fontSize: 18, color: '#8A8580', maxWidth: 520, margin: '0 auto 40px', lineHeight: 1.6 }}>
          Your users deserve to know what happens after they hit submit.
          Two Cents closes the loop between feedback and action.
        </p>
        <button
          onClick={onSignup}
          style={{
            background: '#9B7ED8',
            border: 'none',
            borderRadius: 10,
            padding: '14px 32px',
            fontSize: 16,
            fontWeight: 600,
            color: '#fff',
            cursor: 'pointer',
            fontFamily: 'var(--font-body)',
            boxShadow: '0 4px 16px rgba(155, 126, 216, 0.3)',
            transition: 'transform 0.15s',
          }}
          onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
          onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
        >
          Start for free
        </button>
      </div>

      {/* Comparison Grid */}
      <div style={{ padding: '0 0 80px' }}>
        <h2 style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 24,
          fontWeight: 700,
          textAlign: 'center',
          marginBottom: 8,
          color: '#6B6560',
        }}>
          The difference is transparency
        </h2>
        <p style={{ textAlign: 'center', fontSize: 14, color: '#8A8580', marginBottom: 40 }}>
          Most tools take feedback in and hope for the best. We show users the whole journey.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '200px 1fr 1fr',
          gap: 0,
          borderRadius: 16,
          overflow: 'hidden',
          border: '1px solid #EDE9E4',
          background: '#fff',
          boxShadow: '0 2px 20px rgba(45, 42, 38, 0.06)',
        }}>
          {/* Header row */}
          <div style={{ padding: '16px 20px', background: '#FAF8F5', borderBottom: '1px solid #EDE9E4' }} />
          <div style={{
            padding: '16px 20px',
            background: '#FAF8F5',
            borderBottom: '1px solid #EDE9E4',
            borderLeft: '1px solid #EDE9E4',
            textAlign: 'center',
          }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#8A8580', letterSpacing: '0.03em' }}>OTHERS</span>
          </div>
          <div style={{
            padding: '16px 20px',
            background: '#F0EBFF',
            borderBottom: '1px solid #E0D8F0',
            borderLeft: '1px solid #EDE9E4',
            textAlign: 'center',
          }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#9B7ED8', letterSpacing: '0.03em' }}>TWO CENTS</span>
          </div>

          {/* Rows */}
          {[
            {
              label: 'Feedback submitted',
              others: { icon: '📥', text: 'Ticket created', color: '#6B7280' },
              us: { icon: '📥', text: 'Ticket created + user subscribed', color: '#7C3AED' },
            },
            {
              label: 'Processing',
              others: { icon: '🕳️', text: 'Black hole', color: '#6B7280' },
              us: { icon: '🔍', text: 'AI categorizes, triages, deduplicates', color: '#7C3AED' },
            },
            {
              label: 'Status updates',
              others: { icon: '🤷', text: 'Nothing — radio silence', color: '#6B7280' },
              us: { icon: '📡', text: 'Live portal: user sees every stage', color: '#7C3AED' },
            },
            {
              label: 'Team working on it',
              others: { icon: '❓', text: '"We\'ll look into it"', color: '#6B7280' },
              us: { icon: '🔧', text: 'Working → Pondering → Completed', color: '#7C3AED' },
            },
            {
              label: 'On completion',
              others: { icon: '🦗', text: '...crickets', color: '#6B7280' },
              us: { icon: '🎉', text: 'User notified — "You already knew this ;)"', color: '#7C3AED' },
            },
            {
              label: 'Changelog',
              others: { icon: '📝', text: 'Manual, maybe', color: '#6B7280' },
              us: { icon: '✨', text: 'Auto-generated from shipped items', color: '#7C3AED' },
            },
          ].map((row, i) => (
            <Row key={i} {...row} isLast={i === 5} />
          ))}
        </div>
      </div>

      {/* Features strip */}
      <div style={{ padding: '0 0 80px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {[
            { icon: '💬', title: 'Feedback & Support', desc: 'One widget handles feature requests, bug reports, and support.' },
            { icon: '🤖', title: 'AI Triage', desc: 'Auto-categorize, tag, deduplicate, and assess risk and difficulty.' },
            { icon: '📊', title: 'Client Portal', desc: 'Users track their submissions in real-time. No more "any update?"' },
            { icon: '🔔', title: 'Ship & Tell', desc: 'When you ship it, subscribers get notified automatically.' },
          ].map((f) => (
            <div key={f.title} style={{
              background: '#fff',
              border: '1px solid #EDE9E4',
              borderRadius: 12,
              padding: 24,
            }}>
              <div style={{ fontSize: 24, marginBottom: 12 }}>{f.icon}</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 15, fontWeight: 600, color: '#6B6560', marginBottom: 6 }}>{f.title}</h3>
              <p style={{ fontSize: 13, color: '#8A8580', lineHeight: 1.5 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div style={{ textAlign: 'center', padding: '0 0 100px' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 700, color: '#6B6560', marginBottom: 12 }}>
          Ready to close the loop?
        </h2>
        <p style={{ fontSize: 15, color: '#8A8580', marginBottom: 24 }}>Free to start. Set up in under 2 minutes.</p>
        <button
          onClick={onSignup}
          style={{
            background: '#9B7ED8',
            border: 'none',
            borderRadius: 10,
            padding: '14px 32px',
            fontSize: 16,
            fontWeight: 600,
            color: '#fff',
            cursor: 'pointer',
            fontFamily: 'var(--font-body)',
            boxShadow: '0 4px 16px rgba(155, 126, 216, 0.3)',
          }}
        >
          Get started free
        </button>
      </div>

      {/* Footer */}
      <div style={{ borderTop: '1px solid #EDE9E4', padding: '24px 0', textAlign: 'center' }}>
        <span style={{ fontSize: 12, color: '#8A8580' }}>
          <span style={{ color: '#9B7ED8', fontWeight: 600 }}>Two</span>{' '}
          <span style={{ color: '#6B6560', fontWeight: 600 }}>Cents</span>
          {' '}&middot; Closed-loop feedback for teams that ship
        </span>
      </div>
    </div>
  );
}

function Row({ label, others, us, isLast }: {
  label: string;
  others: { icon: string; text: string; color: string };
  us: { icon: string; text: string; color: string };
  isLast: boolean;
}) {
  const border = isLast ? {} : { borderBottom: '1px solid #EDE9E4' };
  return (
    <>
      <div style={{ padding: '14px 20px', fontSize: 13, fontWeight: 600, color: '#6B6560', display: 'flex', alignItems: 'center', ...border }}>
        {label}
      </div>
      <div style={{ padding: '14px 20px', borderLeft: '1px solid #EDE9E4', display: 'flex', alignItems: 'center', gap: 8, ...border }}>
        <span style={{ fontSize: 16 }}>{others.icon}</span>
        <span style={{ fontSize: 13, color: others.color }}>{others.text}</span>
      </div>
      <div style={{ padding: '14px 20px', borderLeft: '1px solid #EDE9E4', background: '#FDFBFF', display: 'flex', alignItems: 'center', gap: 8, ...border }}>
        <span style={{ fontSize: 16 }}>{us.icon}</span>
        <span style={{ fontSize: 13, color: us.color, fontWeight: 500 }}>{us.text}</span>
      </div>
    </>
  );
}

function AuthForm({ mode, onSwitch, onBack }: { mode: 'login' | 'signup'; onSwitch: () => void; onBack: () => void }) {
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
