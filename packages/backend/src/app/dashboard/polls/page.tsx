import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { redirect } from 'next/navigation';
import { PollsContent } from './polls-content';

export default async function PollsPage() {
  const session = await getSession();
  if (!session) redirect('/');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: { project: { select: { id: true, name: true } } },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => m.project);

  return <PollsContent projects={projects} />;
}
