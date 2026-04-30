import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET — public client portal data for widget
// Query params: key (API key), email (optional, for support lookup), sessionId (optional, for onboarding)
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const key = params.get('key');
  const email = params.get('email');
  const sessionId = params.get('sessionId');

  if (!key) {
    return NextResponse.json({ error: 'key required' }, { status: 400 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: key },
    select: { id: true, name: true },
  });

  if (!project) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 404 });
  }

  // Demo project: return sample data so the dashboard preview works
  const DEMO_KEY = 'cmo7nexoz00023vu3q5ode3hx';
  if (key === DEMO_KEY) {
    const now = Date.now();
    return NextResponse.json({
      changelog: [
        { id: 'demo-1', category: 'feature_request', text: 'You asked for dark mode and we delivered! The whole app now supports it, including settings and the dashboard.', date: new Date(now - 2 * 3600000).toISOString() },
        { id: 'demo-2', category: 'bug', text: 'Notifications should now clear properly after you read them on mobile. Sorry about that!', date: new Date(now - 26 * 3600000).toISOString() },
        { id: 'demo-3', category: 'ux_issue', text: 'Getting started is way easier now — we cut the setup from 7 steps down to 3.', date: new Date(now - 3 * 86400000).toISOString() },
        { id: 'demo-4', category: 'feature_request', text: 'You can now export your reports to a spreadsheet right from the reports page.', date: new Date(now - 5 * 86400000).toISOString() },
        { id: 'demo-5', category: 'bug', text: 'Logging in should be much faster now, especially if you have a slower connection.', date: new Date(now - 8 * 86400000).toISOString() },
      ],
      tickets: [
        {
          id: 'demo-t1', status: 'in_progress', category: 'bug', text: 'I can\'t upload files bigger than 10MB even though it says the limit is 50MB.', date: new Date(now - 4 * 3600000).toISOString(), queuePosition: 2,
          replies: [{ body: 'Found the issue! We have a fix ready and it\'ll be live later today. Hang tight!', author: 'Sarah', date: new Date(now - 1 * 3600000).toISOString() }],
        },
        {
          id: 'demo-t2', status: 'open', category: 'question', text: 'How do I connect Slack so I get notifications there?', date: new Date(now - 12 * 3600000).toISOString(), queuePosition: 5,
          replies: [],
        },
        {
          id: 'demo-t3', status: 'resolved', category: 'bug', text: 'My charts aren\'t showing up when I use Firefox.', date: new Date(now - 3 * 86400000).toISOString(), queuePosition: null,
          replies: [{ body: 'This is fixed now! It was a compatibility issue on our end. Should work great in Firefox now.', author: 'Mike', date: new Date(now - 2 * 86400000).toISOString() }],
        },
      ],
      onboarding: {
        total: 5,
        completed: 3,
        stages: [
          { question: 'Set up your profile', completed: true },
          { question: 'Connect your first integration', completed: true },
          { question: 'Invite a team member', completed: true },
          { question: 'Create your first project', completed: false },
          { question: 'Send a test notification', completed: false },
        ],
      },
    }, {
      headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
    });
  }

  // 1. Updates/Changelog — resolved feedback items (shipped features, fixed bugs)
  const updates = await db.feedback.findMany({
    where: {
      projectId: project.id,
      type: 'feedback',
      status: 'in_dev',
    },
    select: {
      id: true,
      category: true,
      responses: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  const changelog = updates.map((u) => ({
    id: u.id,
    category: u.category,
    text: (u.responses as any)?.primary || '',
    date: u.createdAt.toISOString(),
  }));

  // 2. Support tickets — looked up by email (via subscriptions)
  let tickets: any[] = [];
  if (email) {
    const subscriptions = await db.subscription.findMany({
      where: { email },
      include: {
        feedback: {
          select: {
            id: true,
            type: true,
            status: true,
            supportCategory: true,
            responses: true,
            createdAt: true,
            comments: {
              where: { visibleToSubmitter: true },
              select: { body: true, author: true, createdAt: true },
              orderBy: { createdAt: 'desc' },
              take: 3,
            },
          },
        },
      },
    });

    // Filter to support items from this project
    const supportSubs = subscriptions.filter(
      (s) => s.feedback.type === 'support',
    );

    // Get position in queue for open tickets
    const openTicketIds = supportSubs
      .filter((s) => !s.feedback.status || s.feedback.status === 'in_progress')
      .map((s) => s.feedback.id);

    let queuePositions: Record<string, number> = {};
    if (openTicketIds.length > 0) {
      const allOpen = await db.feedback.findMany({
        where: {
          projectId: project.id,
          type: 'support',
          status: { in: [null as any, 'in_progress'] },
        },
        select: { id: true },
        orderBy: { createdAt: 'asc' },
      });
      allOpen.forEach((f, i) => {
        if (openTicketIds.includes(f.id)) {
          queuePositions[f.id] = i + 1;
        }
      });
    }

    tickets = supportSubs.map((s) => ({
      id: s.feedback.id,
      status: s.feedback.status || 'open',
      category: s.feedback.supportCategory,
      text: (s.feedback.responses as any)?.primary || '',
      date: s.feedback.createdAt.toISOString(),
      queuePosition: queuePositions[s.feedback.id] || null,
      totalInQueue: openTicketIds.length > 0 ? Object.keys(queuePositions).length : null,
      replies: s.feedback.comments.map((c) => ({
        body: c.body,
        author: c.author,
        date: c.createdAt.toISOString(),
      })),
    }));
  }

  // 3. Onboarding progress
  let onboarding = null;
  if (sessionId) {
    const stages = await db.onboardingStage.findMany({
      where: { projectId: project.id },
      orderBy: { order: 'asc' },
      select: { id: true, question: true, order: true },
    });

    const completed = await db.onboardingResponse.findMany({
      where: { projectId: project.id, sessionId },
      select: { stageId: true },
    });

    const completedIds = new Set(completed.map((r) => r.stageId));

    if (stages.length > 0) {
      onboarding = {
        total: stages.length,
        completed: completed.length,
        stages: stages.map((s) => ({
          question: s.question,
          completed: completedIds.has(s.id),
        })),
      };
    }
  }

  return NextResponse.json(
    { changelog, tickets, onboarding },
    {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      },
    },
  );
}
