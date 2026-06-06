'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface TicketStatus {
  message: string;
  position: number;
  total: number;
  stage: string;
  stageLabel: string;
  changelogResponse: string | null;
}

interface PortalBookProps {
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
  trackToken: string | null;
  weeks: string[]; // array of Monday dates, newest first: ["2026-05-19", "2026-05-12", ...]
  hideHeader?: boolean;
}

export function PortalBook({ project, accent, apiKey, trackToken, weeks, hideHeader }: PortalBookProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [summaries, setSummaries] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState<Record<number, boolean>>({});
  const [errors, setErrors] = useState<Record<number, boolean>>({});
  const [ticket, setTicket] = useState<TicketStatus | null>(null);

  // Swipe state
  const [touchStartX, setTouchStartX] = useState(0);
  const [touchDeltaX, setTouchDeltaX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const totalWeeks = weeks.length;

  // Fetch ticket status
  useEffect(() => {
    if (!trackToken) return;
    fetch(`/api/v1/portal/ticket-status?token=${encodeURIComponent(trackToken)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (data) setTicket(data); })
      .catch(() => {});
  }, [trackToken]);

  // Fetch summary for a week index
  const fetchSummary = useCallback(async (index: number) => {
    if (summaries[index] !== undefined || loading[index]) return;
    setLoading((prev) => ({ ...prev, [index]: true }));
    setErrors((prev) => ({ ...prev, [index]: false }));
    try {
      const res = await fetch('/api/v1/portal/weekly-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectKey: apiKey, weekStart: weeks[index] }),
      });
      if (!res.ok) throw new Error('Failed');
      const reader = res.body?.getReader();
      if (!reader) throw new Error('No reader');
      const decoder = new TextDecoder();
      let text = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setSummaries((prev) => ({ ...prev, [index]: text }));
      }
      setSummaries((prev) => ({ ...prev, [index]: text }));
    } catch {
      setErrors((prev) => ({ ...prev, [index]: true }));
    } finally {
      setLoading((prev) => ({ ...prev, [index]: false }));
    }
  }, [summaries, loading, apiKey, weeks]);

  // Fetch current week on mount and when index changes
  useEffect(() => {
    fetchSummary(currentIndex);
  }, [currentIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // Navigation
  function goTo(index: number) {
    if (index < 0 || index >= totalWeeks) return;
    setCurrentIndex(index);
  }

  // Keyboard navigation
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') goTo(currentIndex + 1); // older
      if (e.key === 'ArrowRight') goTo(currentIndex - 1); // newer
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIndex, totalWeeks]); // eslint-disable-line react-hooks/exhaustive-deps

  // Touch handlers for swipe
  function handleTouchStart(e: React.TouchEvent) {
    setTouchStartX(e.touches[0].clientX);
    setIsSwiping(true);
    setTouchDeltaX(0);
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (!isSwiping) return;
    const delta = e.touches[0].clientX - touchStartX;
    setTouchDeltaX(delta);
  }

  function handleTouchEnd() {
    if (!isSwiping) return;
    setIsSwiping(false);
    const threshold = (containerRef.current?.offsetWidth || 300) * 0.3;
    if (touchDeltaX > threshold) {
      // Swiped right = go forward (newer)
      goTo(currentIndex - 1);
    } else if (touchDeltaX < -threshold) {
      // Swiped left = go back (older)
      goTo(currentIndex + 1);
    }
    setTouchDeltaX(0);
  }

  // Format week label
  function weekLabel(index: number): string {
    if (index === 0) return 'This Week';
    const date = new Date(weeks[index] + 'T00:00:00Z');
    return `Week of ${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`;
  }

  // Render markdown-ish summary with styled sections
  function renderSummary(text: string) {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let key = 0;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        elements.push(<div key={key++} style={{ height: 8 }} />);
      } else if (trimmed.startsWith('[sentiment]') && trimmed.endsWith('[/sentiment]')) {
        const inner = trimmed.slice(11, -12);
        elements.push(
          <div key={key++} style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
            background: '#f2f3f8', borderRadius: 10, marginTop: 8, marginBottom: 8,
            border: '1px solid #dcdee5',
          }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#73778c', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Sentiment</span>
            <span style={{ fontSize: 18, letterSpacing: 4 }}>{inner}</span>
          </div>,
        );
      } else if (trimmed.startsWith('[stat]') && trimmed.endsWith('[/stat]')) {
        const inner = trimmed.slice(6, -7);
        elements.push(
          <div key={key++} style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px',
            background: accent + '10', borderRadius: 10, marginTop: 4, marginBottom: 8,
            border: `1px solid ${accent}25`,
          }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: accent }}>{inner}</span>
          </div>,
        );
      } else if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
        elements.push(
          <div key={key++} style={{
            fontSize: 11, fontWeight: 700, color: '#73778c', marginTop: 20, marginBottom: 8,
            letterSpacing: '1px', textTransform: 'uppercase',
          }}>
            {trimmed.replace(/\*\*/g, '')}
          </div>,
        );
      } else if (trimmed.startsWith('- ')) {
        const bulletText = trimmed.slice(2);
        elements.push(
          <div key={key++} style={{
            display: 'flex', gap: 10, padding: '8px 12px', marginBottom: 4,
            background: '#fff', borderRadius: 8, border: '1px solid #dcdee5',
          }}>
            <span style={{ color: accent, fontSize: 16, lineHeight: 1, flexShrink: 0, marginTop: 1 }}>&#x2022;</span>
            <span style={{ fontSize: 14, lineHeight: '1.5', color: '#3D3A36' }}>{bulletText}</span>
          </div>,
        );
      } else {
        elements.push(
          <p key={key++} style={{ fontSize: 15, lineHeight: '1.7', color: '#3D3A36', marginBottom: 6 }}>
            {trimmed}
          </p>,
        );
      }
    }
    return elements;
  }

  const swipeOffset = isSwiping ? touchDeltaX : 0;

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { overflow-x: hidden; }
        .pb-container { max-width: 640px; margin: 0 auto; padding: 32px 24px; min-height: 100vh; display: flex; flex-direction: column; }
        .pb-header { text-align: center; margin-bottom: 24px; flex-shrink: 0; }
        .pb-header-logo { height: 32px; margin-bottom: 10px; }
        .pb-header h1 { font-size: 22px; font-weight: 700; }

        .pb-ticket {
          border-radius: 12px; padding: 16px 20px; margin-bottom: 24px;
          background: #fff; border: 1px solid #dcdee5; border-left: 4px solid ${accent};
          flex-shrink: 0;
        }
        .pb-ticket.completed { border-left-color: #B4A0D6; background: #F3F0FA; }
        .pb-ticket-message { font-size: 14px; color: #3D3A36; margin-bottom: 8px; font-style: italic; }
        .pb-ticket-meta { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
        .pb-ticket-position { font-size: 13px; font-weight: 600; color: ${accent}; }
        .pb-ticket-stage { font-size: 13px; color: #73778c; }
        .pb-ticket-changelog { font-size: 13px; color: #B4A0D6; margin-top: 8px; }

        .pb-book-area {
          flex: 1; position: relative; overflow: hidden; touch-action: pan-y;
        }
        .pb-page {
          transition: ${isSwiping ? 'none' : 'transform 0.3s ease'};
          min-height: 300px;
        }
        .pb-week-label {
          font-size: 13px; font-weight: 600; text-transform: uppercase;
          letter-spacing: 1px; color: #73778c; margin-bottom: 20px;
        }
        .pb-content {
          background: #fff; border-radius: 12px; padding: 28px 24px;
          border: 1px solid #dcdee5; min-height: 200px;
          box-shadow: 0 1px 4px rgba(0,0,0,0.04);
        }

        .pb-nav {
          display: flex; align-items: center; justify-content: space-between;
          padding: 20px 0; flex-shrink: 0;
        }
        .pb-nav-btn {
          padding: 8px 16px; border-radius: 8px; border: 1px solid #dcdee5;
          background: #fff; font-size: 13px; font-weight: 600; color: #3D3A36;
          cursor: pointer; font-family: inherit; transition: all 0.15s;
        }
        .pb-nav-btn:hover:not(:disabled) { border-color: ${accent}; color: ${accent}; }
        .pb-nav-btn:disabled { opacity: 0.3; cursor: default; }
        .pb-nav-indicator { font-size: 12px; color: #B0ACA7; }

        .pb-skeleton { animation: pulse 1.5s ease-in-out infinite; background: #dcdee5; border-radius: 6px; }
        @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }

        .pb-error { text-align: center; padding: 24px; }
        .pb-error p { font-size: 14px; color: #73778c; margin-bottom: 12px; }
        .pb-retry-btn {
          padding: 8px 20px; border-radius: 8px; border: 1px solid ${accent};
          background: #fff; color: ${accent}; font-size: 13px; font-weight: 600;
          cursor: pointer; font-family: inherit;
        }
        .pb-retry-btn:hover { background: ${accent}; color: #fff; }

        .pb-footer { text-align: center; padding: 16px 0; font-size: 12px; color: #B0ACA7; flex-shrink: 0; }
        .pb-footer a { color: ${accent}; text-decoration: none; }
      `}</style>

      <div className="pb-container">
        {/* Header */}
        {!hideHeader && (
          <div className="pb-header">
            {project.logoUrl && <img src={project.logoUrl} alt="" className="pb-header-logo" />}
            <h1>{project.name}</h1>
          </div>
        )}

        {/* Ticket tracking banner */}
        {ticket && (
          <div className={`pb-ticket${ticket.stage === 'completed' ? ' completed' : ''}`}>
            <div className="pb-ticket-message">&ldquo;{ticket.message}{ticket.message.length >= 100 ? '...' : ''}&rdquo;</div>
            <div className="pb-ticket-meta">
              {ticket.stage === 'completed' ? (
                <span className="pb-ticket-position" style={{ color: '#B4A0D6' }}>Done!</span>
              ) : (
                <span className="pb-ticket-position">You&rsquo;re #{ticket.position} of {ticket.total} in line</span>
              )}
              <span className="pb-ticket-stage">{ticket.stageLabel}</span>
            </div>
            {ticket.stage === 'completed' && ticket.changelogResponse && (
              <div className="pb-ticket-changelog">{ticket.changelogResponse}</div>
            )}
          </div>
        )}

        {/* Swipeable book area */}
        <div
          ref={containerRef}
          className="pb-book-area"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="pb-page" style={{ transform: `translateX(${swipeOffset}px)` }}>
            <div className="pb-week-label">{weekLabel(currentIndex)}</div>
            <div className="pb-content">
              {loading[currentIndex] && !summaries[currentIndex] ? (
                // Skeleton loading
                <div>
                  <div className="pb-skeleton" style={{ height: 18, width: '90%', marginBottom: 12 }} />
                  <div className="pb-skeleton" style={{ height: 18, width: '75%', marginBottom: 12 }} />
                  <div className="pb-skeleton" style={{ height: 18, width: '60%', marginBottom: 24 }} />
                  <div className="pb-skeleton" style={{ height: 14, width: '40%', marginBottom: 12 }} />
                  <div className="pb-skeleton" style={{ height: 14, width: '80%', marginBottom: 8 }} />
                  <div className="pb-skeleton" style={{ height: 14, width: '70%', marginBottom: 8 }} />
                </div>
              ) : errors[currentIndex] ? (
                // Error state
                <div className="pb-error">
                  <p>We couldn&rsquo;t load this week&rsquo;s summary &mdash; try again.</p>
                  <button
                    className="pb-retry-btn"
                    onClick={() => {
                      setErrors((prev) => ({ ...prev, [currentIndex]: false }));
                      setSummaries((prev) => {
                        const next = { ...prev };
                        delete next[currentIndex];
                        return next;
                      });
                      fetchSummary(currentIndex);
                    }}
                  >
                    Retry
                  </button>
                </div>
              ) : summaries[currentIndex] !== undefined ? (
                // Rendered summary
                renderSummary(summaries[currentIndex])
              ) : null}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="pb-nav">
          <button
            className="pb-nav-btn"
            disabled={currentIndex >= totalWeeks - 1}
            onClick={() => goTo(currentIndex + 1)}
          >
            &larr; Older
          </button>
          <span className="pb-nav-indicator">
            Week {totalWeeks - currentIndex} of {totalWeeks}
          </span>
          <button
            className="pb-nav-btn"
            disabled={currentIndex <= 0}
            onClick={() => goTo(currentIndex - 1)}
          >
            Newer &rarr;
          </button>
        </div>

        {/* Footer */}
        <div className="pb-footer">
          Powered by <a href="https://isotropicbackend-production.up.railway.app">Isotropic</a>
        </div>
      </div>
    </>
  );
}
