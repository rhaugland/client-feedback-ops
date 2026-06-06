import { createHmac } from 'crypto';

export function signPayload(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

export async function dispatchWebhooks(
  urls: string[],
  payload: Record<string, any>,
  secretKey: string,
): Promise<void> {
  const body = JSON.stringify(payload);
  const signature = signPayload(body, secretKey);

  await Promise.allSettled(
    urls.map((url) =>
      fetchWithRetry(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-isotropic-signature': signature,
        },
        body,
      }),
    ),
  );
}

async function fetchWithRetry(url: string, init: RequestInit, retries = 3): Promise<void> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.ok) return;
    } catch {
      // Network error — retry
    }
    if (attempt < retries - 1) {
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
}
