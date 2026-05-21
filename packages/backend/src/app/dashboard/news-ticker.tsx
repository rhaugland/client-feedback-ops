'use client';

import { useState, useEffect, useRef } from 'react';

type Feed = 'off' | 'news' | 'stocks' | 'sports';

interface TickerItem {
  title: string;
  url?: string;
}

const FEED_LABELS: Record<Feed, string> = {
  off: 'Off',
  news: 'World News',
  stocks: 'Stocks',
  sports: 'Sports',
};

const FEED_ICONS: Record<Feed, string> = {
  off: '',
  news: '',
  stocks: '',
  sports: '',
};

export function NewsTicker() {
  const [feed, setFeed] = useState<Feed>('off');
  const [items, setItems] = useState<TickerItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const tickerRef = useRef<HTMLDivElement>(null);

  // Load saved preference
  useEffect(() => {
    const saved = localStorage.getItem('tc_feed') as Feed | null;
    if (saved && saved !== 'off') setFeed(saved);
  }, []);

  // Close menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  // Fetch feed data
  useEffect(() => {
    if (feed === 'off') {
      setItems([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    async function fetchFeed() {
      try {
        const res = await fetch(`/api/v1/feed?type=${feed}`);
        if (!res.ok) throw new Error('Feed fetch failed');
        const data = await res.json();
        if (!cancelled) setItems(data.items || []);
      } catch {
        if (!cancelled) setItems([{ title: 'Unable to load feed' }]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchFeed();
    const interval = setInterval(fetchFeed, 5 * 60 * 1000); // refresh every 5 min
    return () => { cancelled = true; clearInterval(interval); };
  }, [feed]);

  function selectFeed(f: Feed) {
    setFeed(f);
    setMenuOpen(false);
    localStorage.setItem('tc_feed', f);
  }

  if (feed === 'off') {
    return (
      <div
        className="flex-shrink-0 flex items-center"
        style={{
          height: 28,
          paddingLeft: 12,
          borderBottom: '1px solid var(--border)',
          background: 'color-mix(in srgb, var(--bg) 92%, var(--accent))',
          position: 'relative',
          zIndex: 40,
          overflow: 'visible',
        }}
      >
        <div ref={menuRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-1.5 text-[10px] font-medium"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              opacity: 0.5,
            }}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="3" width="14" height="2" rx="1" fill="currentColor" />
              <rect x="1" y="7" width="14" height="2" rx="1" fill="currentColor" />
              <rect x="1" y="11" width="14" height="2" rx="1" fill="currentColor" />
            </svg>
            Live Feed
          </button>
          {menuOpen && (
            <div
              style={{
                position: 'fixed',
                top: (menuRef.current?.getBoundingClientRect().bottom ?? 0) + 4,
                left: menuRef.current?.getBoundingClientRect().left ?? 12,
                zIndex: 9999,
                background: 'var(--card-bg, #FFFDF9)',
                border: '1px solid var(--border)',
                minWidth: 140,
                borderRadius: 12,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                padding: '6px 0',
              }}
            >
              <div className="px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Live Feed
              </div>
              {(['news', 'stocks', 'sports'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => selectFeed(f)}
                  className="w-full text-left px-3 py-1.5 text-[11px] font-medium"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-light, #F0EBFF)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                >
                  {FEED_LABELS[f]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const tickerText = loading
    ? 'Loading...'
    : items.map((item) => item.title).join('  \u{2022}  ');

  return (
    <div
      className="flex-shrink-0 flex items-center gap-2"
      style={{
        height: 28,
        paddingLeft: 12,
        paddingRight: 12,
        borderBottom: '1px solid var(--border)',
        background: 'color-mix(in srgb, var(--bg) 92%, var(--accent))',
        position: 'relative',
        zIndex: 40,
        overflow: 'visible',
      }}
    >
      <div ref={menuRef} style={{ position: 'relative', flexShrink: 0 }}>
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex items-center gap-1.5 text-[10px] font-medium flex-shrink-0"
          style={{
            background: 'none',
            border: '1px solid var(--border)',
            cursor: 'pointer',
            color: 'var(--text-muted)',
            padding: '2px 10px',
            borderRadius: 9999,
            whiteSpace: 'nowrap',
          }}
        >
          {FEED_LABELS[feed]}
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
            <path d="M2 3l2 2 2-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {menuOpen && (
          <div
            style={{
              position: 'fixed',
              top: (menuRef.current?.getBoundingClientRect().bottom ?? 0) + 4,
              left: menuRef.current?.getBoundingClientRect().left ?? 12,
              zIndex: 9999,
              background: 'var(--card-bg, #FFFDF9)',
              border: '1px solid var(--border)',
              minWidth: 140,
              borderRadius: 12,
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
              padding: '6px 0',
            }}
          >
            <div className="px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Live Feed
            </div>
            {(['news', 'stocks', 'sports'] as const).map((f) => (
              <button
                key={f}
                onClick={() => selectFeed(f)}
                className="w-full text-left px-3 py-1.5 text-[11px] font-medium"
                style={{
                  background: f === feed ? 'var(--accent-light, #F0EBFF)' : 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: f === feed ? 'var(--accent)' : 'var(--text)',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-light, #F0EBFF)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = f === feed ? 'var(--accent-light, #F0EBFF)' : 'none')}
              >
                {FEED_LABELS[f]}
              </button>
            ))}
            <div style={{ borderTop: '1px solid var(--border)', margin: '4px 0' }} />
            <button
              onClick={() => selectFeed('off')}
              className="w-full text-left px-3 py-1.5 text-[11px] font-medium"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-light, #F0EBFF)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
            >
              Turn Off
            </button>
          </div>
        )}
      </div>

      {/* Scrolling ticker */}
      <div className="flex-1 overflow-hidden" style={{ maskImage: 'linear-gradient(to right, transparent, black 20px, black calc(100% - 20px), transparent)' }}>
        <div
          ref={tickerRef}
          className="whitespace-nowrap text-[11px]"
          style={{
            color: 'var(--text-muted)',
            animation: loading ? 'none' : 'ticker 480s linear infinite',
            display: 'inline-block',
          }}
        >
          {tickerText}
          {!loading && <span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{tickerText}</span>}
        </div>
      </div>

      <style>{`
        @keyframes ticker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
