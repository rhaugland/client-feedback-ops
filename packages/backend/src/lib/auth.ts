import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { seedDemoData } from '@/lib/seed';

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-change-me');
const COOKIE_NAME = 'tc_session';

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'changeme';

export async function loginAsAdmin(username: string, password: string): Promise<boolean> {
  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    return false;
  }

  // Check if admin user exists
  let user = await db.user.findUnique({ where: { email: 'admin@twocents.local' } });

  if (!user) {
    // Create admin user and seed demo data
    user = await db.user.create({
      data: { email: 'admin@twocents.local', passwordHash: null },
    });
    await seedDemoData(user.id);
  }

  await createSession(user.id);
  return true;
}

export async function createSession(userId: string): Promise<string> {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .sign(SECRET);

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
  });

  return token;
}

export async function getSession(): Promise<{ userId: string } | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return { userId: payload.sub as string };
  } catch {
    return null;
  }
}
