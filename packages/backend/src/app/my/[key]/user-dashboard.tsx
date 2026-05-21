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
  { key: 'working', label: 'Working', color: '#9B7ED8', bg: '#F3F0FA' },
  { key: 'pondering', label: 'Pondering', color: '#D4956B', bg: '#FDF6F0' },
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
  accent: _accent,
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
  const accent = '#9B7ED8';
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

  const tabs: { key: string; label: string; count?: number }[] = [
    { key: 'board', label: 'Project Board' },
  ];
  if (email) {
    tabs.push({ key: 'mine', label: 'My Submissions', count: userItems.length });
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
        a { color: ${accent}; text-decoration: none; }
        a:hover { text-decoration: underline; }
      `}</style>

      {/* Header bar */}
      <header style={{
        borderBottom: '1px solid #EDE9E4',
        background: 'rgba(250, 248, 245, 0.85)',
        backdropFilter: 'blur(8px)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: 12 }}>
          {project.logoUrl && (
            <img src={project.logoUrl} alt="" style={{ height: 28, borderRadius: 4 }} />
          )}
          <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em' }}>
            <span style={{ color: '#9B7ED8' }}>Two</span>{' '}
            <span style={{ color: '#6B6560' }}>Cents</span>
          </span>
          <span style={{ fontSize: 12, color: '#B0ACA7', marginLeft: 4 }}>/</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#6B6560' }}>{project.name}</span>
          {email && (
            <span style={{ marginLeft: 'auto', fontSize: 12, color: '#8A8580' }}>
              {email}
            </span>
          )}
        </div>
      </header>

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 24px' }}>
        {/* Email lookup (if not logged in) */}
        {!email && (
          <div style={{
            background: '#fff',
            borderRadius: 12,
            border: '1px solid #EDE9E4',
            padding: 32,
            textAlign: 'center',
            marginBottom: 32,
          }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Track your feedback</h2>
            <p style={{ fontSize: 13, color: '#8A8580', marginBottom: 20 }}>
              Enter your email to see the status of your submissions
            </p>
            <form onSubmit={handleLookup} style={{ display: 'flex', gap: 8, maxWidth: 400, margin: '0 auto' }}>
              <input
                type="email"
                placeholder="your@email.com"
                value={inputEmail}
                onChange={(e) => setInputEmail(e.target.value)}
                required
                style={{
                  flex: 1, padding: '10px 14px', border: '1.5px solid #EDE9E4',
                  borderRadius: 8, fontSize: 14, fontFamily: 'inherit',
                  background: '#FAF8F5', outline: 'none',
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = accent}
                onBlur={(e) => e.currentTarget.style.borderColor = '#EDE9E4'}
              />
              <button type="submit" style={{
                padding: '10px 20px', background: accent, color: '#fff',
                border: 'none', borderRadius: 8, fontSize: 14,
                fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}>
                Look up
              </button>
            </form>
          </div>
        )}

        {/* Tab bar */}
        <div style={{
          display: 'flex', gap: 0, borderBottom: '2px solid #EDE9E4', marginBottom: 24,
        }}>
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              style={{
                padding: '10px 20px', fontSize: 13, fontWeight: 600,
                cursor: 'pointer', border: 'none', background: 'none',
                fontFamily: 'inherit',
                color: tab === t.key ? accent : '#8A8580',
                borderBottom: `2px solid ${tab === t.key ? accent : 'transparent'}`,
                marginBottom: -2, transition: 'all 0.15s',
              }}
            >
              {t.label}
              {t.count !== undefined && (
                <span style={{
                  marginLeft: 6, fontSize: 11, fontWeight: 700,
                  padding: '1px 6px', borderRadius: 10,
                  background: tab === t.key ? `${accent}18` : '#F0F0F0',
                  color: tab === t.key ? accent : '#8A8580',
                }}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Board tab */}
        {tab === 'board' && (
          <>
            {boardItems.length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '48px 24px',
                background: '#fff', borderRadius: 12, border: '1px solid #EDE9E4',
              }}>
                <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.4 }}>{'\u{1F4CB}'}</div>
                <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Nothing on the board yet</h3>
                <p style={{ fontSize: 13, color: '#8A8580', maxWidth: 300, margin: '0 auto' }}>
                  Items will appear here as the team reviews feedback.
                </p>
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 16,
              }}>
                {STAGES.map((stage) => {
                  const items = boardItems.filter((i) => i.stage === stage.key);
                  return (
                    <div key={stage.key}>
                      {/* Column header */}
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '8px 12px', borderRadius: 8, marginBottom: 10,
                        background: stage.bg,
                      }}>
                        <div style={{ width: 9, height: 9, borderRadius: '50%', background: stage.color }} />
                        <span style={{ fontSize: 13, fontWeight: 600, color: stage.color }}>{stage.label}</span>
                        <span style={{
                          marginLeft: 'auto', fontSize: 11, fontWeight: 700,
                          padding: '1px 7px', borderRadius: 10, background: stage.color, color: '#fff',
                        }}>
                          {items.length}
                        </span>
                      </div>

                      {/* Items */}
                      {items.length === 0 && (
                        <p style={{ fontSize: 12, textAlign: 'center', color: '#B0ACA7', padding: '20px 0' }}>
                          No items
                        </p>
                      )}
                      {items.map((item) => {
                        const cat = categoryLabels[item.category || ''];
                        const isWatching = watchedIds.has(item.id);
                        return (
                          <div key={item.id} style={{
                            background: '#fff', borderRadius: 10, padding: 14,
                            marginBottom: 8, border: '1px solid #EDE9E4',
                            borderLeft: `3px solid ${stage.color}`,
                          }}>
                            <p style={{ fontSize: 13, lineHeight: 1.5, color: '#3D3A36', marginBottom: 8 }}>
                              {item.text.slice(0, 120)}{item.text.length > 120 ? '...' : ''}
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              {cat && (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 3,
                                  fontSize: 10, fontWeight: 600, padding: '2px 7px',
                                  borderRadius: 10, background: '#F0EBFF', color: '#7C3AED',
                                }}>
                                  {cat.emoji} {cat.label}
                                </span>
                              )}
                              {item.votes > 0 && (
                                <span style={{ fontSize: 10, color: '#8A8580' }}>{'\u25B2'} {item.votes}</span>
                              )}
                              <span style={{ marginLeft: 'auto', fontSize: 10, color: '#B0ACA7' }}>
                                {timeAgo(item.createdAt)}
                              </span>
                              {email && (
                                <button
                                  onClick={() => toggleWatch(item.id)}
                                  title={isWatching ? 'Stop watching' : 'Watch for updates'}
                                  style={{
                                    background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                                    borderRadius: 4, display: 'flex', alignItems: 'center',
                                  }}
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
              <div style={{
                textAlign: 'center', padding: '48px 24px',
                background: '#fff', borderRadius: 12, border: '1px solid #EDE9E4',
              }}>
                <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.4 }}>{'\u{1F4ED}'}</div>
                <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>No submissions found</h3>
                <p style={{ fontSize: 13, color: '#8A8580' }}>
                  We didn&apos;t find any feedback linked to this email.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {userItems.map((item) => {
                  const cat = categoryLabels[item.category || ''];
                  const stageInfo = STAGES.find((s) => s.key === item.stage);
                  const isWatching = watchedIds.has(item.id);

                  return (
                    <div key={item.id} style={{
                      background: '#fff', borderRadius: 10, padding: 16,
                      border: '1px solid #EDE9E4',
                      borderLeft: stageInfo ? `3px solid ${stageInfo.color}` : '3px solid #EDE9E4',
                    }}>
                      <p style={{ fontSize: 13, lineHeight: 1.5, color: '#3D3A36', marginBottom: 8 }}>
                        {item.text}
                      </p>
                      {item.status === 'shipped' && item.changelogText && (
                        <div style={{
                          fontSize: 13, color: accent, padding: '8px 12px',
                          background: `${accent}08`, borderRadius: 6, marginBottom: 8,
                        }}>
                          {'\u{1F680}'} {item.changelogText}
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {stageInfo && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            fontSize: 10, fontWeight: 600, padding: '2px 8px',
                            borderRadius: 10, background: stageInfo.bg, color: stageInfo.color,
                          }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: stageInfo.color, display: 'inline-block' }} />
                            {stageInfo.label}
                          </span>
                        )}
                        {item.status === 'shipped' && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3,
                            fontSize: 10, fontWeight: 600, padding: '2px 7px',
                            borderRadius: 10, background: '#DBEAFE', color: '#1D4ED8',
                          }}>
                            {'\u{1F680}'} Shipped
                          </span>
                        )}
                        {cat && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3,
                            fontSize: 10, fontWeight: 600, padding: '2px 7px',
                            borderRadius: 10, background: '#F0EBFF', color: '#7C3AED',
                          }}>
                            {cat.emoji} {cat.label}
                          </span>
                        )}
                        {item.votes > 0 && (
                          <span style={{ fontSize: 10, color: '#8A8580' }}>{'\u25B2'} {item.votes}</span>
                        )}
                        <span style={{ marginLeft: 'auto', fontSize: 10, color: '#B0ACA7' }}>
                          {timeAgo(item.createdAt)}
                        </span>
                        <button
                          onClick={() => toggleWatch(item.id)}
                          title={isWatching ? 'Stop watching' : 'Watch for updates'}
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                            borderRadius: 4, display: 'flex', alignItems: 'center',
                          }}
                        >
                          <svg width="14" height="14" viewBox="0 0 16 16" fill={isWatching ? accent : 'none'} stroke={isWatching ? accent : '#8A8580'} strokeWidth="1.3">
                            <path d="M8 1.5c-1.5 0-2.5 1-2.5 2.5v2.5c0 1.5-1 3-2.5 3.5h10c-1.5-.5-2.5-2-2.5-3.5V4c0-1.5-1-2.5-2.5-2.5z" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M6.5 13a1.5 1.5 0 003 0" strokeLinecap="round" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 40, fontSize: 12, color: '#B0ACA7' }}>
          Powered by{' '}
          <a href="/" style={{ color: accent, textDecoration: 'none', fontWeight: 600 }}>
            <span style={{ color: '#9B7ED8' }}>Two</span>{' '}
            <span style={{ color: '#6B6560' }}>Cents</span>
          </a>
        </div>
      </div>
    </>
  );
}
