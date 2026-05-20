'use client';

import { useState, useRef, useEffect } from 'react';

const SUGGESTIONS = [
  "Ship it, then fix it.",
  "Progress over perfection.",
  "One inbox to rule them all.",
  "Build what matters.",
  "Stay curious, stay shipping.",
  "Make it work, make it right, make it fast.",
  "Done is better than perfect.",
  "Small wins compound.",
  "Trust the process.",
  "Today's effort, tomorrow's results.",
  "Be the signal, not the noise.",
  "Every expert was once a beginner.",
  "Iterate relentlessly.",
  "Simplify, then execute.",
  "Your only limit is your mind.",
];

export function Motto() {
  const [motto, setMotto] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('tc_motto');
    const savedAt = localStorage.getItem('tc_motto_at');
    if (saved && savedAt) {
      const elapsed = Date.now() - parseInt(savedAt, 10);
      if (elapsed < 24 * 60 * 60 * 1000) {
        setMotto(saved);
      } else {
        localStorage.removeItem('tc_motto');
        localStorage.removeItem('tc_motto_at');
      }
    }
  }, []);

  useEffect(() => {
    if (editing && inputRef.current) inputRef.current.focus();
  }, [editing]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    if (showSuggestions) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showSuggestions]);

  function save(value: string) {
    const trimmed = value.trim();
    setMotto(trimmed);
    setEditing(false);
    setShowSuggestions(false);
    if (trimmed) {
      localStorage.setItem('tc_motto', trimmed);
      localStorage.setItem('tc_motto_at', Date.now().toString());
    } else {
      localStorage.removeItem('tc_motto');
      localStorage.removeItem('tc_motto_at');
    }
  }

  function startEdit() {
    setDraft(motto);
    setEditing(true);
  }

  function pickSuggestion(s: string) {
    save(s);
  }

  if (editing) {
    return (
      <div className="flex items-center gap-1.5 relative" ref={dropdownRef}>
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save(draft);
            if (e.key === 'Escape') { setEditing(false); setShowSuggestions(false); }
          }}
          placeholder="Your motto of the day..."
          maxLength={80}
          className="text-[12px] px-2 py-1 rounded"
          style={{
            border: '1px solid var(--border)',
            background: 'var(--bg)',
            color: 'var(--text)',
            outline: 'none',
            width: 220,
            fontStyle: 'italic',
          }}
        />
        <button
          onClick={() => save(draft)}
          className="text-[10px] font-medium px-2 py-1 rounded"
          style={{ background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer' }}
        >
          Save
        </button>
        <button
          onClick={() => setShowSuggestions(!showSuggestions)}
          title="Suggestions"
          className="flex items-center justify-center"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2 }}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M8 2a5.5 5.5 0 00-2 10.63V14a1 1 0 001 1h2a1 1 0 001-1v-1.37A5.5 5.5 0 008 2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M6.5 15h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </button>
        {showSuggestions && (
          <div
            className="absolute left-0 top-full mt-1 z-[100] rounded-lg shadow-lg py-1 overflow-y-auto"
            style={{
              background: 'var(--bg-card, #fff)',
              border: '1px solid var(--border)',
              width: 280,
              maxHeight: 240,
            }}
          >
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => pickSuggestion(s)}
                className="w-full text-left px-3 py-2 text-[11px] transition-all"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text)',
                  fontStyle: 'italic',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-light, #F0EBFF)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                &ldquo;{s}&rdquo;
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (!motto) {
    return (
      <button
        onClick={startEdit}
        className="text-[11px] font-medium transition-all"
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text-muted)',
          opacity: 0.6,
          fontStyle: 'italic',
        }}
      >
        + add your motto of the day
      </button>
    );
  }

  return (
    <button
      onClick={startEdit}
      className="text-[12px] transition-all truncate"
      title="Click to edit motto"
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: 'var(--text-muted)',
        fontStyle: 'italic',
        maxWidth: 300,
      }}
    >
      &ldquo;{motto}&rdquo;
    </button>
  );
}
