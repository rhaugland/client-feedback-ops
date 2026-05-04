import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Script from 'next/script';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { ProjectSelector } from './project-selector';
import { BrandingBar } from './branding-bar';
import { BrandLogoWrapper } from './brand-logo-wrapper';
import { LogoutButton } from './logout-button';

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
  const selectedProject = projects.find((p) => p.id === selectedProjectId) || projects[0];

  const logoUrl = selectedProject?.logoUrl || null;
  const brandColors = (selectedProject?.brandColors as { primary: string; secondary: string; bg?: string; text?: string } | null) || null;

  // Build inline CSS variables for brand colors
  const brandStyle = brandColors ? {
    '--accent': brandColors.primary,
    '--accent-light': brandColors.primary + '12',
  } as React.CSSProperties : {};

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)', ...brandStyle }}>
      {/* Header */}
      <header
        className="sticky top-0 z-50 backdrop-blur-sm"
        style={{
          background: 'rgba(250, 248, 245, 0.85)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-4">
          {/* Logo area */}
          <div className="flex items-center gap-3">
            {logoUrl && <BrandLogoWrapper logoUrl={logoUrl} />}
            <a
              href="/dashboard"
              className="text-xl font-bold tracking-tight no-underline"
              style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)' }}
            >
              Two Cents
            </a>
          </div>
          {projects.length > 0 && (
            <ProjectSelector projects={projects} selectedId={selectedProjectId} />
          )}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 16 }}>
            <a
              href="/dashboard/members"
              className="text-sm font-medium no-underline flex items-center gap-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="5" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.3" />
                <path d="M0.5 13c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="10" cy="4.5" r="2" stroke="currentColor" strokeWidth="1.3" />
                <path d="M10 8.5c1.7 0 3.5 1.3 3.5 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              Members
            </a>
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-10">
        <BrandingBar logoUrl={logoUrl} brandColors={brandColors} />
        {children}
      </main>

      {/* Two Cents feedback widget on our own platform */}
      <Script
        src="/v1/widget.js"
        data-key="cmom1ksk30001kvsnhz6mq5m0"
        strategy="lazyOnload"
      />
    </div>
  );
}
