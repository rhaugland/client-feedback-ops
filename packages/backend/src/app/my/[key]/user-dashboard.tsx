'use client';

import { useState } from 'react';

interface UserItem {
  id: string;
  category: string | null;
  text: string;
  changelogText: string | null;
  votes: number;
  status: string | null;
  stage: string | null;
  type: string;
  createdAt: string;
}

interface BoardItem {
  id: string;
  category: string | null;
  text: string;
  votes: number;
  stage: string;
  type: string;
  createdAt: string;
}

const categoryLabels: Record<string, { emoji: string; label: string }> = {
  bug: { emoji: '\u{1F527}', label: 'Fix' },
  ux_issue: { emoji: '\u{2728}', label: 'Improvement' },
  feature_request: { emoji: '\u{1F381}', label: 'Feature' },
  question: { emoji: '\u{1F4E3}', label: 'Update' },
};

const STAGES = [
  { key: 'pondering', label: 'Pondering', color: '#D4956B', bg: '#FDF6F0' },
  { key: 'working', label: 'Working', color: '#9B7ED8', bg: '#F3F0FA' },
  { key: 'completed', label: 'Completed', color: '#6B9E7D', bg: '#F0F5F2' },
] as const;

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
  boardItems,
  watchedIds: initialWatchedIds,
}: {
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
  email: string;
  userItems: UserItem[];
  boardItems: BoardItem[];
  watchedIds: string[];
}) {
  const [email, setEmail] = useState(initialEmail);
  const [inputEmail, setInputEmail] = useState('');
  const [tab, setTab] = useState<'board' | 'mine'>('board');
  const [watchedIds, setWatchedIds] = useState<Set<string>>(new Set(initialWatchedIds));

  async function toggleWatch(feedbackId: string) {
    if (!email) return;
    const res = await fetch('/api/v1/watch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedbackId, email, name: email.split('@')[0] }),
    });
    if (!res.ok) return;
    const { watching } = await res.json();
    setWatchedIds((prev) => {
      const next = new Set(prev);
      if (watching) next.add(feedbackId);
      else next.delete(feedbackId);
      return next;
    });
  }

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!inputEmail.trim()) return;
    window.location.href = `/my/${apiKey}?email=${encodeURIComponent(inputEmail.trim())}`;
  }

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
        .ud-container { max-width: 960px; margin: 0 auto; padding: 48px 24px; }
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
        .ud-board {
          display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px;
        }
        @media (max-width: 768px) {
          .ud-board { grid-template-columns: 1fr; }
        }
        @media (min-width: 769px) and (max-width: 1024px) {
          .ud-board { grid-template-columns: repeat(2, 1fr); }
        }
        .ud-col-header {
          display: flex; align-items: center; gap: 8px;
          padding: 8px 12px; border-radius: 8px; margin-bottom: 10px;
        }
        .ud-col-dot {
          width: 9px; height: 9px; border-radius: 50%;
        }
        .ud-col-label { font-size: 13px; font-weight: 600; }
        .ud-col-count {
          margin-left: auto; font-size: 11px; font-weight: 700;
          padding: 1px 7px; border-radius: 10px; color: #fff;
        }
        .ud-card {
          background: #fff; border-radius: 10px; padding: 14px;
          margin-bottom: 8px; border: 1px solid #EDE9E4;
        }
        .ud-card-text { font-size: 13px; line-height: 1.5; color: #3D3A36; margin-bottom: 8px; }
        .ud-card-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .ud-badge {
          display: inline-flex; align-items: center; gap: 3px;
          font-size: 10px; font-weight: 600; padding: 2px 7px;
          border-radius: 10px;
        }
        .ud-time { font-size: 10px; color: #B0ACA7; }
        .ud-votes { font-size: 10px; color: #8A8580; }
        .ud-empty {
          text-align: center; padding: 32px 16px;
          background: #fff; border-radius: 10px; border: 1px solid #EDE9E4;
        }
        .ud-empty-icon { font-size: 28px; margin-bottom: 8px; }
        .ud-empty h3 { font-size: 14px; font-weight: 600; margin-bottom: 4px; }
        .ud-empty p { font-size: 12px; color: #8A8580; }
        .ud-footer {
          text-align: center; margin-top: 40px; font-size: 12px; color: #B0ACA7;
        }
        .ud-footer a { color: ${accent}; text-decoration: none; }
        .ud-mine-card {
          background: #fff; border-radius: 10px; padding: 16px;
          margin-bottom: 10px; border: 1px solid #EDE9E4;
        }
        .ud-stage-badge {
          display: inline-flex; align-items: center; gap: 4px;
          font-size: 10px; font-weight: 600; padding: 2px 8px;
          border-radius: 10px;
        }
        .ud-watch-btn {
          background: none; border: none; cursor: pointer; padding: 4px;
          border-radius: 4px; display: flex; align-items: center; justify-content: center;
          transition: all 0.15s;
        }
        .ud-watch-btn:hover { background: #F0F0F0; }
        .ud-watch-btn.active svg { fill: ${accent}; stroke: ${accent}; }
      `}</style>

      <div className="ud-container">
        <div className="ud-header">
          {project.logoUrl && (
            <img src={project.logoUrl} alt="" className="ud-header-logo" />
          )}
          <h1>{project.name}</h1>
          {!email ? (
            <>
              <p style={{ marginBottom: 16 }}>Enter your email to see your submissions</p>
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

        {/* Tabs: Board + My Submissions (only if logged in) */}
        <div className="ud-tabs">
          <button
            className={`ud-tab ${tab === 'board' ? 'active' : ''}`}
            onClick={() => setTab('board')}
          >
            Project Board
          </button>
          {email && (
            <button
              className={`ud-tab ${tab === 'mine' ? 'active' : ''}`}
              onClick={() => setTab('mine')}
            >
              My Submissions ({userItems.length})
            </button>
          )}
        </div>

        {/* Board tab */}
        {tab === 'board' && (
          <>
            {boardItems.length === 0 ? (
              <div className="ud-empty">
                <div className="ud-empty-icon">{'\u{1F4CB}'}</div>
                <h3>Nothing on the board yet</h3>
                <p>Items will appear here as the team reviews feedback.</p>
              </div>
            ) : (
              <div className="ud-board">
                {STAGES.map((stage) => {
                  const items = boardItems.filter((i) => i.stage === stage.key);
                  return (
                    <div key={stage.key}>
                      <div className="ud-col-header" style={{ background: stage.bg }}>
                        <div className="ud-col-dot" style={{ background: stage.color }} />
                        <span className="ud-col-label" style={{ color: stage.color }}>{stage.label}</span>
                        <span className="ud-col-count" style={{ background: stage.color }}>{items.length}</span>
                      </div>
                      {items.length === 0 && (
                        <p style={{ fontSize: 11, textAlign: 'center', color: '#B0ACA7', padding: '20px 0' }}>
                          No items
                        </p>
                      )}
                      {items.map((item) => {
                        const cat = categoryLabels[item.category || ''];
                        const isWatching = watchedIds.has(item.id);
                        return (
                          <div key={item.id} className="ud-card" style={{ borderLeft: `3px solid ${stage.color}` }}>
                            <div className="ud-card-text">
                              {item.text.slice(0, 100)}{item.text.length > 100 ? '...' : ''}
                            </div>
                            <div className="ud-card-meta">
                              {cat && (
                                <span className="ud-badge" style={{ background: '#F0F0F0', color: '#666' }}>
                                  {cat.emoji} {cat.label}
                                </span>
                              )}
                              {item.votes > 0 && (
                                <span className="ud-votes">{'\u25B2'} {item.votes}</span>
                              )}
                              <span className="ud-time" style={{ marginLeft: 'auto' }}>{timeAgo(item.createdAt)}</span>
                              {email && (
                                <button
                                  className={`ud-watch-btn${isWatching ? ' active' : ''}`}
                                  onClick={() => toggleWatch(item.id)}
                                  title={isWatching ? 'Stop watching' : 'Watch for updates'}
                                >
                                  <svg width="14" height="14" viewBox="0 0 16 16" fill={isWatching ? accent : 'none'} stroke={isWatching ? accent : '#8A8580'} strokeWidth="1.3">
                                    <path d="M8 1.5c-1.5 0-2.5 1-2.5 2.5v2.5c0 1.5-1 3-2.5 3.5h10c-1.5-.5-2.5-2-2.5-3.5V4c0-1.5-1-2.5-2.5-2.5z" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M6.5 13a1.5 1.5 0 003 0" strokeLinecap="round" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* My Submissions tab */}
        {tab === 'mine' && email && (
          <>
            {userItems.length === 0 ? (
              <div className="ud-empty">
                <div className="ud-empty-icon">{'\u{1F4ED}'}</div>
                <h3>No submissions found</h3>
                <p>We didn&apos;t find any feedback linked to this email.</p>
              </div>
            ) : (
              userItems.map((item) => {
                const cat = categoryLabels[item.category || ''];
                const stageInfo = STAGES.find((s) => s.key === item.stage);
                const isWatching = watchedIds.has(item.id);

                return (
                  <div key={item.id} className="ud-mine-card">
                    <div className="ud-card-text">{item.text}</div>
                    {item.status === 'shipped' && item.changelogText && (
                      <div style={{
                        fontSize: 13, color: accent, padding: '8px 12px',
                        background: `${accent}08`, borderRadius: 6, marginBottom: 8,
                      }}>
                        {'\u{1F680}'} {item.changelogText}
                      </div>
                    )}
                    <div className="ud-card-meta">
                      {stageInfo && (
                        <span className="ud-stage-badge" style={{ background: stageInfo.bg, color: stageInfo.color }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: stageInfo.color, display: 'inline-block' }} />
                          {stageInfo.label}
                        </span>
                      )}
                      {item.status === 'shipped' && (
                        <span className="ud-badge" style={{ background: '#DBEAFE', color: '#1D4ED8' }}>
                          {'\u{1F680}'} Shipped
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
                      <span className="ud-time" style={{ marginLeft: 'auto' }}>{timeAgo(item.createdAt)}</span>
                      <button
                        className={`ud-watch-btn${isWatching ? ' active' : ''}`}
                        onClick={() => toggleWatch(item.id)}
                        title={isWatching ? 'Stop watching' : 'Watch for updates'}
                      >
                        <svg width="14" height="14" viewBox="0 0 16 16" fill={isWatching ? accent : 'none'} stroke={isWatching ? accent : '#8A8580'} strokeWidth="1.3">
                          <path d="M8 1.5c-1.5 0-2.5 1-2.5 2.5v2.5c0 1.5-1 3-2.5 3.5h10c-1.5-.5-2.5-2-2.5-3.5V4c0-1.5-1-2.5-2.5-2.5z" strokeLinecap="round" strokeLinejoin="round" />
                          <path d="M6.5 13a1.5 1.5 0 003 0" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })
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
