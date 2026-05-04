'use client';

import { useState } from 'react';

interface UserItem {
  id: string;
  category: string | null;
  text: string;
  changelogText: string | null;
  votes: number;
  status: string | null;
  type: string;
  createdAt: string;
}

interface ChangelogItem {
  id: string;
  category: string | null;
  text: string;
  createdAt: string;
}

const categoryLabels: Record<string, { emoji: string; label: string }> = {
  bug: { emoji: '\u{1F527}', label: 'Fix' },
  ux_issue: { emoji: '\u{2728}', label: 'Improvement' },
  feature_request: { emoji: '\u{1F381}', label: 'Feature' },
  question: { emoji: '\u{1F4E3}', label: 'Update' },
};

const statusConfig: Record<string, { label: string; bg: string; color: string; emoji: string }> = {
  waiting: { label: 'Planned', bg: '#FEF3E2', color: '#B8860B', emoji: '\u{1F4CB}' },
  in_dev: { label: 'In Progress', bg: '#E0E7FF', color: '#4338CA', emoji: '\u{1F6E0}\uFE0F' },
  shipped: { label: 'Shipped', bg: '#DBEAFE', color: '#1D4ED8', emoji: '\u{1F680}' },
};

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function UserDashboard({
  project,
  accent,
  apiKey,
  email: initialEmail,
  userItems,
  changelog,
}: {
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
  email: string;
  userItems: UserItem[];
  changelog: ChangelogItem[];
}) {
  const [email, setEmail] = useState(initialEmail);
  const [inputEmail, setInputEmail] = useState('');
  const [tab, setTab] = useState<'mine' | 'shipped'>('mine');

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!inputEmail.trim()) return;
    window.location.href = `/my/${apiKey}?email=${encodeURIComponent(inputEmail.trim())}`;
  }

  const shippedCount = userItems.filter((i) => i.status === 'shipped').length;
  const activeCount = userItems.filter((i) => i.status && i.status !== 'shipped' && i.status !== 'delete').length;

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: 'DM Sans', system-ui, sans-serif;
          background: #FAF8F5;
          color: #2D2A26;
          min-height: 100vh;
        }
        .ud-container { max-width: 640px; margin: 0 auto; padding: 48px 24px; }
        .ud-header { text-align: center; margin-bottom: 32px; }
        .ud-header-logo { height: 36px; margin-bottom: 12px; }
        .ud-header h1 { font-size: 24px; font-weight: 700; margin-bottom: 6px; }
        .ud-header p { font-size: 14px; color: #8A8580; }
        .ud-email-form {
          display: flex; gap: 8px; max-width: 400px; margin: 0 auto;
        }
        .ud-email-input {
          flex: 1; padding: 10px 14px; border: 1.5px solid #EDE9E4;
          border-radius: 8px; font-size: 14px; font-family: inherit;
          background: #fff; outline: none;
        }
        .ud-email-input:focus { border-color: ${accent}; }
        .ud-email-btn {
          padding: 10px 20px; background: ${accent}; color: #fff;
          border: none; border-radius: 8px; font-size: 14px;
          font-weight: 600; cursor: pointer; font-family: inherit;
        }
        .ud-email-btn:hover { opacity: 0.9; }
        .ud-tabs {
          display: flex; gap: 0; border-bottom: 2px solid #EDE9E4;
          margin-bottom: 24px;
        }
        .ud-tab {
          padding: 10px 20px; font-size: 14px; font-weight: 600;
          cursor: pointer; border: none; background: none;
          font-family: inherit; color: #8A8580;
          border-bottom: 2px solid transparent;
          margin-bottom: -2px; transition: all 0.15s;
        }
        .ud-tab.active { color: ${accent}; border-bottom-color: ${accent}; }
        .ud-stats {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;
          margin-bottom: 24px;
        }
        .ud-stat {
          background: #fff; border-radius: 10px; padding: 16px;
          text-align: center; border: 1px solid #EDE9E4;
        }
        .ud-stat-number { font-size: 24px; font-weight: 700; }
        .ud-stat-label { font-size: 11px; color: #8A8580; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }
        .ud-card {
          background: #fff; border-radius: 10px; padding: 16px;
          margin-bottom: 10px; border: 1px solid #EDE9E4;
        }
        .ud-card-text { font-size: 14px; line-height: 1.5; color: #3D3A36; margin-bottom: 8px; }
        .ud-card-changelog {
          font-size: 13px; color: ${accent}; padding: 8px 12px;
          background: ${accent}08; border-radius: 6px; margin-bottom: 8px;
        }
        .ud-card-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .ud-badge {
          display: inline-flex; align-items: center; gap: 3px;
          font-size: 11px; font-weight: 600; padding: 2px 8px;
          border-radius: 12px;
        }
        .ud-time { font-size: 11px; color: #B0ACA7; }
        .ud-votes { font-size: 11px; color: #8A8580; }
        .ud-empty {
          text-align: center; padding: 48px 24px;
          background: #fff; border-radius: 12px; border: 1px solid #EDE9E4;
        }
        .ud-empty-icon { font-size: 40px; margin-bottom: 12px; }
        .ud-empty h3 { font-size: 16px; font-weight: 600; margin-bottom: 6px; }
        .ud-empty p { font-size: 13px; color: #8A8580; max-width: 300px; margin: 0 auto; }
        .ud-footer {
          text-align: center; margin-top: 40px; font-size: 12px; color: #B0ACA7;
        }
        .ud-footer a { color: ${accent}; text-decoration: none; }
        .ud-nav {
          display: flex; align-items: center; justify-content: center;
          gap: 6px; margin-bottom: 24px; flex-wrap: wrap;
        }
        .ud-nav a {
          font-size: 13px; font-weight: 500; text-decoration: none;
          padding: 6px 14px; border-radius: 20px;
          transition: all 0.15s;
        }
        .ud-nav a.active {
          background: ${accent}; color: #fff;
        }
        .ud-nav a:not(.active) {
          background: #fff; color: #8A8580;
          border: 1px solid #EDE9E4;
        }
        .ud-nav a:not(.active):hover {
          color: ${accent}; border-color: ${accent};
        }
      `}</style>

      <div className="ud-container">
        <div className="ud-header">
          {project.logoUrl && (
            <img src={project.logoUrl} alt="" className="ud-header-logo" />
          )}
          <h1>{project.name}</h1>
          {!email ? (
            <>
              <p style={{ marginBottom: 16 }}>Enter your email to see your submissions and updates</p>
              <form className="ud-email-form" onSubmit={handleLookup}>
                <input
                  type="email"
                  className="ud-email-input"
                  placeholder="your@email.com"
                  value={inputEmail}
                  onChange={(e) => setInputEmail(e.target.value)}
                  required
                />
                <button type="submit" className="ud-email-btn">
                  Look up
                </button>
              </form>
            </>
          ) : (
            <p>Your feedback dashboard</p>
          )}
        </div>

        {email && (
          <>
            <nav className="ud-nav">
              <a href={`/my/${apiKey}`} className="active">My Dashboard</a>
              <a href={`/roadmap/${apiKey}`}>Roadmap</a>
              <a href={`/changelog/${apiKey}`}>Changelog</a>
            </nav>

            <div className="ud-stats">
              <div className="ud-stat">
                <div className="ud-stat-number">{userItems.length}</div>
                <div className="ud-stat-label">Submitted</div>
              </div>
              <div className="ud-stat">
                <div className="ud-stat-number">{activeCount}</div>
                <div className="ud-stat-label">In Progress</div>
              </div>
              <div className="ud-stat">
                <div className="ud-stat-number" style={{ color: accent }}>{shippedCount}</div>
                <div className="ud-stat-label">Shipped</div>
              </div>
            </div>

            <div className="ud-tabs">
              <button
                className={`ud-tab ${tab === 'mine' ? 'active' : ''}`}
                onClick={() => setTab('mine')}
              >
                My Submissions ({userItems.length})
              </button>
              <button
                className={`ud-tab ${tab === 'shipped' ? 'active' : ''}`}
                onClick={() => setTab('shipped')}
              >
                Recently Shipped ({changelog.length})
              </button>
            </div>

            {tab === 'mine' && (
              <>
                {userItems.length === 0 ? (
                  <div className="ud-empty">
                    <div className="ud-empty-icon">{'\u{1F4ED}'}</div>
                    <h3>No submissions found</h3>
                    <p>We didn&apos;t find any feedback linked to this email. Make sure it matches what you used in the widget.</p>
                  </div>
                ) : (
                  userItems.map((item) => {
                    const cat = categoryLabels[item.category || ''];
                    const stat = item.status ? statusConfig[item.status] : null;

                    return (
                      <div key={item.id} className="ud-card">
                        <div className="ud-card-text">{item.text}</div>
                        {item.status === 'shipped' && item.changelogText && (
                          <div className="ud-card-changelog">
                            {'\u{1F680}'} {item.changelogText}
                          </div>
                        )}
                        <div className="ud-card-meta">
                          {stat && (
                            <span className="ud-badge" style={{ background: stat.bg, color: stat.color }}>
                              {stat.emoji} {stat.label}
                            </span>
                          )}
                          {cat && (
                            <span className="ud-badge" style={{ background: '#F0F0F0', color: '#666' }}>
                              {cat.emoji} {cat.label}
                            </span>
                          )}
                          {item.votes > 0 && (
                            <span className="ud-votes">{'\u25B2'} {item.votes}</span>
                          )}
                          <span className="ud-time">{timeAgo(item.createdAt)}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </>
            )}

            {tab === 'shipped' && (
              <>
                {changelog.length === 0 ? (
                  <div className="ud-empty">
                    <div className="ud-empty-icon">{'\u{1F4E6}'}</div>
                    <h3>Nothing shipped yet</h3>
                    <p>When the team ships updates, they&apos;ll appear here.</p>
                  </div>
                ) : (
                  changelog.map((item) => {
                    const cat = categoryLabels[item.category || ''] || { emoji: '\u{1F4E3}', label: 'Update' };
                    return (
                      <div key={item.id} className="ud-card">
                        <div className="ud-card-text">{item.text}</div>
                        <div className="ud-card-meta">
                          <span className="ud-badge" style={{ background: '#DBEAFE', color: '#1D4ED8' }}>
                            {'\u{1F680}'} Shipped
                          </span>
                          <span className="ud-badge" style={{ background: '#F0F0F0', color: '#666' }}>
                            {cat.emoji} {cat.label}
                          </span>
                          <span className="ud-time">{timeAgo(item.createdAt)}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </>
            )}
          </>
        )}

        <div className="ud-footer">
          Powered by <a href="https://two-cents-xi.vercel.app">Two Cents</a>
        </div>
      </div>
    </>
  );
}
