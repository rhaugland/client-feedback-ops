'use client';

import { useState } from 'react';

interface TrendsData {
  dailyVolume: { date: string; feedback: number; support: number }[];
  dailySentiment: { date: string; avg: number; count: number }[];
  dailyCategories: { date: string; counts: Record<string, number> }[];
  categoryNames: string[];
  categoryCounts: Record<string, number>;
  thisWeekFeedback: number;
  lastWeekFeedback: number;
  avgSentiment: number;
  avgSentimentEmoji: string;
  totalFeedback: number;
  openBugs: number;
  totalBugs: number;
  bugsInDev: number;
  topUnactioned: { text: string; votes: number; category: string | null } | null;
  avgResponseHours: number;
  openSupport: number;
  resolvedSupport: number;
  totalSupport: number;
}

const categoryLabels: Record<string, string> = {
  bug: 'Bug',
  ux_issue: 'UX Issue',
  feature_request: 'Feature Request',
  question: 'Question',
};

const categoryColors: Record<string, string> = {
  bug: 'var(--pill-red-text)',
  ux_issue: '#B8860B',
  feature_request: '#4338CA',
  question: 'var(--tag-text)',
};

function Sparkline({ points, color = 'var(--accent)', width = 200, height = 48 }: {
  points: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (points.length < 2) return null;
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const range = max - min || 1;
  const padding = 4;
  const w = width - padding * 2;
  const h = height - padding * 2;

  const coords = points.map((v, i) => ({
    x: padding + (i / (points.length - 1)) * w,
    y: padding + h - ((v - min) / range) * h,
  }));

  const pathData = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ');
  const areaPath = `${pathData} L${coords[coords.length - 1].x},${height} L${coords[0].x},${height} Z`;

  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <path d={areaPath} fill={color} opacity={0.1} />
      <path d={pathData} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {/* End dot */}
      <circle cx={coords[coords.length - 1].x} cy={coords[coords.length - 1].y} r={3} fill={color} />
    </svg>
  );
}

function MultiLineChart({ series, width = 200, height = 48 }: {
  series: { points: number[]; color: string; label: string }[];
  width?: number;
  height?: number;
}) {
  const allPoints = series.flatMap((s) => s.points);
  if (allPoints.length < 2) return null;
  const max = Math.max(...allPoints, 1);
  const padding = 4;
  const w = width - padding * 2;
  const h = height - padding * 2;

  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      {series.map((s) => {
        const coords = s.points.map((v, i) => ({
          x: padding + (i / (s.points.length - 1)) * w,
          y: padding + h - (v / (max || 1)) * h,
        }));
        const pathData = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ');
        return (
          <g key={s.label}>
            <path d={pathData} fill="none" stroke={s.color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={coords[coords.length - 1].x} cy={coords[coords.length - 1].y} r={2.5} fill={s.color} />
          </g>
        );
      })}
    </svg>
  );
}

function FlipCard({ front, back, backLabel }: {
  front: React.ReactNode;
  back: React.ReactNode;
  backLabel?: string;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div
      className="card cursor-pointer select-none"
      onClick={() => setFlipped(!flipped)}
      style={{ minHeight: 160, transition: 'box-shadow 0.2s' }}
      onMouseEnter={(e) => (e.currentTarget.style.boxShadow = 'var(--shadow-lg)')}
      onMouseLeave={(e) => (e.currentTarget.style.boxShadow = '')}
    >
      <div className="p-5 h-full flex flex-col">
        {/* Flip indicator */}
        <div className="flex items-center justify-between mb-3">
          <span
            className="text-xs font-medium px-2 py-0.5 rounded-full"
            style={{
              background: flipped ? 'var(--accent-light)' : 'var(--bg)',
              color: flipped ? 'var(--accent)' : 'var(--text-muted)',
              border: `1px solid ${flipped ? 'var(--accent)' + '30' : 'var(--border)'}`,
            }}
          >
            {flipped ? (backLabel || '14d trend') : 'Quick view'}
          </span>
          <svg
            width="14" height="14" viewBox="0 0 14 14" fill="none"
            style={{ color: 'var(--text-muted)', transform: flipped ? 'rotate(180deg)' : '', transition: 'transform 0.2s' }}
          >
            <path d="M3 5.5L7 9.5L11 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        {flipped ? back : front}
      </div>
    </div>
  );
}

function Delta({ current, previous }: { current: number; previous: number }) {
  if (previous === 0 && current === 0) return <span className="text-xs" style={{ color: 'var(--text-muted)' }}>no change</span>;
  if (previous === 0) return <span className="text-xs" style={{ color: '#1A7F6D' }}>new</span>;
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct >= 0;
  return (
    <span className="text-xs font-medium" style={{ color: up ? '#1A7F6D' : 'var(--pill-red-text)' }}>
      {up ? '\u2191' : '\u2193'} {Math.abs(pct)}% vs last week
    </span>
  );
}

