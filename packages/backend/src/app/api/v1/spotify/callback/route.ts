import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL('/dashboard', req.url));

  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');

  const cookieStore = await cookies();
  const savedState = cookieStore.get('spotify_oauth_state')?.value;
  cookieStore.delete('spotify_oauth_state');

  if (error || !code || state !== savedState) {
    return NextResponse.redirect(new URL('/dashboard?spotify_error=auth_failed', req.url));
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID!;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET!;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const redirectUri = `${baseUrl}/api/v1/spotify/callback`;

  // Exchange code for tokens
  const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL('/dashboard?spotify_error=token_failed', req.url));
  }

  const tokens = await tokenRes.json();

  // Store tokens in an httpOnly cookie (encrypted in production you'd use DB,
  // but for a personal music player cookie is fine)
  const spotifyData = {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: Date.now() + tokens.expires_in * 1000,
  };

  cookieStore.set('spotify_session', JSON.stringify(spotifyData), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30, // 30 days (refresh token lasts longer)
    path: '/',
  });

  return NextResponse.redirect(new URL('/dashboard?spotify_success=true', req.url));
}
