'use client';

interface DataPoint {
  date: string;
  counts: Record<number, number>;
}

const sentimentEmojis: Record<number, string> = {
  1: '\u{1F624}',
  2: '\u{1F615}',
  3: '\u{1F610}',
  4: '\u{1F642}',
  5: '\u{1F60D}',
};

const sentimentColors: Record<number, string> = {
  1: 'var(--pill-red-text)',
  2: '#D4956B',
  3: '#8A8580',
  4: '#1A7F6D',
  5: 'var(--pill-green-text)',
};

export function SentimentChart({ data }: { data: DataPoint[] }) {
  if (data.length < 2) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Need at least 2 days of data to show a trend.
        </p>
      </div>
    );
  }

  const allSentiments = [1, 2, 3, 4, 5];
  const activeSentiments = allSentiments.filter((s) =>
    data.some((d) => (d.counts[s] || 0) > 0)
  );

  const maxCount = Math.max(...data.flatMap((d) => allSentiments.map((s) => d.counts[s] || 0)), 1);

  const chartW = 600;
  const chartH = 200;
  const padL = 32;
  const padR = 16;
  const padT = 16;
  const padB = 40;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  function x(i: number) {
    return padL + (i / (data.length - 1)) * innerW;
  }
  function y(val: number) {
    return padT + innerH - (val / maxCount) * innerH;
  }

  function linePath(sentiment: number) {
    return data
      .map((d, i) => {
        const px = x(i);
        const py = y(d.counts[sentiment] || 0);
        return `${i === 0 ? 'M' : 'L'}${px},${py}`;
      })
      .join(' ');
  }

  // Y-axis ticks
  const yTicks: number[] = [];
  const step = Math.max(1, Math.ceil(maxCount / 4));
  for (let v = 0; v <= maxCount; v += step) yTicks.push(v);

  return (
    <div className="card p-6">
      <div style={{ overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          style={{ width: '100%', maxWidth: chartW, height: 'auto' }}
        >
          {/* Grid lines */}
          {yTicks.map((v) => (
            <g key={v}>
              <line
                x1={padL}
                x2={chartW - padR}
                y1={y(v)}
                y2={y(v)}
                stroke="var(--border)"
                strokeWidth={0.5}
              />
              <text
                x={padL - 6}
                y={y(v) + 3}
                textAnchor="end"
                fontSize={9}
                fill="var(--text-muted)"
              >
                {v}
              </text>
            </g>
          ))}

          {/* X-axis labels */}
          {data.map((d, i) => {
            const showLabel = data.length <= 14 || i % Math.ceil(data.length / 7) === 0 || i === data.length - 1;
            if (!showLabel) return null;
            return (
              <text
                key={d.date}
                x={x(i)}
                y={chartH - 8}
                textAnchor="middle"
                fontSize={9}
                fill="var(--text-muted)"
              >
                {new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </text>
            );
          })}

          {/* Lines */}
          {activeSentiments.map((s) => (
            <g key={s}>
              <path
                d={linePath(s)}
                fill="none"
                stroke={sentimentColors[s]}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Dots */}
              {data.map((d, i) => {
                const val = d.counts[s] || 0;
                if (val === 0) return null;
                return (
                  <circle
                    key={i}
                    cx={x(i)}
                    cy={y(val)}
                    r={3}
                    fill={sentimentColors[s]}
                  />
                );
              })}
            </g>
          ))}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-4 mt-4">
        {activeSentiments.map((s) => (
          <div key={s} className="flex items-center gap-1.5">
            <span
              style={{
                width: 10,
                height: 3,
                borderRadius: 2,
                background: sentimentColors[s],
                display: 'inline-block',
              }}
            />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {sentimentEmojis[s]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
