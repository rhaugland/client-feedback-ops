'use client';

import { useState, useRef } from 'react';

interface StageItem {
  id: string;
  projectName: string;
  type: string;
  category: string | null;
  supportCategory: string | null;
  responses: { primary: string };
  votes: number;
  tags: string[];
  comments: { id: string; author: string; body: string; imageUrl?: string | null; visibleToSubmitter?: boolean; createdAt: string }[];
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
  const [commentsOpenId, setCommentsOpenId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [localComments, setLocalComments] = useState<Record<string, StageItem['comments']>>({});
  const [movedIds, setMovedIds] = useState<Set<string>>(new Set());
  const [movingId, setMovingId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const items = initialItems.filter((item) => !movedIds.has(item.id));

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

  async function sendComment(item: StageItem) {
    if ((!commentText.trim() && !pendingImageUrl) || sendingComment) return;
    setSendingComment(true);
    try {
      const res = await fetch(`/api/v1/feedback/${item.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: 'You',
          body: commentText.trim() || (pendingImageUrl ? '(image)' : ''),
          imageUrl: pendingImageUrl || undefined,
        }),
      });
      if (res.ok) {
        const newComment = {
          id: Date.now().toString(),
          author: 'You',
          body: commentText.trim() || (pendingImageUrl ? '(image)' : ''),
          imageUrl: pendingImageUrl,
          visibleToSubmitter: false,
          createdAt: new Date().toISOString(),
        };
        setLocalComments((prev) => ({
          ...prev,
          [item.id]: [...(prev[item.id] || item.comments), newComment],
        }));
        setCommentText('');
        setPendingImageUrl(null);
        setEmailSent(true);
        setTimeout(() => setEmailSent(false), 3000);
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

  const stageOptions = [
    { key: 'pondering', label: 'Pondering' },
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
            const internalComments = comments.filter((c) => !c.visibleToSubmitter);
            const commentCount = internalComments.length;
            const typeColor = item.type === 'support' ? '#6B8FBF' : item.type === 'alert' ? '#C07A6E' : 'var(--accent)';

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
                    setPendingImageUrl(null);
                  }}
                  className="w-full text-left p-5"
                  style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#F0EBFF', color: '#7C3AED' }}>
                      {item.projectName}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: item.type === 'alert' ? '#FAEDEB' : item.type === 'support' ? '#F0F4F9' : '#F3F4F6', color: item.type === 'alert' ? '#C07A6E' : item.type === 'support' ? '#6B8FBF' : '#6B7280' }}>
                      {item.type === 'alert' ? 'Cost Alert' : item.type === 'support' ? 'Support' : 'Feedback'}
                    </span>
                    {item.category && item.type === 'feedback' && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#F0EBFF', color: '#7C3AED' }}>
                        {item.category}
                      </span>
                    )}
                    {item.supportCategory && item.type === 'support' && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#F0F4F9', color: '#6B8FBF' }}>
                        {item.supportCategory}
                      </span>
                    )}
                    {stage === 'completed' && item.completedStageAt && (
                      <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        Removes {new Date(new Date(item.completedStageAt).getTime() + 72 * 60 * 60 * 1000).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                      </span>
                    )}

                    {/* Comment count badge */}
                    {commentCount > 0 && !isExpanded && (
                      <span
                        className="flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{ background: 'var(--border)', color: 'var(--text-muted)' }}
                      >
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M1 1.5h8v5H4l-3 2V1.5z" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {commentCount}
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
                  <p className="text-sm mb-1" style={{ whiteSpace: 'pre-wrap' }}>{item.responses.primary}</p>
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
                    {/* Comments toggle */}
                    <button
                      onClick={() => setCommentsOpenId(commentsOpenId === item.id ? null : item.id)}
                      className="w-full flex items-center gap-2 px-5 py-3"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', borderBottom: commentsOpenId === item.id ? '1px solid var(--border)' : 'none' }}
                    >
                      <span className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        Comments{commentCount > 0 ? ` (${commentCount})` : ''}
                      </span>
                      <svg
                        width="10" height="10" viewBox="0 0 10 10" fill="none"
                        style={{ transform: commentsOpenId === item.id ? 'rotate(180deg)' : '', transition: 'transform 0.15s' }}
                      >
                        <path d="M2.5 3.5L5 6.5L7.5 3.5" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>

                    {commentsOpenId === item.id && (
                      <>
                        {/* Internal comments thread */}
                        {internalComments.length > 0 && (
                          <div className="px-5 pt-4 flex flex-col gap-3">
                            <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
                              Internal Notes ({internalComments.length})
                            </span>
                            {internalComments.map((c) => (
                              <div key={c.id} className="flex gap-2">
                                <div
                                  className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0"
                                  style={{ background: 'var(--accent)', color: '#fff' }}
                                >
                                  {c.author?.[0]?.toUpperCase() || '?'}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-0.5">
                                    <span className="text-[11px] font-medium">{c.author}</span>
                                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{timeAgo(c.createdAt)}</span>
                                  </div>
                                  {c.body && c.body !== '(image)' && (
                                    <p className="text-[12px] leading-relaxed" style={{ whiteSpace: 'pre-wrap' }}>{c.body}</p>
                                  )}
                                  {c.imageUrl && (
                                    <a href={c.imageUrl} target="_blank" rel="noopener noreferrer" className="block mt-1.5">
                                      <img
                                        src={c.imageUrl}
                                        alt="Attachment"
                                        className="rounded-lg"
                                        style={{ maxWidth: 300, maxHeight: 200, border: '1px solid var(--border)', objectFit: 'cover' }}
                                      />
                                    </a>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Comment input with drag-and-drop */}
                        <div
                          className="px-5 py-4"
                          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                          onDragLeave={() => setDragOver(false)}
                          onDrop={handleDrop}
                        >
                          {emailSent && expandedId === item.id && (
                            <div className="flex items-center gap-1.5 mb-2">
                              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                <circle cx="6" cy="6" r="5" stroke="var(--accent)" strokeWidth="1.2" />
                                <path d="M3.5 6.5L5 8L8.5 4" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              <span className="text-[11px] font-medium" style={{ color: 'var(--accent)' }}>
                                Note added
                              </span>
                            </div>
                          )}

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
                                style={{ background: '#C07A6E', border: 'none', cursor: 'pointer', lineHeight: 1 }}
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
                                  sendComment(item);
                                }
                              }}
                              placeholder={dragOver ? 'Drop image here...' : 'Add internal note... (Cmd+Enter)'}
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
                                onClick={() => sendComment(item)}
                                disabled={sendingComment || (!commentText.trim() && !pendingImageUrl)}
                                className="px-4 py-2 rounded-lg text-sm font-medium text-white flex items-center gap-1.5"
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
                      </>
                    )}

                    {/* Move to another stage */}
                    <div className="px-5 py-3 flex items-center gap-2" style={{ borderTop: '1px solid var(--border)', background: 'color-mix(in srgb, var(--bg) 50%, transparent)' }}>
                      <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Move to:</span>
                      {stageOptions.map((s) => (
                        <button
                          key={s.key}
                          onClick={() => moveStage(item.id, s.key)}
                          disabled={movingId === item.id}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all"
                          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)', opacity: movingId === item.id ? 0.5 : 1 }}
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
