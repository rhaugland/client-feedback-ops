import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import { db } from '@/lib/db';

// POST — upload logo (as base64 data URL), save extracted colors
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const membership = await getSelectedProject(session.userId);
  if (!membership) return NextResponse.json({ error: 'No project' }, { status: 404 });

  const formData = await req.formData();
  const file = formData.get('logo') as File | null;
  const colorsJson = formData.get('colors') as string | null;

  const data: Record<string, any> = {};

  if (file) {
    // Limit to 500KB
    if (file.size > 500 * 1024) {
      return NextResponse.json({ error: 'Logo must be under 500KB' }, { status: 400 });
    }
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');
    data.logoUrl = `data:${file.type};base64,${base64}`;
  }

  if (colorsJson) {
    try {
      const colors = JSON.parse(colorsJson);
      if (colors.primary) {
        data.brandColors = colors;
        // Also update widget accent color to match brand
        data.widgetColors = {
          accent: colors.primary,
          bg: colors.bg || '#ffffff',
          text: colors.text || '#1a1a1a',
        };
      }
    } catch {
      return NextResponse.json({ error: 'Invalid colors JSON' }, { status: 400 });
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const updated = await db.project.update({
    where: { id: membership.projectId },
    data,
    select: { logoUrl: true, brandColors: true, widgetColors: true },
  });

  return NextResponse.json(updated);
}

// DELETE — remove logo and brand colors, reset widget to default
export async function DELETE() {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const membership = await getSelectedProject(session.userId);
  if (!membership) return NextResponse.json({ error: 'No project' }, { status: 404 });

  await db.project.update({
    where: { id: membership.projectId },
    data: {
      logoUrl: null,
      brandColors: Prisma.DbNull,
      widgetColors: { accent: '#f05324', bg: '#ffffff', text: '#1a1a1a' },
    },
  });

  return NextResponse.json({ ok: true });
}
