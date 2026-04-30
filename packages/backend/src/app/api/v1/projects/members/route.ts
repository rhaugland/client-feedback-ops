import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import { db } from '@/lib/db';

// GET — list members of the currently selected project
export async function GET() {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const membership = await getSelectedProject(session.userId);
  if (!membership) return new NextResponse('No project', { status: 404 });

  const members = await db.projectMember.findMany({
    where: { projectId: membership.projectId },
    include: { user: { select: { id: true, email: true, name: true } } },
  });

  return NextResponse.json(
    members.map((m) => ({
      id: m.user.id,
      email: m.user.email,
      name: m.user.name,
      role: m.role,
    })),
  );
}
