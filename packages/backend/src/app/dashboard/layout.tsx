import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { ProjectSelector } from './project-selector';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: { project: true },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => m.project);
  const cookieStore = await cookies();
  const selectedProjectId = cookieStore.get('tc_project')?.value || projects[0]?.id || '';

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      {/* Navigation */}
      <header
        className="sticky top-0 z-50 backdrop-blur-sm"
        style={{
          background: 'rgba(250, 248, 245, 0.85)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <a
              href="/dashboard"
              className="text-xl font-bold tracking-tight no-underline"
              style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)' }}
            >
              Two Cents
            </a>
            {projects.length > 0 && (
              <ProjectSelector projects={projects} selectedId={selectedProjectId} />
            )}
          </div>
          <nav className="flex items-center gap-1">
            <a href="/dashboard" className="nav-link">
              Feedback
            </a>
            <a href="/dashboard?tab=support" className="nav-link">
              Support
            </a>
            <a href="/dashboard/trends" className="nav-link">
              Trends
            </a>
            <a href="/dashboard/settings" className="nav-link">
              Widget
            </a>
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-10">
        {children}
      </main>
    </div>
  );
}
