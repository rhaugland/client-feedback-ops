import { redirect } from 'next/navigation';
import { loginAsAdmin } from '@/lib/auth';

export default function LoginPage() {
  async function login(formData: FormData) {
    'use server';
    const username = formData.get('username') as string;
    const password = formData.get('password') as string;

    if (!username || !password) return;

    const success = await loginAsAdmin(username, password);
    if (!success) return;

    redirect('/dashboard');
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-xs">
        <div className="mb-8">
          <span
            className="text-lg font-semibold tracking-tight"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            <span style={{ color: '#9B7ED8' }}>Two</span>{' '}
            <span style={{ color: '#6B6560' }}>Cents</span>
          </span>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Log in to your account
          </p>
        </div>

        <form action={login} className="flex flex-col gap-3">
          <div>
            <label
              htmlFor="username"
              className="block text-xs font-medium mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              placeholder="admin"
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
      </div>
    </main>
  );
}
