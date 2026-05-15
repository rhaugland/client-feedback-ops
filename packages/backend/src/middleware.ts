import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_API_PATHS = [
  '/api/v1/feedback',
  '/api/v1/onboarding',
  '/api/v1/portal/view',
  '/api/v1/roadmap/vote',
  '/api/v1/watch',
  '/api/v1/client',
  '/api/v1/projects',
  '/api/v1/stage',
  '/api/v1/members',
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isPublicApi = PUBLIC_API_PATHS.some((p) => pathname.startsWith(p));
  if (!isPublicApi) return NextResponse.next();

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: corsHeaders(req),
    });
  }

  // Add CORS headers to actual response
  const res = NextResponse.next();
  for (const [key, value] of Object.entries(corsHeaders(req))) {
    res.headers.set(key, value);
  }
  return res;
}

function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get('origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-api-key, x-idempotency-key',
    'Access-Control-Max-Age': '86400',
  };
}

export const config = {
  matcher: '/api/v1/:path*',
};
