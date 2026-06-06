'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

interface PollOption {
  id: string;
  text: string;
  order: number;
  voteCount?: number;
}

interface PollData {
  id: string;
  question: string;
  slug: string;
  status: string;
  allowMultiple: boolean;
  expiresAt: string | null;
  totalVotes: number;
  hasVoted: boolean;
  options: PollOption[];
  logoUrl: string | null;
  pollColors: { accent?: string; bg?: string; text?: string } | null;
  brandColors: { primary?: string; secondary?: string } | null;
}

export default function PublicPollPage() {
  const { slug } = useParams<{ slug: string }>();
  const [poll, setPoll] = useState<PollData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showIdentity, setShowIdentity] = useState(false);
  const [voterName, setVoterName] = useState('');
  const [voterEmail, setVoterEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [results, setResults] = useState<PollOption[] | null>(null);
  const [totalVotes, setTotalVotes] = useState(0);

  useEffect(() => {
    fetch(`/api/v1/polls/public/${slug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setPoll(data);
          if (data.hasVoted || data.status === 'closed') {
            setHasVoted(true);
            setResults(data.options);
            setTotalVotes(data.totalVotes);
          }
        }
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load poll');
        setLoading(false);
      });
  }, [slug]);

  const toggleOption = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (poll?.allowMultiple) {
        if (next.has(id)) next.delete(id);
        else next.add(id);
      } else {
        next.clear();
        next.add(id);
      }
      return next;
    });
  };

  const submitVote = async () => {
    if (selectedIds.size === 0 || !poll) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/polls/public/${slug}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          optionIds: Array.from(selectedIds),
          voterName: voterName.trim() || undefined,
          voterEmail: voterEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setHasVoted(true);
        setResults(data.options);
        setTotalVotes(data.totalVotes);
      } else {
        setError(data.error || 'Failed to submit vote');
      }
    } catch {
      setError('Failed to submit vote');
    }
    setSubmitting(false);
  };

  // Poll-level colors override project brand colors
  const accent = poll?.pollColors?.accent || poll?.brandColors?.primary || '#f05324';
  const bgColor = poll?.pollColors?.bg || '#faf9f6';
  const textColor = poll?.pollColors?.text || '#1a1a1a';

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#faf9f6', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <div style={{ color: '#999', fontSize: '14px' }}>Loading...</div>
      </div>
    );
  }

  if (error && !poll) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#faf9f6', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px', opacity: 0.3 }}>?</div>
          <div style={{ color: '#666', fontSize: '14px' }}>{error}</div>
        </div>
      </div>
    );
  }

  if (!poll) return null;

  const isClosed = poll.status === 'closed';

  return (
    <div style={{ minHeight: '100vh', background: bgColor, fontFamily: 'system-ui, -apple-system, sans-serif', padding: '40px 16px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        {/* Logo */}
        {poll.logoUrl && (
          <div style={{ marginBottom: '20px' }}>
            <img src={poll.logoUrl} alt="" style={{ maxHeight: '48px', maxWidth: '160px', objectFit: 'contain' }} />
          </div>
        )}

        <h1 style={{ fontSize: '22px', fontWeight: 700, color: textColor, marginBottom: '24px', lineHeight: 1.3 }}>
          {poll.question}
        </h1>

        {isClosed && !hasVoted && (
          <div style={{ padding: '12px 16px', background: '#f0f0f0', borderRadius: '8px', marginBottom: '20px', fontSize: '13px', color: '#666' }}>
            This poll has ended.
          </div>
        )}

        {hasVoted && (
          <div style={{ padding: '12px 16px', background: accent + '15', borderRadius: '8px', marginBottom: '20px', fontSize: '13px', color: accent }}>
            {isClosed ? 'This poll has ended.' : 'Thanks for voting!'}
          </div>
        )}

        {(hasVoted || isClosed) && results ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {results.map((option) => {
              const pct = totalVotes > 0 ? Math.round(((option.voteCount || 0) / totalVotes) * 100) : 0;
              return (
                <div key={option.id} style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', background: '#fff', border: '1px solid #e8e8e8' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: `${pct}%`, background: accent + '18', transition: 'width 0.5s ease' }} />
                  <div style={{ position: 'relative', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '14px', color: textColor }}>{option.text}</span>
                    <span style={{ fontSize: '13px', color: '#888', whiteSpace: 'nowrap', marginLeft: '12px' }}>
                      {pct}% <span style={{ fontSize: '11px' }}>({option.voteCount})</span>
                    </span>
                  </div>
                </div>
              );
            })}
            <div style={{ fontSize: '12px', color: '#999', textAlign: 'center', marginTop: '4px' }}>
              {totalVotes} vote{totalVotes !== 1 ? 's' : ''}
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
              {poll.options.map((option) => (
                <button
                  key={option.id}
                  onClick={() => toggleOption(option.id)}
                  style={{
                    padding: '12px 16px',
                    borderRadius: '10px',
                    border: selectedIds.has(option.id) ? `2px solid ${accent}` : '2px solid #e8e8e8',
                    background: selectedIds.has(option.id) ? accent + '10' : '#fff',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontSize: '14px',
                    color: textColor,
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <span style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: poll.allowMultiple ? '4px' : '50%',
                    border: selectedIds.has(option.id) ? `2px solid ${accent}` : '2px solid #ccc',
                    background: selectedIds.has(option.id) ? accent : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {selectedIds.has(option.id) && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                  {option.text}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowIdentity(!showIdentity)}
              style={{ background: 'none', border: 'none', color: '#999', fontSize: '12px', cursor: 'pointer', marginBottom: showIdentity ? '12px' : '20px', padding: 0 }}
            >
              {showIdentity ? 'Hide' : 'Add your name/email (optional)'}
            </button>
            {showIdentity && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
                <input
                  type="text"
                  placeholder="Name (optional)"
                  value={voterName}
                  onChange={(e) => setVoterName(e.target.value)}
                  style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #e0e0e0', fontSize: '14px', outline: 'none' }}
                />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={voterEmail}
                  onChange={(e) => setVoterEmail(e.target.value)}
                  style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #e0e0e0', fontSize: '14px', outline: 'none' }}
                />
              </div>
            )}

            <button
              onClick={submitVote}
              disabled={selectedIds.size === 0 || submitting}
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: '10px',
                border: 'none',
                background: selectedIds.size === 0 ? '#e0e0e0' : accent,
                color: selectedIds.size === 0 ? '#999' : '#fff',
                fontSize: '15px',
                fontWeight: 600,
                cursor: selectedIds.size === 0 ? 'default' : 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {submitting ? 'Voting...' : 'Vote'}
            </button>

            {error && (
              <div style={{ color: '#e53e3e', fontSize: '13px', marginTop: '12px', textAlign: 'center' }}>{error}</div>
            )}
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: '32px', fontSize: '11px', color: '#ccc' }}>
          Powered by Isotropic
        </div>
      </div>
    </div>
  );
}
