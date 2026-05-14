'use client';

import { useState } from 'react';
import { WidgetContent } from './widget-content';
import { CostSetupContent } from './cost-setup-content';

interface WidgetProject {
  id: string;
  name: string;
  apiKeyPublic: string;
  apiKeySecret: string | null;
  widgetShape: string;
  widgetColors: { accent: string; bg: string; text: string };
  widgetModes: { feedback: boolean; support: boolean; fanmail: boolean; client: boolean };
  feedbackCount: number;
}

export function WidgetsTabContent({
  projects,
  selectedProjectId,
  appUrl,
  initialView,
}: {
  projects: WidgetProject[];
  selectedProjectId: string | null;
  appUrl: string;
  initialView: 'widgets' | 'costs';
}) {
  const [view, setView] = useState<'widgets' | 'costs'>(initialView);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Install Widgets
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Set up and integrate Two Cents into your projects.
        </p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 mb-6 p-1 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)', width: 'fit-content' }}>
        <button
          onClick={() => setView('widgets')}
          className="px-4 py-2 rounded-md text-[13px] font-medium transition-all flex items-center gap-2"
          style={{
            background: view === 'widgets' ? '#fff' : 'transparent',
            color: view === 'widgets' ? 'var(--accent)' : 'var(--text-muted)',
            border: 'none',
            cursor: 'pointer',
            boxShadow: view === 'widgets' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
            <rect x="8" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
            <rect x="1" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
            <rect x="8" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          Feedback & Support
        </button>
        <button
          onClick={() => setView('costs')}
          className="px-4 py-2 rounded-md text-[13px] font-medium transition-all flex items-center gap-2"
          style={{
            background: view === 'costs' ? '#fff' : 'transparent',
            color: view === 'costs' ? 'var(--accent)' : 'var(--text-muted)',
            border: 'none',
            cursor: 'pointer',
            boxShadow: view === 'costs' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1v12M4.5 3.5C4.5 3.5 5.5 2.5 7 2.5s2.5 1 2.5 2S8.5 6.5 7 6.5s-2.5.75-2.5 2S5.5 11.5 7 11.5s2-1 2-1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Cost Tracking
        </button>
      </div>

      {/* Feedback & Support widget view */}
      {view === 'widgets' && (
        <>
          {/* Project cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {projects.map((project) => {
              const isActive = project.feedbackCount > 0;
              const isSelected = selectedProjectId === project.id;

              return (
                <a
                  key={project.id}
                  href={isSelected ? '/dashboard/widgets' : `/dashboard/widgets?project=${project.id}`}
                  className="card p-5 no-underline transition-all hover:shadow-md"
                  style={{
                    border: isSelected ? '2px solid var(--accent)' : '2px solid transparent',
                    background: isSelected ? 'var(--accent-light)' : undefined,
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
                      {project.name}
                    </h3>
                    <span
                      className="text-xs font-medium px-2.5 py-1 rounded-full"
                      style={{
                        background: isActive ? '#DCFCE7' : '#F0F4F9',
                        color: isActive ? '#166534' : '#6B8FBF',
                      }}
                    >
                      {isActive ? 'Active' : 'Not installed'}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ background: project.widgetColors.accent }}
                      />
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {project.widgetShape}
                      </span>
                    </div>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {project.feedbackCount} {project.feedbackCount === 1 ? 'response' : 'responses'}
                    </span>
                  </div>
                </a>
              );
            })}
          </div>

          {/* Selected project widget setup */}
          {selectedProjectId && (() => {
            const project = projects.find((p) => p.id === selectedProjectId);
            if (!project) return null;
            return (
              <>
                <div style={{ height: 1, background: 'var(--border)', margin: '0 0 32px 0' }} />
                <WidgetContent
                  project={{
                    name: project.name,
                    apiKeyPublic: project.apiKeyPublic,
                    apiKeySecret: project.apiKeySecret!,
                    widgetShape: project.widgetShape,
                    widgetColors: project.widgetColors,
                    widgetModes: project.widgetModes,
                  }}
                  appUrl={appUrl}
                />
              </>
            );
          })()}
        </>
      )}

      {/* Cost tracking setup view */}
      {view === 'costs' && (
        <CostSetupContent
          projects={projects.map((p) => ({ id: p.id, name: p.name, apiKeySecret: p.apiKeySecret }))}
        />
      )}
    </div>
  );
}
