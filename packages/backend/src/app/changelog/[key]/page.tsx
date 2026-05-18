import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { PortalTracker } from '@/app/portal-tracker';

const categoryLabels: Record<string, { emoji: string; label: string }> = {
  bug: { emoji: '\u{1F527}', label: 'Fixed' },
  ux_issue: { emoji: '\u{2728}', label: 'Improved' },
  feature_request: { emoji: '\u{1F381}', label: 'New' },
  question: { emoji: '\u{1F4E3}', label: 'Update' },
};

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default async function ChangelogPage({ params }: { params: { key: string } }) {
  const { key } = await params;

  const project = await db.project.findUnique({
    where: { apiKeyPublic: key },
    select: {
      id: true,
      name: true,
      logoUrl: true,
      brandColors: true,
    },
  });

  if (!project) notFound();

  const updates = await db.feedback.findMany({
    where: {
      projectId: project.id,
      type: 'feedback',
      status: 'shipped',
    },
    select: {
      id: true,
      category: true,
      responses: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const brandColors = (project.brandColors as { primary?: string } | null) || {};
  const accent = brandColors.primary || '#1A7F6D';

  // Group by month
  const grouped: Record<string, typeof updates> = {};
  for (const u of updates) {
    const monthKey = u.createdAt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    if (!grouped[monthKey]) grouped[monthKey] = [];
    grouped[monthKey].push(u);
  }

  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Changelog — {project.name}</title>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: 'DM Sans', system-ui, sans-serif;
            background: #FAF8F5;
            color: #2D2A26;
            min-height: 100vh;
          }
          .container { max-width: 640px; margin: 0 auto; padding: 48px 24px; }
          .header { text-align: center; margin-bottom: 48px; }
          .header-logo { height: 36px; margin-bottom: 12px; }
          .header h1 { font-size: 28px; font-weight: 700; margin-bottom: 8px; }
          .header p { font-size: 15px; color: #8A8580; }
          .month-label {
            font-size: 13px; font-weight: 600; text-transform: uppercase;
            letter-spacing: 1px; color: #8A8580; margin-bottom: 16px; margin-top: 32px;
          }
          .month-label:first-of-type { margin-top: 0; }
          .entry {
            background: #fff; border-radius: 12px; padding: 20px 24px;
            margin-bottom: 12px; box-shadow: 0 1px 4px rgba(0,0,0,0.04);
            border: 1px solid #EDE9E4;
          }
          .entry-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
          .entry-badge {
            display: inline-flex; align-items: center; gap: 4px;
            font-size: 12px; font-weight: 600; padding: 3px 10px;
            border-radius: 20px;
          }
          .entry-time { font-size: 12px; color: #B0ACA7; }
          .entry-text { font-size: 15px; line-height: 1.6; color: #3D3A36; }
          .empty {
            text-align: center; padding: 64px 24px;
            background: #fff; border-radius: 12px; border: 1px solid #EDE9E4;
          }
          .empty-icon { font-size: 48px; margin-bottom: 16px; }
          .empty h2 { font-size: 20px; font-weight: 600; margin-bottom: 8px; }
          .empty p { font-size: 14px; color: #8A8580; max-width: 320px; margin: 0 auto; }
          .footer { text-align: center; margin-top: 48px; font-size: 12px; color: #B0ACA7; }
          .footer a { color: ${accent}; text-decoration: none; }
          .cl-nav {
            display: flex; align-items: center; justify-content: center;
            gap: 6px; margin-bottom: 32px; flex-wrap: wrap;
          }
          .cl-nav a {
            font-size: 13px; font-weight: 500; text-decoration: none;
            padding: 6px 14px; border-radius: 20px;
            transition: all 0.15s;
          }
          .cl-nav a.active {
            background: ${accent}; color: #fff;
          }
          .cl-nav a:not(.active) {
            background: #fff; color: #8A8580;
            border: 1px solid #EDE9E4;
          }
          .cl-nav a:not(.active):hover {
            color: ${accent}; border-color: ${accent};
          }
        `}</style>
      </head>
      <body>
        <PortalTracker projectKey={key} page="changelog" />
        <div className="container">
          <div className="header">
            {project.logoUrl && (
              <img src={project.logoUrl} alt="" className="header-logo" />
            )}
            <h1>{project.name}</h1>
            <p>What we&apos;ve been working on</p>
          </div>

          <nav className="cl-nav">
            <a href={`/my/${key}`}>My Dashboard</a>
            <a href={`/roadmap/${key}`}>Roadmap</a>
            <a href={`/changelog/${key}`} className="active">Changelog</a>
          </nav>

          {updates.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">{'\u{1F4E6}'}</div>
              <h2>Nothing shipped yet</h2>
              <p>Check back soon — we&apos;re working on some great stuff.</p>
            </div>
          ) : (
            Object.entries(grouped).map(([month, items]) => (
              <div key={month}>
                <div className="month-label">{month}</div>
                {items.map((item) => {
                  const cat = categoryLabels[item.category || ''] || { emoji: '\u{1F4E3}', label: 'Update' };
                  const text = (item.responses as any)?.changelog || (item.responses as any)?.primary || '';
                  const badgeBg = item.category === 'feature_request' ? accent + '15' : item.category === 'bug' ? '#FEF3E2' : '#F0F0F0';
                  const badgeColor = item.category === 'feature_request' ? accent : item.category === 'bug' ? '#B8860B' : '#666';

                  return (
                    <div key={item.id} className="entry">
                      <div className="entry-header">
                        <span className="entry-badge" style={{ background: badgeBg, color: badgeColor }}>
                          {cat.emoji} {cat.label}
                        </span>
                        <span className="entry-time">{timeAgo(item.createdAt)}</span>
                      </div>
                      <div className="entry-text">{text}</div>
                    </div>
                  );
                })}
              </div>
            ))
          )}

          <div className="footer">
            Powered by <a href="https://two-cents-xi.vercel.app">Too Cents</a>
          </div>
        </div>
      </body>
    </html>
  );
}
