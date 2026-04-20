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
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-xs">
        <div className="mb-8">
          <a
            href="/"
            className="text-lg font-semibold tracking-tight no-underline"
            style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)' }}
          >
            Two Cents
          </a>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Log in to your account
          </p>
        </div>

        <form action={login} className="flex flex-col gap-3">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium mb-1"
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
              className="block text-xs font-medium mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Password"
              required
            />
          </div>
          <button type="submit" className="btn-primary w-full mt-1">
            Log in
          </button>
        </form>

        <p className="mt-5 text-xs" style={{ color: 'var(--text-muted)' }}>
          No account?{' '}
          <a href="/auth/signup" className="font-medium">
            Sign up
          </a>
        </p>
      </div>
    </main>
  );
}
