import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const cookieStore = await cookies();
  const raw = cookieStore.get('spotify_session')?.value;
  if (!raw) return NextResponse.json({ connected: false });

  let data: { accessToken: string; refreshToken: string; expiresAt: number };
  try {
    data = JSON.parse(raw);
  } catch {
    return NextResponse.json({ connected: false });
  }

  // Refresh if expired or within 2 min of expiry
  if (data.expiresAt < Date.now() + 2 * 60 * 1000) {
    const clientId = process.env.SPOTIFY_CLIENT_ID!;
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET!;

    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: data.refreshToken,
      }),
    });

    if (!res.ok) {
      cookieStore.delete('spotify_session');
      return NextResponse.json({ connected: false });
    }

    const refreshed = await res.json();
    data.accessToken = refreshed.access_token;
    data.expiresAt = Date.now() + refreshed.expires_in * 1000;
    if (refreshed.refresh_token) data.refreshToken = refreshed.refresh_token;

    cookieStore.set('spotify_session', JSON.stringify(data), {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    });
  }

  return NextResponse.json({
    connected: true,
    accessToken: data.accessToken,
    expiresAt: data.expiresAt,
  });
}
