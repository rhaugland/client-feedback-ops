import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/auth/login');

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '20px 16px' }}>
      <nav style={{ display: 'flex', gap: 16, marginBottom: 32, borderBottom: '1px solid #eee', paddingBottom: 16 }}>
        <a href="/dashboard" style={{ fontWeight: 'bold' }}>Feed</a>
        <a href="/dashboard/trends">Trends</a>
        <a href="/dashboard/settings">Settings</a>
      </nav>
      {children}
    </div>
  );
}
