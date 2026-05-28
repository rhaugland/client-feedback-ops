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
  stage?: string | null;
  supportCategory?: string | null;
  replyToken?: string | null;
  cluster: { count: number } | null;
  comments: { id: string; author: string; body: string; visibleToSubmitter?: boolean; createdAt: string }[];
  tags: string[];
  subscriptions: { email: string; name: string }[];
  readAt: string | null;
  aiDifficulty: string | null;
  aiRisk: string | null;
  aiAgentCodeable: boolean | null;
  aiReasoning: string | null;
  screenshotUrl?: string | null;
  imageAnalysis?: string | null;
  metadata?: any;
  occurrences?: number;
  lastSeenAt?: string | null;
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
  userName = '',
  hasEmail = false,
  hasPortal = false,
}: {
  projects: Project[];
  items: InboxItem[];
  members: MemberOption[];
  myItems?: MyItem[];
  userId?: string;
  userName?: string;
  hasEmail?: boolean;
  hasPortal?: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'unqueued' | 'queued'>('unqueued');
  const [filterType, setFilterType] = useState<'all' | 'feedback' | 'support' | 'email' | 'portal'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'most_voted' | 'least_voted'>('newest');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(
    () => new Set(items.filter((i) => i.readAt !== null).map((i) => i.id))
  );

  // Quick add project state
  const [showAddProject, setShowAddProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [creatingProject, setCreatingProject] = useState(false);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newProjectName.trim() || creatingProject) return;
    setCreatingProject(true);
    try {
      const res = await fetch('/api/v1/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProjectName.trim() }),
      });
      if (res.ok) {
        setNewProjectName('');
        setShowAddProject(false);
        router.refresh();
      }
    } finally {
      setCreatingProject(false);
    }
  }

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

  // Multi-select
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkActing, setBulkActing] = useState(false);

  // Queued tab: drag-and-drop order + limit + sort + focus + filter
  const [queueOrder, setQueueOrder] = useState<string[]>([]);
  const [queueLimit, setQueueLimit] = useState<number>(0); // 0 = all
  const [queueSort, setQueueSort] = useState<'manual' | '1' | '2' | '3' | '4' | '5'>('manual');
  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [focusOpen, setFocusOpen] = useState(false);
  const [dragItemId, setDragItemId] = useState<string | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null);
  const [cardStageMenuId, setCardStageMenuId] = useState<string | null>(null);

  // Assign to member
  const [assigningId, setAssigningId] = useState<string | null>(null);

  // Prevent page scroll when inbox split pane is visible
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, []);

  // Poll for new items every 5 seconds via server component refresh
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
    setSelectedIds((prev) => {
      const next = new Set<string>();
      prev.forEach((id) => { if (currentIds.has(id)) next.add(id); });
      return next;
    });
    prevCountRef.current = items.length;
  }, [items]);

  const allItems = items;

  const filtered = allItems.filter((item) => {
    if (dismissedIds.has(item.id)) return false;
    // Show unassigned items and items assigned to me (owner stores userId)
    if (userId && item.owner && item.owner !== userId) return false;
    return true;
  });

  // Split into unqueued (no stage) and queued (has stage or locally queued)
  const unqueuedItems = filtered.filter((item) => !item.stage && !stagedIds.has(item.id));
  const queuedItems = filtered.filter((item) => item.stage || stagedIds.has(item.id));

  // For queued tab: apply sort (sentiment or manual drag order), then limit
  const orderedQueuedItems = (() => {
    if (['1', '2', '3', '4', '5'].includes(queueSort)) {
      const target = Number(queueSort);
      return [...queuedItems].sort((a, b) => {
        const aMatch = a.sentiment === target ? 0 : 1;
        const bMatch = b.sentiment === target ? 0 : 1;
        if (aMatch !== bMatch) return aMatch - bMatch;
        return a.sentiment - b.sentiment;
      });
    }
    // manual mode: use drag order if available
    if (queueOrder.length === 0) return queuedItems;
    const orderMap = new Map(queueOrder.map((id, i) => [id, i]));
    return [...queuedItems].sort((a, b) => {
      const aIdx = orderMap.get(a.id) ?? 9999;
      const bIdx = orderMap.get(b.id) ?? 9999;
      return aIdx - bIdx;
    });
  })();

  // Apply stage filter to queued items
  const filteredQueuedItems = stageFilter === 'all'
    ? orderedQueuedItems
    : orderedQueuedItems.filter((item) => (item.stage || 'working') === stageFilter);

  const notStaged = activeTab === 'unqueued' ? unqueuedItems : filteredQueuedItems;

  const sorted = [...notStaged].sort((a, b) => {
    if (activeTab === 'queued') return 0; // queued sort is handled by orderedQueuedItems
    if (sortBy === 'most_voted') return b.votes - a.votes;
    if (sortBy === 'least_voted') return a.votes - b.votes;
    if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Limit visible items in queued tab when focus limit is set
  const displayItems = (() => {
    if (activeTab === 'queued' && queueLimit > 0) {
      return sorted.slice(0, queueLimit);
    }
    return sorted;
  })();

  const selected = displayItems.find((i) => i.id === selectedId) || sorted.find((i) => i.id === selectedId) || null;

  function selectItem(item: InboxItem) {
    setSelectedId(item.id);
    setCommentText('');
    setPendingImageUrl(null);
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
    if (!selected || (!commentText.trim() && !pendingImageUrl) || sendingComment) return;
    setSendingComment(true);
    try {
      const body = commentText.trim() || (pendingImageUrl ? '(image)' : '');
      // For email items, reply via originating provider
      if (selected.type === 'email') {
        const provider = (selected.metadata as any)?.provider;
        const sendUrl = provider === 'outlook' ? '/api/v1/outlook/send' : '/api/v1/gmail/send';
        const res = await fetch(sendUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ feedbackId: selected.id, body }),
        });
        if (!res.ok) throw new Error('Failed to send email reply');
      } else if (selected.type === 'support') {
        // For support items, use the reply path which emails the user
        const res = await fetch(`/api/v1/feedback/${selected.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reply: { author: 'You', body } }),
        });
        if (!res.ok) throw new Error('Failed to save comment');
      } else {
        // Internal note with optional image
        const res = await fetch(`/api/v1/feedback/${selected.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            author: 'You',
            body,
            imageUrl: pendingImageUrl || undefined,
          }),
        });
        if (!res.ok) throw new Error('Failed to save note');
      }
      const newComment = {
        id: Date.now().toString(),
        author: 'You',
        body,
        visibleToSubmitter: selected.type === 'support' || selected.type === 'email',
        createdAt: new Date().toISOString(),
      };
      setLocalComments((prev) => ({
        ...prev,
        [selected.id]: [...(prev[selected.id] || selected.comments), newComment],
      }));
      setCommentText('');
      setPendingImageUrl(null);
      if (selected.type === 'email') {
        // Auto-move to completed after replying
        await fetch('/api/v1/stage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ feedbackId: selected.id, stage: 'completed' }),
        });
        setEmailSent(true);
        setTimeout(() => {
          setEmailSent(false);
          setStagedIds((prev) => new Set([...prev, selected.id]));
          setSelectedId(null);
        }, 2000);
      } else if (selected.type === 'support') {
        setEmailSent(true);
        setTimeout(() => setEmailSent(false), 3000);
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

  async function setStage(itemId: string, stage: 'pondering' | 'working' | 'completed') {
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

  function toggleSelect(itemId: string, e: React.MouseEvent) {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === displayItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(displayItems.map((i) => i.id)));
    }
  }

  async function bulkClaim() {
    setBulkActing(true);
    try {
      const ids = [...selectedIds];
      await Promise.all(
        ids.map((id) =>
          fetch('/api/v1/stage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ feedbackId: id, stage: 'working' }),
          }).then((res) => {
            if (res.ok) setStagedIds((prev) => new Set([...prev, id]));
          })
        )
      );
      setSelectedIds(new Set());
      if (selectedId && ids.includes(selectedId)) setSelectedId(null);
    } finally {
      setBulkActing(false);
    }
  }

  async function bulkDismiss() {
    setBulkActing(true);
    try {
      const ids = [...selectedIds];
      await Promise.all(
        ids.map((id) => {
          const item = sorted.find((i) => i.id === id);
          if (item?.type === 'alert') {
            const eventId = id.replace('alert-', '');
            return fetch('/api/v1/alerts/dismiss', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ eventId }),
            }).then((res) => {
              if (res.ok) setDismissedIds((prev) => new Set([...prev, id]));
            });
          }
          return fetch(`/api/v1/feedback/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'delete' }),
          }).then((res) => {
            if (res.ok) setDismissedIds((prev) => new Set([...prev, id]));
          });
        })
      );
      setSelectedIds(new Set());
      if (selectedId && ids.includes(selectedId)) setSelectedId(null);
    } finally {
      setBulkActing(false);
    }
  }

  async function assignToMember(itemId: string, memberId: string) {
    setAssigningId(itemId);
    try {
      const res = await fetch('/api/v1/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId: itemId, stage: 'working', assigneeId: memberId }),
      });
      if (res.ok) {
        setStagedIds((prev) => new Set([...prev, itemId]));
        if (selectedId === itemId) setSelectedId(null);
      }
    } finally {
      setAssigningId(null);
    }
  }

  // Drag-and-drop handlers for queued items
  function handleDragStart(itemId: string) {
    setDragItemId(itemId);
  }
  function handleDragOverItem(e: React.DragEvent, itemId: string) {
    e.preventDefault();
    if (itemId !== dragItemId) setDragOverItemId(itemId);
  }
  function handleDropOnItem(targetId: string) {
    if (!dragItemId || dragItemId === targetId) {
      setDragItemId(null);
      setDragOverItemId(null);
      return;
    }
    const currentOrder = queueOrder.length > 0
      ? [...queueOrder]
      : displayItems.map((i) => i.id);
    const dragIdx = currentOrder.indexOf(dragItemId);
    const targetIdx = currentOrder.indexOf(targetId);
    if (dragIdx === -1 || targetIdx === -1) {
      setDragItemId(null);
      setDragOverItemId(null);
      return;
    }
    currentOrder.splice(dragIdx, 1);
    currentOrder.splice(targetIdx, 0, dragItemId);
    setQueueOrder(currentOrder);
    setDragItemId(null);
    setDragOverItemId(null);
  }
  function handleDragEnd() {
    setDragItemId(null);
    setDragOverItemId(null);
  }

  const allComments = selected
    ? localComments[selected.id] || selected.comments
    : [];

  const STAGES = [
    { key: 'working' as const, label: 'Working', color: 'var(--accent)', bg: '#F3F0FA' },
    { key: 'pondering' as const, label: 'Pondering', color: '#D4956B', bg: '#FDF6F0' },
    { key: 'completed' as const, label: 'Completed', color: 'var(--pill-green-text)', bg: 'var(--pill-green-bg)' },
    { key: 'dismiss' as const, label: 'Dismiss', color: 'var(--text-muted)', bg: 'var(--bg)' },
  ] as const;

  // Track local stage changes for mine items
  const [myLocalStages, setMyLocalStages] = useState<Record<string, string>>({});
  const [myStageMenuId, setMyStageMenuId] = useState<string | null>(null);
  const [myChangingStage, setMyChangingStage] = useState<string | null>(null);
  const [myCommentText, setMyCommentText] = useState('');
  const [mySendingComment, setMySendingComment] = useState(false);
  const [myLocalComments, setMyLocalComments] = useState<Record<string, MyItem['comments']>>({});
  const [myEmailSent, setMyEmailSent] = useState(false);
  const [myCommentsOpenId, setMyCommentsOpenId] = useState<string | null>(null);
  const [myUploadingImage, setMyUploadingImage] = useState(false);
  const [myPendingImageUrl, setMyPendingImageUrl] = useState<string | null>(null);
  const [myDragOver, setMyDragOver] = useState(false);
  const myFileInputRef = useRef<HTMLInputElement>(null);

  async function uploadMyImage(file: File): Promise<string | null> {
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) { alert('File too large (max 5MB)'); return null; }
    const allowed = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) { alert('Only images allowed'); return null; }
    setMyUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/v1/upload', { method: 'POST', body: formData });
      if (!res.ok) { alert('Upload failed'); return null; }
      const data = await res.json();
      return data.url;
    } finally {
      setMyUploadingImage(false);
    }
  }

  function handleMyDrop(e: React.DragEvent) {
    e.preventDefault();
    setMyDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadMyImage(file).then((url) => { if (url) setMyPendingImageUrl(url); });
  }

  function handleMyFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadMyImage(file).then((url) => { if (url) setMyPendingImageUrl(url); });
    e.target.value = '';
  }

  // Convert myItems to InboxItem-compatible with effective stage
  const myItemsWithStage = myItems.map((item) => ({
    ...item,
    stage: myLocalStages[item.id] || item.stage || 'working',
    cluster: null as { count: number } | null,
  }));

  const mySelected = myItemsWithStage.find((i) => i.id === myCommentsOpenId) || null;
  const myAllComments = mySelected
    ? myLocalComments[mySelected.id] || mySelected.comments
    : [];

  async function changeMyStage(itemId: string, newStage: 'pondering' | 'working' | 'completed') {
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
    if (!mySelected || (!myCommentText.trim() && !myPendingImageUrl) || mySendingComment) return;
    setMySendingComment(true);
    try {
      const body = myCommentText.trim() || (myPendingImageUrl ? '(image)' : '');
      const res = await fetch(`/api/v1/feedback/${mySelected.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: 'You',
          body,
          imageUrl: myPendingImageUrl || undefined,
        }),
      });
      if (res.ok) {
        const newComment = {
          id: Date.now().toString(),
          author: 'You',
          body,
          visibleToSubmitter: false,
          createdAt: new Date().toISOString(),
        };
        setMyLocalComments((prev) => ({
          ...prev,
          [mySelected.id]: [...(prev[mySelected.id] || mySelected.comments), newComment],
        }));
        setMyCommentText('');
        setMyPendingImageUrl(null);
        setMyEmailSent(true);
        setTimeout(() => setMyEmailSent(false), 3000);
      }
    } finally {
      setMySendingComment(false);
    }
  }

  // Detail panel image upload state
  const [uploadingImage, setUploadingImage] = useState(false);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function uploadImage(file: File): Promise<string | null> {
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) { alert('File too large (max 5MB)'); return null; }
    const allowed = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) { alert('Only images allowed'); return null; }
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/v1/upload', { method: 'POST', body: formData });
      if (!res.ok) { alert('Upload failed'); return null; }
      const data = await res.json();
      return data.url;
    } finally {
      setUploadingImage(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadImage(file).then((url) => { if (url) setPendingImageUrl(url); });
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadImage(file).then((url) => { if (url) setPendingImageUrl(url); });
    e.target.value = '';
  }

  function getStageInfo(stageKey: string) {
    return STAGES.find((s) => s.key === stageKey) || STAGES[0];
  }

  const filterTabs: [string, string][] = [
    ['unqueued', `Unqueued${unqueuedItems.length > 0 ? ` (${unqueuedItems.length})` : ''}`],
    ['queued', `Queued${queuedItems.length > 0 ? ` (${queuedItems.length})` : ''}`],
  ];

  return (
    <div>
      {/* Quick add project */}
      <div className="flex items-center gap-2 mb-3">
        {!showAddProject ? (
          <button
            onClick={() => setShowAddProject(true)}
            className="text-xs font-medium px-3 py-1.5 rounded-lg transition-all"
            style={{
              background: 'none',
              border: '1.5px dashed var(--border)',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 2v8M2 6h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Project
          </button>
        ) : (
          <form onSubmit={handleCreateProject} className="flex items-center gap-2">
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Project name"
              autoFocus
              maxLength={100}
              className="text-sm px-3 py-1.5 rounded-lg"
              style={{
                border: '1.5px solid var(--accent, #9B7ED8)',
                outline: 'none',
                background: 'var(--bg, #fff)',
                width: 200,
              }}
            />
            <button
              type="submit"
              disabled={!newProjectName.trim() || creatingProject}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg"
              style={{
                background: 'var(--accent, #9B7ED8)',
                color: '#fff',
                border: 'none',
                cursor: newProjectName.trim() ? 'pointer' : 'default',
                opacity: newProjectName.trim() && !creatingProject ? 1 : 0.5,
              }}
            >
              {creatingProject ? '...' : 'Create'}
            </button>
            <button
              type="button"
              onClick={() => { setShowAddProject(false); setNewProjectName(''); }}
              className="text-xs px-2 py-1.5 rounded-lg"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              Cancel
            </button>
          </form>
        )}
      </div>

      {/* AI suggestions removed — queued tab with sentiment sort replaces this */}

      {(
    <div style={{ display: 'flex', height: 'calc(100vh - 110px)', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-card)' }}>
      {/* Left: message list */}
      <div style={{ width: 380, flexShrink: 0, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
        {/* Filters bar */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'color-mix(in srgb, var(--bg-card) 80%, var(--bg))' }}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Inbox
            </span>
          </div>
          <div className="flex gap-1 mb-2">
            {filterTabs.map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key as 'unqueued' | 'queued')}
                className="text-[11px] font-medium px-2 py-1 rounded transition-all"
                style={{
                  border: 'none',
                  background: activeTab === key ? 'var(--accent-light)' : 'transparent',
                  color: activeTab === key ? 'var(--accent)' : 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {/* Sort (unqueued tab only) */}
          {activeTab === 'unqueued' && sorted.length > 1 && (
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Sort:</span>
              {([['newest', 'Newest'], ['oldest', 'Oldest'], ['most_voted', 'Most voted'], ['least_voted', 'Least voted']] as [string, string][]).map(([key, label]) => (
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
          {/* Sort / Filter / Focus icons (queued tab only) */}
          {activeTab === 'queued' && queuedItems.length > 0 && (
            <div className="flex items-center gap-1" style={{ position: 'relative' }}>
              {/* Sort icon */}
              <button
                onClick={() => { setSortOpen(!sortOpen); setFilterOpen(false); setFocusOpen(false); }}
                className="p-1.5 rounded transition-all flex items-center gap-1"
                style={{
                  border: 'none',
                  background: sortOpen || queueSort !== 'manual' ? 'var(--accent-light)' : 'transparent',
                  color: sortOpen || queueSort !== 'manual' ? 'var(--accent)' : 'var(--text-muted)',
                  cursor: 'pointer',
                }}
                title="Sort"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </button>
              {sortOpen && (
                <div
                  className="flex items-center gap-0.5 p-1.5 rounded-lg shadow-lg"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', position: 'absolute', top: '100%', left: 0, zIndex: 50, marginTop: 4, whiteSpace: 'nowrap' }}
                >
                  {([
                    ['1', String.fromCodePoint(0x1F624)],
                    ['2', String.fromCodePoint(0x1F615)],
                    ['3', String.fromCodePoint(0x1F610)],
                    ['4', String.fromCodePoint(0x1F642)],
                    ['5', String.fromCodePoint(0x1F60D)],
                    ['manual', String.fromCodePoint(0x2756)],
                  ] as [string, string][]).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => { setQueueSort(key as typeof queueSort); if (key !== 'manual') setSortOpen(false); }}
                      className="px-2 py-1 rounded transition-all"
                      style={{
                        border: 'none',
                        background: queueSort === key ? 'var(--accent-light)' : 'transparent',
                        color: queueSort === key ? 'var(--accent)' : 'var(--text-muted)',
                        cursor: 'pointer',
                        fontSize: key !== 'manual' ? '16px' : '14px',
                      }}
                      title={key !== 'manual' ? `Sort by sentiment ${key}` : 'Manual drag order'}
                    >
                      {label}
                    </button>
                  ))}
                  {queueSort === 'manual' && queueOrder.length > 0 && (
                    <button
                      onClick={() => setQueueOrder([])}
                      className="text-[10px] font-medium px-2 py-0.5 rounded ml-1"
                      style={{ border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
                    >
                      Reset
                    </button>
                  )}
                </div>
              )}

              {/* Filter icon */}
              <button
                onClick={() => { setFilterOpen(!filterOpen); setSortOpen(false); setFocusOpen(false); }}
                className="p-1.5 rounded transition-all flex items-center gap-1"
                style={{
                  border: 'none',
                  background: filterOpen || stageFilter !== 'all' ? 'var(--accent-light)' : 'transparent',
                  color: filterOpen || stageFilter !== 'all' ? 'var(--accent)' : 'var(--text-muted)',
                  cursor: 'pointer',
                }}
                title="Filter by stage"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path d="M1.5 3h13L9 9v4l-2 1V9L1.5 3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                </svg>
              </button>
              {filterOpen && (
                <div
                  className="flex items-center gap-0.5 p-1.5 rounded-lg shadow-lg"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', position: 'absolute', top: '100%', left: 28, zIndex: 50, marginTop: 4, whiteSpace: 'nowrap' }}
                >
                  <button
                    onClick={() => { setStageFilter('all'); setFilterOpen(false); }}
                    className="text-[11px] font-medium px-2.5 py-1 rounded transition-all"
                    style={{
                      border: 'none',
                      background: stageFilter === 'all' ? 'var(--accent-light)' : 'transparent',
                      color: stageFilter === 'all' ? 'var(--accent)' : 'var(--text-muted)',
                      cursor: 'pointer',
                    }}
                  >
                    All
                  </button>
                  {STAGES.filter((s) => s.key !== 'dismiss').map((s) => (
                    <button
                      key={s.key}
                      onClick={() => { setStageFilter(s.key); setFilterOpen(false); }}
                      className="text-[11px] font-medium px-2.5 py-1 rounded transition-all"
                      style={{
                        border: 'none',
                        background: stageFilter === s.key ? s.bg : 'transparent',
                        color: stageFilter === s.key ? s.color : 'var(--text-muted)',
                        cursor: 'pointer',
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Focus icon */}
              <button
                onClick={() => { setFocusOpen(!focusOpen); setSortOpen(false); setFilterOpen(false); }}
                className="p-1.5 rounded transition-all flex items-center gap-1"
                style={{
                  border: 'none',
                  background: focusOpen || queueLimit > 0 ? 'var(--accent-light)' : 'transparent',
                  color: focusOpen || queueLimit > 0 ? 'var(--accent)' : 'var(--text-muted)',
                  cursor: 'pointer',
                }}
                title="Focus — limit visible cards"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path d="M1 8s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                  <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                {queueLimit > 0 && <span className="text-[10px] font-semibold">{queueLimit}</span>}
              </button>
              {focusOpen && (
                <div
                  className="flex items-center gap-0.5 p-1.5 rounded-lg shadow-lg"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', position: 'absolute', top: '100%', right: 0, zIndex: 50, marginTop: 4, whiteSpace: 'nowrap' }}
                >
                  {([1, 3, 5, 10, 0] as number[]).map((n) => (
                    <button
                      key={n}
                      onClick={() => { setQueueLimit(n); setFocusOpen(false); }}
                      className="text-[11px] font-medium px-2.5 py-1 rounded transition-all"
                      style={{
                        border: 'none',
                        background: queueLimit === n ? 'var(--accent-light)' : 'transparent',
                        color: queueLimit === n ? 'var(--accent)' : 'var(--text-muted)',
                        cursor: 'pointer',
                      }}
                    >
                      {n === 0 ? 'All' : n}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bulk actions bar */}
        {selectedIds.size > 0 && (
          <div
            className="flex items-center gap-2 px-4 py-2"
            style={{ borderBottom: '1px solid var(--border)', background: 'var(--accent-light)' }}
          >
            <input
              type="checkbox"
              checked={selectedIds.size === displayItems.length && displayItems.length > 0}
              onChange={toggleSelectAll}
              className="rounded"
              style={{ accentColor: 'var(--accent)', width: 14, height: 14, cursor: 'pointer' }}
            />
            <span className="text-[11px] font-medium" style={{ color: 'var(--accent)' }}>
              {selectedIds.size} selected
            </span>
            <div className="flex items-center gap-1.5 ml-auto">
              <button
                onClick={bulkClaim}
                disabled={bulkActing}
                className="px-2.5 py-1 rounded text-[11px] font-semibold"
                style={{
                  background: 'var(--accent)',
                  color: '#fff',
                  border: 'none',
                  cursor: 'pointer',
                  opacity: bulkActing ? 0.5 : 1,
                }}
              >
                {bulkActing ? '...' : 'Queue All'}
              </button>
              <button
                onClick={bulkDismiss}
                disabled={bulkActing}
                className="px-2.5 py-1 rounded text-[11px] font-semibold"
                style={{
                  background: 'var(--bg)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  opacity: bulkActing ? 0.5 : 1,
                }}
              >
                {bulkActing ? '...' : 'Dismiss All'}
              </button>
              <button
                onClick={() => setSelectedIds(new Set())}
                className="px-2 py-1 rounded text-[11px]"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Message list */}
        <div className="flex-1 overflow-y-auto">
          {displayItems.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-3xl mb-2">{'\u{2728}'}</div>
              <p className="text-sm font-medium mb-1">{activeTab === 'unqueued' ? 'Nothing new' : 'Queue is empty'}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {activeTab === 'unqueued' ? 'New items assigned to you will appear here.' : 'Queue items from the Unqueued tab to work on them.'}
              </p>
            </div>
          ) : (
            displayItems.map((item) => {
              const isRead = readIds.has(item.id);
              const isSelected = selectedId === item.id;
              const preview = item.responses.primary.slice(0, 80) + (item.responses.primary.length > 80 ? '...' : '');

              const typeColor = item.type === 'support' ? 'var(--pill-blue-text)' : item.type === 'alert' || item.type === 'error' ? 'var(--pill-red-text)' : item.type === 'fanmail' ? 'var(--pill-pink-text)' : item.type === 'email' ? 'var(--pill-email-text)' : 'var(--accent)';

              const isDragTarget = activeTab === 'queued' && dragOverItemId === item.id && dragItemId !== item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectItem(item)}
                  draggable={activeTab === 'queued' && queueSort === 'manual'}
                  onDragStart={() => handleDragStart(item.id)}
                  onDragOver={(e) => handleDragOverItem(e, item.id)}
                  onDrop={() => handleDropOnItem(item.id)}
                  onDragEnd={handleDragEnd}
                  className="w-full text-left transition-all group"
                  style={{
                    padding: '12px 16px',
                    background: isSelected ? 'var(--accent-light)' : 'transparent',
                    cursor: activeTab === 'queued' && queueSort === 'manual' ? 'grab' : 'pointer',
                    border: 'none',
                    borderBlockEnd: '1px solid var(--border)',
                    borderLeft: `3px solid ${typeColor}`,
                    borderTop: isDragTarget ? '2px solid var(--accent)' : 'none',
                    display: 'block',
                    opacity: dragItemId === item.id ? 0.4 : 1,
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {/* Drag grip + focus eye for queued items */}
                    {activeTab === 'queued' && (
                      <span style={{ color: 'var(--text-muted)', opacity: 0.3, cursor: 'grab', fontSize: 10, lineHeight: 1, flexShrink: 0 }}>
                        ⠿
                      </span>
                    )}
                    {/* Checkbox (hover/active) or Unread dot (default) */}
                    <div
                      onClick={(e) => toggleSelect(item.id, e)}
                      className="flex-shrink-0 flex items-center justify-center"
                      style={{ width: 16, height: 16, cursor: 'pointer' }}
                    >
                      {selectedIds.size > 0 || selectedIds.has(item.id) ? (
                        <div
                          className="flex items-center justify-center rounded border"
                          style={{
                            width: 14,
                            height: 14,
                            background: selectedIds.has(item.id) ? 'var(--accent)' : 'var(--bg-card)',
                            borderColor: selectedIds.has(item.id) ? 'var(--accent)' : 'var(--border)',
                          }}
                        >
                          {selectedIds.has(item.id) && (
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                              <path d="M2 5.5l2 2L8 3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </div>
                      ) : (
                        <>
                          <div
                            className="items-center justify-center rounded border hidden group-hover:flex"
                            style={{
                              width: 14,
                              height: 14,
                              background: 'var(--bg-card)',
                              borderColor: 'var(--border)',
                            }}
                          />
                          <span
                            className="rounded-full block group-hover:hidden"
                            style={{
                              width: 7,
                              height: 7,
                              background: !isRead ? 'var(--accent)' : 'transparent',
                            }}
                          />
                        </>
                      )}
                    </div>
                    <span
                      className="text-[11px] font-medium flex-1 truncate"
                      style={{
                        color: 'var(--text-muted)',
                        fontWeight: !isRead ? 600 : 400,
                      }}
                    >
                      {item.projectName}
                    </span>
                    {item.sentiment > 0 && (
                      <span style={{ fontSize: 14, lineHeight: 1, flexShrink: 0 }}>{sentimentEmojis[item.sentiment]}</span>
                    )}
                    {item.type === 'error' && (item.occurrences ?? 0) > 1 && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded" style={{ background: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' }}>
                        x{item.occurrences}
                      </span>
                    )}
                    {/* Clickable stage pill for queued items */}
                    {(item.stage || stagedIds.has(item.id)) && (() => {
                      const currentStage = item.stage || 'working';
                      const stageInfo = STAGES.find((s) => s.key === currentStage) || STAGES[0];
                      return cardStageMenuId === item.id ? (
                        <div
                          className="flex items-center gap-0.5"
                          style={{ position: 'relative', zIndex: 50 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {STAGES.map((s) => (
                            <button
                              key={s.key}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (s.key === 'dismiss') {
                                  if (item.type === 'alert') dismissAlert(item.id);
                                  else dismissItem(item.id);
                                } else if (s.key !== currentStage) {
                                  setStage(item.id, s.key);
                                }
                                setCardStageMenuId(null);
                              }}
                              className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full transition-all"
                              style={{
                                background: s.key === currentStage ? s.color : s.bg,
                                color: s.key === currentStage ? '#fff' : s.color,
                                border: s.key === 'dismiss' ? '1px solid var(--border)' : 'none',
                                cursor: 'pointer',
                              }}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <button
                          onClick={(e) => { e.stopPropagation(); setCardStageMenuId(item.id); }}
                          className="text-[9px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 transition-all"
                          style={{
                            background: stageInfo.bg,
                            color: stageInfo.color,
                            border: 'none',
                            cursor: 'pointer',
                          }}
                          title="Change stage"
                        >
                          {stageInfo.label}
                        </button>
                      );
                    })()}
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)', opacity: 0.7, flexShrink: 0 }}>
                      {timeAgo(item.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 pl-[15px]">
                    <div className="flex-1 min-w-0">
                      {/* Bug/Feature badge */}
                      {item.type === 'feedback' && item.category && (
                        item.category === 'bug' ? (
                          <span
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 mb-1"
                            style={{ background: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' }}
                          >
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1.2" /><path d="M5 3v2.5M5 7h.005" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
                            Bug
                          </span>
                        ) : (item.category === 'feature_request' || item.category === 'ux_issue') ? (
                          <span
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 mb-1"
                            style={{ background: 'var(--tag-bg)', color: 'var(--accent)' }}
                          >
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M5 1l1.2 2.4L9 3.9 7 5.8l.5 2.7L5 7.2 2.5 8.5 3 5.8 1 3.9l2.8-.5L5 1z" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" fill="none" /></svg>
                            Feature
                          </span>
                        ) : (
                          <span
                            className="text-[10px] font-medium px-2 py-0.5 rounded-full inline-block mb-1"
                            style={{ background: 'var(--tag-bg)', color: 'var(--tag-text)' }}
                          >
                            {item.category}
                          </span>
                        )
                      )}
                      {item.type === 'support' && item.supportCategory && (
                        <span
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full inline-block mb-1"
                          style={{ background: 'var(--pill-blue-bg)', color: 'var(--pill-blue-text)' }}
                        >
                          {item.supportCategory}
                        </span>
                      )}
                      {item.type === 'alert' && item.category && (
                        <span
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full inline-block mb-1"
                          style={{ background: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' }}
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
                          {item.type === 'alert' ? 'Cost Alert' : item.type === 'fanmail' ? 'Fan Mail' : item.type === 'support' ? 'Support' : item.type === 'email' ? 'Email' : 'Feedback'}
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
                    {/* Quick actions: Claim / Dismiss / Stage menu (not for emails) */}
                    <div className="flex items-center gap-1 flex-shrink-0 ml-1" style={{ position: 'relative' }}>
                      {item.type === 'email' ? (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                            Reply
                          </span>
                        </div>
                      ) : stageMenuId === item.id ? (
                        <div
                          className="flex flex-col gap-1 p-2 rounded-lg shadow-lg"
                          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', position: 'absolute', right: 0, top: -4, zIndex: 50, minWidth: 130 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {([
                            { key: 'working' as const, label: 'Working', color: 'var(--text)' },
                            { key: 'pondering' as const, label: 'Pondering', color: 'var(--text)' },
                            { key: 'completed' as const, label: 'Completed', color: 'var(--accent)' },
                            { key: 'dismiss' as const, label: 'Dismiss', color: 'var(--text-muted)' },
                          ]).map((s) => (
                            <button
                              key={s.key}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (s.key === 'dismiss') {
                                  if (item.type === 'alert') dismissAlert(item.id);
                                  else dismissItem(item.id);
                                  setStageMenuId(null);
                                } else {
                                  setStage(item.id, s.key);
                                }
                              }}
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
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {/* Queue button — only show if not already staged */}
                          {!(item.stage || stagedIds.has(item.id)) && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setStage(item.id, 'working'); }}
                              disabled={stagingId === item.id}
                              className="px-2 py-0.5 rounded text-[10px] font-semibold transition-all"
                              style={{
                                background: 'var(--accent)',
                                color: '#fff',
                                border: 'none',
                                cursor: 'pointer',
                                opacity: stagingId === item.id ? 0.5 : 1,
                              }}
                              title="Queue — move to Working"
                            >
                              {stagingId === item.id ? '...' : 'Queue'}
                            </button>
                          )}
                          {/* More options (stage picker) */}
                          <button
                            onClick={(e) => { e.stopPropagation(); setStageMenuId(item.id); }}
                            className="p-1 rounded transition-all"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                            title="More options"
                          >
                            <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                              <circle cx="3" cy="7" r="1" fill="currentColor" />
                              <circle cx="7" cy="7" r="1" fill="currentColor" />
                              <circle cx="11" cy="7" r="1" fill="currentColor" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* List footer */}
        <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', background: 'color-mix(in srgb, var(--bg-card) 80%, var(--bg))' }}>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {displayItems.length} {displayItems.length === 1 ? 'item' : 'items'}
            {activeTab === 'queued' && queueLimit > 0 && sorted.length > queueLimit && (
              <> of {sorted.length}</>
            )}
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
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', background: 'color-mix(in srgb, var(--bg-card) 80%, var(--bg))' }}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                  {selected.projectName}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {selected.type === 'alert' ? 'Cost Alert' : selected.type === 'error' ? 'Error' : selected.type === 'fanmail' ? 'Fan Mail' : selected.type === 'support' ? 'Support request' : selected.type === 'email' ? 'Email' : 'Feedback'} &middot; {new Date(selected.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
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
              {/* Bug/Feature badge */}
              {selected.type === 'feedback' && selected.category && (
                <div className="flex items-center gap-2">
                  {selected.category === 'bug' ? (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1" style={{ background: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' }}>
                      <svg width="11" height="11" viewBox="0 0 10 10" fill="none"><circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1.2" /><path d="M5 3v2.5M5 7h.005" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
                      Bug
                    </span>
                  ) : (selected.category === 'feature_request' || selected.category === 'ux_issue') ? (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1" style={{ background: 'var(--tag-bg)', color: 'var(--accent)' }}>
                      <svg width="11" height="11" viewBox="0 0 10 10" fill="none"><path d="M5 1l1.2 2.4L9 3.9 7 5.8l.5 2.7L5 7.2 2.5 8.5 3 5.8 1 3.9l2.8-.5L5 1z" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" fill="none" /></svg>
                      Feature
                    </span>
                  ) : (
                    <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: 'var(--pill-gray-bg)', color: 'var(--pill-gray-text)' }}>
                      {selected.category}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Detail body — scrollable */}
            <div className="flex-1 overflow-y-auto" style={{ padding: '16px 20px' }}>
              {/* Original message / task detail */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                  >
                    {selected.type === 'email'
                      ? ((selected.metadata as any)?.from?.[0]?.toUpperCase() || 'E')
                      : (selected.subscriptions[0]?.name?.[0]?.toUpperCase() || (selected.type === 'support' ? 'S' : 'F'))}
                  </div>
                  <div>
                    <span className="text-sm font-medium">
                      {selected.type === 'email'
                        ? ((selected.metadata as any)?.from || 'Unknown sender')
                        : (selected.subscriptions[0]?.name || (selected.type === 'support' ? 'Support request' : 'Anonymous feedback'))}
                    </span>
                    {selected.type !== 'email' && selected.subscriptions[0]?.email && (
                      <span className="text-[11px] ml-2" style={{ color: 'var(--text-muted)' }}>
                        {selected.subscriptions[0].email}
                      </span>
                    )}
                  </div>
                </div>
                {selected.type === 'email' && (selected.metadata as any)?.subject && (
                  <div className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
                    Subject: {(selected.metadata as any).subject}
                  </div>
                )}
                <div
                  className="text-sm leading-relaxed rounded-xl px-4 py-3"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', whiteSpace: 'pre-wrap' }}
                >
                  {selected.responses.primary}
                </div>

                {/* Attached screenshot */}
                {selected.screenshotUrl && (
                  <div className="mt-3">
                    <a href={selected.screenshotUrl} target="_blank" rel="noopener noreferrer">
                      <img
                        src={selected.screenshotUrl}
                        alt="Attached screenshot"
                        className="rounded-lg"
                        style={{ maxWidth: '100%', maxHeight: 240, border: '1px solid var(--border)', cursor: 'pointer' }}
                      />
                    </a>
                  </div>
                )}

                {/* AI image analysis */}
                {selected.imageAnalysis && (
                  <div
                    className="mt-3 text-xs leading-relaxed rounded-lg px-3 py-2"
                    style={{ background: 'var(--tag-bg)', border: '1px solid var(--border)' }}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                        {String.fromCodePoint(0x1F50D)} AI Screenshot Analysis
                      </span>
                    </div>
                    <div style={{ color: 'var(--text-muted)' }}>{selected.imageAnalysis}</div>
                  </div>
                )}
              </div>

              {selected.type === 'error' && (
                <div className="mb-4 flex flex-col gap-2">
                  {(selected.occurrences ?? 0) > 0 && (
                    <div className="text-[12px] flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                      <span className="font-medium" style={{ color: 'var(--pill-red-text)' }}>
                        Seen {selected.occurrences} time{selected.occurrences !== 1 ? 's' : ''}
                      </span>
                      {selected.lastSeenAt && (
                        <span>&middot; Last: {timeAgo(selected.lastSeenAt)}</span>
                      )}
                      <span>&middot; First: {timeAgo(selected.createdAt)}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {(selected.responses as any).pageUrl && (
                      <span className="text-[11px] px-2 py-1 rounded" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                        {(selected.responses as any).pageUrl}
                      </span>
                    )}
                    <span className="text-[11px] px-2 py-1 rounded" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                      {(selected.responses as any).errorType === 'network'
                        ? `Network Error${(selected.responses as any).statusCode ? ` (${(selected.responses as any).statusCode})` : ''}`
                        : 'JS Error'}
                    </span>
                    {(selected.responses as any).browser && (
                      <span className="text-[11px] px-2 py-1 rounded" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                        {(selected.responses as any).browser}
                      </span>
                    )}
                  </div>
                  {(selected.responses as any).stackTrace && (
                    <details>
                      <summary className="text-[11px] font-medium cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                        Stack trace
                      </summary>
                      <pre className="text-[11px] mt-1 p-3 rounded-lg overflow-x-auto" style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        fontFamily: 'ui-monospace, monospace',
                        whiteSpace: 'pre-wrap',
                        maxHeight: 300,
                        overflowY: 'auto',
                        lineHeight: 1.6,
                      }}>
                        {(selected.responses as any).stackTrace}
                      </pre>
                    </details>
                  )}
                </div>
              )}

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
                              <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'var(--pill-blue-bg)', color: 'var(--pill-blue-text)' }}>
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
            <div style={{ borderTop: '1px solid var(--border)', background: 'color-mix(in srgb, var(--bg-card) 80%, var(--bg))' }}>
              {selected.type === 'alert' || selected.type === 'error' ? (
                <div style={{ padding: '12px 24px' }} className="flex items-center gap-3">
                  <button
                    onClick={() => dismissAlert(selected.id)}
                    className="px-5 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2"
                    style={{
                      background: 'var(--pill-red-bg)',
                      color: 'var(--pill-red-text)',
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
                    onClick={() => setStage(selected.id, 'working')}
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
                  {selected.type === 'alert' && (
                    <a
                      href="/dashboard?tab=costs"
                      className="text-[12px] font-medium no-underline ml-auto"
                      style={{ color: 'var(--accent)' }}
                    >
                      View Costs Dashboard &rarr;
                    </a>
                  )}
                </div>
              ) : selected.type === 'email' ? (
                <div style={{ padding: '12px 24px' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
                      <path d="M1 3.5L7 8L13 3.5" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      <rect x="1" y="2" width="12" height="10" rx="2" stroke="var(--text-muted)" strokeWidth="1.2" />
                    </svg>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Replying to <span className="font-medium" style={{ color: 'var(--text)' }}>{(selected.metadata as any)?.from || 'unknown'}</span>
                    </span>
                    {emailSent && (
                      <span className="text-[11px] font-medium ml-auto" style={{ color: 'var(--pill-green-text)' }}>
                        Sent &amp; completed
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                          sendComment();
                        }
                      }}
                      placeholder="Write your reply... (Cmd+Enter to send)"
                      rows={3}
                      className="flex-1 text-sm rounded-lg resize-none"
                      style={{
                        padding: '10px 12px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-card)',
                        outline: 'none',
                        fontFamily: 'inherit',
                      }}
                    />
                    <button
                      onClick={sendComment}
                      disabled={sendingComment || !commentText.trim()}
                      className="self-end px-4 py-2.5 rounded-lg text-sm font-medium text-white flex items-center gap-2"
                      style={{
                        background: commentText.trim() ? 'var(--accent)' : '#ccc',
                        border: 'none',
                        cursor: commentText.trim() ? 'pointer' : 'default',
                        opacity: sendingComment ? 0.5 : 1,
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M1 7h10M8 4l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {sendingComment ? 'Sending...' : 'Send'}
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ padding: '12px 24px' }}>
                  {/* Stage controls for queued items */}
                  {selected.stage || stagedIds.has(selected.id) ? (
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Stage:</span>
                      {STAGES.map((s) => {
                        const isActive = (selected.stage || 'working') === s.key;
                        return (
                          <button
                            key={s.key}
                            onClick={() => {
                              if (!isActive) {
                                fetch('/api/v1/stage', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ feedbackId: selected.id, stage: s.key }),
                                }).then((res) => { if (res.ok) router.refresh(); });
                              }
                            }}
                            className="text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-all"
                            style={{
                              background: isActive ? s.bg : 'transparent',
                              color: isActive ? s.color : 'var(--text-muted)',
                              border: isActive ? `1px solid ${s.color}30` : '1px solid var(--border)',
                              cursor: isActive ? 'default' : 'pointer',
                            }}
                          >
                            {s.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 mb-3">
                      <button
                        onClick={() => dismissItem(selected.id)}
                        className="px-5 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2"
                        style={{
                          background: 'var(--pill-red-bg)',
                          color: 'var(--pill-red-text)',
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
                        onClick={() => setStage(selected.id, 'working')}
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
                        {stagingId === selected.id ? 'Queueing...' : 'Queue'}
                      </button>
                    </div>
                  )}

                  {/* Note input with drag-and-drop image */}
                  <div
                    style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                  >
                    {/* Pending image preview */}
                    {pendingImageUrl && (
                      <div className="relative inline-block mb-2">
                        <img
                          src={pendingImageUrl}
                          alt="Pending upload"
                          className="rounded-lg"
                          style={{ maxWidth: 200, maxHeight: 120, border: '1px solid var(--border)', objectFit: 'cover' }}
                        />
                        <button
                          onClick={() => setPendingImageUrl(null)}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px]"
                          style={{ background: 'var(--pill-red-text)', border: 'none', cursor: 'pointer', lineHeight: 1 }}
                        >
                          &times;
                        </button>
                      </div>
                    )}
                    <div
                      className="flex gap-2 rounded-lg transition-all"
                      style={{
                        border: dragOver ? '2px dashed var(--accent)' : 'none',
                        padding: dragOver ? 6 : 0,
                        background: dragOver ? 'var(--accent-light)' : 'transparent',
                      }}
                    >
                      <textarea
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                            e.preventDefault();
                            sendComment();
                          }
                        }}
                        placeholder={dragOver ? 'Drop image here...' : 'Add a note... (Cmd+Enter)'}
                        rows={2}
                        className="flex-1 text-sm rounded-lg resize-none"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid var(--border)',
                          background: 'var(--bg-card)',
                          outline: 'none',
                          fontFamily: 'inherit',
                        }}
                      />
                      <div className="flex flex-col gap-1.5 self-end">
                        {/* Image upload button */}
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingImage}
                          title="Attach image"
                          className="px-2.5 py-2 rounded-lg flex items-center justify-center"
                          style={{
                            background: 'var(--bg)',
                            border: '1px solid var(--border)',
                            cursor: uploadingImage ? 'wait' : 'pointer',
                            color: 'var(--text-muted)',
                            opacity: uploadingImage ? 0.5 : 1,
                          }}
                        >
                          {uploadingImage ? (
                            <span className="text-[10px]">...</span>
                          ) : (
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                              <rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.2" />
                              <circle cx="4.5" cy="4.5" r="1.2" stroke="currentColor" strokeWidth="1" />
                              <path d="M1.5 10l3-3 2 2 3-3 3 3" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileSelect}
                          style={{ display: 'none' }}
                        />
                        {/* Send button */}
                        <button
                          onClick={sendComment}
                          disabled={sendingComment || (!commentText.trim() && !pendingImageUrl)}
                          className="px-3 py-2 rounded-lg text-sm font-medium text-white flex items-center gap-1.5"
                          style={{
                            background: (commentText.trim() || pendingImageUrl) ? 'var(--accent)' : '#ccc',
                            border: 'none',
                            cursor: (commentText.trim() || pendingImageUrl) ? 'pointer' : 'default',
                            opacity: sendingComment ? 0.5 : 1,
                          }}
                        >
                          {sendingComment ? '...' : (
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                              <path d="M1 1l10 5-10 5V7l6-1-6-1V1z" fill="currentColor" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                    {!dragOver && (
                      <span className="text-[10px] mt-1.5 block" style={{ color: 'var(--text-muted)', opacity: 0.5 }}>
                        Drop an image or click the photo icon to attach
                      </span>
                    )}
                  </div>

                  {/* Assign to member */}
                  <div className="flex items-center gap-2 mt-3" style={{ borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
                      <circle cx="8" cy="5" r="3" stroke="#6B6560" strokeWidth="1.3" />
                      <path d="M2.5 14c0-3 2.5-5 5.5-5s5.5 2 5.5 5" stroke="#6B6560" strokeWidth="1.3" strokeLinecap="round" />
                    </svg>
                    <span className="text-xs font-medium" style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Assign to</span>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          assignToMember(selected.id, e.target.value);
                          e.target.value = '';
                        }
                      }}
                      disabled={assigningId === selected.id}
                      className="text-xs rounded-lg flex-1"
                      style={{
                        border: '1px solid var(--border)',
                        padding: '6px 8px',
                        background: 'var(--bg-card)',
                        color: 'var(--text)',
                        cursor: 'pointer',
                        opacity: assigningId === selected.id ? 0.5 : 1,
                      }}
                    >
                      <option value="">{assigningId === selected.id ? 'Assigning...' : 'Select a team member...'}</option>
                      {members
                        .filter((m) => m.projectId === selected.projectId)
                        .filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name || m.email}
                          </option>
                        ))}
                    </select>
                  </div>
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
