export interface Metadata {
  url: string;
  timestamp: string;
  viewport?: string;
  userAgent?: string;
  sessionId?: string;
}

export function collectMetadata(dntActive: boolean): Metadata {
  const meta: Metadata = {
    url: window.location.href,
    timestamp: new Date().toISOString(),
  };

  if (!dntActive) {
    meta.viewport = `${window.innerWidth}x${window.innerHeight}`;
    meta.userAgent = navigator.userAgent;
    meta.sessionId = getSessionId();
  }

  return meta;
}

function getSessionId(): string {
  const key = '__tc_sid';
  let sid: string | null = null;

  try {
    sid = sessionStorage.getItem(key);
  } catch {
    // sessionStorage may not be available
  }

  if (!sid) {
    sid =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      sessionStorage.setItem(key, sid);
    } catch {
      // sessionStorage may not be available
    }
  }

  return sid;
}
