'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface FocusItem {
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
  comments: { id: string; author: string; body: string; visibleToSubmitter?: boolean; createdAt: string }[];
  tags: string[];
  subscriptions: { email: string; name: string }[];
  readAt: string | null;
  aiDifficulty: string | null;
  aiRisk: string | null;
  aiAgentCodeable: boolean | null;
  aiReasoning: string | null;
  metadata?: any;
  createdAt: string;
}

interface SearchResult {
  id: string;
  projectName: string | null;
  preview: string;
  from: string;
  createdAt: string;
  inQueue: boolean;
}

interface Props {
  mode: 'email' | 'feedback' | 'support';
  members: { id: string; email: string; name: string | null }[];
}

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

const MODE_LABELS: Record<Props['mode'], string> = {
  email: 'Email',
  feedback: 'Feedback',
  support: 'Support',
};

const OTHER_MODES: Record<Props['mode'], Props['mode'][]> = {
  email: ['feedback', 'support'],
  feedback: ['email', 'support'],
  support: ['email', 'feedback'],
};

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

function getDisplayName(item: FocusItem): string {
  const meta = item.metadata as any;
  if (meta?.from) return meta.from;
  if (item.subscriptions[0]?.name) return item.subscriptions[0].name;
  if (item.subscriptions[0]?.email) return item.subscriptions[0].email;
  return item.projectName;
}

