import { NextResponse } from 'next/server';
import { getSignedReadUrl, isS3Configured } from '@/lib/storage';

const SIGNED_URL_TTL = 3600; // 1 hour

export async function GET(
  _req: Request,
  { params }: { params: { path: string[] } }
) {
  if (!isS3Configured()) {
    return NextResponse.json({ error: 'Storage not configured' }, { status: 501 });
  }

  const key = params.path.map((segment) => decodeURIComponent(segment)).join('/');

  if (!key || key.includes('..')) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 400 });
  }

  const signed = await getSignedReadUrl(key, SIGNED_URL_TTL);

  return NextResponse.redirect(signed, {
    status: 302,
    headers: {
      'Cache-Control': `private, max-age=${SIGNED_URL_TTL - 60}`,
    },
  });
}
