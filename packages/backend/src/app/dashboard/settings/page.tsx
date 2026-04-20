import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';

export default async function WidgetPage() {
  const session = await getSession();
  if (!session) return null;

  const membership = await getSelectedProject(session.userId);
  if (!membership) return (
    <p className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
      No project found.
    </p>
  );

  const project = membership.project;

  return (
    <div>
      <div className="mb-10">
        <h1
          className="text-3xl font-bold mb-2"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Widget
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Add the Two Cents feedback widget to your app in under 2 minutes.
        </p>
      </div>

      {/* Live Preview */}
      <section className="mb-10">
        <h2
          className="text-lg font-semibold mb-2"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Live Preview
        </h2>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          This is exactly what your users see. Click the chat bubble to walk through the feedback flow.
        </p>
        <div
          className="card overflow-hidden"
          style={{ borderRadius: 'var(--radius-card)' }}
        >
          <iframe
            src="/dashboard/settings/preview"
            className="w-full border-0"
            style={{ height: 480, background: '#f8f8f6' }}
            title="Widget preview"
          />
        </div>
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
          Feedback submitted here goes to your <strong>{project.name}</strong> project — it&apos;s real data, not a simulation.
        </p>
        <div
          className="flex items-center gap-2 mt-3 px-3 py-2 rounded-lg text-xs"
          style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.5" />
            <path d="M7 4.5v3M7 9.5v.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          This preview uses demo branding. In production, the widget automatically matches your app&apos;s fonts, colors, and accent theme.
        </div>
      </section>

      {/* Step-by-step walkthrough */}
      <section className="mb-10">
        <h2
          className="text-lg font-semibold mb-6"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Setup Guide
        </h2>

        <div className="flex flex-col gap-6">
          {/* Step 1 */}
          <div className="flex gap-4">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
            >
              1
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold mb-2">Copy the snippet</h3>
              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                Add this single script tag before your closing <code style={{ background: 'var(--bg)', padding: '1px 5px', borderRadius: 4, fontSize: '0.8rem' }}>&lt;/body&gt;</code> tag. That&apos;s it — no build step, no npm install.
              </p>
              <code className="code-block">
{`<script
  src="${process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app'}/v1/widget.js"
  data-key="${project.apiKeyPublic}"
></script>`}
              </code>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex gap-4">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
            >
              2
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold mb-2">What your users see</h3>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                A small chat bubble appears in the bottom-right corner after 3 seconds. When clicked, it opens a panel where users:
              </p>
              <ol className="text-sm mt-2 flex flex-col gap-1.5" style={{ color: 'var(--text-muted)', paddingLeft: '1.25rem', listStyle: 'decimal' }}>
                <li>Pick a sentiment (from angry to delighted)</li>
                <li>Get a contextual follow-up question based on their sentiment</li>
                <li>Type their response and hit Send</li>
              </ol>
              <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>
                The whole flow takes under 15 seconds. No signup, no friction.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex gap-4">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
            >
              3
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold mb-2">What happens next</h3>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Each submission is automatically processed:
              </p>
              <ul className="text-sm mt-2 flex flex-col gap-1.5" style={{ color: 'var(--text-muted)', paddingLeft: '1.25rem', listStyle: 'disc' }}>
                <li><strong style={{ color: 'var(--text)' }}>Categorized</strong> — AI labels it as a bug, feature request, praise, UX issue, or question</li>
                <li><strong style={{ color: 'var(--text)' }}>Tagged</strong> — Key topics are extracted automatically</li>
                <li><strong style={{ color: 'var(--text)' }}>Deduplicated</strong> — Similar feedback is clustered together</li>
                <li><strong style={{ color: 'var(--text)' }}>Ranked</strong> — Your team votes to surface what matters most</li>
              </ul>
            </div>
          </div>

          {/* Step 4 */}
          <div className="flex gap-4">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
            >
              4
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold mb-2">Advanced options</h3>
              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                For more control, initialize the widget via JavaScript instead of the script tag:
              </p>
              <code className="code-block">
{`<script src="${process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app'}/v1/widget.js"></script>
<script>
  TwoCents.init({
    key: "${project.apiKeyPublic}",
    apiUrl: "${process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app'}",
    position: "bottom-right",  // or "bottom-left"
    delay: 3000,               // ms before bubble appears
    theme: {
      accentColor: "#1A7F6D",
      radius: "8px"
    }
  });
</script>`}
              </code>
            </div>
          </div>
        </div>
      </section>

      {/* API Keys (collapsed section) */}
      <section className="mb-10">
        <h2
          className="text-lg font-semibold mb-4"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Your Keys
        </h2>
        <div className="card p-5 flex flex-col gap-4">
          <div>
            <label
              className="block text-xs font-medium uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Public Key
            </label>
            <div
              className="px-3.5 py-2.5 rounded-lg font-mono text-sm select-all"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
            >
              {project.apiKeyPublic}
            </div>
          </div>
          <div>
            <label
              className="block text-xs font-medium uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Secret Key
            </label>
            <div
              className="px-3.5 py-2.5 rounded-lg font-mono text-sm select-all"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
            >
              {project.apiKeySecret}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
