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

interface PollOption {
  id: string;
  text: string;
  order: number;
  voteCount: number;
}

interface FormInfo {
  id: string;
  name: string;
  slug: string;
  status: string;
  type: string;
  createdAt: string;
}

interface FormSubmission {
  id: string;
  formId: string;
  formName: string;
  submitterName: string | null;
  submitterEmail: string | null;
  text: string;
  fields: Record<string, string>;
  createdAt: string;
}

interface PollItem {
  id: string;
  question: string;
  slug: string;
  status: 'active' | 'closed';
  allowMultiple: boolean;
  expiresAt: string | null;
  totalVotes: number;
  options: PollOption[];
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
  polls: initialPolls,
  forms,
  formSubmissions,
}: {
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
  email: string;
  userItems: UserItem[];
  boardItems: BoardItem[];
  watchedIds: string[];
  polls: PollItem[];
  forms: FormInfo[];
  formSubmissions: FormSubmission[];
}) {
  const accent = '#9B7ED8';
  const [email, setEmail] = useState(initialEmail);
  const [inputEmail, setInputEmail] = useState('');
  const [tab, setTab] = useState<'board' | 'mine' | 'polls' | 'forms'>('board');
  const [watchedIds, setWatchedIds] = useState<Set<string>>(new Set(initialWatchedIds));
  const [polls, setPolls] = useState<PollItem[]>(initialPolls);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, Set<string>>>({});
  const [votedPolls, setVotedPolls] = useState<Set<string>>(new Set());
  const [votingPollId, setVotingPollId] = useState<string | null>(null);
  const [formFilter, setFormFilter] = useState<string>('all');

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

  function toggleOption(pollId: string, optionId: string, allowMultiple: boolean) {
    setSelectedOptions((prev) => {
      const current = prev[pollId] || new Set<string>();
      const next = new Set(current);
      if (next.has(optionId)) {
        next.delete(optionId);
      } else {
        if (!allowMultiple) next.clear();
        next.add(optionId);
      }
      return { ...prev, [pollId]: next };
    });
  }

  async function submitVote(poll: PollItem) {
    const selected = selectedOptions[poll.id];
    if (!selected || selected.size === 0) return;
    setVotingPollId(poll.id);
    try {
      const res = await fetch(`/api/v1/polls/public/${poll.slug}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionIds: Array.from(selected) }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setVotedPolls((prev) => new Set(prev).add(poll.id));
      setPolls((prev) =>
        prev.map((p) =>
          p.id === poll.id
            ? {
                ...p,
                totalVotes: data.totalVotes,
                options: p.options.map((o) => {
                  const updated = data.options.find((u: PollOption) => u.id === o.id);
                  return updated ? { ...o, voteCount: updated.voteCount } : o;
                }),
              }
            : p,
        ),
      );
    } finally {
      setVotingPollId(null);
    }
  }

  const activePolls = polls.filter((p) => p.status === 'active');
  const closedPolls = polls.filter((p) => p.status === 'closed');

  const tabs: { key: string; label: string; count?: number }[] = [
    { key: 'board', label: 'Project Board' },
  ];
  if (email) {
    tabs.push({ key: 'mine', label: 'My Submissions', count: userItems.length });
  }
  if (polls.length > 0) {
    tabs.push({ key: 'polls', label: 'Polls', count: activePolls.length > 0 ? activePolls.length : undefined });
  }
  if (forms.length > 0) {
    tabs.push({ key: 'forms', label: 'Forms', count: formSubmissions.length > 0 ? formSubmissions.length : undefined });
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
              onClick={() => setTab(t.key as 'board' | 'mine' | 'polls' | 'forms')}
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
                    <div style={{
                      textAlign: 'center', padding: '24px 12px',
                      background: '#fff', borderRadius: 10, border: '1px dashed #EDE9E4',
                    }}>
                      <p style={{ fontSize: 12, color: '#B0ACA7' }}>
                        {stage.key === 'pondering' && 'Items being considered'}
                        {stage.key === 'working' && 'Items being built'}
                        {stage.key === 'completed' && 'Recently shipped items'}
                      </p>
                    </div>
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

        {/* Polls tab */}
        {tab === 'polls' && (
          <>
            {polls.length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '48px 24px',
                background: '#fff', borderRadius: 12, border: '1px solid #EDE9E4',
              }}>
                <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.4 }}>{'\u{1F4CA}'}</div>
                <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>No polls yet</h3>
                <p style={{ fontSize: 13, color: '#8A8580' }}>
                  Polls will appear here when the team creates them.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Active polls */}
                {activePolls.length > 0 && (
                  <>
                    <h3 style={{ fontSize: 14, fontWeight: 600, color: '#6B6560' }}>Active Polls</h3>
                    {activePolls.map((poll) => {
                      const hasVoted = votedPolls.has(poll.id);
                      const selected = selectedOptions[poll.id] || new Set<string>();
                      const showResults = hasVoted;
                      const maxVotes = Math.max(...poll.options.map((o) => o.voteCount), 1);

                      return (
                        <div key={poll.id} style={{
                          background: '#fff', borderRadius: 12, padding: 20,
                          border: '1px solid #EDE9E4',
                        }}>
                          <h4 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4, color: '#2D2A26' }}>
                            {poll.question}
                          </h4>
                          <p style={{ fontSize: 11, color: '#B0ACA7', marginBottom: 14 }}>
                            {poll.totalVotes} vote{poll.totalVotes !== 1 ? 's' : ''}
                            {poll.allowMultiple ? ' \u00B7 Select multiple' : ''}
                            {poll.expiresAt && ` \u00B7 Ends ${new Date(poll.expiresAt).toLocaleDateString()}`}
                          </p>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {poll.options.map((option) => {
                              const isSelected = selected.has(option.id);
                              const pct = showResults && poll.totalVotes > 0
                                ? Math.round((option.voteCount / poll.totalVotes) * 100)
                                : 0;

                              if (showResults) {
                                return (
                                  <div key={option.id} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden' }}>
                                    <div style={{
                                      position: 'absolute', top: 0, left: 0, bottom: 0,
                                      width: `${(option.voteCount / maxVotes) * 100}%`,
                                      background: `${accent}15`, borderRadius: 8, transition: 'width 0.3s',
                                    }} />
                                    <div style={{
                                      position: 'relative', display: 'flex', justifyContent: 'space-between',
                                      alignItems: 'center', padding: '10px 14px',
                                      border: `1.5px solid ${accent}30`, borderRadius: 8,
                                    }}>
                                      <span style={{ fontSize: 13, fontWeight: 500, color: '#3D3A36' }}>{option.text}</span>
                                      <span style={{ fontSize: 12, fontWeight: 600, color: accent }}>{pct}%</span>
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <button
                                  key={option.id}
                                  onClick={() => toggleOption(poll.id, option.id, poll.allowMultiple)}
                                  style={{
                                    display: 'flex', alignItems: 'center', gap: 10,
                                    padding: '10px 14px', borderRadius: 8, cursor: 'pointer',
                                    border: `1.5px solid ${isSelected ? accent : '#EDE9E4'}`,
                                    background: isSelected ? `${accent}08` : '#fff',
                                    fontFamily: 'inherit', fontSize: 13, color: '#3D3A36',
                                    textAlign: 'left', transition: 'all 0.15s',
                                  }}
                                >
                                  <span style={{
                                    width: 18, height: 18, borderRadius: poll.allowMultiple ? 4 : '50%',
                                    border: `2px solid ${isSelected ? accent : '#C8C4BF'}`,
                                    background: isSelected ? accent : 'transparent',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    flexShrink: 0, transition: 'all 0.15s',
                                  }}>
                                    {isSelected && (
                                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                        <path d="M2 5L4.5 7.5L8 3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                      </svg>
                                    )}
                                  </span>
                                  {option.text}
                                </button>
                              );
                            })}
                          </div>

                          {!hasVoted && (
                            <button
                              onClick={() => submitVote(poll)}
                              disabled={selected.size === 0 || votingPollId === poll.id}
                              style={{
                                marginTop: 12, padding: '10px 24px', fontSize: 13, fontWeight: 600,
                                fontFamily: 'inherit', border: 'none', borderRadius: 8,
                                background: selected.size > 0 ? accent : '#EDE9E4',
                                color: selected.size > 0 ? '#fff' : '#8A8580',
                                cursor: selected.size > 0 ? 'pointer' : 'default',
                                opacity: votingPollId === poll.id ? 0.6 : 1,
                                transition: 'all 0.15s',
                              }}
                            >
                              {votingPollId === poll.id ? 'Voting...' : 'Vote'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}

                {/* Closed polls */}
                {closedPolls.length > 0 && (
                  <>
                    <h3 style={{ fontSize: 14, fontWeight: 600, color: '#6B6560', marginTop: activePolls.length > 0 ? 8 : 0 }}>
                      Archived Polls
                    </h3>
                    {closedPolls.map((poll) => {
                      const maxVotes = Math.max(...poll.options.map((o) => o.voteCount), 1);
                      return (
                        <div key={poll.id} style={{
                          background: '#fff', borderRadius: 12, padding: 20,
                          border: '1px solid #EDE9E4', opacity: 0.8,
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                            <h4 style={{ fontSize: 15, fontWeight: 600, color: '#2D2A26' }}>
                              {poll.question}
                            </h4>
                            <span style={{
                              fontSize: 10, fontWeight: 600, padding: '2px 8px',
                              borderRadius: 10, background: '#F0F0F0', color: '#8A8580',
                            }}>
                              Closed
                            </span>
                          </div>
                          <p style={{ fontSize: 11, color: '#B0ACA7', marginBottom: 14 }}>
                            {poll.totalVotes} vote{poll.totalVotes !== 1 ? 's' : ''}
                            {' \u00B7 '}{timeAgo(poll.createdAt)}
                          </p>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {poll.options.map((option) => {
                              const pct = poll.totalVotes > 0
                                ? Math.round((option.voteCount / poll.totalVotes) * 100)
                                : 0;
                              return (
                                <div key={option.id} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden' }}>
                                  <div style={{
                                    position: 'absolute', top: 0, left: 0, bottom: 0,
                                    width: `${(option.voteCount / maxVotes) * 100}%`,
                                    background: '#F0F0F0', borderRadius: 8,
                                  }} />
                                  <div style={{
                                    position: 'relative', display: 'flex', justifyContent: 'space-between',
                                    alignItems: 'center', padding: '8px 14px',
                                    border: '1.5px solid #EDE9E4', borderRadius: 8,
                                  }}>
                                    <span style={{ fontSize: 13, color: '#6B6560' }}>{option.text}</span>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: '#8A8580' }}>
                                      {pct}% ({option.voteCount})
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            )}
          </>
        )}

        {/* Forms tab */}
        {tab === 'forms' && (
          <>
            {formSubmissions.length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '48px 24px',
                background: '#fff', borderRadius: 12, border: '1px solid #EDE9E4',
              }}>
                <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.4 }}>{'\u{1F4DD}'}</div>
                <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>No form responses yet</h3>
                <p style={{ fontSize: 13, color: '#8A8580' }}>
                  Responses will appear here as they come in.
                </p>
              </div>
            ) : (
              <div>
                {/* Filter bar */}
                <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => setFormFilter('all')}
                    style={{
                      padding: '6px 14px', fontSize: 12, fontWeight: 600,
                      fontFamily: 'inherit', border: 'none', borderRadius: 20,
                      background: formFilter === 'all' ? accent : '#F0F0F0',
                      color: formFilter === 'all' ? '#fff' : '#6B6560',
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}
                  >
                    All ({formSubmissions.length})
                  </button>
                  {forms.map((form) => {
                    const count = formSubmissions.filter((s) => s.formId === form.id).length;
                    if (count === 0) return null;
                    return (
                      <button
                        key={form.id}
                        onClick={() => setFormFilter(form.id)}
                        style={{
                          padding: '6px 14px', fontSize: 12, fontWeight: 600,
                          fontFamily: 'inherit', border: 'none', borderRadius: 20,
                          background: formFilter === form.id ? accent : '#F0F0F0',
                          color: formFilter === form.id ? '#fff' : '#6B6560',
                          cursor: 'pointer', transition: 'all 0.15s',
                        }}
                      >
                        {form.name} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Submissions list */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {formSubmissions
                    .filter((s) => formFilter === 'all' || s.formId === formFilter)
                    .map((sub) => (
                      <div key={sub.id} style={{
                        background: '#fff', borderRadius: 10, padding: 16,
                        border: '1px solid #EDE9E4',
                      }}>
                        {/* Header row */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: '#2D2A26' }}>
                            {sub.submitterName || sub.submitterEmail || 'Anonymous'}
                          </span>
                          <span style={{
                            fontSize: 10, fontWeight: 600, padding: '2px 8px',
                            borderRadius: 10, background: '#F0EBFF', color: '#7C3AED',
                          }}>
                            {sub.formName}
                          </span>
                          <span style={{ marginLeft: 'auto', fontSize: 11, color: '#B0ACA7' }}>
                            {timeAgo(sub.createdAt)}
                          </span>
                        </div>

                        {/* Field values */}
                        {Object.keys(sub.fields).length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {Object.entries(sub.fields).map(([label, value]) => (
                              <div key={label}>
                                <span style={{ fontSize: 11, fontWeight: 600, color: '#8A8580', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                                  {label}
                                </span>
                                <p style={{ fontSize: 13, color: '#3D3A36', lineHeight: 1.5, marginTop: 2, whiteSpace: 'pre-wrap' }}>
                                  {value}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p style={{ fontSize: 13, color: '#3D3A36', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                            {sub.text}
                          </p>
                        )}
                      </div>
                    ))}
                </div>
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
