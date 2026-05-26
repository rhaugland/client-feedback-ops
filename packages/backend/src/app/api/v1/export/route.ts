import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const membership = await getSelectedProject(session.userId);
  if (!membership) return NextResponse.json({ error: 'No project' }, { status: 404 });

  const type = req.nextUrl.searchParams.get('type') || 'feedback';

  const items = await db.feedback.findMany({
    where: {
      projectId: membership.projectId,
      type: type === 'support' ? 'support' : 'feedback',
      OR: [{ status: null }, { status: { notIn: ['delete'] } }],
    },
    include: {
      comments: { orderBy: { createdAt: 'asc' } },
      subscriptions: { take: 1 },
      tags: { include: { tag: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const headers = type === 'support'
    ? ['ID', 'Category', 'Message', 'Status', 'Name', 'Email', 'Replies', 'Created']
    : ['ID', 'Sentiment', 'Category', 'Message', 'Votes', 'Status', 'Owner', 'Tags', 'Created'];

  const rows = items.map((item) => {
    const text = (item.responses as any)?.primary || '';
    const sub = item.subscriptions[0];

    if (type === 'support') {
      return [
        item.id,
        item.supportCategory || '',
        text,
        item.status || 'open',
        sub?.name || '',
        sub?.email || '',
        String(item.comments.length),
        item.createdAt.toISOString(),
      ];
    }

    return [
      item.id,
      String(item.sentiment),
      item.category || '',
      text,
      String(item.votes),
      item.status || '',
      item.owner || '',
      item.tags.map((t) => t.tag.name).join('; '),
      item.createdAt.toISOString(),
    ];
  });

  const escapeCSV = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return '"' + val.replace(/"/g, '""') + '"';
    }
    return val;
  };

  const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCSV).join(','))].join('\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${type}-export-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
