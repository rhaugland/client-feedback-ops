import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { verifyPassword, createSession } from '@/lib/auth';

export default function LoginPage() {
  async function login(formData: FormData) {
    'use server';
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    if (!email || !password) return;

    const user = await db.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) return;

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) return;

    await createSession(user.id);
    redirect('/dashboard');
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <a
            href="/"
            className="text-2xl font-bold tracking-tight no-underline"
            style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)' }}
          >
            Two Cents
          </a>
          <p className="mt-3 text-sm" style={{ color: 'var(--text-muted)' }}>
            Welcome back. Log in to your dashboard.
          </p>
        </div>

        <div className="card p-8">
          <form action={login} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-medium uppercase tracking-wider mb-2"
                style={{ color: 'var(--text-muted)' }}
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@company.com"
                required
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium uppercase tracking-wider mb-2"
                style={{ color: 'var(--text-muted)' }}
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="Your password"
                required
              />
            </div>
            <button type="submit" className="btn-primary mt-2">
              Log In
            </button>
          </form>
        </div>

        <p className="text-center mt-6 text-sm" style={{ color: 'var(--text-muted)' }}>
          Don&apos;t have an account?{' '}
          <a href="/auth/signup" className="font-medium">
            Sign up
          </a>
        </p>
      </div>
    </main>
  );
}
