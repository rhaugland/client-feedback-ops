import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';

const limiter = new RateLimiter(10, 60_000);

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const voterIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';

  if (!limiter.check(voterIp)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { slug } = await params;
  const { optionIds, voterName, voterEmail } = await req.json();

  if (!Array.isArray(optionIds) || optionIds.length === 0) {
    return NextResponse.json({ error: 'At least one optionId required' }, { status: 400 });
  }

  const poll = await db.poll.findUnique({
    where: { slug },
    include: { options: { orderBy: { order: 'asc' } } },
  });

  if (!poll) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const isExpired = poll.expiresAt && new Date(poll.expiresAt) < new Date();
  if (poll.status === 'closed' || isExpired) {
    return NextResponse.json({ error: 'This poll has ended' }, { status: 400 });
  }

  const existingVote = await db.pollVote.findFirst({
    where: { pollId: poll.id, voterIp },
  });
  if (existingVote) {
    return NextResponse.json({ error: 'You have already voted on this poll' }, { status: 409 });
  }

  const validOptionIds = new Set(poll.options.map((o) => o.id));
  for (const optionId of optionIds) {
    if (!validOptionIds.has(optionId)) {
      return NextResponse.json({ error: 'Invalid option' }, { status: 400 });
    }
  }

  if (!poll.allowMultiple && optionIds.length !== 1) {
    return NextResponse.json({ error: 'Only one option allowed' }, { status: 400 });
  }

  await db.$transaction(
    optionIds.map((optionId: string) =>
      db.pollVote.create({
        data: {
          pollId: poll.id,
          pollOptionId: optionId,
          voterName: voterName?.trim() || null,
          voterEmail: voterEmail?.trim() || null,
          voterIp,
        },
      })
    )
  );

  const updatedOptions = await db.pollOption.findMany({
    where: { pollId: poll.id },
    orderBy: { order: 'asc' },
    include: { _count: { select: { votes: true } } },
  });

  const totalVotes = updatedOptions.reduce((sum, o) => sum + o._count.votes, 0);

  return NextResponse.json({
    options: updatedOptions.map((o) => ({
      id: o.id,
      text: o.text,
      order: o.order,
      voteCount: o._count.votes,
    })),
    totalVotes,
  });
}
