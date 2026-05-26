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
  trend: number[];
}

function Sparkline({ data, width = 40, height = 14 }: { data: number[]; width?: number; height?: number }) {
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const padding = 2;
  const arrowPad = 6;
  const usableH = height - padding * 2;
  const usableW = width - padding * 2 - arrowPad;

  const coords = data.map((v, i) => ({
    x: padding + (i / (data.length - 1)) * usableW,
    y: padding + usableH - ((v - min) / range) * usableH,
  }));

  const points = coords.map((c) => `${c.x},${c.y}`).join(' ');

  // Trend color
  const firstHalf = data.slice(0, Math.ceil(data.length / 2));
  const secondHalf = data.slice(Math.floor(data.length / 2));
  const firstAvg = firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length;
  const color = secondAvg > firstAvg + 0.1 ? 'var(--pill-green-text)' : secondAvg < firstAvg - 0.1 ? 'var(--pill-red-text)' : '#9CA3AF';

  // Arrow at end pointing in the direction of the last segment
  const last = coords[coords.length - 1];
  const prev = coords[coords.length - 2];
  const dx = last.x - prev.x;
  const dy = last.y - prev.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const arrowSize = 3;
  // Arrow tip is slightly past the last point
  const tipX = last.x + ux * 3;
  const tipY = last.y + uy * 3;
  const leftX = tipX - ux * arrowSize + uy * arrowSize;
  const leftY = tipY - uy * arrowSize - ux * arrowSize;
  const rightX = tipX - ux * arrowSize - uy * arrowSize;
  const rightY = tipY - uy * arrowSize + ux * arrowSize;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        points={`${tipX},${tipY} ${leftX},${leftY} ${rightX},${rightY}`}
        fill={color}
      />
    </svg>
  );
}

function TrendBadge({ data }: { data: number[] }) {
  if (data.length < 2) return <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>—</span>;

  const firstHalf = data.slice(0, Math.ceil(data.length / 2));
  const secondHalf = data.slice(Math.floor(data.length / 2));
  const firstAvg = firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length;
  const diff = secondAvg - firstAvg;

  if (Math.abs(diff) < 0.1) {
    return (
      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: 'var(--pill-gray-bg)', color: 'var(--pill-gray-text)' }}>
        Steady
      </span>
    );
  }

  const up = diff > 0;
  return (
    <span
      className="text-[10px] font-medium px-1.5 py-0.5 rounded-full flex items-center gap-0.5"
      style={{
        background: up ? 'var(--pill-green-bg)' : 'var(--pill-red-bg)',
        color: up ? 'var(--pill-green-text)' : 'var(--pill-red-text)',
      }}
    >
      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
        <path
          d={up ? 'M4 6.5V1.5M1.5 4L4 1.5L6.5 4' : 'M4 1.5V6.5M1.5 4L4 6.5L6.5 4'}
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {up ? '+' : ''}{diff.toFixed(1)}
    </span>
  );
}

export function SentimentIndicator({
  overallAvg,
  overallTrend,
  projects,
}: {
  overallAvg: number;
  overallTrend: number[];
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
        {overallTrend.length >= 2 && <Sparkline data={overallTrend} width={32} height={12} />}
        <svg
          width="8" height="8" viewBox="0 0 8 8" fill="none"
          style={{ transform: open ? 'rotate(180deg)' : '', transition: 'transform 0.15s' }}
        >
          <path d="M1.5 3L4 5.5L6.5 3" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 z-50 rounded-lg shadow-lg py-2 min-w-[280px]"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          {/* Overall trend */}
          <div className="px-3 pb-2 mb-2" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Overall — 14 day trend
              </span>
              <TrendBadge data={overallTrend} />
            </div>
            {overallTrend.length >= 2 && (
              <Sparkline data={overallTrend} width={254} height={22} />
            )}
          </div>

          {/* Per project */}
          <div className="px-3 pb-1 mb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              By project
            </span>
          </div>
          {projects.map((p) => (
            <div key={p.id} className="flex items-center gap-2 px-3 py-1.5">
              <span className="text-sm">{getEmoji(p.avg)}</span>
              <span className="text-[12px] font-medium flex-1 truncate" style={{ color: 'var(--text)' }}>
                {p.name}
              </span>
              {p.trend.length >= 2 && <Sparkline data={p.trend} width={36} height={12} />}
              <TrendBadge data={p.trend} />
              <span className="text-[12px] font-semibold w-7 text-right" style={{ color: 'var(--text)' }}>
                {p.count > 0 ? p.avg.toFixed(1) : '\u2014'}
              </span>
            </div>
          ))}

          {overallTrend.length < 2 && (
            <p className="text-[10px] text-center py-2" style={{ color: 'var(--text-muted)' }}>
              Need at least 2 days of data for trends
            </p>
          )}
        </div>
      )}
    </div>
  );
}
