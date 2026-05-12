'use client';

import { useState } from 'react';

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

function getEmoji(avg: number): string {
  if (avg <= 0) return '\u{1F610}';
  return sentimentEmojis[Math.round(avg)] || '\u{1F610}';
}

interface ProjectSentiment {
  id: string;
  name: string;
  avg: number;
  count: number;
}

export function SentimentIndicator({
  overallAvg,
  projects,
}: {
  overallAvg: number;
  projects: ProjectSentiment[];
}) {
  const [open, setOpen] = useState(false);

  if (projects.every((p) => p.count === 0)) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-all"
        style={{
          background: open ? 'var(--accent-light)' : 'transparent',
          border: 'none',
          cursor: 'pointer',
        }}
      >
        <span className="text-base">{getEmoji(overallAvg)}</span>
        <span className="text-[12px] font-semibold" style={{ color: 'var(--text)' }}>
          {overallAvg.toFixed(1)}
        </span>
        <svg
          width="8" height="8" viewBox="0 0 8 8" fill="none"
          style={{ transform: open ? 'rotate(180deg)' : '', transition: 'transform 0.15s' }}
        >
          <path d="M1.5 3L4 5.5L6.5 3" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 z-50 rounded-lg shadow-lg py-2 min-w-[200px]"
          style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)' }}
        >
          <div className="px-3 pb-1.5 mb-1.5" style={{ borderBottom: '1px solid var(--border)' }}>
            <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Sentiment by project
            </span>
          </div>
          {projects.map((p) => (
            <div key={p.id} className="flex items-center gap-2.5 px-3 py-1.5">
              <span className="text-sm">{getEmoji(p.avg)}</span>
              <span className="text-[12px] font-medium flex-1 truncate" style={{ color: 'var(--text)' }}>
                {p.name}
              </span>
              <span className="text-[12px] font-semibold" style={{ color: 'var(--text)' }}>
                {p.count > 0 ? p.avg.toFixed(1) : '\u2014'}
              </span>
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {p.count > 0 ? `${p.count} reviews` : 'no data'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
