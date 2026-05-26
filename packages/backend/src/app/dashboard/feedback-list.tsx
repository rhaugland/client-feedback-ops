'use client';

import { useState } from 'react';

interface CommentItem {
  id: string;
  author: string;
  body: string;
  visibleToSubmitter?: boolean;
  createdAt: string;
}

interface SubscriptionItem {
  email: string;
  name: string;
}

interface FeedbackItem {
  id: string;
  sentiment: number;
  category: string | null;
  responses: { primary: string };
  votes: number;
  status: string | null;
  owner: string | null;
  type?: string;
  supportCategory?: string | null;
  replyToken?: string | null;
  cluster: { count: number } | null;
  tags?: string[];
  comments: CommentItem[];
  subscriptions: SubscriptionItem[];
  createdAt: string;
}

const supportCategoryEmojis: Record<string, string> = {
  who: '\u{1F937}',
  what: '\u{1F9D0}',
  where: '\u{1F50D}',
  when: '\u{23F0}',
  why: '\u{1F914}',
  how: '\u{1F6E0}\u{FE0F}',
};

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

// Feedback statuses
const feedbackStatusOptions = [
  { value: null, label: 'None' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'in_dev', label: 'In Dev' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delete', label: 'Delete' },
];

const feedbackStatusColors: Record<string, { bg: string; color: string }> = {
  waiting: { bg: 'var(--badge-bg)', color: 'var(--badge-text)' },
  in_dev: { bg: '#E8F5F2', color: '#1A7F6D' },
  shipped: { bg: '#DBEAFE', color: '#1D4ED8' },
  delete: { bg: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' },
};

// Support statuses
const supportStatusOptions = [
  { value: null, label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
];

const supportStatusColors: Record<string, { bg: string; color: string }> = {
  in_progress: { bg: '#E0E7FF', color: '#4338CA' },
  resolved: { bg: '#E8F5F2', color: '#1A7F6D' },
};

const categoryStyles: Record<string, { label: string; bg: string; color: string }> = {
  bug: { label: 'Bug', bg: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' },
  ux_issue: { label: 'UX Issue', bg: 'var(--badge-bg)', color: 'var(--badge-text)' },
  feature_request: { label: 'Feature Request', bg: 'var(--tag-bg)', color: 'var(--tag-text)' },
  question: { label: 'Question', bg: '#EDE9FE', color: '#6D28D9' },
};

export interface MemberOption {
  id: string;
  name: string | null;
  email: string;
}

export function FeedbackList({ initialFeedback, type = 'feedback', members = [] }: { initialFeedback: FeedbackItem[]; type?: string; members?: MemberOption[] }) {
  const [items, setItems] = useState(initialFeedback);
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const isSupport = type === 'support';

  const categories = isSupport ? [] : Array.from(new Set(items.map((fb) => fb.category).filter(Boolean))) as string[];

  const filtered = items
    .filter((fb) => !filterCategory || fb.category === filterCategory);

  // Support: open (null) first sorted oldest-first, then in_progress oldest-first, then resolved newest-first
  // Feedback: sorted by votes descending
  const sorted = isSupport
    ? [...filtered].sort((a, b) => {
        const rank = (s: string | null) => s === 'resolved' ? 2 : s === 'in_progress' ? 1 : 0;
        const ra = rank(a.status), rb = rank(b.status);
        if (ra !== rb) return ra - rb;
        // Open & in_progress: oldest first. Resolved: newest first.
        if (ra < 2) return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
    : [...filtered].sort((a, b) => b.votes - a.votes);

  async function vote(id: string, direction: 'up' | 'down') {
    const res = await fetch(`/api/v1/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vote: direction }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => prev.map((fb) => (fb.id === id ? { ...fb, votes: data.votes } : fb)));
    }
  }

  async function setStatus(id: string, status: string | null) {
    const res = await fetch(`/api/v1/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => prev.map((fb) => (fb.id === id ? { ...fb, status: data.status } : fb)));
    }
  }

  async function setOwner(id: string, owner: string) {
    const res = await fetch(`/api/v1/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => prev.map((fb) => (fb.id === id ? { ...fb, owner: data.owner } : fb)));
    }
  }

  async function addComment(id: string, author: string, body: string) {
    const res = await fetch(`/api/v1/feedback/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, body }),
    });
    if (res.ok) {
      const comment = await res.json();
      setItems((prev) => prev.map((fb) =>
        fb.id === id ? { ...fb, comments: [...fb.comments, comment] } : fb
      ));
    }
  }

  async function subscribe(id: string, email: string, name: string) {
    const res = await fetch(`/api/v1/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscribe: { email, name } }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => prev.map((fb) => (fb.id === id ? { ...fb, subscriptions: data.subscriptions } : fb)));
    }
  }

  async function unsubscribe(id: string, email: string) {
    const res = await fetch(`/api/v1/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ unsubscribe: { email } }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => prev.map((fb) => (fb.id === id ? { ...fb, subscriptions: data.subscriptions } : fb)));
    }
  }

  async function sendReply(id: string, author: string, body: string) {
    const res = await fetch(`/api/v1/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: { author, body } }),
    });
    if (res.ok) {
      // Add the reply as a visible comment locally
      const newComment: CommentItem = {
        id: `temp-${Date.now()}`,
        author,
        body,
        visibleToSubmitter: true,
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => prev.map((fb) =>
        fb.id === id ? { ...fb, comments: [...fb.comments, newComment] } : fb
      ));
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Feedback: category filter bar */}
      {!isSupport && categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Filter:</span>

          {categories.map((cat) => {
            const style = categoryStyles[cat];
            const isActive = filterCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setFilterCategory(isActive ? null : cat)}
                className="text-xs font-medium px-2.5 py-1 rounded-full transition-all"
                style={{
                  background: isActive ? (style?.bg || 'var(--accent-light)') : 'transparent',
                  color: isActive ? (style?.color || 'var(--accent)') : 'var(--text-muted)',
                  border: `1px solid ${isActive ? (style?.color || 'var(--accent)') + '40' : 'var(--border)'}`,
                }}
              >
                {style?.label || cat.replace('_', ' ')}
              </button>
            );
          })}

          {filterCategory && (
            <button
              onClick={() => setFilterCategory(null)}
              className="text-xs px-2 py-1 rounded-full"
              style={{ color: 'var(--text-muted)' }}
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Triage insights — different per mode */}
      {sorted.length > 0 && (
        isSupport
          ? <SupportTriageInsights items={sorted} />
          : <FeedbackTriageInsights items={sorted} category={filterCategory} />
      )}

      {sorted.map((fb) => {
        const visibleComments = fb.comments.filter((c) => c.visibleToSubmitter);
        const internalComments = fb.comments.filter((c) => !c.visibleToSubmitter);
        const submitterEmail = fb.subscriptions[0]?.email;

        return (
        <div
          key={fb.id}
          className="card"
          style={{
            opacity: fb.status === 'delete' ? 0.5 : 1,
            transition: 'opacity 0.2s',
          }}
        >
          <div className="p-5">
            <div className="flex items-start gap-4">
              {/* Left column: votes (feedback) or reply count (support) */}
              {isSupport ? (
                <div className="flex flex-col items-center gap-1 pt-0.5" style={{ minWidth: 36 }}>
                  <span className="text-2xl leading-none">
                    {supportCategoryEmojis[fb.supportCategory || ''] || '\u{1F4AC}'}
                  </span>
                  <span
                    className="text-xs tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {visibleComments.length > 0 ? `${visibleComments.length} reply` : ''}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-0.5 pt-0.5" style={{ minWidth: 36 }}>
                  <button
                    onClick={() => vote(fb.id, 'up')}
                    className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-light)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M7 3L3 8H11L7 3Z" fill="currentColor" />
                    </svg>
                  </button>
                  <span
                    className="text-sm font-semibold tabular-nums"
                    style={{ color: fb.votes > 0 ? 'var(--accent)' : fb.votes < 0 ? 'var(--pill-red-text)' : 'var(--text-muted)' }}
                  >
                    {fb.votes}
                  </span>
                  <button
                    onClick={() => vote(fb.id, 'down')}
                    className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--pill-red-bg)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M7 11L3 6H11L7 11Z" fill="currentColor" />
                    </svg>
                  </button>
                </div>
              )}

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-2">
                  {isSupport ? (
                    <div className="flex flex-col gap-0.5">
                      {submitterEmail && (
                        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                          {submitterEmail}
                        </span>
                      )}
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {timeAgo(fb.createdAt)}
                        {fb.supportCategory && (
                          <> &middot; {fb.supportCategory}</>
                        )}
                      </span>
                    </div>
                  ) : (
                    <span className="text-2xl leading-none">
                      {sentimentEmojis[fb.sentiment]}
                    </span>
                  )}
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex items-center gap-2">
                      {!isSupport && fb.cluster && fb.cluster.count > 1 && (
                        <span className="badge-cluster">
                          {fb.cluster.count}x duplicate
                        </span>
                      )}
                      <StatusPill
                        id={fb.id}
                        status={fb.status}
                        onChange={setStatus}
                        options={isSupport ? supportStatusOptions : feedbackStatusOptions}
                        colors={isSupport ? supportStatusColors : feedbackStatusColors}
                      />
                    </div>
                    <OwnerPill id={fb.id} owner={fb.owner} onChange={setOwner} members={members} />
                  </div>
                </div>
                <p className="text-sm leading-relaxed mb-2" style={{ color: 'var(--text)' }}>
                  {fb.responses.primary}
                </p>
                {!isSupport && fb.category && categoryStyles[fb.category] && (
                  <span
                    className="inline-block text-xs font-medium px-2 py-0.5 rounded-full mb-2"
                    style={{
                      background: categoryStyles[fb.category].bg,
                      color: categoryStyles[fb.category].color,
                    }}
                  >
                    {categoryStyles[fb.category].label}
                  </span>
                )}
                <div className="mt-2">
                  <button
                    onClick={() => setExpandedId(expandedId === fb.id ? null : fb.id)}
                    className="text-xs flex items-center gap-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M1.5 3.5h9M1.5 6h6M1.5 8.5h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                    {isSupport
                      ? (visibleComments.length > 0
                          ? `${visibleComments.length} repl${visibleComments.length !== 1 ? 'ies' : 'y'}`
                          : 'Reply')
                      : (fb.comments.length > 0
                          ? `${fb.comments.length} comment${fb.comments.length !== 1 ? 's' : ''}`
                          : 'Comment')
                    }
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Expanded section */}
          {expandedId === fb.id && (
            <div style={{ borderTop: '1px solid var(--border)' }}>
              {isSupport ? (
                <>
                  {/* Conversation thread — visibleToSubmitter comments */}
                  {visibleComments.length > 0 && (
                    <div className="px-5 pt-4 flex flex-col gap-3">
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Conversation
                      </span>
                      {visibleComments.map((c) => {
                        const isTeam = c.author !== (fb.subscriptions[0]?.name || '');
                        return (
                          <div
                            key={c.id}
                            className="flex gap-2.5"
                            style={{ paddingLeft: isTeam ? 0 : 24 }}
                          >
                            <div
                              className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0"
                              style={{
                                background: isTeam ? 'var(--accent-light)' : '#E8E8E8',
                                color: isTeam ? 'var(--accent)' : '#666',
                              }}
                            >
                              {c.author.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-baseline gap-2">
                                <span className="text-xs font-semibold">{c.author}</span>
                                {isTeam && (
                                  <span
                                    className="text-xs px-1.5 py-0.5 rounded-full"
                                    style={{ background: 'var(--accent-light)', color: 'var(--accent)', fontSize: 10 }}
                                  >
                                    Team
                                  </span>
                                )}
                                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                  {new Date(c.createdAt).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-sm mt-0.5" style={{ color: 'var(--text)' }}>{c.body}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Reply to user form */}
                  <ReplyForm feedbackId={fb.id} onSubmit={sendReply} />

                  {/* Internal comments section */}
                  <div
                    className="px-5 py-3"
                    style={{ borderTop: '1px solid var(--border)', background: 'var(--bg)' }}
                  >
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                      Internal Notes ({internalComments.length})
                    </span>
                    {internalComments.length > 0 && (
                      <div className="flex flex-col gap-3 mt-3">
                        {internalComments.map((c) => (
                          <div key={c.id} className="flex gap-2.5">
                            <div
                              className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0"
                              style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}
                            >
                              {c.author.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-baseline gap-2">
                                <span className="text-xs font-semibold">{c.author}</span>
                                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                  {new Date(c.createdAt).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-sm mt-0.5" style={{ color: 'var(--text)' }}>{c.body}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-2">
                      <CommentForm feedbackId={fb.id} onSubmit={addComment} />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Existing comments (feedback mode) */}
                  {fb.comments.length > 0 && (
                    <div className="px-5 pt-4 flex flex-col gap-3">
                      {fb.comments.map((c) => (
                        <div key={c.id} className="flex gap-2.5">
                          <div
                            className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0"
                            style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                          >
                            {c.author.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-xs font-semibold">{c.author}</span>
                              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                {new Date(c.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-sm mt-0.5" style={{ color: 'var(--text)' }}>{c.body}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add comment form */}
                  <CommentForm feedbackId={fb.id} onSubmit={addComment} />

                  {/* Subscribe */}
                  <SubscribeForm
                    feedbackId={fb.id}
                    subscriptions={fb.subscriptions}
                    onSubscribe={subscribe}
                    onUnsubscribe={unsubscribe}
                  />
                </>
              )}
            </div>
          )}
        </div>
        );
      })}
    </div>
  );
}

function OwnerPill({ id, owner, onChange, members }: { id: string; owner: string | null; onChange: (id: string, owner: string) => void; members: MemberOption[] }) {
  const [open, setOpen] = useState(false);

  function handleSelect(name: string) {
    onChange(id, name);
    setOpen(false);
  }

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1"
        style={{
          background: owner ? 'var(--accent-light)' : 'transparent',
          color: owner ? 'var(--accent)' : 'var(--text-muted)',
          border: `1px solid ${owner ? 'var(--accent)' + '30' : 'var(--border)'}`,
          cursor: 'pointer',
        }}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <circle cx="5" cy="3.5" r="2" stroke="currentColor" strokeWidth="1.2" />
          <path d="M1 9.5c0-2.2 1.8-4 4-4s4 1.8 4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        {owner || 'Assign'}
        <span style={{ fontSize: 8, marginLeft: 2 }}>{'\u25BE'}</span>
      </button>

      {open && (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 40 }}
            onClick={() => setOpen(false)}
          />
          <div
            style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              zIndex: 50,
              marginTop: 4,
              minWidth: 160,
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
              padding: '4px 0',
            }}
          >
            {owner && (
              <button
                onClick={() => handleSelect('')}
                className="w-full text-left text-xs px-3 py-2 flex items-center gap-2"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pill-red-text)' }}
              >
                Unassign
              </button>
            )}
            {members.map((m) => {
              const label = m.name || m.email.split('@')[0];
              const isActive = owner === label;
              return (
                <button
                  key={m.id}
                  onClick={() => handleSelect(label)}
                  className="w-full text-left text-xs px-3 py-2 flex items-center gap-2"
                  style={{
                    background: isActive ? 'var(--accent-light)' : 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: isActive ? 'var(--accent)' : 'var(--text)',
                    fontWeight: isActive ? 600 : 400,
                  }}
                >
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)', fontSize: 9, fontWeight: 600 }}
                  >
                    {label.charAt(0).toUpperCase()}
                  </span>
                  <span>{label}</span>
                  <span className="ml-auto" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                    {m.email}
                  </span>
                </button>
              );
            })}
            {members.length === 0 && (
              <div className="text-xs px-3 py-2" style={{ color: 'var(--text-muted)' }}>
                No members yet.{' '}
                <a href="/dashboard/members" style={{ color: 'var(--accent)' }}>Add members</a>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function CommentForm({ feedbackId, onSubmit }: { feedbackId: string; onSubmit: (id: string, author: string, body: string) => void }) {
  const [author, setAuthor] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!author.trim() || !body.trim() || sending) return;
    setSending(true);
    await onSubmit(feedbackId, author.trim(), body.trim());
    setBody('');
    setSending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-2">
      <input
        type="text"
        value={author}
        onChange={(e) => setAuthor(e.target.value)}
        placeholder="Your name"
        required
        className="text-xs px-2.5 py-1.5 rounded"
        style={{
          border: '1px solid var(--border)',
          outline: 'none',
          background: 'var(--bg)',
          width: 160,
        }}
      />
      <div className="flex gap-2">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a comment..."
          required
          className="flex-1 text-xs px-2.5 py-1.5 rounded"
          style={{
            border: '1px solid var(--border)',
            outline: 'none',
            background: 'var(--bg)',
          }}
        />
        <button
          type="submit"
          disabled={sending || !author.trim() || !body.trim()}
          className="text-xs font-medium px-3 py-1.5 rounded"
          style={{
            background: 'var(--accent)',
            color: '#fff',
            opacity: sending || !author.trim() || !body.trim() ? 0.4 : 1,
          }}
        >
          {sending ? '...' : 'Send'}
        </button>
      </div>
    </form>
  );
}

function ReplyForm({ feedbackId, onSubmit }: { feedbackId: string; onSubmit: (id: string, author: string, body: string) => void }) {
  const [author, setAuthor] = useState('Team');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!author.trim() || !body.trim() || sending) return;
    setSending(true);
    await onSubmit(feedbackId, author.trim(), body.trim());
    setBody('');
    setSending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="px-5 py-3 flex flex-col gap-2" style={{ borderTop: '1px solid var(--border)' }}>
      <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
        Reply to user
      </span>
      <div className="flex gap-2 items-end">
        <input
          type="text"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Your name"
          required
          className="text-xs px-2.5 py-1.5 rounded"
          style={{
            border: '1px solid var(--border)',
            outline: 'none',
            background: 'var(--bg)',
            width: 120,
          }}
        />
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Type your reply..."
          required
          className="flex-1 text-xs px-2.5 py-1.5 rounded"
          style={{
            border: '1px solid var(--border)',
            outline: 'none',
            background: 'var(--bg)',
          }}
        />
        <button
          type="submit"
          disabled={sending || !author.trim() || !body.trim()}
          className="text-xs font-medium px-3 py-1.5 rounded"
          style={{
            background: 'var(--accent)',
            color: '#fff',
            opacity: sending || !author.trim() || !body.trim() ? 0.4 : 1,
          }}
        >
          {sending ? '...' : 'Send Reply'}
        </button>
      </div>
    </form>
  );
}

function SubscribeForm({
  feedbackId,
  subscriptions,
  onSubscribe,
  onUnsubscribe,
}: {
  feedbackId: string;
  subscriptions: SubscriptionItem[];
  onSubscribe: (id: string, email: string, name: string) => void;
  onUnsubscribe: (id: string, email: string) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !name.trim()) return;
    await onSubscribe(feedbackId, email.trim(), name.trim());
    setShowForm(false);
  }

  return (
    <div
      className="px-5 py-3 flex flex-col gap-2"
      style={{ borderTop: '1px solid var(--border)', background: 'var(--bg)' }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ color: 'var(--text-muted)' }}>
            <path d="M1 3.5L6 7l5-3.5M1 3.5v5.5h10V3.5H1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {subscriptions.length > 0
              ? `${subscriptions.length} watching`
              : 'Get notified of new comments'}
          </span>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="text-xs font-medium px-2 py-0.5 rounded-full"
            style={{ color: 'var(--accent)', background: 'var(--accent-light)' }}
          >
            Subscribe
          </button>
        )}
      </div>

      {/* Subscriber list */}
      {subscriptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {subscriptions.map((s) => (
            <span
              key={s.email}
              className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text)' }}
            >
              {s.name}
              <button
                onClick={() => onUnsubscribe(feedbackId, s.email)}
                className="ml-0.5 leading-none"
                style={{ color: 'var(--text-muted)', fontSize: 10 }}
                title="Unsubscribe"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Subscribe form */}
      {showForm && (
        <form onSubmit={handleSubscribe} className="flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            required
            className="text-xs px-2 py-1 rounded"
            style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-card)', width: 100 }}
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            autoFocus
            className="text-xs px-2 py-1 rounded flex-1"
            style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-card)' }}
          />
          <button
            type="submit"
            disabled={!email.trim() || !name.trim()}
            className="text-xs font-medium px-2.5 py-1 rounded"
            style={{ background: 'var(--accent)', color: '#fff', opacity: !email.trim() || !name.trim() ? 0.4 : 1 }}
          >
            Watch
          </button>
          <button
            type="button"
            onClick={() => setShowForm(false)}
            className="text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}

function daysOld(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
}

function hoursOld(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60));
}

function InsightsPanel({ title, badge, insights }: {
  title: string;
  badge: { label: string; bg: string; color: string };
  insights: { icon: string; text: string; priority: 'high' | 'medium' | 'low' }[];
}) {
  const priorityBorder = { high: 'var(--pill-red-text)', medium: '#B8860B', low: 'var(--accent)' };
  const sorted = [...insights].sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.priority] - order[b.priority];
  });

  return (
    <div
      className="rounded-lg p-4 flex flex-col gap-2.5 mb-1"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' }}
    >
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-sm">{'\u{2728}'}</span>
        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
          {title}
        </span>
        <span
          className="text-xs font-medium px-2 py-0.5 rounded-full"
          style={{ background: badge.bg, color: badge.color }}
        >
          {badge.label}
        </span>
      </div>
      {sorted.map((insight, i) => (
        <div
          key={i}
          className="flex items-start gap-2.5 text-sm rounded-md px-3 py-2"
          style={{ background: 'var(--bg)', borderLeft: `3px solid ${priorityBorder[insight.priority]}` }}
        >
          <span className="flex-shrink-0">{insight.icon}</span>
          <span style={{ color: 'var(--text)' }}>{insight.text}</span>
        </div>
      ))}
    </div>
  );
}

function FeedbackTriageInsights({ items, category }: { items: FeedbackItem[]; category: string | null }) {
  const catStyle = category ? categoryStyles[category] : null;
  const insights: { icon: string; text: string; priority: 'high' | 'medium' | 'low' }[] = [];

  // Items in dev too long
  const staleInDev = items.filter((fb) => fb.status === 'in_dev' && daysOld(fb.createdAt) >= 2);
  for (const fb of staleInDev) {
    const days = daysOld(fb.createdAt);
    insights.push({
      icon: '\u{1F6A7}',
      text: fb.owner
        ? `"${fb.responses.primary.slice(0, 45)}${fb.responses.primary.length > 45 ? '...' : ''}" has been in dev for ${days}d \u2014 check in with ${fb.owner}`
        : `"${fb.responses.primary.slice(0, 45)}${fb.responses.primary.length > 45 ? '...' : ''}" has been in dev for ${days}d with no owner`,
      priority: days >= 5 ? 'high' : 'medium',
    });
  }

  // Items waiting too long
  const staleWaiting = items.filter((fb) => fb.status === 'waiting' && daysOld(fb.createdAt) >= 3);
  for (const fb of staleWaiting) {
    const days = daysOld(fb.createdAt);
    insights.push({
      icon: '\u{23F3}',
      text: fb.owner
        ? `Reach out to ${fb.owner} \u2014 "${fb.responses.primary.slice(0, 45)}${fb.responses.primary.length > 45 ? '...' : ''}" has been waiting ${days}d`
        : `"${fb.responses.primary.slice(0, 45)}${fb.responses.primary.length > 45 ? '...' : ''}" has been waiting ${days}d with no owner`,
      priority: days >= 7 ? 'high' : 'medium',
    });
  }

  // Untriaged items
  const untriaged = items.filter((fb) => !fb.status && daysOld(fb.createdAt) >= 1);
  if (untriaged.length > 0) {
    const oldest = Math.max(...untriaged.map((fb) => daysOld(fb.createdAt)));
    insights.push({
      icon: '\u{1F4CB}',
      text: `${untriaged.length} item${untriaged.length !== 1 ? 's have' : ' has'} no status \u2014 oldest is ${oldest}d old and needs triaging`,
      priority: untriaged.length > 3 || oldest >= 3 ? 'high' : 'medium',
    });
  }

  // Deletion reminder
  const deleteItems = items.filter((fb) => fb.status === 'delete');
  if (deleteItems.length > 0) {
    insights.push({
      icon: '\u{1F5D1}\u{FE0F}',
      text: `${deleteItems.length} item${deleteItems.length !== 1 ? 's' : ''} marked for deletion \u2014 will be permanently removed in 24h`,
      priority: 'low',
    });
  }

  // High-vote items not in dev
  const hotUnactioned = items.filter((fb) => fb.votes >= 3 && fb.status !== 'in_dev' && fb.status !== 'delete');
  if (hotUnactioned.length > 0) {
    const topVotes = Math.max(...hotUnactioned.map((fb) => fb.votes));
    insights.push({
      icon: '\u{1F525}',
      text: `${hotUnactioned.length} item${hotUnactioned.length !== 1 ? 's have' : ' has'} ${topVotes}+ votes but ${hotUnactioned.length !== 1 ? 'are' : 'is'} not in dev yet`,
      priority: 'high',
    });
  }

  // Unowned items
  const unowned = items.filter((fb) => !fb.owner && fb.status !== 'delete');
  if (unowned.length > 0) {
    insights.push({
      icon: '\u{1F464}',
      text: `${unowned.length} item${unowned.length !== 1 ? 's need' : ' needs'} an owner assigned`,
      priority: unowned.length > 2 ? 'high' : 'medium',
    });
  }

  // Duplicates
  const clustered = items.filter((fb) => fb.cluster && fb.cluster.count > 1);
  if (clustered.length > 0) {
    const totalDupes = clustered.reduce((sum, fb) => sum + (fb.cluster?.count || 0), 0);
    insights.push({
      icon: '\u{1F504}',
      text: `${totalDupes} duplicate reports across ${clustered.length} items \u2014 users are hitting the same issue`,
      priority: 'medium',
    });
  }

  if (insights.length === 0) {
    insights.push({
      icon: '\u2705',
      text: category
        ? `All ${items.length} ${catStyle?.label || category} items look good \u2014 no action needed right now`
        : `All ${items.length} items look good \u2014 no action needed right now`,
      priority: 'low',
    });
  }

  return (
    <InsightsPanel
      title="Triage Insights"
      badge={{
        label: category ? `${items.length} ${catStyle?.label || category}` : `${items.length} items`,
        bg: catStyle?.bg || 'var(--bg)',
        color: catStyle?.color || 'var(--text-muted)',
      }}
      insights={insights}
    />
  );
}

function SupportTriageInsights({ items }: { items: FeedbackItem[] }) {
  const insights: { icon: string; text: string; priority: 'high' | 'medium' | 'low' }[] = [];

  // Unreplied requests (open, no team reply)
  const unreplied = items.filter((fb) => {
    const teamReplied = fb.comments.some((c) => c.visibleToSubmitter && c.author !== fb.subscriptions[0]?.name);
    return !fb.status || fb.status === 'open' ? !teamReplied : false;
  });
  if (unreplied.length > 0) {
    const oldestHours = Math.max(...unreplied.map((fb) => hoursOld(fb.createdAt)));
    const timeStr = oldestHours >= 24 ? `${Math.floor(oldestHours / 24)}d` : `${oldestHours}h`;
    insights.push({
      icon: '\u{1F6A8}',
      text: `${unreplied.length} request${unreplied.length !== 1 ? 's' : ''} with no reply \u2014 oldest has been waiting ${timeStr}`,
      priority: oldestHours >= 24 ? 'high' : unreplied.length > 2 ? 'high' : 'medium',
    });
  }

  // User replied back (needs follow-up) — in_progress items where the last visible comment is from the user
  const needsFollowUp = items.filter((fb) => {
    if (fb.status !== 'in_progress') return false;
    const visible = fb.comments.filter((c) => c.visibleToSubmitter);
    if (visible.length === 0) return false;
    const last = visible[visible.length - 1];
    const subscriberName = fb.subscriptions[0]?.name || '';
    return last.author === subscriberName || last.author === fb.subscriptions[0]?.email;
  });
  if (needsFollowUp.length > 0) {
    insights.push({
      icon: '\u{1F4E9}',
      text: `${needsFollowUp.length} conversation${needsFollowUp.length !== 1 ? 's' : ''} where the user replied back \u2014 needs follow-up`,
      priority: 'high',
    });
  }

  // Long-open in-progress items (stale conversations)
  const staleInProgress = items.filter((fb) => fb.status === 'in_progress' && daysOld(fb.createdAt) >= 3);
  if (staleInProgress.length > 0) {
    const oldest = Math.max(...staleInProgress.map((fb) => daysOld(fb.createdAt)));
    insights.push({
      icon: '\u{23F3}',
      text: `${staleInProgress.length} conversation${staleInProgress.length !== 1 ? 's' : ''} open for ${oldest}+ days \u2014 consider resolving or following up`,
      priority: oldest >= 7 ? 'high' : 'medium',
    });
  }

  // Velocity — resolved count
  const resolvedRecently = items.filter((fb) => fb.status === 'resolved');
  const openCount = items.filter((fb) => !fb.status || fb.status === 'open').length;
  const inProgressCount = items.filter((fb) => fb.status === 'in_progress').length;

  if (resolvedRecently.length > 0 || openCount > 0 || inProgressCount > 0) {
    insights.push({
      icon: '\u{1F4CA}',
      text: `${openCount} open \u00B7 ${inProgressCount} in progress \u00B7 ${resolvedRecently.length} resolved`,
      priority: 'low',
    });
  }

  if (insights.length === 0) {
    insights.push({
      icon: '\u2705',
      text: 'All support requests are handled \u2014 inbox zero!',
      priority: 'low',
    });
  }

  return (
    <InsightsPanel
      title="Support Queue"
      badge={{ label: `${items.length} requests`, bg: '#E0E7FF', color: '#4338CA' }}
      insights={insights}
    />
  );
}

function StatusPill({
  id, status, onChange, options, colors,
}: {
  id: string;
  status: string | null;
  onChange: (id: string, status: string | null) => void;
  options: { value: string | null; label: string }[];
  colors: Record<string, { bg: string; color: string }>;
}) {
  const [open, setOpen] = useState(false);

  const current = options.find((o) => o.value === status) || options[0];
  const clr = status ? colors[status] : null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="text-xs font-medium px-2 py-0.5 rounded-full transition-colors"
        style={{
          background: clr?.bg || 'var(--bg)',
          color: clr?.color || 'var(--text-muted)',
          border: `1px solid ${clr?.color || 'var(--border)'}20`,
        }}
      >
        {current.label} <span style={{ fontSize: 9 }}>▾</span>
      </button>
      {open && (
        <div
          className="absolute top-full right-0 mt-1 py-1 rounded-lg z-50 min-w-[100px]"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          {options.map((opt) => (
            <button
              key={opt.value || 'none'}
              onClick={() => { onChange(id, opt.value); setOpen(false); }}
              className="w-full text-left px-3 py-1.5 text-xs transition-colors"
              style={{
                color: opt.value ? (colors[opt.value]?.color || 'var(--text)') : 'var(--text)',
                background: opt.value === status ? (opt.value ? colors[opt.value]?.bg || 'var(--bg)' : 'var(--bg)') : 'transparent',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = opt.value ? (colors[opt.value]?.bg || 'var(--bg)') : 'var(--bg)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = opt.value === status ? (opt.value ? colors[opt.value]?.bg || 'var(--bg)' : 'var(--bg)') : 'transparent')}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
