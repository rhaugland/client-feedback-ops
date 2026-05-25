import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { projectKey, page, visitorId } = await req.json();

    if (!projectKey || !page || !visitorId) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const validPages = ['dashboard', 'roadmap', 'changelog', 'book'];
    if (!validPages.includes(page)) {
      return NextResponse.json({ error: 'Invalid page' }, { status: 400 });
    }

    const project = await db.project.findUnique({
      where: { apiKeyPublic: projectKey },
      select: { id: true },
    });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await db.portalView.create({
      data: {
        projectId: project.id,
        page,
        visitorId,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
