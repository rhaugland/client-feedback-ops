'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

export function PipYoutube() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [videoId, setVideoId] = useState<string | null>(null);
  const [position, setPosition] = useState({ x: 20, y: 20 });
  const [size, setSize] = useState({ w: 400, h: 230 });
  const dragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  function extractVideoId(input: string): string | null {
    const trimmed = input.trim();
    // youtube.com/watch?v=ID
    const match1 = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    if (match1) return match1[1];
    // youtu.be/ID
    const match2 = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (match2) return match2[1];
    // youtube.com/embed/ID
    const match3 = trimmed.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    if (match3) return match3[1];
    // bare ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    return null;
  }

  function handleLoad() {
    const id = extractVideoId(url);
    if (id) {
      setVideoId(id);
      setUrl('');
    }
  }

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('input, button, iframe')) return;
    dragging.current = true;
    offset.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
    e.preventDefault();
  }, [position]);

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (!dragging.current) return;
      setPosition({
        x: Math.max(0, e.clientX - offset.current.x),
        y: Math.max(0, e.clientY - offset.current.y),
      });
    }
    function handleMouseUp() {
      dragging.current = false;
    }
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        title="Picture in Picture YouTube"
        style={{
          position: 'fixed',
          bottom: 20,
          left: 20,
          zIndex: 9999,
          width: 40,
          height: 40,
          borderRadius: 12,
          background: '#FF0000',
          color: '#fff',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.5 6.2c-.3-1-1-1.8-2-2C19.6 3.6 12 3.6 12 3.6s-7.6 0-9.5.5c-1 .3-1.7 1-2 2C0 8.1 0 12 0 12s0 3.9.5 5.8c.3 1 1 1.8 2 2 1.9.5 9.5.5 9.5.5s7.6 0 9.5-.5c1-.3 1.7-1 2-2 .5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.4 3.6-6.4 3.6z"/>
        </svg>
      </button>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      style={{
        position: 'fixed',
        left: position.x,
        top: position.y,
        width: size.w,
        zIndex: 9999,
        borderRadius: 12,
        overflow: 'hidden',
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        background: '#1a1a1a',
        cursor: dragging.current ? 'grabbing' : 'grab',
        userSelect: 'none',
      }}
    >
      {/* Title bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 10px',
        background: '#111',
      }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="#FF0000">
          <path d="M23.5 6.2c-.3-1-1-1.8-2-2C19.6 3.6 12 3.6 12 3.6s-7.6 0-9.5.5c-1 .3-1.7 1-2 2C0 8.1 0 12 0 12s0 3.9.5 5.8c.3 1 1 1.8 2 2 1.9.5 9.5.5 9.5.5s7.6 0 9.5-.5c1-.3 1.7-1 2-2 .5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.4 3.6-6.4 3.6z"/>
        </svg>
        <span style={{ fontSize: 11, color: '#888', flex: 1 }}>YouTube PiP</span>
        {/* Size toggle */}
        <button
          onClick={() => setSize((s) => s.w === 400 ? { w: 560, h: 315 } : { w: 400, h: 230 })}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666', padding: 2, display: 'flex' }}
          title="Toggle size"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <rect x="1" y="1" width="10" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
            <rect x="4" y="4" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </button>
        <button
          onClick={() => { setOpen(false); setVideoId(null); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666', padding: 2, fontSize: 14, lineHeight: 1, display: 'flex' }}
        >
          &times;
        </button>
      </div>

      {/* Video or URL input */}
      {videoId ? (
        <div style={{ position: 'relative' }}>
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
            width={size.w}
            height={size.h}
            style={{ display: 'block', border: 'none' }}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
          <button
            onClick={() => setVideoId(null)}
            style={{
              position: 'absolute', top: 6, right: 6,
              background: 'rgba(0,0,0,0.6)', color: '#fff',
              border: 'none', borderRadius: 6, cursor: 'pointer',
              fontSize: 10, padding: '3px 8px',
            }}
          >
            Change
          </button>
        </div>
      ) : (
        <div style={{ padding: 16 }}>
          <p style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>Paste a YouTube URL</p>
          <form onSubmit={(e) => { e.preventDefault(); handleLoad(); }} style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              autoFocus
              style={{
                flex: 1, padding: '8px 10px', borderRadius: 6,
                border: '1px solid #333', background: '#222', color: '#fff',
                fontSize: 12, outline: 'none', fontFamily: 'inherit',
              }}
            />
            <button
              type="submit"
              disabled={!url.trim()}
              style={{
                padding: '8px 14px', borderRadius: 6,
                background: '#FF0000', color: '#fff',
                border: 'none', cursor: 'pointer',
                fontSize: 12, fontWeight: 600,
                opacity: url.trim() ? 1 : 0.4,
              }}
            >
              Play
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
