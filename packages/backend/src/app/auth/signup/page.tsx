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
            Create your account to start collecting feedback.
          </p>
        </div>

        <div className="card p-8">
          <form action={signup} className="flex flex-col gap-4">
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
                placeholder="At least 8 characters"
                required
                minLength={8}
              />
            </div>
            <button type="submit" className="btn-primary mt-2">
              Create Account
            </button>
          </form>
        </div>

        <p className="text-center mt-6 text-sm" style={{ color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <a href="/auth/login" className="font-medium">
            Log in
          </a>
        </p>
      </div>
    </main>
  );
}
