'use client';

import { useState } from 'react';

interface RoadmapItem {
  id: string;
  category: string | null;
  text: string;
  votes: number;
  status: string;
  createdAt: string;
}

const categoryLabels: Record<string, { emoji: string; label: string }> = {
  bug: { emoji: '\u{1F527}', label: 'Fix' },
  ux_issue: { emoji: '\u{2728}', label: 'Improvement' },
  feature_request: { emoji: '\u{1F381}', label: 'Feature' },
  question: { emoji: '\u{1F4E3}', label: 'Update' },
};

const columns = [
  { key: 'waiting', label: 'Planned', emoji: '\u{1F4CB}', description: 'On the list' },
  { key: 'in_dev', label: 'In Progress', emoji: '\u{1F6E0}\uFE0F', description: 'Being built' },
  { key: 'shipped', label: 'Shipped', emoji: '\u{1F680}', description: 'Live now' },
];

export function RoadmapBoard({
  items: initialItems,
  project,
  accent,
  apiKey,
}: {
  items: RoadmapItem[];
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
}) {
  const [items, setItems] = useState(initialItems);
  const [votedIds, setVotedIds] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const stored = localStorage.getItem(`tc_votes_${apiKey}`);
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  async function handleVote(id: string) {
    if (votedIds.has(id)) return;

    const newVoted = new Set(votedIds);
    newVoted.add(id);
    setVotedIds(newVoted);

    try {
      localStorage.setItem(`tc_votes_${apiKey}`, JSON.stringify([...newVoted]));
    } catch {}

    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, votes: item.votes + 1 } : item))
    );

    try {
      await fetch(`/api/v1/roadmap/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, key: apiKey }),
      });
    } catch {}
  }

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: 'DM Sans', system-ui, sans-serif;
          background: #FAF8F5;
          color: #2D2A26;
          min-height: 100vh;
        }
        .rm-container { max-width: 1080px; margin: 0 auto; padding: 48px 24px; }
        .rm-header { text-align: center; margin-bottom: 40px; }
        .rm-header-logo { height: 36px; margin-bottom: 12px; }
        .rm-header h1 { font-size: 28px; font-weight: 700; margin-bottom: 6px; }
        .rm-header p { font-size: 15px; color: #8A8580; }
        .rm-board { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
        @media (max-width: 768px) {
          .rm-board { grid-template-columns: 1fr; }
        }
        .rm-column { min-height: 200px; }
        .rm-col-header {
          display: flex; align-items: center; gap: 8px;
          margin-bottom: 16px; padding-bottom: 12px;
          border-bottom: 2px solid #EDE9E4;
        }
        .rm-col-emoji { font-size: 20px; }
        .rm-col-title { font-size: 16px; font-weight: 700; }
        .rm-col-count {
          font-size: 12px; font-weight: 600;
          background: #EDE9E4; border-radius: 10px;
          padding: 2px 8px; margin-left: auto;
        }
        .rm-card {
          background: #fff; border-radius: 10px; padding: 16px;
          margin-bottom: 10px; border: 1px solid #EDE9E4;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
          transition: box-shadow 0.15s;
        }
        .rm-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
        .rm-card-text { font-size: 14px; line-height: 1.5; color: #3D3A36; margin-bottom: 10px; }
        .rm-card-footer { display: flex; align-items: center; justify-content: space-between; }
        .rm-card-badge {
          display: inline-flex; align-items: center; gap: 3px;
          font-size: 11px; font-weight: 600; padding: 2px 8px;
          border-radius: 12px; background: #F0F0F0; color: #666;
        }
        .rm-vote-btn {
          display: flex; align-items: center; gap: 4px;
          padding: 4px 10px; border-radius: 8px;
          border: 1.5px solid #EDE9E4; background: #fff;
          font-size: 13px; font-weight: 600; cursor: pointer;
          transition: all 0.15s; font-family: inherit;
          color: #2D2A26;
        }
        .rm-vote-btn:hover:not(.voted) {
          border-color: ${accent}; color: ${accent};
        }
        .rm-vote-btn.voted {
          border-color: ${accent}; background: ${accent}10;
          color: ${accent}; cursor: default;
        }
        .rm-vote-arrow { font-size: 10px; }
        .rm-empty-col {
          text-align: center; padding: 32px 16px;
          color: #B0ACA7; font-size: 13px;
        }
        .rm-footer {
          text-align: center; margin-top: 48px;
          font-size: 12px; color: #B0ACA7;
        }
        .rm-footer a { color: ${accent}; text-decoration: none; }
        .rm-nav {
          display: flex; align-items: center; justify-content: center;
          gap: 6px; margin-bottom: 32px; flex-wrap: wrap;
        }
        .rm-nav a {
          font-size: 13px; font-weight: 500; text-decoration: none;
          padding: 6px 14px; border-radius: 20px;
          transition: all 0.15s;
        }
        .rm-nav a.active {
          background: ${accent}; color: #fff;
        }
        .rm-nav a:not(.active) {
          background: #fff; color: #8A8580;
          border: 1px solid #EDE9E4;
        }
        .rm-nav a:not(.active):hover {
          color: ${accent}; border-color: ${accent};
        }
      `}</style>

      <div className="rm-container">
        <div className="rm-header">
          {project.logoUrl && (
            <img src={project.logoUrl} alt="" className="rm-header-logo" />
          )}
          <h1>{project.name}</h1>
          <p>See what we&apos;re building — and vote on what matters to you</p>
        </div>

        <nav className="rm-nav">
          <a href={`/my/${apiKey}`}>My Dashboard</a>
          <a href={`/roadmap/${apiKey}`} className="active">Roadmap</a>
          <a href={`/changelog/${apiKey}`}>Changelog</a>
        </nav>

        <div className="rm-board">
          {columns.map((col) => {
            const colItems = items
              .filter((item) => item.status === col.key)
              .sort((a, b) => b.votes - a.votes);

            return (
              <div key={col.key} className="rm-column">
                <div className="rm-col-header">
                  <span className="rm-col-emoji">{col.emoji}</span>
                  <span className="rm-col-title">{col.label}</span>
                  <span className="rm-col-count">{colItems.length}</span>
                </div>

                {colItems.length === 0 ? (
                  <div className="rm-empty-col">{col.description}</div>
                ) : (
                  colItems.map((item) => {
                    const cat = categoryLabels[item.category || ''] || { emoji: '', label: '' };
                    const hasVoted = votedIds.has(item.id);

                    return (
                      <div key={item.id} className="rm-card">
                        <div className="rm-card-text">{item.text}</div>
                        <div className="rm-card-footer">
                          {cat.label && (
                            <span className="rm-card-badge">
                              {cat.emoji} {cat.label}
                            </span>
                          )}
                          {col.key !== 'shipped' && (
                            <button
                              className={`rm-vote-btn ${hasVoted ? 'voted' : ''}`}
                              onClick={() => handleVote(item.id)}
                              disabled={hasVoted}
                            >
                              <span className="rm-vote-arrow">{'\u25B2'}</span>
                              {item.votes}
                            </button>
                          )}
                          {col.key === 'shipped' && (
                            <span style={{ fontSize: 12, color: '#B0ACA7' }}>
                              {item.votes} votes
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>

        <div className="rm-footer">
          Powered by <a href="https://two-cents-xi.vercel.app">Too Cents</a>
        </div>
      </div>
    </>
  );
}
