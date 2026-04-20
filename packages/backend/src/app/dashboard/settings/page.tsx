import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) return null;

  const membership = await db.projectMember.findFirst({
    where: { userId: session.userId },
    include: { project: true },
  });
  if (!membership) return (
    <p className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
      No project found.
    </p>
  );

  const project = membership.project;
  const webhookUrls = (project.webhookUrls as string[]) || [];

  return (
    <div>
      <div className="mb-10">
        <h1
          className="text-3xl font-bold mb-2"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Settings
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Manage your project configuration and integrations.
        </p>
      </div>

      {/* API Keys */}
      <section className="mb-10">
        <h2
          className="text-lg font-semibold mb-4"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          API Keys
        </h2>
        <div className="card p-6 flex flex-col gap-5">
          <div>
            <label
              className="block text-xs font-medium uppercase tracking-wider mb-2"
              style={{ color: 'var(--text-muted)' }}
            >
              Public Key (for widget)
            </label>
            <div
              className="px-4 py-3 rounded-lg font-mono text-sm select-all"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
            >
              {project.apiKeyPublic}
            </div>
          </div>
          <div>
            <label
              className="block text-xs font-medium uppercase tracking-wider mb-2"
              style={{ color: 'var(--text-muted)' }}
            >
              Secret Key (for webhooks)
            </label>
            <div
              className="px-4 py-3 rounded-lg font-mono text-sm select-all"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
            >
              {project.apiKeySecret}
            </div>
          </div>
        </div>
      </section>

      {/* Widget Integration */}
      <section className="mb-10">
        <h2
          className="text-lg font-semibold mb-4"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Widget Integration
        </h2>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          Add this snippet to your app to start collecting feedback:
        </p>
        <code className="code-block">
          {`<script src="https://cdn.twocents.dev/v1/widget.js" data-key="${project.apiKeyPublic}"></script>`}
        </code>
      </section>

      {/* Webhooks */}
      <section className="mb-10">
        <h2
          className="text-lg font-semibold mb-4"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Webhooks
        </h2>
        {webhookUrls.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No webhooks configured yet.
            </p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            {webhookUrls.map((url, i) => (
              <div
                key={i}
                className="px-5 py-3.5 font-mono text-sm"
                style={{
                  borderBottom: i < webhookUrls.length - 1 ? '1px solid var(--border)' : 'none',
                }}
              >
                {url}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Data Retention */}
      <section>
        <h2
          className="text-lg font-semibold mb-4"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Data Retention
        </h2>
        <div className="card p-6">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Feedback older than <span className="font-semibold" style={{ color: 'var(--text)' }}>{project.retention} days</span> is automatically deleted.
          </p>
        </div>
      </section>
    </div>
  );
}
