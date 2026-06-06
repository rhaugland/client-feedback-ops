interface ErrorEntry {
  message: string;
  pageUrl: string;
  stackTrace: string | null;
  statusCode: number | null;
  errorType: 'js' | 'network';
  userAgent: string;
  timestamp: string;
}

let queue: ErrorEntry[] = [];
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let originalFetch: typeof fetch;
let errorsUrl: string;
let apiKey: string;
let initialized = false;

const MAX_BATCH = 10;
const DEBOUNCE_MS = 5000;

function enqueue(entry: ErrorEntry): void {
  // Client-side dedup within batch window: skip if same message + pageUrl already queued
  const isDupe = queue.some(
    (e) => e.message === entry.message && e.pageUrl === entry.pageUrl,
  );
  if (isDupe) return;

  // Max 10 errors per batch; drop oldest if exceeded
  if (queue.length >= MAX_BATCH) {
    queue.shift();
  }

  queue.push(entry);

  // Debounce: flush 5 seconds after first error in batch
  if (debounceTimer === null) {
    debounceTimer = setTimeout(() => {
      flushQueue(false);
    }, DEBOUNCE_MS);
  }
}

async function flushQueue(keepalive: boolean): Promise<void> {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  if (queue.length === 0) return;

  const batch = queue.slice();
  queue = [];

  const body = JSON.stringify({ errors: batch });

  try {
    await originalFetch(errorsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body,
      keepalive,
    });
  } catch {
    // keepalive fetch failed (e.g. during page unload) — fall back to sendBeacon
    if (keepalive && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon(errorsUrl, blob);
    }
    // If not keepalive, drop silently to avoid infinite loops
  }
}

function makeErrorEntry(
  message: string,
  errorType: ErrorEntry['errorType'],
  stackTrace: string | null,
  statusCode: number | null,
): ErrorEntry {
  return {
    message,
    pageUrl: window.location.pathname,
    stackTrace,
    statusCode,
    errorType,
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString(),
  };
}

function handleError(event: ErrorEvent): void {
  const message = event.message || 'Unknown error';
  const stack = event.error?.stack ?? null;
  enqueue(makeErrorEntry(message, 'js', stack, null));
}

function handleUnhandledRejection(event: PromiseRejectionEvent): void {
  const reason = event.reason;
  let message = 'Unhandled promise rejection';
  let stack: string | null = null;

  if (reason instanceof Error) {
    message = reason.message || message;
    stack = reason.stack ?? null;
  } else if (typeof reason === 'string') {
    message = reason;
  } else if (reason != null) {
    message = String(reason);
  }

  enqueue(makeErrorEntry(message, 'js', stack, null));
}

function installFetchProxy(apiUrl: string): void {
  window.fetch = new Proxy(originalFetch, {
    apply(target, thisArg, args: Parameters<typeof fetch>) {
      const [input, init] = args;

      // Derive the request URL as a string
      let url: string;
      if (typeof input === 'string') {
        url = input;
      } else if (input instanceof URL) {
        url = input.toString();
      } else {
        // Request object
        url = (input as Request).url;
      }

      // Ignore requests to the Isotropic API URL to prevent infinite loops
      if (url.startsWith(apiUrl)) {
        return Reflect.apply(target, thisArg, args) as Promise<Response>;
      }

      const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();

      return (Reflect.apply(target, thisArg, args) as Promise<Response>).then(
        (response) => {
          if (response.status >= 400) {
            const message = `Network error: ${method} ${url} returned ${response.status}`;
            enqueue(makeErrorEntry(message, 'network', null, response.status));
          }
          return response;
        },
        (error: unknown) => {
          const message =
            error instanceof Error
              ? error.message
              : `Network request failed: ${method} ${url}`;
          enqueue(makeErrorEntry(message, 'network', null, null));
          throw error;
        },
      );
    },
  });
}

export function startMonitor(apiUrlParam: string, apiKeyParam: string): void {
  if (initialized) return;
  initialized = true;

  apiKey = apiKeyParam;
  errorsUrl = `${apiUrlParam}/api/v1/errors`;

  // Store reference to original fetch BEFORE overriding
  originalFetch = window.fetch.bind(window);

  // JS error capture
  window.addEventListener('error', handleError);

  // Unhandled promise rejection capture
  window.addEventListener('unhandledrejection', handleUnhandledRejection);

  // Network failure capture via fetch proxy
  installFetchProxy(apiUrlParam);

  // Flush on page unload via keepalive fetch (with sendBeacon fallback)
  window.addEventListener('beforeunload', () => {
    flushQueue(true);
  });
}
