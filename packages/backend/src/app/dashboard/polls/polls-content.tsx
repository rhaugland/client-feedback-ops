'use client';

import { useEffect, useState } from 'react';

interface PollOption {
  id: string;
  text: string;
  order: number;
  _count?: { votes: number };
  voteCount?: number;
}

interface PollVote {
  id: string;
  voterName: string | null;
  voterEmail: string | null;
  pollOptionId: string;
  createdAt: string;
}

interface Poll {
  id: string;
  question: string;
  slug: string;
  status: string;
  allowMultiple: boolean;
  expiresAt: string | null;
  createdAt: string;
  options: PollOption[];
  votes?: PollVote[];
  _count?: { votes: number };
}

interface Project {
  id: string;
  name: string;
}

function timeAgo(dateStr: string) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function PollsContent({ projects }: { projects: Project[] }) {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedPoll, setSelectedPoll] = useState<Poll | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [projectId, setProjectId] = useState(projects[0]?.id || '');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());
  const [pickerMonth, setPickerMonth] = useState(new Date().getMonth());
  const [pickerDay, setPickerDay] = useState<number | null>(null);
  const [pickerHour, setPickerHour] = useState(12);
  const [pickerMinute, setPickerMinute] = useState(0);
  const [pickerAmPm, setPickerAmPm] = useState<'AM' | 'PM'>('PM');
  const [notifyAfterDays, setNotifyAfterDays] = useState('');
  const [notifyAfterVotes, setNotifyAfterVotes] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [pollAccent, setPollAccent] = useState('');
  const [pollBg, setPollBg] = useState('');
  const [pollText, setPollText] = useState('');
  const [dragging, setDragging] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const fetchPolls = async () => {
    const res = await fetch('/api/v1/polls');
    const data = await res.json();
    setPolls(data);
    setLoading(false);
  };

  useEffect(() => { fetchPolls(); }, []);

  const createPoll = async () => {
    setCreateError('');
    const trimmedOptions = options.map((o) => o.trim()).filter(Boolean);
    if (!question.trim()) { setCreateError('Question is required'); return; }
    if (trimmedOptions.length < 2) { setCreateError('At least 2 options required'); return; }
    if (!projectId) { setCreateError('Please select a project'); return; }

    setCreating(true);
    try {
      const res = await fetch('/api/v1/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          question: question.trim(),
          options: trimmedOptions,
          allowMultiple,
          expiresAt: expiresAt || undefined,
          notifyAfterDays: notifyAfterDays || undefined,
          notifyAfterVotes: notifyAfterVotes || undefined,
          logoUrl: logoUrl || undefined,
          pollColors: (pollAccent || pollBg || pollText) ? { accent: pollAccent || undefined, bg: pollBg || undefined, text: pollText || undefined } : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowCreate(false);
        setQuestion('');
        setOptions(['', '']);
        setAllowMultiple(false);
        setExpiresAt('');
        setNotifyAfterDays('');
        setNotifyAfterVotes('');
        setLogoUrl('');
        setLogoPreview('');
        setPollAccent('');
        setPollBg('');
        setPollText('');
        fetchPolls();
        loadPollDetail(data.id);
      } else {
        setCreateError(data.error || 'Failed to create poll');
      }
    } catch {
      setCreateError('Failed to create poll');
    }
    setCreating(false);
  };

  const loadPollDetail = async (id: string) => {
    setDetailLoading(true);
    const res = await fetch(`/api/v1/polls/${id}`);
    const data = await res.json();
    setSelectedPoll(data);
    setDetailLoading(false);
  };

  const toggleStatus = async (poll: Poll) => {
    const newStatus = poll.status === 'active' ? 'closed' : 'active';
    await fetch(`/api/v1/polls/${poll.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    fetchPolls();
    if (selectedPoll?.id === poll.id) loadPollDetail(poll.id);
  };

  const deletePoll = async (id: string) => {
    if (!confirm('Delete this poll and all its votes?')) return;
    await fetch(`/api/v1/polls/${id}`, { method: 'DELETE' });
    setSelectedPoll(null);
    fetchPolls();
  };

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const extractColors = (imgSrc: string) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      // Sample pixels, skip transparent ones, bucket by color
      const buckets: Record<string, { r: number; g: number; b: number; count: number }> = {};
      for (let i = 0; i < data.length; i += 16) { // sample every 4th pixel
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 128) continue; // skip transparent
        // Quantize to reduce noise
        const qr = Math.round(r / 32) * 32;
        const qg = Math.round(g / 32) * 32;
        const qb = Math.round(b / 32) * 32;
        const key = `${qr},${qg},${qb}`;
        if (!buckets[key]) buckets[key] = { r: qr, g: qg, b: qb, count: 0 };
        buckets[key].count++;
      }
      const sorted = Object.values(buckets)
        .filter((b) => {
          // Filter out near-white and near-black
          const brightness = (b.r + b.g + b.b) / 3;
          return brightness > 30 && brightness < 235;
        })
        .sort((a, b) => b.count - a.count);
      const toHex = (c: { r: number; g: number; b: number }) =>
        '#' + [c.r, c.g, c.b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('');
      if (sorted.length > 0) setPollAccent(toHex(sorted[0]));
      // Use lightest significant color for background, darkest for text
      if (sorted.length > 1) {
        const byBrightness = [...sorted].sort((a, b) => (b.r + b.g + b.b) - (a.r + a.g + a.b));
        const light = byBrightness[0];
        // Make bg very light version of the lightest color
        setPollBg(toHex({ r: Math.min(255, light.r + 200), g: Math.min(255, light.g + 200), b: Math.min(255, light.b + 200) }));
        const dark = byBrightness[byBrightness.length - 1];
        setPollText(toHex({ r: Math.max(0, dark.r - 60), g: Math.max(0, dark.g - 60), b: Math.max(0, dark.b - 60) }));
      }
    };
    img.src = imgSrc;
  };

  const handleLogoDrop = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    // Preview immediately
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      setLogoPreview(src);
      extractColors(src);
    };
    reader.readAsDataURL(file);
    // Upload
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/v1/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.url) setLogoUrl(data.url);
    } catch {
      // Keep preview even if upload fails
    }
    setUploadingLogo(false);
  };

  // Detail view
  if (selectedPoll) {
    const totalVotes = selectedPoll.options.reduce((sum, o) => sum + (o._count?.votes || 0), 0);
    const pollUrl = `${appUrl}/p/${selectedPoll.slug}`;

    return (
      <div>
        <button
          onClick={() => setSelectedPoll(null)}
          className="text-sm mb-4"
          style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          &larr; Back to Polls
        </button>

        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          {selectedPoll.question}
        </h1>

        <div className="flex items-center gap-3 mb-6">
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{
              background: selectedPoll.status === 'active' ? '#22c55e20' : '#88888820',
              color: selectedPoll.status === 'active' ? '#22c55e' : '#888',
            }}
          >
            {selectedPoll.status === 'active' ? 'Active' : 'Closed'}
          </span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {totalVotes} vote{totalVotes !== 1 ? 's' : ''} &middot; Created {timeAgo(selectedPoll.createdAt)}
          </span>
        </div>

        {detailLoading ? (
          <div className="card p-8 text-center" style={{ color: 'var(--text-muted)' }}>Loading...</div>
        ) : (
          <div className="card p-5 mb-4">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {selectedPoll.options.map((option) => {
                const votes = option._count?.votes || 0;
                const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                return (
                  <div key={option.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{option.text}</span>
                      <span style={{ color: 'var(--text-muted)' }}>{pct}% ({votes})</span>
                    </div>
                    <div style={{ height: '8px', borderRadius: '4px', background: 'var(--bg-secondary, #f0f0f0)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', borderRadius: '4px', background: 'var(--accent, #9B7ED8)', transition: 'width 0.3s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {selectedPoll.votes && selectedPoll.votes.length > 0 && (
          <div className="card p-5 mb-4">
            <h3 className="text-sm font-semibold mb-3">Individual Votes</h3>
            <div style={{ maxHeight: '240px', overflowY: 'auto' }}>
              {selectedPoll.votes.map((vote) => {
                const option = selectedPoll.options.find((o) => o.id === vote.pollOptionId);
                return (
                  <div key={vote.id} className="flex items-center justify-between py-2" style={{ borderBottom: '1px solid var(--border-color, #eee)' }}>
                    <div>
                      <span className="text-sm">{vote.voterName || 'Anonymous'}</span>
                      {vote.voterEmail && (
                        <span className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>{vote.voterEmail}</span>
                      )}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {option?.text} &middot; {timeAgo(vote.createdAt)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="card p-5 mb-4">
          <h3 className="text-sm font-semibold mb-3">Actions</h3>
          <div className="flex gap-2">
            <button
              onClick={() => toggleStatus(selectedPoll)}
              className="text-sm px-4 py-2 rounded-lg"
              style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
            >
              {selectedPoll.status === 'active' ? 'Close Poll' : 'Reopen Poll'}
            </button>
            <button
              onClick={() => deletePoll(selectedPoll.id)}
              className="text-sm px-4 py-2 rounded-lg"
              style={{ background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer' }}
            >
              Delete
            </button>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-3">Share</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Link</label>
              <div className="flex gap-2 mt-1">
                <input readOnly value={pollUrl} className="text-sm flex-1 px-3 py-2 rounded-lg" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)' }} />
                <button onClick={() => navigator.clipboard.writeText(pollUrl)} className="text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}>Copy</button>
              </div>
            </div>
            <div>
              <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Email Template</label>
              <div className="flex gap-2 mt-1">
                <input readOnly value={`Hey! I'd love your input — ${selectedPoll.question} Vote here: ${pollUrl}`} className="text-sm flex-1 px-3 py-2 rounded-lg" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)' }} />
                <button onClick={() => navigator.clipboard.writeText(`Hey! I'd love your input — ${selectedPoll.question} Vote here: ${pollUrl}`)} className="text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}>Copy</button>
              </div>
            </div>
            <div>
              <label className="text-xs" style={{ color: 'var(--text-muted)' }}>SMS</label>
              <div className="flex gap-2 mt-1">
                <input readOnly value={`${selectedPoll.question} — Vote: ${pollUrl}`} className="text-sm flex-1 px-3 py-2 rounded-lg" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)' }} />
                <button onClick={() => navigator.clipboard.writeText(`${selectedPoll.question} — Vote: ${pollUrl}`)} className="text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}>Copy</button>
              </div>
            </div>
            <div>
              <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Embed</label>
              <div className="flex gap-2 mt-1">
                <input readOnly value={`<iframe src="${pollUrl}" width="400" height="300" frameborder="0"></iframe>`} className="text-sm flex-1 px-3 py-2 rounded-lg" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)' }} />
                <button onClick={() => navigator.clipboard.writeText(`<iframe src="${pollUrl}" width="400" height="300" frameborder="0"></iframe>`)} className="text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}>Copy</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // List view
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>Polls</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Create and share polls. See responses in real time.</p>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="text-sm px-4 py-2 rounded-lg font-medium"
          style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}
        >
          {showCreate ? 'Cancel' : 'Create Poll'}
        </button>
      </div>

      {showCreate && (
        <div className="card p-5 mb-6">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Project selector */}
            <div>
              <label className="text-sm font-medium">Project</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg text-sm"
                style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none', background: 'var(--bg, #fff)', cursor: 'pointer' }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">Question</label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={200}
                placeholder="What would you like to ask?"
                className="w-full mt-1 px-3 py-2 rounded-lg text-sm"
                style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none' }}
              />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{question.length}/200</span>
            </div>

            <div>
              <label className="text-sm font-medium">Options</label>
              {options.map((opt, i) => (
                <div key={i} className="flex gap-2 mt-1">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const next = [...options];
                      next[i] = e.target.value;
                      setOptions(next);
                    }}
                    placeholder={`Option ${i + 1}`}
                    className="flex-1 px-3 py-2 rounded-lg text-sm"
                    style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none' }}
                  />
                  {options.length > 2 && (
                    <button
                      onClick={() => setOptions(options.filter((_, j) => j !== i))}
                      className="text-xs px-2"
                      style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              {options.length < 5 && (
                <button
                  onClick={() => setOptions([...options, ''])}
                  className="text-xs mt-2"
                  style={{ color: 'var(--accent, #9B7ED8)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  + Add option
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={allowMultiple}
                onChange={(e) => setAllowMultiple(e.target.checked)}
                id="allowMultiple"
              />
              <label htmlFor="allowMultiple" className="text-sm">Allow multiple selections</label>
            </div>

            <div style={{ position: 'relative' }}>
              <label className="text-sm font-medium">Expires on (optional)</label>
              <button
                type="button"
                onClick={() => setShowDatePicker(!showDatePicker)}
                className="w-full mt-1 px-3 py-2 rounded-lg text-sm text-left"
                style={{ border: '1px solid var(--border-color, #e0e0e0)', background: 'var(--bg, #fff)', cursor: 'pointer', color: expiresAt ? 'inherit' : 'var(--text-muted, #999)' }}
              >
                {expiresAt ? new Date(expiresAt).toLocaleString() : 'Select date and time...'}
              </button>
              {expiresAt && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setExpiresAt(''); setPickerDay(null); setShowDatePicker(false); }}
                  className="text-xs"
                  style={{ position: 'absolute', right: '10px', top: '32px', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Clear
                </button>
              )}
              {showDatePicker && (() => {
                const daysInMonth = new Date(pickerYear, pickerMonth + 1, 0).getDate();
                const firstDay = new Date(pickerYear, pickerMonth, 1).getDay();
                const today = new Date();
                const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
                const days: (number | null)[] = [];
                for (let i = 0; i < firstDay; i++) days.push(null);
                for (let i = 1; i <= daysInMonth; i++) days.push(i);
                const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

                const applyDateTime = (day: number, hour: number, minute: number, ampm: 'AM' | 'PM') => {
                  let h = hour;
                  if (ampm === 'PM' && h !== 12) h += 12;
                  if (ampm === 'AM' && h === 12) h = 0;
                  const d = new Date(pickerYear, pickerMonth, day, h, minute);
                  setExpiresAt(d.toISOString());
                };

                return (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, zIndex: 50, marginTop: '4px',
                    background: 'var(--bg, #fff)', borderRadius: '12px', padding: '16px',
                    border: '1px solid var(--border-color, #e0e0e0)',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.12)', width: '320px',
                  }}>
                    {/* Month nav */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <button type="button" onClick={() => { if (pickerMonth === 0) { setPickerMonth(11); setPickerYear(pickerYear - 1); } else setPickerMonth(pickerMonth - 1); }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: '6px', color: 'var(--text-muted)' }}>
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      </button>
                      <span className="text-sm font-semibold">{monthNames[pickerMonth]} {pickerYear}</span>
                      <button type="button" onClick={() => { if (pickerMonth === 11) { setPickerMonth(0); setPickerYear(pickerYear + 1); } else setPickerMonth(pickerMonth + 1); }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: '6px', color: 'var(--text-muted)' }}>
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      </button>
                    </div>
                    {/* Week day headers */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '4px' }}>
                      {weekDays.map((d, i) => (
                        <div key={i} style={{ textAlign: 'center', fontSize: '11px', color: 'var(--text-muted)', padding: '4px 0', fontWeight: 600 }}>{d}</div>
                      ))}
                    </div>
                    {/* Days grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '14px' }}>
                      {days.map((day, i) => {
                        if (day === null) return <div key={i} />;
                        const isToday = todayKey === `${pickerYear}-${pickerMonth}-${day}`;
                        const isSelected = pickerDay === day;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => { setPickerDay(day); applyDateTime(day, pickerHour, pickerMinute, pickerAmPm); }}
                            style={{
                              width: '36px', height: '36px', borderRadius: '50%', border: isToday && !isSelected ? '1px solid var(--accent, #9B7ED8)' : 'none',
                              background: isSelected ? 'var(--accent, #9B7ED8)' : 'transparent',
                              color: isSelected ? '#fff' : 'inherit',
                              cursor: 'pointer', fontSize: '13px', fontWeight: isToday ? 600 : 400,
                              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto',
                            }}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                    {/* Time picker */}
                    <div style={{ borderTop: '1px solid var(--border-color, #eee)', paddingTop: '12px', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                      <select
                        value={pickerHour}
                        onChange={(e) => { const h = parseInt(e.target.value); setPickerHour(h); if (pickerDay) applyDateTime(pickerDay, h, pickerMinute, pickerAmPm); }}
                        style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid var(--border-color, #e0e0e0)', fontSize: '13px', background: 'var(--bg, #fff)', cursor: 'pointer' }}
                      >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                      <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>:</span>
                      <select
                        value={pickerMinute}
                        onChange={(e) => { const m = parseInt(e.target.value); setPickerMinute(m); if (pickerDay) applyDateTime(pickerDay, pickerHour, m, pickerAmPm); }}
                        style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid var(--border-color, #e0e0e0)', fontSize: '13px', background: 'var(--bg, #fff)', cursor: 'pointer' }}
                      >
                        {Array.from({ length: 12 }, (_, i) => i * 5).map((m) => (
                          <option key={m} value={m}>{m.toString().padStart(2, '0')}</option>
                        ))}
                      </select>
                      <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color, #e0e0e0)' }}>
                        <button type="button" onClick={() => { setPickerAmPm('AM'); if (pickerDay) applyDateTime(pickerDay, pickerHour, pickerMinute, 'AM'); }}
                          style={{ padding: '6px 10px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer', background: pickerAmPm === 'AM' ? 'var(--accent, #9B7ED8)' : 'var(--bg, #fff)', color: pickerAmPm === 'AM' ? '#fff' : 'inherit' }}>
                          AM
                        </button>
                        <button type="button" onClick={() => { setPickerAmPm('PM'); if (pickerDay) applyDateTime(pickerDay, pickerHour, pickerMinute, 'PM'); }}
                          style={{ padding: '6px 10px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer', background: pickerAmPm === 'PM' ? 'var(--accent, #9B7ED8)' : 'var(--bg, #fff)', color: pickerAmPm === 'PM' ? '#fff' : 'inherit' }}>
                          PM
                        </button>
                      </div>
                    </div>
                    {/* Done button */}
                    <button
                      type="button"
                      onClick={() => setShowDatePicker(false)}
                      className="w-full mt-3 text-sm py-2 rounded-lg font-medium"
                      style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}
                    >
                      Done
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Inbox notification triggers */}
            <div>
              <label className="text-sm font-medium">Inbox Notification (optional)</label>
              <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Get poll results sent to your inbox automatically.</p>
              <div className="flex gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      value={notifyAfterDays}
                      onChange={(e) => setNotifyAfterDays(e.target.value)}
                      placeholder="Days"
                      className="w-full px-3 py-2 rounded-lg text-sm"
                      style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none' }}
                    />
                    <span className="text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>days</span>
                  </div>
                </div>
                <div className="flex items-center text-xs" style={{ color: 'var(--text-muted)' }}>or</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      value={notifyAfterVotes}
                      onChange={(e) => setNotifyAfterVotes(e.target.value)}
                      placeholder="Votes"
                      className="w-full px-3 py-2 rounded-lg text-sm"
                      style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none' }}
                    />
                    <span className="text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>responses</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Logo & Branding */}
            <div>
              <label className="text-sm font-medium">Branding (optional)</label>
              <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Drop your logo to auto-extract colors, or set them manually.</p>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); const file = e.dataTransfer.files[0]; if (file) handleLogoDrop(file); }}
                onClick={() => { const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.onchange = (e) => { const file = (e.target as HTMLInputElement).files?.[0]; if (file) handleLogoDrop(file); }; input.click(); }}
                style={{
                  border: `2px dashed ${dragging ? 'var(--accent, #9B7ED8)' : 'var(--border-color, #e0e0e0)'}`,
                  borderRadius: '10px',
                  padding: logoPreview ? '12px' : '24px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: dragging ? 'var(--accent, #9B7ED8)10' : 'var(--bg-secondary, #f9f9f9)',
                  transition: 'all 0.15s ease',
                }}
              >
                {logoPreview ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img src={logoPreview} alt="Logo" style={{ maxHeight: '40px', maxWidth: '120px', objectFit: 'contain' }} />
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div className="text-xs" style={{ color: uploadingLogo ? 'var(--text-muted)' : '#22c55e' }}>
                        {uploadingLogo ? 'Uploading...' : 'Logo ready'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setLogoPreview(''); setLogoUrl(''); setPollAccent(''); setPollBg(''); setPollText(''); }}
                      className="text-xs"
                      style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ margin: '0 auto 8px', opacity: 0.4 }}>
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Drop logo here or click to browse
                    </div>
                  </div>
                )}
              </div>
              {/* Color swatches */}
              {(pollAccent || pollBg || pollText) && (
                <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Accent</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={pollAccent || '#9B7ED8'}
                        onChange={(e) => setPollAccent(e.target.value)}
                        style={{ width: '28px', height: '28px', border: 'none', padding: 0, cursor: 'pointer', borderRadius: '6px' }}
                      />
                      <input
                        type="text"
                        value={pollAccent}
                        onChange={(e) => setPollAccent(e.target.value)}
                        className="text-xs px-2 py-1 rounded"
                        style={{ width: '80px', border: '1px solid var(--border-color, #e0e0e0)', fontFamily: 'monospace' }}
                      />
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Background</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={pollBg || '#faf9f6'}
                        onChange={(e) => setPollBg(e.target.value)}
                        style={{ width: '28px', height: '28px', border: 'none', padding: 0, cursor: 'pointer', borderRadius: '6px' }}
                      />
                      <input
                        type="text"
                        value={pollBg}
                        onChange={(e) => setPollBg(e.target.value)}
                        className="text-xs px-2 py-1 rounded"
                        style={{ width: '80px', border: '1px solid var(--border-color, #e0e0e0)', fontFamily: 'monospace' }}
                      />
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Text</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={pollText || '#1a1a1a'}
                        onChange={(e) => setPollText(e.target.value)}
                        style={{ width: '28px', height: '28px', border: 'none', padding: 0, cursor: 'pointer', borderRadius: '6px' }}
                      />
                      <input
                        type="text"
                        value={pollText}
                        onChange={(e) => setPollText(e.target.value)}
                        className="text-xs px-2 py-1 rounded"
                        style={{ width: '80px', border: '1px solid var(--border-color, #e0e0e0)', fontFamily: 'monospace' }}
                      />
                    </div>
                  </div>
                </div>
              )}
              {/* Manual color toggle when no logo */}
              {!logoPreview && !pollAccent && (
                <button
                  type="button"
                  onClick={() => { setPollAccent('#9B7ED8'); setPollBg('#faf9f6'); setPollText('#1a1a1a'); }}
                  className="text-xs mt-2"
                  style={{ color: 'var(--accent, #9B7ED8)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  Set custom colors manually
                </button>
              )}
            </div>

            {createError && <div className="text-sm" style={{ color: '#dc2626' }}>{createError}</div>}

            <button
              onClick={createPoll}
              disabled={creating}
              className="text-sm px-4 py-2 rounded-lg font-medium"
              style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer', opacity: creating ? 0.6 : 1 }}
            >
              {creating ? 'Creating...' : 'Create Poll'}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card p-8 text-center" style={{ color: 'var(--text-muted)' }}>Loading...</div>
      ) : polls.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-3" style={{ opacity: 0.3 }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin: '0 auto' }}>
              <rect x="6" y="10" width="9" height="28" rx="3" stroke="var(--text-muted)" strokeWidth="2" />
              <rect x="19.5" y="18" width="9" height="20" rx="3" stroke="var(--text-muted)" strokeWidth="2" />
              <rect x="33" y="4" width="9" height="34" rx="3" stroke="var(--text-muted)" strokeWidth="2" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Create your first poll</h2>
          <p className="text-sm max-w-sm mx-auto mb-4" style={{ color: 'var(--text-muted)' }}>
            Create a poll, share it with a link, and watch responses come in.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="text-sm px-4 py-2 rounded-lg font-medium"
            style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            Create Poll
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {polls.map((poll) => (
            <button
              key={poll.id}
              onClick={() => loadPollDetail(poll.id)}
              className="card p-4 text-left w-full"
              style={{ border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <div>
                <div className="text-sm font-medium">
                  {poll.question.length > 60 ? poll.question.slice(0, 60) + '...' : poll.question}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{
                      background: poll.status === 'active' ? '#22c55e20' : '#88888820',
                      color: poll.status === 'active' ? '#22c55e' : '#888',
                    }}
                  >
                    {poll.status === 'active' ? 'Active' : 'Closed'}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {poll._count?.votes || 0} votes
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {timeAgo(poll.createdAt)}
                  </span>
                </div>
              </div>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ opacity: 0.3, flexShrink: 0 }}>
                <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
