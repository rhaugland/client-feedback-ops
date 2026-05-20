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

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  if (error) {
    return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_error=denied`);
  }

  if (!code || !state) {
    return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_error=missing_params`);
  }

  // Verify CSRF state
  const cookieStore = await cookies();
  const savedState = cookieStore.get('outlook_oauth_state')?.value;
  cookieStore.delete('outlook_oauth_state');

  if (!savedState || savedState !== state) {
    return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_error=invalid_state`);
  }

  const clientId = process.env.MICROSOFT_CLIENT_ID!;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET!;
  const redirectUri = `${baseUrl}/api/v1/outlook/callback`;

  // Exchange code for tokens
  const tokenRes = await fetch('https://login.microsoftonline.com/organizations/oauth2/v2.0/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
      scope: 'Mail.Read Mail.Send Mail.ReadWrite User.Read offline_access',
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok) {
    console.error('[outlook-oauth] Token exchange failed:', tokenData);
    return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_error=token_exchange`);
  }

  // Get user's email address
  const profileRes = await fetch('https://graph.microsoft.com/v1.0/me', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await profileRes.json();
  const email = profile.mail || profile.userPrincipalName || '';

  // Upsert OutlookAccount
  await db.outlookAccount.upsert({
    where: { userId: session.userId },
    create: {
      userId: session.userId,
      email,
      accessToken: encryptToken(tokenData.access_token),
      refreshToken: encryptToken(tokenData.refresh_token),
      expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      connected: true,
    },
    update: {
      email,
      accessToken: encryptToken(tokenData.access_token),
      refreshToken: encryptToken(tokenData.refresh_token),
      expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      connected: true,
      lastSyncAt: null,
    },
  });

  return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_success=connected`);
}
