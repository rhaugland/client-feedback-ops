'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface PlaybackState {
  trackName: string;
  artistName: string;
  albumArt: string;
  isPlaying: boolean;
  progressMs: number;
  durationMs: number;
}

export function SpotifyPlayer() {
  const [connected, setConnected] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [playback, setPlayback] = useState<PlaybackState | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  // Check connection on mount
  useEffect(() => {
    checkConnection();
  }, []);

  async function checkConnection() {
    try {
      const res = await fetch('/api/v1/spotify/token');
      const data = await res.json();
      setConnected(data.connected);
      if (data.connected) {
        setToken(data.accessToken);
      }
    } catch {
      setConnected(false);
    }
  }

  const fetchPlayback = useCallback(async (accessToken: string) => {
    try {
      const res = await fetch('https://api.spotify.com/v1/me/player', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.status === 204 || res.status === 202) {
        setPlayback(null);
        return;
      }
      if (!res.ok) {
        if (res.status === 401) {
          // Token expired, refresh
          const tokenRes = await fetch('/api/v1/spotify/token');
          const tokenData = await tokenRes.json();
          if (tokenData.connected) {
            setToken(tokenData.accessToken);
          } else {
            setConnected(false);
          }
        }
        return;
      }
      const data = await res.json();
      if (data.item) {
        setPlayback({
          trackName: data.item.name,
          artistName: data.item.artists?.map((a: any) => a.name).join(', ') || '',
          albumArt: data.item.album?.images?.[1]?.url || data.item.album?.images?.[0]?.url || '',
          isPlaying: data.is_playing,
          progressMs: data.progress_ms || 0,
          durationMs: data.item.duration_ms || 0,
        });
      }
    } catch {
      // silently fail
    }
  }, []);

  // Poll playback when connected and open
  useEffect(() => {
    if (token && connected) {
      fetchPlayback(token);
      pollRef.current = setInterval(() => fetchPlayback(token), 5000);
      return () => { if (pollRef.current) clearInterval(pollRef.current); };
    }
  }, [token, connected, fetchPlayback]);

  async function togglePlay() {
    if (!token || !playback) return;
    const endpoint = playback.isPlaying
      ? 'https://api.spotify.com/v1/me/player/pause'
      : 'https://api.spotify.com/v1/me/player/play';
    await fetch(endpoint, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
    });
    setPlayback((prev) => prev ? { ...prev, isPlaying: !prev.isPlaying } : null);
  }

  async function skipNext() {
    if (!token) return;
    await fetch('https://api.spotify.com/v1/me/player/next', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setTimeout(() => { if (token) fetchPlayback(token); }, 500);
  }

  async function skipPrev() {
    if (!token) return;
    await fetch('https://api.spotify.com/v1/me/player/previous', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setTimeout(() => { if (token) fetchPlayback(token); }, 500);
  }

  async function disconnect() {
    await fetch('/api/v1/spotify/disconnect', { method: 'POST' });
    setConnected(false);
    setToken(null);
    setPlayback(null);
    setOpen(false);
  }

  function formatTime(ms: number) {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }

  const progress = playback ? (playback.progressMs / playback.durationMs) * 100 : 0;

  // Don't render anything until we know connection status
  if (connected === null) return null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        title="Music"
        className="relative flex items-center justify-center rounded-lg transition-all"
        style={{
          width: 32,
          height: 32,
          border: 'none',
          cursor: 'pointer',
          background: open ? '#1DB95418' : 'transparent',
          color: connected && playback?.isPlaying ? '#1DB954' : 'var(--text-muted)',
          padding: 6,
        }}
      >
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.3" />
          <path d="M5 11V5l7 3-7 3z" fill="currentColor" />
        </svg>
        {connected && playback?.isPlaying && (
          <span
            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full"
            style={{ background: '#1DB954', border: '2px solid var(--bg)' }}
          />
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 z-[100] rounded-xl shadow-lg overflow-hidden"
          style={{
            width: 300,
            background: 'var(--card-bg, #FFFDF9)',
            border: '1px solid var(--border)',
          }}
        >
          {!connected ? (
            /* Connect state */
            <div className="p-6 text-center">
              <div className="mb-3">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" style={{ margin: '0 auto' }}>
                  <circle cx="12" cy="12" r="11" stroke="#1DB954" strokeWidth="1.5" />
                  <path d="M7 14.5c2.5-1.5 7-1.5 10 0" stroke="#1DB954" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M8.5 11.5c2-1.2 5.5-1.2 7.5 0" stroke="#1DB954" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M10 8.8c1.5-.8 4-.8 5 0" stroke="#1DB954" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
              <p className="text-sm font-semibold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
                Connect Spotify
              </p>
              <p className="text-[11px] mb-4" style={{ color: 'var(--text-muted)' }}>
                Control your music while you work
              </p>
              <a
                href="/api/v1/spotify/auth"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white no-underline"
                style={{ background: '#1DB954', cursor: 'pointer' }}
              >
                Connect
              </a>
            </div>
          ) : (
            /* Player state */
            <div>
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-2.5" style={{ borderBottom: '1px solid var(--border)' }}>
                <span className="text-[11px] font-semibold" style={{ color: '#1DB954' }}>
                  Spotify
                </span>
                <button
                  onClick={disconnect}
                  className="text-[10px] font-medium"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  Disconnect
                </button>
              </div>

              {!playback ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                    No active playback
                  </p>
                  <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
                    Start playing on any device to control it here
                  </p>
                </div>
              ) : (
                <div className="p-4">
                  {/* Track info */}
                  <div className="flex gap-3 mb-3">
                    {playback.albumArt && (
                      <img
                        src={playback.albumArt}
                        alt=""
                        className="rounded-lg flex-shrink-0"
                        style={{ width: 56, height: 56, objectFit: 'cover' }}
                      />
                    )}
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <p className="text-[13px] font-semibold truncate" style={{ color: 'var(--text)' }}>
                        {playback.trackName}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                        {playback.artistName}
                      </p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mb-2">
                    <div className="w-full rounded-full" style={{ height: 3, background: 'var(--border)' }}>
                      <div
                        className="rounded-full transition-all"
                        style={{ height: 3, width: `${progress}%`, background: '#1DB954' }}
                      />
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{formatTime(playback.progressMs)}</span>
                      <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{formatTime(playback.durationMs)}</span>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center justify-center gap-4">
                    <button
                      onClick={skipPrev}
                      className="flex items-center justify-center"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text)', padding: 4 }}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M12 3L6 8l6 5V3z" fill="currentColor" />
                        <rect x="3" y="3" width="2" height="10" rx="0.5" fill="currentColor" />
                      </svg>
                    </button>
                    <button
                      onClick={togglePlay}
                      className="flex items-center justify-center rounded-full"
                      style={{
                        width: 36,
                        height: 36,
                        background: '#1DB954',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#fff',
                      }}
                    >
                      {playback.isPlaying ? (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <rect x="3.5" y="2.5" width="3.5" height="11" rx="1" fill="currentColor" />
                          <rect x="9" y="2.5" width="3.5" height="11" rx="1" fill="currentColor" />
                        </svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <path d="M4.5 2.5L13 8L4.5 13.5V2.5z" fill="currentColor" />
                        </svg>
                      )}
                    </button>
                    <button
                      onClick={skipNext}
                      className="flex items-center justify-center"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text)', padding: 4 }}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M4 3l6 5-6 5V3z" fill="currentColor" />
                        <rect x="11" y="3" width="2" height="10" rx="0.5" fill="currentColor" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
