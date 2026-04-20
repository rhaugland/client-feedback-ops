import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/auth/login');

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
          <a
            href="/dashboard"
            className="text-xl font-bold tracking-tight no-underline"
            style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)' }}
          >
            Two Cents
          </a>
          <nav className="flex items-center gap-1">
            <a href="/dashboard" className="nav-link">
              Feed
            </a>
            <a href="/dashboard/trends" className="nav-link">
              Trends
            </a>
            <a href="/dashboard/settings" className="nav-link">
              Settings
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
