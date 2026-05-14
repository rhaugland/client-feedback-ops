import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const url = new URL(req.url);
  const sentiment = url.searchParams.get('sentiment');
  const category = url.searchParams.get('category');
  const tag = url.searchParams.get('tag');
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '50'), 100);
  const offset = parseInt(url.searchParams.get('offset') || '0');

  const where: any = { projectId: id };
  if (sentiment) where.sentiment = parseInt(sentiment);
  if (category) where.category = category;
  if (tag) where.tags = { some: { tag: { name: tag } } };

  const feedback = await db.feedback.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset,
    include: { tags: { include: { tag: true } }, cluster: true },
  });

  return NextResponse.json({ feedback });
}
