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
    <div style={{ maxWidth: 400, margin: '100px auto', padding: 20 }}>
      <h1>Sign Up</h1>
      <form action={signup}>
        <input name="email" type="email" placeholder="Email" required style={{ display: 'block', width: '100%', padding: 8, marginBottom: 12 }} />
        <input name="password" type="password" placeholder="Password" required minLength={8} style={{ display: 'block', width: '100%', padding: 8, marginBottom: 12 }} />
        <button type="submit" style={{ width: '100%', padding: 10, background: '#4F46E5', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Sign Up</button>
      </form>
    </div>
  );
}
