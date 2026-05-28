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
  const [project, costCount, feedbackCount, errorCount] = await Promise.all([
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
        monitorEnabled: true,
        monitorSchedule: true,
      },
    }),
    db.costEntry.count({ where: { projectId } }),
    db.feedback.count({ where: { projectId }, take: 1 }),
    db.feedback.count({ where: { projectId, type: 'error' } }),
  ]);

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  return NextResponse.json({
    widget: {
      connected: feedbackCount > 0,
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
    monitor: {
      connected: !!project.monitorEnabled && errorCount > 0,
      enabled: project.monitorEnabled,
      schedule: project.monitorSchedule || null,
      errorCount,
    },
  });
}
