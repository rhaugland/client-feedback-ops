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
  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
      {/* Nav */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px 0' }}>
        <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
          <span style={{ color: '#9B7ED8' }}>Too</span>{' '}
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
          Too Cents closes the loop between feedback and action.
        </p>
        <p style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 600, color: '#6B6560', marginBottom: 24 }}>
          Your customers deserve to know, <span style={{ color: '#9B7ED8' }}>too</span>.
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
          Get started
        </button>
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
            <span style={{ color: '#9B7ED8' }}>Too</span>{' '}
            <span style={{ color: '#6B6560' }}>Cents</span>
          </span>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, color: '#6B6560', marginTop: 8 }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style={{ fontSize: 14, color: '#8A8580', marginTop: 4 }}>
            {mode === 'login' ? 'Log in to your Too Cents dashboard.' : 'Start collecting feedback in minutes.'}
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
            <span style={{ color: '#9B7ED8' }}>Too</span>{' '}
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
            <span style={{ color: '#9B7ED8' }}>Too</span>{' '}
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
