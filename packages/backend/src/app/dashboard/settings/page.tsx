import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) return null;

  const membership = await db.projectMember.findFirst({
    where: { userId: session.userId },
    include: { project: true },
  });
  if (!membership) return <p>No project found.</p>;

  const project = membership.project;
  const webhookUrls = (project.webhookUrls as string[]) || [];

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 24 }}>Project Settings</h1>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>API Keys</h2>
        <div style={{ background: '#f9f9f9', padding: 16, borderRadius: 8 }}>
          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, color: '#666' }}>Public Key (for widget)</label>
            <code style={{ display: 'block', padding: 8, background: '#fff', borderRadius: 4, fontSize: 13 }}>{project.apiKeyPublic}</code>
          </div>
          <div>
            <label style={{ fontSize: 12, color: '#666' }}>Secret Key (for webhooks)</label>
            <code style={{ display: 'block', padding: 8, background: '#fff', borderRadius: 4, fontSize: 13 }}>{project.apiKeySecret}</code>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Widget Integration</h2>
        <p style={{ fontSize: 14, marginBottom: 8 }}>Add this to your app:</p>
        <code style={{ display: 'block', padding: 12, background: '#1a1a2e', color: '#e0e0e0', borderRadius: 8, fontSize: 13 }}>
          {`<script src="https://cdn.twocents.dev/v1/widget.js" data-key="${project.apiKeyPublic}"></script>`}
        </code>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Webhooks</h2>
        {webhookUrls.length === 0 ? (
          <p style={{ color: '#666', fontSize: 14 }}>No webhooks configured.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {webhookUrls.map((url, i) => (
              <li key={i} style={{ padding: '8px 0', borderBottom: '1px solid #eee', fontSize: 14 }}>{url}</li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Data Retention</h2>
        <p style={{ fontSize: 14, color: '#666' }}>Feedback older than {project.retention} days is automatically deleted.</p>
      </section>
    </div>
  );
}
