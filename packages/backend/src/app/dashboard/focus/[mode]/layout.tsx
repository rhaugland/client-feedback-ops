import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function FocusLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/');

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--bg)', overflow: 'hidden' }}>
      {children}
    </div>
  );
}
