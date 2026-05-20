import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { redirect } from 'next/navigation';
import { GmailSettings } from './gmail-settings';

export default async function GmailSettingsPage({ searchParams }: { searchParams: { success?: string; error?: string } }) {
  const session = await getSession();
  if (!session) redirect('/');

  const params = await searchParams;

  const gmailAccount = await db.gmailAccount.findUnique({
    where: { userId: session.userId },
    select: { email: true, connected: true, lastSyncAt: true },
  });

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
          Gmail Integration
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Connect your Gmail to see all your email in the Two Cents inbox.
        </p>
      </div>

      {params.success === 'connected' && (
        <div className="card p-4 mb-6" style={{ background: '#DCFCE7', border: '1px solid #86EFAC' }}>
          <p className="text-sm font-medium" style={{ color: '#166534' }}>
            Gmail connected successfully! Your emails will start syncing shortly.
          </p>
        </div>
      )}

      {params.error && (
        <div className="card p-4 mb-6" style={{ background: '#FEF2F2', border: '1px solid #FECACA' }}>
          <p className="text-sm font-medium" style={{ color: '#991B1B' }}>
            {params.error === 'denied' ? 'Gmail access was denied.' :
             params.error === 'invalid_state' ? 'Security check failed. Please try again.' :
             'Something went wrong connecting Gmail. Please try again.'}
          </p>
        </div>
      )}

      <GmailSettings
        connected={gmailAccount?.connected || false}
        email={gmailAccount?.email || null}
        lastSyncAt={gmailAccount?.lastSyncAt?.toISOString() || null}
      />
    </div>
  );
}
