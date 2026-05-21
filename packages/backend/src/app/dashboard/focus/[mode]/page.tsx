import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { FocusContent } from './focus-content';

const VALID_MODES = ['email', 'feedback', 'support'];

export default async function FocusPage({ params }: { params: Promise<{ mode: string }> }) {
  const session = await getSession();
  if (!session) redirect('/');

  const { mode } = await params;
  if (!VALID_MODES.includes(mode)) redirect('/dashboard');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: { user: { select: { id: true, email: true, name: true } } },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projectIds = memberships.map((m) => m.projectId);

  const allMembers = await db.projectMember.findMany({
    where: { projectId: { in: projectIds } },
    include: { user: { select: { id: true, email: true, name: true } } },
  });

  const seen = new Set<string>();
  const members = allMembers
    .filter((m) => { if (seen.has(m.userId)) return false; seen.add(m.userId); return true; })
    .map((m) => ({ id: m.user.id, email: m.user.email, name: m.user.name }));

  return <FocusContent mode={mode as 'email' | 'feedback' | 'support'} members={members} />;
}
