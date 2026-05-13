'use client';

import { useEffect } from 'react';

export function PortalTracker({ projectKey, page }: { projectKey: string; page: string }) {
  useEffect(() => {
    let visitorId = localStorage.getItem('tc_visitor');
    if (!visitorId) {
      visitorId = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('tc_visitor', visitorId);
    }

    fetch('/api/v1/portal/view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectKey, page, visitorId }),
    }).catch(() => {});
  }, [projectKey, page]);

  return null;
}
