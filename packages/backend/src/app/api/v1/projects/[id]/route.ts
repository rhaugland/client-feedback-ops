import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: id, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  const name = (body.name as string)?.trim();
  if (!name || name.length > 100) {
    return NextResponse.json({ error: 'Project name is required (max 100 chars)' }, { status: 400 });
  }

  const project = await db.project.update({
    where: { id },
    data: { name },
  });

  return NextResponse.json({ id: project.id, name: project.name });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;

    // Verify the user is an owner of this project
    const membership = await db.projectMember.findUnique({
      where: { projectId_userId: { projectId: id, userId: session.userId } },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Don't allow deleting the user's last project
    const projectCount = await db.projectMember.count({
      where: { userId: session.userId },
    });

    if (projectCount <= 1) {
      return NextResponse.json({ error: 'Cannot delete your only project' }, { status: 400 });
    }

    // Get feedback IDs for child tables
    const feedbackIds = (await db.feedback.findMany({
      where: { projectId: id },
      select: { id: true },
    })).map((f) => f.id);

    // Delete children of feedback first
    if (feedbackIds.length > 0) {
      await db.$transaction([
        db.feedbackTag.deleteMany({ where: { feedbackId: { in: feedbackIds } } }),
        db.comment.deleteMany({ where: { feedbackId: { in: feedbackIds } } }),
        db.subscription.deleteMany({ where: { feedbackId: { in: feedbackIds } } }),
      ]);
    }

    // Delete project-level data and the project itself
    await db.$transaction([
      db.costAlertEvent.deleteMany({ where: { projectId: id } }),
      db.costAlert.deleteMany({ where: { projectId: id } }),
      db.costEntry.deleteMany({ where: { projectId: id } }),
      db.activityLog.deleteMany({ where: { projectId: id } }),
      db.portalView.deleteMany({ where: { projectId: id } }),
      db.build.deleteMany({ where: { projectId: id } }),
      db.task.deleteMany({ where: { projectId: id } }),
      db.onboardingResponse.deleteMany({ where: { projectId: id } }),
      db.onboardingStage.deleteMany({ where: { projectId: id } }),
      db.feedback.deleteMany({ where: { projectId: id } }),
      db.tag.deleteMany({ where: { projectId: id } }),
      db.cluster.deleteMany({ where: { projectId: id } }),
      db.projectMember.deleteMany({ where: { projectId: id } }),
      db.project.delete({ where: { id } }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete project error:', err);
    return NextResponse.json({ error: 'Failed to delete project' }, { status: 500 });
  }
}