export function TrendsCards({ data }: { data: TrendsData }) {
  const volumePoints = data.dailyVolume.map((d) => d.feedback + d.support);
  const sentimentPoints = data.dailySentiment.map((d) => d.avg);
  const feedbackPoints = data.dailyVolume.map((d) => d.feedback);
  const supportPoints = data.dailyVolume.map((d) => d.support);

  if (data.totalFeedback === 0 && data.totalSupport === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="text-5xl mb-4">{'\u{1F4CA}'}</div>
        <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Your trends dashboard is warming up
        </h2>
        <p className="text-sm max-w-md mx-auto mb-2" style={{ color: 'var(--text-muted)' }}>
          As feedback and support requests come in, you&apos;ll see volume trends, sentiment patterns, category breakdowns, and response time metrics here.
        </p>
        <p className="text-xs" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
          Charts populate automatically — no setup needed.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Volume card */}
      <FlipCard
        front={
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>
                This Week
              </p>
              <p className="text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
                {data.thisWeekFeedback}
              </p>
              <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                feedback items received
              </p>
            </div>
            <Delta current={data.thisWeekFeedback} previous={data.lastWeekFeedback} />
          </div>
        }
        back={
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>Daily volume (feedback + support)</p>
              <Sparkline points={volumePoints} width={380} height={64} />
            </div>
            <div className="flex gap-4 mt-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--accent)' }} />
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Combined</span>
              </div>
            </div>
          </div>
        }
        backLabel="14d volume"
      />

      {/* Sentiment card */}
      <FlipCard
        front={
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>
                Avg Sentiment
              </p>
              <div className="flex items-center gap-3">
                <span className="text-4xl">{data.avgSentimentEmoji}</span>
                <p className="text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
                  {data.avgSentiment} / 5
                </p>
              </div>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              based on {data.totalFeedback} response{data.totalFeedback !== 1 ? 's' : ''}
            </p>
          </div>
        }
        back={
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>Daily avg sentiment (1-5)</p>
              <Sparkline points={sentimentPoints} color="#B8860B" width={380} height={64} />
            </div>
            <div className="flex gap-3 mt-2">
              {data.dailySentiment.slice(-3).map((d) => (
                <span key={d.date} className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {d.date.slice(5)}: {d.avg || '-'}
                </span>
              ))}
            </div>
          </div>
        }
        backLabel="14d sentiment"
      />

      {/* Bugs card */}
      <FlipCard
        front={
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>
                Bug Tracker
              </p>
              <p className="text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: data.openBugs > 0 ? 'var(--pill-red-text)' : 'var(--text)' }}>
                {data.openBugs} open
              </p>
            </div>
            <div className="flex gap-3">
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#E8F5F2', color: '#1A7F6D' }}>
                {data.bugsInDev} in dev
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--pill-gray-bg)', color: 'var(--pill-gray-text)' }}>
                {data.totalBugs} total
              </span>
            </div>
          </div>
        }
        back={
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>Category breakdown (14d)</p>
              <MultiLineChart
                width={380}
                height={64}
                series={data.categoryNames.map((name) => ({
                  label: name,
                  color: categoryColors[name] || 'var(--pill-gray-text)',
                  points: data.dailyCategories.map((d) => d.counts[name] || 0),
                }))}
              />
            </div>
            <div className="flex flex-wrap gap-3 mt-2">
              {data.categoryNames.map((name) => (
                <div key={name} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: categoryColors[name] || 'var(--pill-gray-text)' }} />
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {categoryLabels[name] || name} ({data.categoryCounts[name]})
                  </span>
                </div>
              ))}
            </div>
          </div>
        }
        backLabel="14d categories"
      />

      {/* Support card */}
      <FlipCard
        front={
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>
                Support Queue
              </p>
              <p className="text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: data.openSupport > 0 ? '#4338CA' : 'var(--text)' }}>
                {data.openSupport} open
              </p>
            </div>
            <div className="flex gap-3">
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#E8F5F2', color: '#1A7F6D' }}>
                {data.resolvedSupport} resolved
              </span>
              {data.avgResponseHours > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
                  ~{data.avgResponseHours < 1 ? '<1' : data.avgResponseHours}h avg reply
                </span>
              )}
            </div>
          </div>
        }
        back={
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>Daily support requests (14d)</p>
              <Sparkline points={supportPoints} color="#4338CA" width={380} height={64} />
            </div>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
              {data.totalSupport} total requests all time
            </p>
          </div>
        }
        backLabel="14d support"
      />

      {/* Top unactioned — full width */}
      {data.topUnactioned && (
        <div className="md:col-span-2 card p-5">
          <div className="flex items-start gap-4">
            <div className="flex flex-col items-center gap-0.5" style={{ minWidth: 36 }}>
              <span className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Top</span>
              <span className="text-2xl font-bold" style={{ color: 'var(--accent)', fontFamily: 'var(--font-heading)' }}>
                {data.topUnactioned.votes}
              </span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>votes</span>
            </div>
            <div className="flex-1">
              <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--pill-red-text)' }}>
                Needs Action
              </p>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                {data.topUnactioned.text}
              </p>
              {data.topUnactioned.category && categoryLabels[data.topUnactioned.category] && (
                <span
                  className="inline-block text-xs font-medium px-2 py-0.5 rounded-full mt-2"
                  style={{
                    background: categoryColors[data.topUnactioned.category] + '15',
                    color: categoryColors[data.topUnactioned.category],
                  }}
                >
                  {categoryLabels[data.topUnactioned.category]}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
