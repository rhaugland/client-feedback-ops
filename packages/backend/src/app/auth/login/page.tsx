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
    <div style={{ maxWidth: 400, margin: '100px auto', padding: 20 }}>
      <h1>Log In</h1>
      <form action={login}>
        <input name="email" type="email" placeholder="Email" required style={{ display: 'block', width: '100%', padding: 8, marginBottom: 12 }} />
        <input name="password" type="password" placeholder="Password" required style={{ display: 'block', width: '100%', padding: 8, marginBottom: 12 }} />
        <button type="submit" style={{ width: '100%', padding: 10, background: '#4F46E5', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Log In</button>
      </form>
    </div>
  );
}