export function FocusContent({ mode, members }: Props) {
  const router = useRouter();

  const [queue, setQueue] = useState<FocusItem[]>([]);
  const [cursor, setCursor] = useState(0);
  const [processedCount, setProcessedCount] = useState(0);
  const [processedIds, setProcessedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(false);

  // Action state
  const [replyText, setReplyText] = useState('');
  const [acting, setActing] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const assignRef = useRef<HTMLDivElement>(null);

  // Drag state
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  // Add-to-queue modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentItem = queue[cursor] ?? null;

  // Persist queue to server
  const persistQueue = useCallback(async (items: FocusItem[], newCursor: number) => {
    await fetch(`/api/v1/focus/${mode}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items.map((i) => i.id), cursor: newCursor }),
    });
  }, [mode]);

  // Load initial batch on mount
  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/focus/${mode}/next-batch`, { method: 'POST' });
        if (!res.ok) throw new Error('Failed to fetch batch');
        const data = await res.json();
        setQueue(data.feedbacks ?? []);
        setCursor(data.queue?.cursor ?? 0);
        setProcessedCount(data.queue?.cursor ?? 0);
        if ((data.feedbacks ?? []).length === 0) setDone(true);
      } catch {
        setDone(true);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [mode]);

  // Close assign dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (assignRef.current && !assignRef.current.contains(e.target as Node)) {
        setAssignOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Focus search input when modal opens
  useEffect(() => {
    if (addModalOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
      // Load initial results
      fetchSearchResults('');
    } else {
      setSearchQuery('');
      setSearchResults([]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addModalOpen]);

  async function fetchSearchResults(q: string) {
    setSearching(true);
    try {
      const res = await fetch(`/api/v1/focus/${mode}/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data.items ?? []);
      }
    } finally {
      setSearching(false);
    }
  }

  function handleSearchInput(value: string) {
    setSearchQuery(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => fetchSearchResults(value), 300);
  }

  async function handleAddToQueue(feedbackId: string) {
    const res = await fetch(`/api/v1/focus/${mode}/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedbackId }),
    });
    if (res.ok) {
      // Refetch full queue to get hydrated item
      const batchRes = await fetch(`/api/v1/focus/${mode}`);
      if (batchRes.ok) {
        const data = await batchRes.json();
        setQueue(data.feedbacks ?? []);
        setCursor(data.queue?.cursor ?? cursor);
      }
      // Mark as in queue in search results
      setSearchResults((prev) => prev.map((r) => r.id === feedbackId ? { ...r, inQueue: true } : r));
    }
  }

  async function handleRemoveFromQueue(idx: number) {
    const item = queue[idx];
    if (!item) return;
    const newQueue = queue.filter((_, i) => i !== idx);
    let newCursor = cursor;
    if (idx < cursor) {
      newCursor = cursor - 1;
    } else if (idx === cursor && newCursor >= newQueue.length) {
      newCursor = Math.max(0, newQueue.length - 1);
    }
    setQueue(newQueue);
    setCursor(newCursor);
    if (newQueue.length === 0) {
      setDone(true);
    }
    await persistQueue(newQueue, newCursor);
  }

  function handleDragStart(idx: number) {
    setDragIdx(idx);
  }

  function handleDragOver(e: React.DragEvent, idx: number) {
    e.preventDefault();
    setDragOverIdx(idx);
  }

  async function handleDrop(targetIdx: number) {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      setDragOverIdx(null);
      return;
    }
    const newQueue = [...queue];
    const [moved] = newQueue.splice(dragIdx, 1);
    newQueue.splice(targetIdx, 0, moved);

    // Adjust cursor to follow the current item
    const currentId = currentItem?.id;
    let newCursor = cursor;
    if (currentId) {
      newCursor = newQueue.findIndex((i) => i.id === currentId);
      if (newCursor === -1) newCursor = cursor;
    }

    setQueue(newQueue);
    setCursor(newCursor);
    setDragIdx(null);
    setDragOverIdx(null);
    await persistQueue(newQueue, newCursor);
  }

  const advance = useCallback(async () => {
    const nextCursor = cursor + 1;
    if (nextCursor >= queue.length) {
      try {
        const res = await fetch(`/api/v1/focus/${mode}/next-batch`, { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          const newQueue: FocusItem[] = data.feedbacks ?? [];
          if (newQueue.length > nextCursor) {
            setQueue(newQueue);
            setCursor(nextCursor);
            setProcessedCount(nextCursor);
            await persistQueue(newQueue, nextCursor);
            setReplyText('');
            setAssignOpen(false);
            return;
          }
        }
      } catch {
        // Fall through to done
      }
      setDone(true);
      return;
    }
    setCursor(nextCursor);
    setProcessedCount(nextCursor);
    await persistQueue(queue, nextCursor);
    setReplyText('');
    setAssignOpen(false);
  }, [cursor, queue, mode, persistQueue]);

  const markProcessed = useCallback((id: string) => {
    setProcessedIds((prev) => new Set([...prev, id]));
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    async function handleKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      if (e.key === 'j' || e.key === 'J') {
        if (cursor < queue.length - 1) { setCursor((c) => c + 1); setReplyText(''); setAssignOpen(false); }
      } else if (e.key === 'k' || e.key === 'K') {
        if (cursor > 0) { setCursor((c) => c - 1); setReplyText(''); setAssignOpen(false); }
      } else if (e.key === 's' || e.key === 'S') {
        await handleSkip();
      } else if (e.key === 'Escape') {
        if (addModalOpen) {
          setAddModalOpen(false);
        } else {
          router.push('/dashboard');
        }
      } else if (e.key === 'a' || e.key === 'A') {
        setAddModalOpen(true);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, queue.length, router, addModalOpen]);

  async function handleSkip() {
    if (!currentItem || acting) return;
    setActing(true);
    try {
      await fetch(`/api/v1/focus/${mode}/skip`, { method: 'POST' });
      await advance();
    } finally {
      setActing(false);
    }
  }

  async function handleArchive() {
    if (!currentItem || acting) return;
    setActing(true);
    try {
      await fetch(`/api/v1/feedback/${currentItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readAt: new Date().toISOString() }),
      });
      markProcessed(currentItem.id);
      await advance();
    } finally {
      setActing(false);
    }
  }

  async function handleReplyAndNext() {
    if (!currentItem || acting || !replyText.trim()) return;
    setActing(true);
    try {
      const provider = (currentItem.metadata as any)?.provider;
      if (currentItem.type === 'email') {
        const sendUrl = provider === 'outlook' ? '/api/v1/outlook/send' : '/api/v1/gmail/send';
        await fetch(sendUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ feedbackId: currentItem.id, body: replyText.trim() }),
        });
      } else {
        await fetch(`/api/v1/feedback/${currentItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reply: { author: 'You', body: replyText.trim() } }),
        });
      }
      markProcessed(currentItem.id);
      await advance();
    } finally {
      setActing(false);
    }
  }

  async function handleStage(stage: 'pondering' | 'working') {
    if (!currentItem || acting) return;
    setActing(true);
    try {
      await fetch('/api/v1/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId: currentItem.id, stage }),
      });
      markProcessed(currentItem.id);
      await advance();
    } finally {
      setActing(false);
    }
  }

  async function handleAssign(memberId: string) {
    if (!currentItem || acting) return;
    setActing(true);
    setAssignOpen(false);
    try {
      await fetch('/api/v1/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId: currentItem.id, stage: 'working', assigneeId: memberId }),
      });
      markProcessed(currentItem.id);
      await advance();
    } finally {
      setActing(false);
    }
  }

  async function handleEscalate() {
    if (!currentItem || acting) return;
    setActing(true);
    try {
      await fetch(`/api/v1/feedback/${currentItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aiRisk: 'high' }),
      });
      markProcessed(currentItem.id);
      await advance();
    } finally {
      setActing(false);
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: 14 }}>
        Loading {MODE_LABELS[mode]} queue...
      </div>
    );
  }

  if (done || (!loading && queue.length === 0)) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 16 }}>
        <div style={{ fontSize: 48 }}>&#10003;</div>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 22, fontWeight: 700, margin: 0 }}>All caught up</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>
          {processedCount > 0 ? `You processed ${processedCount} item${processedCount !== 1 ? 's' : ''}.` : 'Nothing in the queue right now.'}
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            onClick={() => router.push('/dashboard')}
            style={{
              padding: '8px 18px',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text-muted)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Back to Dashboard
          </button>
          {OTHER_MODES[mode].map((m) => (
            <button
              key={m}
              onClick={() => router.push(`/dashboard/focus/${m}`)}
              style={{
                padding: '8px 18px',
                borderRadius: 8,
                border: 'none',
                background: 'var(--accent)',
                color: '#fff',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Switch to {MODE_LABELS[m]}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const total = queue.length;
  const progress = total > 0 ? Math.round((cursor / total) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Top bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '0 16px',
        height: 44,
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
        background: 'var(--bg)',
      }}>
        <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 14, color: 'var(--accent)' }}>
          {MODE_LABELS[mode]} Focus
        </span>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 4 }}>
          {cursor + 1} / {total}
        </span>
        {/* Progress bar */}
        <div style={{ flex: 1, height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden', maxWidth: 200 }}>
          <div style={{ height: '100%', width: `${progress}%`, background: 'var(--accent)', borderRadius: 2, transition: 'width 0.2s' }} />
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>
          J next &middot; K prev &middot; S skip &middot; Esc exit
        </span>
        <button
          onClick={() => router.push('/dashboard')}
          style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer' }}
        >
          Exit
        </button>
      </div>

      {/* Main two-panel layout */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left panel — queue list */}
        <div style={{
          width: 280,
          flexShrink: 0,
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg)',
        }}>
          <button
            onClick={() => setAddModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '10px 14px',
              borderBottom: '1px solid var(--border)',
              background: 'transparent',
              border: 'none',
              borderBottomWidth: 1,
              borderBottomStyle: 'solid',
              borderBottomColor: 'var(--border)',
              color: 'var(--accent)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'background 0.1s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-light, #F0EBFF)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            + Add to Queue
          </button>
          <div style={{ flex: 1, overflowY: 'auto' }}>
          {queue.map((item, idx) => {
            const isActive = idx === cursor;
            const isProcessed = processedIds.has(item.id);
            const displayName = getDisplayName(item);
            const preview = item.responses.primary.slice(0, 80);
            const isDragOver = dragOverIdx === idx && dragIdx !== idx;
            return (
              <div
                key={item.id}
                draggable
                onDragStart={() => handleDragStart(idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDragEnd={() => { setDragIdx(null); setDragOverIdx(null); }}
                onDrop={() => handleDrop(idx)}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'stretch',
                  borderBottom: '1px solid var(--border)',
                  background: isActive ? 'var(--accent-light, #F0EBFF)' : 'transparent',
                  opacity: isProcessed ? 0.5 : dragIdx === idx ? 0.4 : 1,
                  transition: 'background 0.1s, opacity 0.1s',
                  borderTop: isDragOver ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                {/* Drag handle */}
                <div
                  style={{
                    width: 20,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'grab',
                    color: 'var(--text-muted)',
                    fontSize: 10,
                    opacity: 0.5,
                    userSelect: 'none',
                  }}
                  title="Drag to reorder"
                >
                  &#8942;&#8942;
                </div>
                {/* Item content */}
                <button
                  onClick={() => { setCursor(idx); setReplyText(''); setAssignOpen(false); }}
                  style={{
                    display: 'block',
                    flex: 1,
                    textAlign: 'left',
                    padding: '10px 6px 10px 0',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    minWidth: 0,
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: isActive ? 600 : 500, color: isActive ? 'var(--accent)' : undefined, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {displayName}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 2 }}>
                    {preview}{item.responses.primary.length > 80 ? '...' : ''}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {timeAgo(item.createdAt)}
                  </div>
                </button>
                {/* Remove button */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleRemoveFromQueue(idx); }}
                  title="Remove from queue"
                  style={{
                    width: 28,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    fontSize: 14,
                    opacity: 0.4,
                    transition: 'opacity 0.1s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.4')}
                >
                  &times;
                </button>
              </div>
            );
          })}
          </div>
        </div>

        {/* Right panel — item detail */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {currentItem ? (
            <>
              {/* Detail scroll area */}
              <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
                {/* Header row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 12, background: 'var(--accent-light, #F0EBFF)', color: 'var(--accent)' }}>
                    {currentItem.projectName}
                  </span>
                  {currentItem.sentiment > 0 && (
                    <span style={{ fontSize: 14 }}>{sentimentEmojis[currentItem.sentiment] ?? ''}</span>
                  )}
                  {currentItem.category && (
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12, background: 'var(--bg-secondary, #f0f0f0)', color: 'var(--text-muted)' }}>
                      {currentItem.category}
                    </span>
                  )}
                  {currentItem.supportCategory && (
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12, background: '#F0F4F9', color: '#6B8FBF' }}>
                      {currentItem.supportCategory}
                    </span>
                  )}
                  {currentItem.aiRisk && (
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12, background: currentItem.aiRisk === 'high' ? '#FEE2E2' : '#FEF9C3', color: currentItem.aiRisk === 'high' ? '#B91C1C' : '#92400E' }}>
                      Risk: {currentItem.aiRisk}
                    </span>
                  )}
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>
                    {timeAgo(currentItem.createdAt)}
                  </span>
                </div>

                {/* From / submitter */}
                {(currentItem.subscriptions[0]?.email || (currentItem.metadata as any)?.from) && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                    From: <strong>{getDisplayName(currentItem)}</strong>
                    {currentItem.subscriptions[0]?.email && currentItem.subscriptions[0].email !== getDisplayName(currentItem) && (
                      <span> &lt;{currentItem.subscriptions[0].email}&gt;</span>
                    )}
                  </div>
                )}

                {/* Message body */}
                <div className="card" style={{ padding: 16, marginBottom: 16, whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.6 }}>
                  {currentItem.responses.primary}
                </div>

                {/* Tags */}
                {currentItem.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
                    {currentItem.tags.map((tag) => (
                      <span key={tag} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12, background: 'var(--border)', color: 'var(--text-muted)' }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* AI reasoning */}
                {currentItem.aiReasoning && (
                  <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary, #f0f0f0)', marginBottom: 16, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    <strong style={{ display: 'block', marginBottom: 4 }}>AI Insight</strong>
                    {currentItem.aiReasoning}
                  </div>
                )}

                {/* Comments */}
                {currentItem.comments.length > 0 && (
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'var(--text-muted)' }}>
                      Comments ({currentItem.comments.length})
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {currentItem.comments.map((c) => (
                        <div key={c.id} style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--bg-secondary, #f0f0f0)', fontSize: 13 }}>
                          <span style={{ fontWeight: 600 }}>{c.author}</span>
                          <span style={{ color: 'var(--text-muted)', fontSize: 11, marginLeft: 8 }}>{timeAgo(c.createdAt)}</span>
                          <div style={{ marginTop: 4 }}>{c.body}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reply textarea — email and support modes */}
                {(mode === 'email' || mode === 'support') && (
                  <div style={{ marginBottom: 8 }}>
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={mode === 'email' ? 'Write a reply...' : 'Write a response...'}
                      rows={4}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: 'var(--bg)',
                        fontSize: 13,
                        lineHeight: 1.5,
                        resize: 'vertical',
                        fontFamily: 'inherit',
                        boxSizing: 'border-box',
                        color: 'inherit',
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Bottom action bar */}
              <div style={{
                flexShrink: 0,
                padding: '12px 24px',
                borderTop: '1px solid var(--border)',
                background: 'var(--bg)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}>
                {/* Email mode actions */}
                {mode === 'email' && (
                  <>
                    <ActionButton
                      onClick={handleReplyAndNext}
                      disabled={acting || !replyText.trim()}
                      primary
                    >
                      Reply &amp; Next
                    </ActionButton>
                    <ActionButton onClick={handleArchive} disabled={acting}>
                      Archive (E)
                    </ActionButton>
                    <ActionButton onClick={() => handleStage('pondering')} disabled={acting}>
                      Pondering
                    </ActionButton>
                    <ActionButton onClick={() => handleStage('working')} disabled={acting}>
                      Working
                    </ActionButton>
                  </>
                )}

                {/* Feedback mode actions */}
                {mode === 'feedback' && (
                  <>
                    <ActionButton onClick={() => handleStage('pondering')} disabled={acting}>
                      Pondering
                    </ActionButton>
                    <ActionButton onClick={() => handleStage('working')} disabled={acting}>
                      Working
                    </ActionButton>
                  </>
                )}

                {/* Support mode actions */}
                {mode === 'support' && (
                  <>
                    <ActionButton
                      onClick={handleReplyAndNext}
                      disabled={acting || !replyText.trim()}
                      primary
                    >
                      Reply &amp; Next
                    </ActionButton>
                    <ActionButton onClick={handleEscalate} disabled={acting} danger>
                      Escalate
                    </ActionButton>
                    <ActionButton onClick={() => handleStage('pondering')} disabled={acting}>
                      Pondering
                    </ActionButton>
                    <ActionButton onClick={() => handleStage('working')} disabled={acting}>
                      Working
                    </ActionButton>
                  </>
                )}

                {/* Assign dropdown — all modes */}
                <div style={{ position: 'relative' }} ref={assignRef}>
                  <ActionButton onClick={() => setAssignOpen((o) => !o)} disabled={acting}>
                    Assign &darr;
                  </ActionButton>
                  {assignOpen && (
                    <div style={{
                      position: 'absolute',
                      bottom: '100%',
                      left: 0,
                      marginBottom: 4,
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                      minWidth: 180,
                      zIndex: 50,
                      overflow: 'hidden',
                    }}>
                      {members.map((m) => (
                        <button
                          key={m.id}
                          onClick={() => handleAssign(m.id)}
                          style={{
                            display: 'block',
                            width: '100%',
                            textAlign: 'left',
                            padding: '8px 14px',
                            border: 'none',
                            background: 'transparent',
                            fontSize: 13,
                            cursor: 'pointer',
                            color: 'inherit',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary, #f0f0f0)')}
                          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                        >
                          {m.name || m.email}
                        </button>
                      ))}
                      {members.length === 0 && (
                        <div style={{ padding: '8px 14px', fontSize: 12, color: 'var(--text-muted)' }}>No members</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Skip — all modes */}
                <ActionButton onClick={handleSkip} disabled={acting} muted>
                  Skip (S)
                </ActionButton>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--text-muted)', fontSize: 14 }}>
              Select an item from the queue
            </div>
          )}
        </div>
      </div>

      {/* Add to Queue Modal */}
      {addModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setAddModalOpen(false); }}
        >
          <div style={{
            background: 'var(--bg)',
            borderRadius: 12,
            border: '1px solid var(--border)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
            width: 520,
            maxHeight: '70vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}>
            {/* Modal header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 15 }}>
                Add to {MODE_LABELS[mode]} Queue
              </span>
              <button
                onClick={() => setAddModalOpen(false)}
                style={{ marginLeft: 'auto', background: 'transparent', border: 'none', fontSize: 18, cursor: 'pointer', color: 'var(--text-muted)', padding: '0 4px' }}
              >
                &times;
              </button>
            </div>
            {/* Search input */}
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="Search items..."
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  fontSize: 13,
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                  color: 'inherit',
                }}
              />
            </div>
            {/* Results list */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
              {searching && searchResults.length === 0 && (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  Searching...
                </div>
              )}
              {!searching && searchResults.length === 0 && (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  {searchQuery ? 'No matching items found' : 'No items available to add'}
                </div>
              )}
              {searchResults.map((result) => (
                <div
                  key={result.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '10px 20px',
                    gap: 12,
                    transition: 'background 0.1s',
                    borderBottom: '1px solid var(--border)',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary, #f0f0f0)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                      <span style={{ fontSize: 12, fontWeight: 500 }}>{result.from}</span>
                      {result.projectName && (
                        <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 8, background: 'var(--accent-light, #F0EBFF)', color: 'var(--accent)' }}>
                          {result.projectName}
                        </span>
                      )}
                      <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 'auto' }}>
                        {timeAgo(result.createdAt)}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {result.preview}
                    </div>
                  </div>
                  {result.inQueue ? (
                    <span style={{ flexShrink: 0, fontSize: 16, color: 'var(--accent)', width: 32, textAlign: 'center' }} title="Already in queue">
                      &#10003;
                    </span>
                  ) : (
                    <button
                      onClick={() => handleAddToQueue(result.id)}
                      title="Add to queue"
                      style={{
                        flexShrink: 0,
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        border: '1px solid var(--border)',
                        background: 'transparent',
                        cursor: 'pointer',
                        fontSize: 18,
                        lineHeight: 1,
                        color: 'var(--accent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'background 0.1s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-light, #F0EBFF)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      +
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
  primary,
  danger,
  muted,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  danger?: boolean;
  muted?: boolean;
}) {
  const bg = primary ? 'var(--accent)' : danger ? '#EF4444' : 'transparent';
  const color = primary || danger ? '#fff' : muted ? 'var(--text-muted)' : 'inherit';
  const border = primary || danger ? 'none' : '1px solid var(--border)';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '7px 14px',
        borderRadius: 7,
        border,
        background: bg,
        color,
        fontSize: 13,
        fontWeight: 500,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'opacity 0.1s',
      }}
    >
      {children}
    </button>
  );
}
