import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { DOMAINS } from '@/lib/ai/domain';

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { userId, projectId, domains } = body as {
    userId: string;
    projectId: string;
    domains: string[];
  };

  if (!userId || !projectId || !Array.isArray(domains)) {
    return NextResponse.json({ error: 'userId, projectId, and domains[] required' }, { status: 400 });
  }

  // Validate domains
  const validDomains = domains.filter((d) => DOMAINS.includes(d as any));

  // Check authorization: user can edit their own domains, admins/owners can edit anyone's
  const isSelf = userId === session.userId;

  if (!isSelf) {
    const callerMembership = await db.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: session.userId } },
    });
    if (!callerMembership || (callerMembership.role !== 'owner' && callerMembership.role !== 'admin')) {
      return NextResponse.json({ error: 'Only admins can edit other members\' domains' }, { status: 403 });
    }
  }

  // Verify target is a member of the project
  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  });
  if (!membership) {
    return NextResponse.json({ error: 'User is not a member of this project' }, { status: 404 });
  }

  await db.projectMember.update({
    where: { projectId_userId: { projectId, userId } },
    data: { domains: validDomains },
  });

  return NextResponse.json({ ok: true, domains: validDomains });
}
