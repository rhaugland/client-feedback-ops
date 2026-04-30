import { db } from '@/lib/db';
import { TrendsCards } from './trends-cards';

export async function TrendsContent({ projectId }: { projectId: string }) {
  const now = new Date();
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // All feedback + support from last 14 days for time series
  const recent = await db.feedback.findMany({
    where: { projectId, createdAt: { gte: fourteenDaysAgo } },
    select: {
      id: true,
      type: true,
      sentiment: true,
      category: true,
      status: true,
      votes: true,
      owner: true,
      responses: true,
      createdAt: true,
      comments: { where: { visibleToSubmitter: true }, select: { createdAt: true, author: true } },
      subscriptions: { take: 1, select: { name: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  // All-time totals for context
  const allFeedback = await db.feedback.findMany({
    where: { projectId, type: 'feedback' },
    select: { status: true, votes: true, owner: true, category: true, responses: true, sentiment: true },
  });

  const allSupport = await db.feedback.findMany({
    where: { projectId, type: 'support' },
    select: {
      status: true,
      createdAt: true,
      comments: { where: { visibleToSubmitter: true }, select: { createdAt: true, author: true } },
      subscriptions: { take: 1, select: { name: true } },
    },
  });

  // Build daily time series (last 14 days)
  const dailyVolume: { date: string; feedback: number; support: number }[] = [];
  const dailySentiment: { date: string; avg: number; count: number }[] = [];

  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = d.toISOString().slice(0, 10);
    const dayItems = recent.filter((fb) => fb.createdAt.toISOString().slice(0, 10) === dateStr);

    const feedbackItems = dayItems.filter((fb) => fb.type === 'feedback');
    const supportItems = dayItems.filter((fb) => fb.type === 'support');

    dailyVolume.push({ date: dateStr, feedback: feedbackItems.length, support: supportItems.length });

    const sentiments = feedbackItems.filter((fb) => fb.sentiment > 0);
    const avg = sentiments.length > 0
      ? sentiments.reduce((sum, fb) => sum + fb.sentiment, 0) / sentiments.length
      : 0;
    dailySentiment.push({ date: dateStr, avg: Math.round(avg * 10) / 10, count: sentiments.length });
  }

  // Category breakdown (all time)
  const categoryCounts: Record<string, number> = {};
  for (const fb of allFeedback) {
    if (fb.category) categoryCounts[fb.category] = (categoryCounts[fb.category] || 0) + 1;
  }

  // Build daily category time series
  const categoryNames = Object.keys(categoryCounts);
  const dailyCategories: { date: string; counts: Record<string, number> }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = d.toISOString().slice(0, 10);
    const dayItems = recent.filter((fb) => fb.type === 'feedback' && fb.createdAt.toISOString().slice(0, 10) === dateStr);
    const counts: Record<string, number> = {};
    for (const name of categoryNames) counts[name] = 0;
    for (const fb of dayItems) {
      if (fb.category && counts[fb.category] !== undefined) counts[fb.category]++;
    }
    dailyCategories.push({ date: dateStr, counts });
  }

  // Actionable stats
  const thisWeekFeedback = recent.filter((fb) => fb.type === 'feedback' && fb.createdAt >= sevenDaysAgo).length;
  const lastWeekFeedback = recent.filter((fb) => fb.type === 'feedback' && fb.createdAt < sevenDaysAgo).length;

  // Top unactioned item (highest votes, not in dev)
  const topUnactioned = allFeedback
    .filter((fb) => fb.status !== 'in_dev' && fb.status !== 'delete' && fb.votes > 0)
    .sort((a, b) => b.votes - a.votes)[0] || null;

  // Bugs needing attention
  const openBugs = allFeedback.filter((fb) => fb.category === 'bug' && fb.status !== 'in_dev' && fb.status !== 'delete').length;
  const totalBugs = allFeedback.filter((fb) => fb.category === 'bug').length;
  const bugsInDev = allFeedback.filter((fb) => fb.category === 'bug' && fb.status === 'in_dev').length;

  // Support response time (avg hours to first team reply)
  let avgResponseHours = 0;
  let repliedCount = 0;
  for (const s of allSupport) {
    const subscriberName = s.subscriptions[0]?.name || '';
    const teamReply = s.comments.find((c) => c.author !== subscriberName);
    if (teamReply) {
      const hours = (teamReply.createdAt.getTime() - s.createdAt.getTime()) / (1000 * 60 * 60);
      avgResponseHours += hours;
      repliedCount++;
    }
  }
  avgResponseHours = repliedCount > 0 ? Math.round((avgResponseHours / repliedCount) * 10) / 10 : 0;

  const openSupport = allSupport.filter((s) => !s.status || s.status === 'open').length;
  const resolvedSupport = allSupport.filter((s) => s.status === 'resolved').length;

  // Sentiment
  const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];
  const allTimeSentiments = allFeedback.filter((fb) => fb.sentiment > 0);
  const avgSentiment = allTimeSentiments.length > 0
    ? allTimeSentiments.reduce((sum, fb) => sum + fb.sentiment, 0) / allTimeSentiments.length
    : 0;

  return (
    <TrendsCards
      data={{
        dailyVolume,
        dailySentiment,
        dailyCategories,
        categoryNames,
        categoryCounts,
        thisWeekFeedback,
        lastWeekFeedback,
        avgSentiment: Math.round(avgSentiment * 10) / 10,
        avgSentimentEmoji: sentimentEmojis[Math.round(avgSentiment)] || '',
        totalFeedback: allFeedback.length,
        openBugs,
        totalBugs,
        bugsInDev,
        topUnactioned: topUnactioned ? {
          text: (topUnactioned.responses as any)?.primary || '',
          votes: topUnactioned.votes,
          category: topUnactioned.category,
        } : null,
        avgResponseHours,
        openSupport,
        resolvedSupport,
        totalSupport: allSupport.length,
      }}
    />
  );
}
