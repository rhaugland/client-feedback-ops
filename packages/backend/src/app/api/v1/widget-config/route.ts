import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get('key');
  if (!key) return NextResponse.json({ error: 'key is required' }, { status: 400 });

  const project = await db.project.findUnique({
    where: { apiKeyPublic: key },
    select: {
      widgetShape: true,
      widgetColors: true,
      widgetModes: true,
      monitorEnabled: true,
    },
  });

  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const colors = project.widgetColors as { accent?: string; bg?: string; text?: string } | null;
  const modes = project.widgetModes as { feedback?: boolean; support?: boolean } | null;

  return NextResponse.json({
    shape: project.widgetShape || 'pill',
    theme: {
      accentColor: colors?.accent || '#9B7ED8',
      backgroundColor: colors?.bg || '#ffffff',
      textColor: colors?.text || '#1a1a1a',
    },
    modes: {
      feedback: modes?.feedback ?? true,
      support: modes?.support ?? false,
    },
    monitor: project.monitorEnabled,
  }, {
    headers: { 'Cache-Control': 'public, max-age=60' },
  });
}
