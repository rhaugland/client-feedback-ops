import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { ConnectivityPortal } from './connectivity-portal';

export default async function ConnectivityPage() {
  const session = await getSession();
  if (!session) redirect('/');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: {
      project: {
        select: { id: true, name: true },
      },
    },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
  }));

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          <span style={{ color: '#9B7ED8' }}>Connectivity</span>{' '}
          <span style={{ color: '#6B6560' }}>Portal</span>
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Manage all your integrations in one place. Select a project to see what's connected.
        </p>
      </div>
      <ConnectivityPortal projects={projects} appUrl={appUrl} />
    </div>
  );
}
