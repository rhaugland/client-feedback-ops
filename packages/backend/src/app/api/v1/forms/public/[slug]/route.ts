import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const form = await db.form.findUnique({
    where: { slug },
    include: {
      project: {
        select: { brandColors: true },
      },
    },
  });

  if (!form) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (form.status === 'disabled') {
    return NextResponse.json({ error: 'This form is no longer accepting responses' }, { status: 410 });
  }

  return NextResponse.json({
    id: form.id,
    name: form.name,
    type: form.type,
    slug: form.slug,
    fields: form.fields,
    logoUrl: form.logoUrl,
    formColors: form.formColors,
    brandColors: form.project.brandColors,
  });
}
