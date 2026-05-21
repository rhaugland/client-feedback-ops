import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const poll = await db.poll.findUnique({
    where: { slug },
    include: {
      options: {
        orderBy: { order: 'asc' },
        include: { _count: { select: { votes: true } } },
      },
      project: {
        select: { brandColors: true },
      },
      _count: { select: { votes: true } },
    },
  });

  if (!poll) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const isExpired = poll.expiresAt && new Date(poll.expiresAt) < new Date();
  const isClosed = poll.status === 'closed' || isExpired;

  const voterIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const existingVote = await db.pollVote.findFirst({
    where: { pollId: poll.id, voterIp },
  });
  const hasVoted = !!existingVote;

  const options = poll.options.map((o) => ({
    id: o.id,
    text: o.text,
    order: o.order,
    voteCount: (hasVoted || isClosed) ? o._count.votes : undefined,
  }));

  return NextResponse.json({
    id: poll.id,
    question: poll.question,
    slug: poll.slug,
    status: isClosed ? 'closed' : 'active',
    allowMultiple: poll.allowMultiple,
    expiresAt: poll.expiresAt,
    totalVotes: poll._count.votes,
    hasVoted,
    options,
    logoUrl: poll.logoUrl,
    pollColors: poll.pollColors,
    brandColors: poll.project.brandColors,
  });
}
