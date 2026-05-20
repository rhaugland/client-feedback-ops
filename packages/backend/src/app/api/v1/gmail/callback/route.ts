import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSession } from '@/lib/auth';
import { encryptToken } from '@/lib/gmail/crypto';
import { db } from '@/lib/db';

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.redirect('/');

  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');

  if (error) {
    return NextResponse.redirect('/dashboard/settings/gmail?error=denied');
  }

  if (!code || !state) {
    return NextResponse.redirect('/dashboard/settings/gmail?error=missing_params');
  }

  // Verify CSRF state
  const cookieStore = await cookies();
  const savedState = cookieStore.get('gmail_oauth_state')?.value;
  cookieStore.delete('gmail_oauth_state');

  if (!savedState || savedState !== state) {
    return NextResponse.redirect('/dashboard/settings/gmail?error=invalid_state');
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/v1/gmail/callback`;

  // Exchange code for tokens
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok) {
    console.error('[gmail-oauth] Token exchange failed:', tokenData);
    return NextResponse.redirect('/dashboard/settings/gmail?error=token_exchange');
  }

  // Get user's Gmail address
  const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await profileRes.json();

  // Upsert GmailAccount
  await db.gmailAccount.upsert({
    where: { userId: session.userId },
    create: {
      userId: session.userId,
      email: profile.emailAddress,
      accessToken: encryptToken(tokenData.access_token),
      refreshToken: encryptToken(tokenData.refresh_token),
      expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      connected: true,
    },
    update: {
      email: profile.emailAddress,
      accessToken: encryptToken(tokenData.access_token),
      refreshToken: encryptToken(tokenData.refresh_token),
      expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      connected: true,
      lastSyncAt: null,
    },
  });

  return NextResponse.redirect(
    `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/settings/gmail?success=connected`,
  );
}
