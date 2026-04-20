import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { hashPassword, createSession } from '@/lib/auth';

export default function SignupPage() {
  async function signup(formData: FormData) {
    'use server';
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    if (!email || !password) return;

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) return; // Could add error handling later

    const user = await db.user.create({
      data: { email, passwordHash: await hashPassword(password) },
    });

    const project = await db.project.create({
      data: { name: 'My Project', members: { create: { userId: user.id, role: 'owner' } } },
    });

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
            Create your account
          </p>
        </div>

        <form action={signup} className="flex flex-col gap-3">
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
              placeholder="At least 8 characters"
              required
              minLength={8}
            />
          </div>
          <button type="submit" className="btn-primary w-full mt-1">
            Create account
          </button>
        </form>

        <p className="mt-5 text-xs" style={{ color: 'var(--text-muted)' }}>
          Have an account?{' '}
          <a href="/auth/login" className="font-medium">
            Log in
          </a>
        </p>
      </div>
    </main>
  );
}
