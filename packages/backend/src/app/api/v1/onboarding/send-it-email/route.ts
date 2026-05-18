import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { sendItSetupEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { email, firstName, lastName, projectId } = body as {
    email?: string;
    firstName?: string;
    lastName?: string;
    projectId?: string;
  };

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }

  if (!projectId) {
    return NextResponse.json({ error: 'projectId required' }, { status: 400 });
  }

  // Verify user has access to this project
  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: session.userId } },
  });
  if (!membership) {
    return NextResponse.json({ error: 'No access to this project' }, { status: 403 });
  }

  const [sender, project] = await Promise.all([
    db.user.findUnique({ where: { id: session.userId }, select: { name: true, email: true } }),
    db.project.findUnique({ where: { id: projectId }, select: { name: true, apiKeyPublic: true } }),
  ]);

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const senderName = sender?.name || sender?.email || 'A teammate';
  const recipientName = [firstName?.trim(), lastName?.trim()].filter(Boolean).join(' ') || null;

  await sendItSetupEmail(
    email.trim(),
    recipientName,
    senderName,
    project.name,
    project.apiKeyPublic,
  );

  return NextResponse.json({ ok: true });
}
