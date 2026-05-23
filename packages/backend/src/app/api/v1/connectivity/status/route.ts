import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const projectId = req.nextUrl.searchParams.get('projectId');
  if (!projectId) {
    return NextResponse.json({ error: 'projectId is required' }, { status: 400 });
  }

  // Verify membership
  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: session.userId } },
  });
  if (!membership) {
    return NextResponse.json({ error: 'No access to this project' }, { status: 403 });
  }

  // Fetch all integration data in parallel
  const [project, costCount, gmailAccount, outlookAccount, pollCount, formCount] = await Promise.all([
    db.project.findUnique({
      where: { id: projectId },
      select: {
        apiKeyPublic: true,
        apiKeySecret: true,
        widgetShape: true,
        widgetColors: true,
        widgetModes: true,
        logoUrl: true,
        slackWebhookUrl: true,
      },
    }),
    db.costEntry.count({ where: { projectId } }),
    db.gmailAccount.findUnique({
      where: { userId: session.userId },
      select: { email: true, connected: true, lastSyncAt: true },
    }),
    db.outlookAccount.findUnique({
      where: { userId: session.userId },
      select: { email: true, connected: true, lastSyncAt: true },
    }),
    db.poll.count({ where: { projectId } }),
    db.form.count({ where: { projectId } }),
  ]);

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  return NextResponse.json({
    widget: {
      connected: true,
      apiKeyPublic: project.apiKeyPublic,
      apiKeySecret: project.apiKeySecret,
      widgetShape: project.widgetShape,
      widgetColors: project.widgetColors,
      widgetModes: project.widgetModes,
      logoUrl: project.logoUrl,
    },
    costs: {
      connected: costCount > 0,
      apiKeySecret: project.apiKeySecret,
      entryCount: costCount,
    },
    slack: {
      connected: !!project.slackWebhookUrl,
      webhookUrl: project.slackWebhookUrl || '',
    },
    gmail: {
      connected: gmailAccount?.connected || false,
      email: gmailAccount?.email || null,
      lastSyncAt: gmailAccount?.lastSyncAt?.toISOString() || null,
    },
    outlook: {
      connected: outlookAccount?.connected || false,
      email: outlookAccount?.email || null,
      lastSyncAt: outlookAccount?.lastSyncAt?.toISOString() || null,
    },
    polls: {
      connected: pollCount > 0,
      count: pollCount,
    },
    forms: {
      connected: formCount > 0,
      count: formCount,
    },
  });
}
