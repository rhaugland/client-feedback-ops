const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

export async function refreshAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string,
): Promise<{ accessToken: string; expiresAt: Date }> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Token refresh failed');

  return {
    accessToken: data.access_token,
    expiresAt: new Date(Date.now() + data.expires_in * 1000),
  };
}

export async function fetchMessages(
  accessToken: string,
  opts: { query: string; maxResults?: number; pageToken?: string },
): Promise<{ messageIds: string[]; nextPageToken: string | null }> {
  const params = new URLSearchParams({
    q: opts.query,
    maxResults: String(opts.maxResults || 50),
  });
  if (opts.pageToken) params.set('pageToken', opts.pageToken);

  const res = await fetch(`${GMAIL_API}/messages?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch messages');

  if (!data.messages) return { messageIds: [], nextPageToken: null };
  return {
    messageIds: data.messages.map((m: { id: string }) => m.id),
    nextPageToken: data.nextPageToken || null,
  };
}

export async function fetchMessage(
  accessToken: string,
  messageId: string,
): Promise<{
  id: string;
  threadId: string;
  labelIds: string[];
  payload: any;
}> {
  const res = await fetch(`${GMAIL_API}/messages/${messageId}?format=full`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch message');
  return data;
}

export async function sendMessage(
  accessToken: string,
  rawRfc2822: string,
  threadId?: string,
): Promise<{ id: string; threadId: string }> {
  const raw = Buffer.from(rawRfc2822)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const body: any = { raw };
  if (threadId) body.threadId = threadId;

  const res = await fetch(`${GMAIL_API}/messages/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to send message');
  return data;
}

export async function modifyMessage(
  accessToken: string,
  messageId: string,
  opts: { addLabels?: string[]; removeLabels?: string[] },
): Promise<void> {
  const res = await fetch(`${GMAIL_API}/messages/${messageId}/modify`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      addLabelIds: opts.addLabels || [],
      removeLabelIds: opts.removeLabels || [],
    }),
  });

  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error?.message || 'Failed to modify message');
  }
}
