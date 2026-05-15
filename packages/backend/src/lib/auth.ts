import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-change-me');
const COOKIE_NAME = 'tc_session';

export async function signup(email: string, password: string, name?: string): Promise<{ error?: string }> {
  email = email.trim().toLowerCase();
  if (!email || !email.includes('@')) return { error: 'Valid email required' };
  if (!password || password.length < 6) return { error: 'Password must be at least 6 characters' };

  const existing = await db.user.findUnique({ where: { email } });
  if (existing?.passwordHash) return { error: 'Account already exists' };

  const passwordHash = await bcrypt.hash(password, 10);

  if (existing) {
    // User was invited (exists without password) — set their password
    await db.user.update({
      where: { id: existing.id },
      data: { passwordHash, name: name || existing.name },
    });
    await createSession(existing.id);
  } else {
    const user = await db.user.create({
      data: { email, passwordHash, name: name || null },
    });
    await createSession(user.id);
  }

  return {};
}

export async function login(email: string, password: string): Promise<{ error?: string }> {
  email = email.trim().toLowerCase();
  if (!email || !password) return { error: 'Email and password required' };

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) return { error: 'Invalid email or password' };

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return { error: 'Invalid email or password' };

  await createSession(user.id);
  return {};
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

/**
 * Authenticate via session cookie OR x-api-key header (secret key).
 * Returns { userId, projectId } on success, null on failure.
 * For API key auth, userId is the first owner-level member of the project.
 */
export async function getSessionOrApiKey(req: Request): Promise<{ userId: string; projectId?: string } | null> {
  // Try session first
  const session = await getSession();
  if (session) return session;

  // Fall back to API secret key
  const apiKey = req.headers.get('x-api-key');
  if (!apiKey) return null;

  const project = await db.project.findUnique({
    where: { apiKeySecret: apiKey },
    include: { members: { where: { role: 'owner' }, take: 1 } },
  });
  if (!project || project.members.length === 0) return null;

  return { userId: project.members[0].userId, projectId: project.id };
}
