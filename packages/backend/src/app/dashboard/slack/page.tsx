import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { SlackSetup } from './slack-setup';

export default async function SlackPage() {
  const session = await getSession();
  if (!session) redirect('/');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: {
      project: {
        select: { id: true, name: true, slackWebhookUrl: true },
      },
    },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
    slackWebhookUrl: m.project.slackWebhookUrl || '',
  }));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          <span style={{ color: 'var(--accent)' }}>Slack</span>{' '}
          <span style={{ color: '#73778c' }}>Integration</span>
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Get notified in Slack when new feedback arrives or your team replies to support threads.
        </p>
      </div>
      <SlackSetup projects={projects} />
    </div>
  );
}
