'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface Project {
  id: string;
  name: string;
}

interface InboxItem {
  id: string;
  projectId: string;
  projectName: string;
  sentiment: number;
  category: string | null;
  responses: { primary: string };
  votes: number;
  status: string | null;
  owner: string | null;
  type: string;
  supportCategory?: string | null;
  replyToken?: string | null;
  cluster: { count: number } | null;
  comments: { id: string; author: string; body: string; visibleToSubmitter?: boolean; createdAt: string }[];
  tags: string[];
  subscriptions: { email: string; name: string }[];
  readAt: string | null;
  createdAt: string;
}

interface MyItem {
  id: string;
  projectId: string;
  projectName: string;
  sentiment: number;
  category: string | null;
  responses: { primary: string };
  votes: number;
  status: string | null;
  owner: string | null;
  type: string;
  stage: string | null;
  supportCategory: string | null;
  replyToken: string | null;
  comments: { id: string; author: string; body: string; visibleToSubmitter?: boolean; createdAt: string }[];
  tags: string[];
  subscriptions: { email: string; name: string }[];
  createdAt: string;
}

interface MemberOption {
  id: string;
  email: string;
  name: string | null;
  projectId?: string;
}

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];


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



export function InboxContent({
  projects,
  items,
  members,
  myItems = [],
  userId,
}: {
  projects: Project[];
  items: InboxItem[];
  members: MemberOption[];
  myItems?: MyItem[];
  userId?: string;
}) {
  const [viewMode, setViewMode] = useState<'all' | 'mine'>('all');
  const [selectedProjectIds, setSelectedProjectIds] = useState<Set<string>>(
    new Set(projects.map((p) => p.id))
  );
  const [filterType, setFilterType] = useState<'all' | 'feedback' | 'support' | 'fanmail' | 'alert'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'most_voted' | 'least_voted'>('newest');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(
    () => new Set(items.filter((i) => i.readAt !== null).map((i) => i.id))
  );

  // Comment/reply state
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [localComments, setLocalComments] = useState<Record<string, InboxItem['comments']>>({});


  // Email sent confirmation
  const [emailSent, setEmailSent] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  // Stage actions
  const [stageMenuId, setStageMenuId] = useState<string | null>(null);
  const [stagingId, setStagingId] = useState<string | null>(null);
  const [stagedIds, setStagedIds] = useState<Set<string>>(new Set());

  // Listen for project filter changes from sidebar
  useEffect(() => {
    function handleFilter(e: Event) {
      const ids = (e as CustomEvent).detail as string[];
      setSelectedProjectIds(new Set(ids));
    }
    window.addEventListener('tc-project-filter', handleFilter);
    return () => window.removeEventListener('tc-project-filter', handleFilter);
  }, []);

  // Poll for new items every 5 seconds via server component refresh
  const router = useRouter();
  const prevCountRef = useRef(items.length);
  useEffect(() => {
    const interval = setInterval(() => {
      router.refresh();
    }, 5000);
    return () => clearInterval(interval);
  }, [router]);

  // When items prop changes from server refresh, update dismissed/staged sets
  useEffect(() => {
    const currentIds = new Set(items.map((i) => i.id));
    setDismissedIds((prev) => {
      const next = new Set<string>();
      prev.forEach((id) => { if (currentIds.has(id)) next.add(id); });
      return next;
    });
    setStagedIds((prev) => {
      const next = new Set<string>();
      prev.forEach((id) => { if (currentIds.has(id)) next.add(id); });
      return next;
    });
    prevCountRef.current = items.length;
  }, [items]);

  const allItems = items;

  const filtered = allItems.filter((item) => {
    if (!selectedProjectIds.has(item.projectId)) return false;
    if (filterType !== 'all' && item.type !== filterType) return false;
    return true;
  });

  const notStaged = filtered.filter((item) => !stagedIds.has(item.id) && !dismissedIds.has(item.id));

  const sorted = [...notStaged].sort((a, b) => {
    if (sortBy === 'most_voted') return b.votes - a.votes;
    if (sortBy === 'least_voted') return a.votes - b.votes;
    if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const selected = sorted.find((i) => i.id === selectedId) || null;

  function selectItem(item: InboxItem) {
    setSelectedId(item.id);
    setCommentText('');
    if (!readIds.has(item.id)) {
      const next = new Set(readIds);
      next.add(item.id);
      setReadIds(next);
      // Persist read state to server (fire and forget)
      if (!item.id.startsWith('alert-')) {
        fetch('/api/v1/feedback/read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id }),
        }).catch(() => {});
      }
    }
  }

  async function sendComment() {
    if (!selected || !commentText.trim() || sendingComment) return;
    setSendingComment(true);
    try {
      // For support items, use the reply path which emails the user
      const payload = selected.type === 'support'
        ? { reply: { author: 'You', body: commentText.trim() } }
        : { comment: commentText.trim() };

      const res = await fetch(`/api/v1/feedback/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const newComment = {
          id: Date.now().toString(),
          author: 'You',
          body: commentText.trim(),
          visibleToSubmitter: selected.type === 'support',
          createdAt: new Date().toISOString(),
        };
        setLocalComments((prev) => ({
          ...prev,
          [selected.id]: [...(prev[selected.id] || selected.comments), newComment],
        }));
        setCommentText('');
        if (selected.type === 'support') {
          setEmailSent(true);
          setTimeout(() => setEmailSent(false), 3000);
        }
      }
    } finally {
      setSendingComment(false);
    }
  }


  async function dismissAlert(alertItemId: string) {
    const eventId = alertItemId.replace('alert-', '');
    const res = await fetch('/api/v1/alerts/dismiss', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId }),
    });
    if (res.ok) {
      setDismissedIds((prev) => new Set([...prev, alertItemId]));
      if (selectedId === alertItemId) setSelectedId(null);
    }
  }

  async function dismissItem(itemId: string) {
    const res = await fetch(`/api/v1/feedback/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'delete' }),
    });
    if (res.ok) {
      setDismissedIds((prev) => new Set([...prev, itemId]));
      if (selectedId === itemId) setSelectedId(null);
    }
  }

  async function setStage(itemId: string, stage: 'pondering' | 'asking' | 'working' | 'completed') {
    setStagingId(itemId);
    try {
      const res = await fetch('/api/v1/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId: itemId, stage }),
      });
      if (res.ok) {
        setStagedIds((prev) => new Set([...prev, itemId]));
        setStageMenuId(null);
        if (selectedId === itemId) setSelectedId(null);
      }
    } finally {
      setStagingId(null);
    }
  }

  const allComments = selected
    ? localComments[selected.id] || selected.comments
    : [];

  const STAGES = [
    { key: 'pondering' as const, label: 'Pondering', color: '#D4956B', bg: '#FDF6F0' },
    { key: 'asking' as const, label: 'Asking', color: '#6B8FBF', bg: '#F0F4F9' },
    { key: 'working' as const, label: 'Working', color: '#9B7ED8', bg: '#F3F0FA' },
    { key: 'completed' as const, label: 'Completed', color: '#6B9E7D', bg: '#F0F5F2' },
  ] as const;

  // Track local stage changes for mine items
  const [myLocalStages, setMyLocalStages] = useState<Record<string, string>>({});
  const [myStageMenuId, setMyStageMenuId] = useState<string | null>(null);
  const [myChangingStage, setMyChangingStage] = useState<string | null>(null);
  const [mySelectedId, setMySelectedId] = useState<string | null>(null);
  const [myCommentText, setMyCommentText] = useState('');
  const [mySendingComment, setMySendingComment] = useState(false);
  const [myLocalComments, setMyLocalComments] = useState<Record<string, MyItem['comments']>>({});
  const [myEmailSent, setMyEmailSent] = useState(false);

  // Convert myItems to InboxItem-compatible with effective stage
  const myItemsWithStage = myItems.map((item) => ({
    ...item,
    stage: myLocalStages[item.id] || item.stage || 'pondering',
    cluster: null as { count: number } | null,
  }));

  const mySelected = myItemsWithStage.find((i) => i.id === mySelectedId) || null;
  const myAllComments = mySelected
    ? myLocalComments[mySelected.id] || mySelected.comments
    : [];

  async function changeMyStage(itemId: string, newStage: 'pondering' | 'asking' | 'working' | 'completed') {
    setMyChangingStage(itemId);
    try {
      const res = await fetch('/api/v1/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId: itemId, stage: newStage }),
      });
      if (res.ok) {
        setMyLocalStages((prev) => ({ ...prev, [itemId]: newStage }));
        setMyStageMenuId(null);
      }
    } finally {
      setMyChangingStage(null);
    }
  }

  async function sendMyComment() {
    if (!mySelected || !myCommentText.trim() || mySendingComment) return;
    setMySendingComment(true);
    try {
      const payload = mySelected.type === 'support'
        ? { reply: { author: 'You', body: myCommentText.trim() } }
        : { comment: myCommentText.trim() };
      const res = await fetch(`/api/v1/feedback/${mySelected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const newComment = {
          id: Date.now().toString(),
          author: 'You',
          body: myCommentText.trim(),
          visibleToSubmitter: mySelected.type === 'support',
          createdAt: new Date().toISOString(),
        };
        setMyLocalComments((prev) => ({
          ...prev,
          [mySelected.id]: [...(prev[mySelected.id] || mySelected.comments), newComment],
        }));
        setMyCommentText('');
        if (mySelected.type === 'support') {
          setMyEmailSent(true);
          setTimeout(() => setMyEmailSent(false), 3000);
        }
      }
    } finally {
      setMySendingComment(false);
    }
  }

  function getStageInfo(stageKey: string) {
    return STAGES.find((s) => s.key === stageKey) || STAGES[0];
  }

  return (
    <div>
      {viewMode === 'mine' ? (
    <div style={{ display: 'flex', height: 'calc(100vh - 120px)', margin: '-24px', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}>
      {/* Left: message list */}
      <div style={{ width: 380, flexShrink: 0, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
        {/* Filters bar */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Mine
            </span>
            <div className="flex items-center gap-0.5 ml-auto">
              {(['all', 'mine'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className="text-[11px] font-medium px-2.5 py-1 rounded transition-all"
                  style={{
                    border: 'none',
                    background: viewMode === mode ? '#7C3AED' : 'transparent',
                    color: viewMode === mode ? '#fff' : 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {mode === 'all' ? 'All' : `Mine${myItems.length > 0 ? ` (${myItems.length})` : ''}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* My items list */}
        <div className="flex-1 overflow-y-auto">
          {myItemsWithStage.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-3xl mb-2">{'\u{1F4CB}'}</div>
              <p className="text-sm font-medium mb-1">Nothing claimed yet</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Claim items from the inbox to work on them here.
              </p>
            </div>
          ) : (
            myItemsWithStage.map((item) => {
              const isSelected = mySelectedId === item.id;
              const preview = item.responses.primary.slice(0, 80) + (item.responses.primary.length > 80 ? '...' : '');
              const typeColor = item.type === 'support' ? '#6B8FBF' : item.type === 'fanmail' ? '#B07BAC' : 'var(--accent)';
              const stageInfo = getStageInfo(item.stage!);

              return (
                <button
                  key={item.id}
                  onClick={() => { setMySelectedId(item.id); setMyCommentText(''); }}
                  className="w-full text-left transition-all"
                  style={{
                    padding: '12px 16px',
                    background: isSelected ? 'var(--accent-light)' : 'transparent',
                    cursor: 'pointer',
                    border: 'none',
                    borderBlockEnd: '1px solid var(--border)',
                    borderLeft: `3px solid ${typeColor}`,
                    display: 'block',
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-medium flex-1 truncate" style={{ color: 'var(--text-muted)' }}>
                      {item.projectName}
                    </span>
                    {/* Stage pill — clickable to change */}
                    <div style={{ position: 'relative' }}>
                      <button
                        onClick={(e) => { e.stopPropagation(); setMyStageMenuId(myStageMenuId === item.id ? null : item.id); }}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full transition-all"
                        style={{
                          background: stageInfo.bg,
                          color: stageInfo.color,
                          border: `1px solid ${stageInfo.color}30`,
                          cursor: 'pointer',
                        }}
                      >
                        {stageInfo.label}
                      </button>
                      {myStageMenuId === item.id && (
                        <div
                          className="flex flex-col gap-0.5 p-1.5 rounded-lg shadow-lg"
                          style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)', position: 'absolute', right: 0, top: '100%', marginTop: 4, zIndex: 50, minWidth: 110 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {STAGES.map((s) => (
                            <button
                              key={s.key}
                              onClick={(e) => { e.stopPropagation(); changeMyStage(item.id, s.key); }}
                              disabled={myChangingStage === item.id}
                              className="flex items-center gap-2 px-2 py-1 rounded text-[11px] font-medium text-left w-full"
                              style={{
                                background: item.stage === s.key ? s.bg : 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: s.color,
                                opacity: myChangingStage === item.id ? 0.5 : 1,
                              }}
                            >
                              <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                              {s.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)', opacity: 0.7, flexShrink: 0 }}>
                      {timeAgo(item.createdAt)}
                    </span>
                  </div>
                  <div className="pl-0">
                    <p className="text-[13px] leading-snug mb-0.5 truncate" style={{ color: 'var(--text)' }}>
                      {preview}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {item.type === 'fanmail' ? 'Fan Mail' : item.type === 'support' ? 'Support' : 'Feedback'}
                      </span>
                      {item.comments.length > 0 && (
                        <span className="text-[11px] flex items-center gap-0.5" style={{ color: 'var(--text-muted)' }}>
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path d="M1 2h8v5H4L1 9V2z" stroke="currentColor" strokeWidth="1" />
                          </svg>
                          {item.comments.length}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* List footer */}
        <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {myItemsWithStage.length} claimed {myItemsWithStage.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      {/* Right: detail panel */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ background: 'var(--bg)' }}>
        {!mySelected ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-4xl mb-3" style={{ opacity: 0.3 }}>
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <rect x="4" y="10" width="40" height="28" rx="4" stroke="var(--text-muted)" strokeWidth="2" />
                  <path d="M4 18L24 30L44 18" stroke="var(--text-muted)" strokeWidth="2" />
                </svg>
              </div>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Select an item to view details
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Detail header */}
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                  {mySelected.projectName}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {mySelected.type === 'fanmail' ? 'Fan Mail' : mySelected.type === 'support' ? 'Support request' : 'Feedback'} &middot; {new Date(mySelected.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
                <div className="flex-1" />
                {/* Stage selector in detail */}
                <div className="flex items-center gap-1">
                  {STAGES.map((s) => {
                    const effectiveStage = myLocalStages[mySelected.id] || mySelected.stage || 'pondering';
                    const isActive = effectiveStage === s.key;
                    return (
                      <button
                        key={s.key}
                        onClick={() => changeMyStage(mySelected.id, s.key)}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full transition-all"
                        style={{
                          background: isActive ? s.bg : 'transparent',
                          color: isActive ? s.color : 'var(--text-muted)',
                          border: isActive ? `1px solid ${s.color}40` : '1px solid transparent',
                          cursor: 'pointer',
                          opacity: myChangingStage === mySelected.id ? 0.5 : 1,
                        }}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Detail body */}
            <div className="flex-1 overflow-y-auto" style={{ padding: '24px' }}>
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                  >
                    {mySelected.subscriptions[0]?.name?.[0]?.toUpperCase() || (mySelected.type === 'support' ? 'S' : 'F')}
                  </div>
                  <div>
                    <span className="text-sm font-medium">
                      {mySelected.subscriptions[0]?.name || (mySelected.type === 'support' ? 'Support request' : 'Anonymous feedback')}
                    </span>
                    {mySelected.subscriptions[0]?.email && (
                      <span className="text-[11px] ml-2" style={{ color: 'var(--text-muted)' }}>
                        {mySelected.subscriptions[0].email}
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className="text-sm leading-relaxed rounded-xl px-4 py-3"
                  style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)', whiteSpace: 'pre-wrap' }}
                >
                  {mySelected.responses.primary}
                </div>
              </div>

              {/* Comments thread */}
              {myAllComments.length > 0 && (
                <div className="flex flex-col gap-3">
                  {myAllComments.map((c) => {
                    const isTeam = c.author !== 'anonymous' && c.author !== 'user';
                    return (
                      <div key={c.id} className="flex gap-2" style={{ paddingLeft: isTeam ? 0 : 16 }}>
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                          style={{
                            background: isTeam ? 'var(--accent)' : 'var(--border)',
                            color: isTeam ? '#fff' : 'var(--text-muted)',
                          }}
                        >
                          {c.author?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-xs font-medium">{c.author}</span>
                            <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{timeAgo(c.createdAt)}</span>
                            {c.visibleToSubmitter && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#F0F4F9', color: '#6B8FBF' }}>
                                visible to user
                              </span>
                            )}
                          </div>
                          <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{c.body}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Comment input */}
            <div style={{ borderTop: '1px solid var(--border)', padding: '12px 24px', background: 'rgba(250, 248, 245, 0.5)' }}>
              {myEmailSent && (
                <div className="text-[11px] font-medium mb-2 px-2 py-1 rounded" style={{ background: '#F0F5F2', color: '#6B9E7D' }}>
                  Reply sent to user via email
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={myCommentText}
                  onChange={(e) => setMyCommentText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMyComment(); } }}
                  placeholder={mySelected.type === 'support' ? 'Reply to user (sent via email)...' : 'Add a comment...'}
                  className="flex-1 text-sm px-3 py-2 rounded-lg"
                  style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
                />
                <button
                  onClick={sendMyComment}
                  disabled={mySendingComment || !myCommentText.trim()}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-white"
                  style={{
                    background: 'var(--accent)',
                    border: 'none',
                    cursor: 'pointer',
                    opacity: mySendingComment || !myCommentText.trim() ? 0.5 : 1,
                  }}
                >
                  {mySendingComment ? '...' : 'Send'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
      ) : (
    <div style={{ display: 'flex', height: 'calc(100vh - 120px)', margin: '-24px', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}>
      {/* Left: message list */}
      <div style={{ width: 380, flexShrink: 0, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
        {/* Filters bar */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Inbox
            </span>
            <div className="flex items-center gap-0.5 ml-auto">
              {(['all', 'mine'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className="text-[11px] font-medium px-2.5 py-1 rounded transition-all"
                  style={{
                    border: 'none',
                    background: viewMode === mode ? '#7C3AED' : 'transparent',
                    color: viewMode === mode ? '#fff' : 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {mode === 'all' ? 'All' : `Mine${myItems.length > 0 ? ` (${myItems.length})` : ''}`}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-1 mb-2">
            {([['all', 'All'], ['feedback', 'Feedback'], ['support', 'Support'], ['fanmail', 'Fan Mail'], ['alert', 'Alerts']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilterType(key)}
                className="text-[11px] font-medium px-2 py-1 rounded transition-all"
                style={{
                  border: 'none',
                  background: filterType === key ? 'var(--accent-light)' : 'transparent',
                  color: filterType === key ? 'var(--accent)' : 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {/* Sort */}
          {(filterType === 'feedback' || filterType === 'support' || filterType === 'fanmail') && (
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Sort:</span>
              {([['newest', 'Newest'], ['oldest', 'Oldest'], ...(filterType === 'feedback' ? [['most_voted', 'Most voted'], ['least_voted', 'Least voted']] : [])] as [string, string][]).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setSortBy(key as typeof sortBy)}
                  className="text-[11px] font-medium px-2 py-0.5 rounded transition-all"
                  style={{
                    border: 'none',
                    background: sortBy === key ? 'var(--accent-light)' : 'transparent',
                    color: sortBy === key ? 'var(--accent)' : 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Message list */}
        <div className="flex-1 overflow-y-auto">
          {sorted.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-3xl mb-2">{'\u{2728}'}</div>
              <p className="text-sm font-medium mb-1">All clear</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Nothing matches your filters.
              </p>
            </div>
          ) : (
            sorted.map((item) => {
              const isRead = readIds.has(item.id);
              const isSelected = selectedId === item.id;
              const preview = item.responses.primary.slice(0, 80) + (item.responses.primary.length > 80 ? '...' : '');

              const typeColor = item.type === 'support' ? '#6B8FBF' : item.type === 'alert' ? '#C07A6E' : item.type === 'fanmail' ? '#B07BAC' : 'var(--accent)';

              return (
                <button
                  key={item.id}
                  onClick={() => selectItem(item)}
                  className="w-full text-left transition-all"
                  style={{
                    padding: '12px 16px',
                    background: isSelected ? 'var(--accent-light)' : 'transparent',
                    cursor: 'pointer',
                    border: 'none',
                    borderBlockEnd: '1px solid var(--border)',
                    borderLeft: `3px solid ${typeColor}`,
                    display: 'block',
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {/* Unread dot */}
                    <span
                      className="flex-shrink-0 rounded-full"
                      style={{
                        width: 7,
                        height: 7,
                        background: !isRead ? 'var(--accent)' : 'transparent',
                      }}
                    />
                    <span
                      className="text-[11px] font-medium flex-1 truncate"
                      style={{
                        color: 'var(--text-muted)',
                        fontWeight: !isRead ? 600 : 400,
                      }}
                    >
                      {item.projectName}
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)', opacity: 0.7, flexShrink: 0 }}>
                      {timeAgo(item.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 pl-[15px]">
                    <div className="flex-1 min-w-0">
                      {/* Category pill for feedback */}
                      {item.type === 'feedback' && item.category && (
                        <span
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full inline-block mb-1"
                          style={{ background: '#F0EBFF', color: '#7C3AED' }}
                        >
                          {item.category}
                        </span>
                      )}
                      {item.type === 'support' && item.supportCategory && (
                        <span
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full inline-block mb-1"
                          style={{ background: '#F0F4F9', color: '#6B8FBF' }}
                        >
                          {item.supportCategory}
                        </span>
                      )}
                      {item.type === 'alert' && item.category && (
                        <span
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full inline-block mb-1"
                          style={{ background: '#FAEDEB', color: '#C07A6E' }}
                        >
                          {item.category}
                        </span>
                      )}
                      <p
                        className="text-[13px] leading-snug mb-0.5 truncate"
                        style={{
                          color: 'var(--text)',
                          fontWeight: !isRead ? 600 : 400,
                        }}
                      >
                        {preview}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {item.type === 'alert' ? 'Cost Alert' : item.type === 'fanmail' ? 'Fan Mail' : item.type === 'support' ? 'Support' : 'Feedback'}
                        </span>
                        {item.comments.length > 0 && (
                          <span className="text-[11px] flex items-center gap-0.5" style={{ color: 'var(--text-muted)' }}>
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                              <path d="M1 2h8v5H4L1 9V2z" stroke="currentColor" strokeWidth="1" />
                            </svg>
                            {item.comments.length}
                          </span>
                        )}
                        {item.votes > 0 && (
                          <span className="text-[11px] flex items-center gap-0.5" style={{ color: 'var(--text-muted)' }}>
                            {'\u25B2'} {item.votes}
                          </span>
                        )}
                      </div>
                    </div>
                    {/* Stage action buttons */}
                    <div className="flex items-center gap-0.5 flex-shrink-0 ml-1" style={{ position: 'relative' }}>
                      {stageMenuId === item.id ? (
                        <div
                          className="flex flex-col gap-1 p-2 rounded-lg shadow-lg"
                          style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)', position: 'absolute', right: 0, top: -4, zIndex: 50, minWidth: 130 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {([
                            { key: 'pondering' as const, label: 'Pondering', color: 'var(--text)' },
                            { key: 'asking' as const, label: 'Asking', color: 'var(--text)' },
                            { key: 'working' as const, label: 'Working', color: 'var(--text)' },
                            { key: 'completed' as const, label: 'Completed', color: 'var(--accent)' },
                          ]).map((s) => (
                            <button
                              key={s.key}
                              onClick={(e) => { e.stopPropagation(); setStage(item.id, s.key); }}
                              disabled={stagingId === item.id}
                              className="flex items-center gap-2 px-2 py-1.5 rounded text-[11px] font-medium text-left w-full hover:bg-gray-50"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: s.color }}
                            >
                              {s.label}
                            </button>
                          ))}
                          <button
                            onClick={(e) => { e.stopPropagation(); setStageMenuId(null); }}
                            className="text-[10px] text-center mt-0.5"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => { e.stopPropagation(); setStageMenuId(item.id); }}
                          className="p-1 rounded transition-all"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', opacity: 0.5 }}
                          title="Move to stage"
                        >
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <circle cx="3" cy="7" r="1" fill="currentColor" />
                            <circle cx="7" cy="7" r="1" fill="currentColor" />
                            <circle cx="11" cy="7" r="1" fill="currentColor" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* List footer */}
        <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {sorted.length} {sorted.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      {/* Right: detail panel */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ background: 'var(--bg)' }}>
        {!selected ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-4xl mb-3" style={{ opacity: 0.3 }}>
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <rect x="4" y="10" width="40" height="28" rx="4" stroke="var(--text-muted)" strokeWidth="2" />
                  <path d="M4 18L24 30L44 18" stroke="var(--text-muted)" strokeWidth="2" />
                </svg>
              </div>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Select an item to view details
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Detail header */}
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                  {selected.projectName}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {selected.type === 'alert' ? 'Cost Alert' : selected.type === 'fanmail' ? 'Fan Mail' : selected.type === 'support' ? 'Support request' : 'Feedback'} &middot; {new Date(selected.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
                {selected.sentiment > 0 && (
                  <span className="text-sm">{sentimentEmojis[selected.sentiment]}</span>
                )}
                <div className="flex-1" />
                {selected.votes > 0 && (
                  <span className="text-xs font-medium flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                    {'\u25B2'} {selected.votes} {selected.votes === 1 ? 'vote' : 'votes'}
                  </span>
                )}
              </div>
              {/* Category tag — for feedback */}
              {selected.type === 'feedback' && selected.category && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: '#F3F4F6', color: '#6B7280' }}>
                    {selected.category}
                  </span>
                </div>
              )}
            </div>

            {/* Detail body — scrollable */}
            <div className="flex-1 overflow-y-auto" style={{ padding: '24px' }}>
              {/* Original message / task detail */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                  >
                    {selected.subscriptions[0]?.name?.[0]?.toUpperCase() || (selected.type === 'support' ? 'S' : 'F')}
                  </div>
                  <div>
                    <span className="text-sm font-medium">
                      {selected.subscriptions[0]?.name || (selected.type === 'support' ? 'Support request' : 'Anonymous feedback')}
                    </span>
                    {selected.subscriptions[0]?.email && (
                      <span className="text-[11px] ml-2" style={{ color: 'var(--text-muted)' }}>
                        {selected.subscriptions[0].email}
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className="text-sm leading-relaxed rounded-xl px-4 py-3"
                  style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)', whiteSpace: 'pre-wrap' }}
                >
                  {selected.responses.primary}
                </div>
              </div>

              {/* Thread / comments */}
              {allComments.length > 0 && (
                <div className="flex flex-col gap-3">
                  {allComments.map((c) => {
                    const isTeam = c.author !== 'anonymous' && c.author !== 'user';
                    return (
                      <div key={c.id} className="flex gap-2" style={{ paddingLeft: isTeam ? 0 : 16 }}>
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                          style={{
                            background: isTeam ? 'var(--accent)' : 'var(--border)',
                            color: isTeam ? '#fff' : 'var(--text-muted)',
                          }}
                        >
                          {c.author?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-xs font-medium">{c.author}</span>
                            <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              {timeAgo(c.createdAt)}
                            </span>
                            {c.visibleToSubmitter && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#F0F4F9', color: '#6B8FBF' }}>
                                visible to user
                              </span>
                            )}
                          </div>
                          <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>
                            {c.body}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom action area */}
            <div style={{ borderTop: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
              {selected.type === 'alert' ? (
                <div style={{ padding: '12px 24px' }} className="flex items-center gap-3">
                  <button
                    onClick={() => dismissAlert(selected.id)}
                    className="px-5 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2"
                    style={{
                      background: '#FAEDEB',
                      color: '#C07A6E',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3" />
                      <path d="M4.5 7.5L6 9L9.5 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Dismiss
                  </button>
                  <button
                    onClick={() => setStage(selected.id, 'pondering')}
                    disabled={stagingId === selected.id}
                    className="px-5 py-2.5 rounded-lg text-sm font-medium text-white flex items-center gap-2"
                    style={{
                      background: 'var(--accent)',
                      border: 'none',
                      cursor: 'pointer',
                      opacity: stagingId === selected.id ? 0.5 : 1,
                    }}
                  >
                    {stagingId === selected.id ? 'Claiming...' : 'Claim'}
                  </button>
                  <a
                    href="/dashboard?tab=costs"
                    className="text-[12px] font-medium no-underline ml-auto"
                    style={{ color: 'var(--accent)' }}
                  >
                    View Costs Dashboard &rarr;
                  </a>
                </div>
              ) : (
                <div style={{ padding: '12px 24px' }} className="flex items-center gap-3">
                  <button
                    onClick={() => dismissItem(selected.id)}
                    className="px-5 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2"
                    style={{
                      background: '#FAEDEB',
                      color: '#C07A6E',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3" />
                      <path d="M4.5 7.5L6 9L9.5 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Dismiss
                  </button>
                  <button
                    onClick={() => setStage(selected.id, 'pondering')}
                    disabled={stagingId === selected.id}
                    className="px-5 py-2.5 rounded-lg text-sm font-medium text-white flex items-center gap-2"
                    style={{
                      background: 'var(--accent)',
                      border: 'none',
                      cursor: 'pointer',
                      opacity: stagingId === selected.id ? 0.5 : 1,
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M7 1v5M4.5 3.5L7 6l2.5-2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M2 8v3a1 1 0 001 1h8a1 1 0 001-1V8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                    </svg>
                    {stagingId === selected.id ? 'Claiming...' : 'Claim'}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
      )}
    </div>
  );
}
