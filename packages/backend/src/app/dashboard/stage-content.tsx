'use client';

import { useState } from 'react';

interface StageItem {
  id: string;
  projectName: string;
  type: string;
  category: string | null;
  supportCategory: string | null;
  responses: { primary: string };
  votes: number;
  tags: string[];
  comments: { id: string; author: string; body: string; visibleToSubmitter?: boolean; createdAt: string }[];
  subscriptions: { email: string; name: string }[];
  replyToken: string | null;
  completedStageAt: string | null;
  createdAt: string;
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return `${Math.floor(days / 30)}mo`;
}

export function StageContent({
  items: initialItems,
  stage,
  label,
  description,
}: {
  items: StageItem[];
  stage: string;
  label: string;
  description: string;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [localComments, setLocalComments] = useState<Record<string, StageItem['comments']>>({});
  const [movedIds, setMovedIds] = useState<Set<string>>(new Set());
  const [movingId, setMovingId] = useState<string | null>(null);

  const items = initialItems.filter((item) => !movedIds.has(item.id));

  async function sendReply(item: StageItem) {
    if (!commentText.trim() || sendingComment) return;
    setSendingComment(true);
    try {
      const payload = item.type === 'support'
        ? { reply: { author: 'You', body: commentText.trim() } }
        : { comment: commentText.trim() };

      const res = await fetch(`/api/v1/feedback/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const newComment = {
          id: Date.now().toString(),
          author: 'You',
          body: commentText.trim(),
          visibleToSubmitter: item.type === 'support',
          createdAt: new Date().toISOString(),
        };
        setLocalComments((prev) => ({
          ...prev,
          [item.id]: [...(prev[item.id] || item.comments), newComment],
        }));
        setCommentText('');
        if (item.type === 'support') {
          setEmailSent(true);
          setTimeout(() => setEmailSent(false), 3000);
        }
      }
    } finally {
      setSendingComment(false);
    }
  }

  async function moveStage(itemId: string, newStage: string) {
    setMovingId(itemId);
    try {
      const res = await fetch('/api/v1/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId: itemId, stage: newStage }),
      });
      if (res.ok) {
        setMovedIds((prev) => new Set([...prev, itemId]));
        if (expandedId === itemId) setExpandedId(null);
      }
    } finally {
      setMovingId(null);
    }
  }

  const stageOptions = [
    { key: 'pondering', label: 'Pondering' },
    { key: 'asking', label: 'Asking' },
    { key: 'working', label: 'Working' },
    { key: 'completed', label: 'Completed' },
  ].filter((s) => s.key !== stage);

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          {label}
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{description}</p>
      </div>

      {items.length === 0 ? (
        <div className="card p-12 text-center">
          <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            No {label.toLowerCase()} items
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            Move items here from your inbox by clicking Claim.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => {
            const isExpanded = expandedId === item.id;
            const comments = localComments[item.id] || item.comments;
            const typeColor = item.type === 'support' ? '#D97706' : item.type === 'alert' ? '#DC2626' : 'var(--accent)';

            return (
              <div
                key={item.id}
                className="card overflow-hidden"
                style={{ borderLeft: `3px solid ${typeColor}` }}
              >
                {/* Card header */}
                <button
                  onClick={() => {
                    setExpandedId(isExpanded ? null : item.id);
                    setCommentText('');
                    setEmailSent(false);
                  }}
                  className="w-full text-left p-5"
                  style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                      {item.projectName}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: item.type === 'alert' ? '#FEE2E2' : item.type === 'support' ? '#FEF3C7' : '#F3F4F6', color: item.type === 'alert' ? '#DC2626' : item.type === 'support' ? '#D97706' : '#6B7280' }}>
                      {item.type === 'alert' ? 'Cost Alert' : item.type === 'support' ? 'Support' : 'Feedback'}
                    </span>
                    {item.category && item.type === 'feedback' && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                        {item.category}
                      </span>
                    )}
                    {item.supportCategory && item.type === 'support' && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#FEF3C7', color: '#D97706' }}>
                        {item.supportCategory}
                      </span>
                    )}
                    {stage === 'completed' && item.completedStageAt && (
                      <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        Removes {new Date(new Date(item.completedStageAt).getTime() + 72 * 60 * 60 * 1000).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                      </span>
                    )}
                    <span className="text-[11px] ml-auto" style={{ color: 'var(--text-muted)' }}>
                      {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                    <svg
                      width="12" height="12" viewBox="0 0 12 12" fill="none"
                      style={{ transform: isExpanded ? 'rotate(180deg)' : '', transition: 'transform 0.15s', flexShrink: 0 }}
                    >
                      <path d="M3 4.5L6 7.5L9 4.5" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <p className="text-sm mb-1">{item.responses.primary}</p>
                  {item.subscriptions[0]?.email && (
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      From: {item.subscriptions[0].name || item.subscriptions[0].email}
                    </span>
                  )}
                  {item.tags.length > 0 && (
                    <div className="flex gap-1 mt-2">
                      {item.tags.map((tag) => (
                        <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: 'var(--border)', color: 'var(--text-muted)' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </button>

                {/* Expanded section */}
                {isExpanded && (
                  <div style={{ borderTop: '1px solid var(--border)' }}>
                    {/* Comments thread */}
                    {comments.length > 0 && (
                      <div className="px-5 pt-4 flex flex-col gap-3">
                        {comments.map((c) => {
                          const isTeam = c.author !== 'anonymous' && c.author !== 'user';
                          return (
                            <div key={c.id} className="flex gap-2">
                              <div
                                className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0"
                                style={{
                                  background: isTeam ? 'var(--accent)' : 'var(--border)',
                                  color: isTeam ? '#fff' : 'var(--text-muted)',
                                }}
                              >
                                {c.author?.[0]?.toUpperCase() || '?'}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="text-[11px] font-medium">{c.author}</span>
                                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{timeAgo(c.createdAt)}</span>
                                  {c.visibleToSubmitter && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded" style={{ background: '#FEF3C7', color: '#B45309' }}>emailed</span>
                                  )}
                                </div>
                                <p className="text-[12px] leading-relaxed">{c.body}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Reply box */}
                    <div className="px-5 py-4">
                      {item.subscriptions[0]?.email && item.type === 'support' && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <rect x="1" y="2.5" width="10" height="7" rx="1.5" stroke="var(--text-muted)" strokeWidth="1" />
                            <path d="M1 4l5 3 5-3" stroke="var(--text-muted)" strokeWidth="1" />
                          </svg>
                          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            Reply will be emailed to <strong style={{ color: 'var(--text)' }}>{item.subscriptions[0].email}</strong>
                          </span>
                        </div>
                      )}
                      {emailSent && expandedId === item.id && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <circle cx="6" cy="6" r="5" stroke="var(--accent)" strokeWidth="1.2" />
                            <path d="M3.5 6.5L5 8L8.5 4" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          <span className="text-[11px] font-medium" style={{ color: 'var(--accent)' }}>
                            {item.type === 'support' ? 'Email sent' : 'Comment added'}
                          </span>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <textarea
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                              e.preventDefault();
                              sendReply(item);
                            }
                          }}
                          placeholder={item.type === 'support' ? 'Write a reply... (Cmd+Enter to send)' : 'Add a comment... (Cmd+Enter)'}
                          rows={2}
                          className="flex-1 text-sm rounded-lg resize-none"
                          style={{
                            padding: '10px 12px',
                            border: '1px solid var(--border)',
                            background: 'var(--card-bg, #fff)',
                            outline: 'none',
                            fontFamily: 'inherit',
                          }}
                        />
                        <button
                          onClick={() => sendReply(item)}
                          disabled={sendingComment || !commentText.trim()}
                          className="self-end px-4 py-2 rounded-lg text-sm font-medium text-white flex items-center gap-1.5"
                          style={{
                            background: commentText.trim() ? 'var(--accent)' : '#ccc',
                            border: 'none',
                            cursor: commentText.trim() ? 'pointer' : 'default',
                            opacity: sendingComment ? 0.5 : 1,
                          }}
                        >
                          {sendingComment ? 'Sending...' : (
                            <>
                              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                <path d="M1 1l10 5-10 5V7l6-1-6-1V1z" fill="currentColor" />
                              </svg>
                              {item.type === 'support' ? 'Send' : 'Comment'}
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Move to another stage */}
                    <div className="px-5 py-3 flex items-center gap-2" style={{ borderTop: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
                      <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Move to:</span>
                      {stageOptions.map((s) => (
                        <button
                          key={s.key}
                          onClick={() => moveStage(item.id, s.key)}
                          disabled={movingId === item.id}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all"
                          style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)', opacity: movingId === item.id ? 0.5 : 1 }}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
