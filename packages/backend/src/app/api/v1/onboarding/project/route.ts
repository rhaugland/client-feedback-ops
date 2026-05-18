import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { sendOnboardingInvite } from '@/lib/email';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { name, invites } = body as { name: string; invites?: { firstName: string; lastName: string; email: string }[] };

  if (!name || !name.trim()) {
    return NextResponse.json({ error: 'Project name is required' }, { status: 400 });
  }

  const project = await db.project.create({
    data: {
      name: name.trim(),
      members: { create: { userId: session.userId, role: 'owner' } },
    },
  });

  // Create invited users (without passwords) and add them as members
  const inviter = await db.user.findUnique({ where: { id: session.userId }, select: { name: true, email: true } });
  const inviterName = inviter?.name || inviter?.email || 'A teammate';

  if (invites && invites.length > 0) {
    for (const invite of invites) {
      const email = invite.email.trim().toLowerCase();
      if (!email || !email.includes('@')) continue;

      const inviteName = `${invite.firstName.trim()} ${invite.lastName.trim()}`.trim() || null;

      let user = await db.user.findUnique({ where: { email } });
      if (!user) {
        user = await db.user.create({
          data: {
            email,
            name: inviteName,
          },
        });
      }

      // Add as member if not already
      await db.projectMember.upsert({
        where: { projectId_userId: { projectId: project.id, userId: user.id } },
        create: { projectId: project.id, userId: user.id, role: 'member' },
        update: {},
      });

      // Send invite email (fire-and-forget)
      sendOnboardingInvite(email, inviteName, inviterName, name.trim()).catch(() => {});
    }
  }

  return NextResponse.json({
    id: project.id,
    name: project.name,
    apiKeyPublic: project.apiKeyPublic,
    apiKeySecret: project.apiKeySecret,
  });
}
