const GRAPH_API = 'https://graph.microsoft.com/v1.0';
const TOKEN_URL = 'https://login.microsoftonline.com/organizations/oauth2/v2.0/token';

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
      scope: 'Mail.Read Mail.Send Mail.ReadWrite User.Read offline_access',
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.error || 'Token refresh failed');

  return {
    accessToken: data.access_token,
    expiresAt: new Date(Date.now() + data.expires_in * 1000),
  };
}

export async function fetchMessages(
  accessToken: string,
  opts: { sinceDate: string; top?: number },
): Promise<any[]> {
  const filter = `receivedDateTime ge ${opts.sinceDate}`;
  const params = new URLSearchParams({
    $filter: filter,
    $top: String(opts.top || 50),
    $orderby: 'receivedDateTime desc',
    $select: 'id,conversationId,from,toRecipients,ccRecipients,subject,receivedDateTime,body,isRead,hasAttachments,internetMessageId',
  });

  const res = await fetch(`${GRAPH_API}/me/mailFolders/inbox/messages?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch messages');

  return data.value || [];
}

export async function fetchMessage(
  accessToken: string,
  messageId: string,
): Promise<any> {
  const res = await fetch(`${GRAPH_API}/me/messages/${messageId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch message');
  return data;
}

export async function sendReply(
  accessToken: string,
  messageId: string,
  body: string,
  cc?: string[],
): Promise<void> {
  const payload: any = {
    message: {
      body: {
        contentType: 'Text',
        content: body,
      },
    },
  };

  if (cc?.length) {
    payload.message.ccRecipients = cc.map((addr) => ({
      emailAddress: { address: addr },
    }));
  }

  const res = await fetch(`${GRAPH_API}/me/messages/${messageId}/reply`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message || 'Failed to send reply');
  }
}

export async function markAsRead(
  accessToken: string,
  messageId: string,
): Promise<void> {
  const res = await fetch(`${GRAPH_API}/me/messages/${messageId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ isRead: true }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message || 'Failed to mark as read');
  }
}

export async function archiveMessage(
  accessToken: string,
  messageId: string,
): Promise<void> {
  const res = await fetch(`${GRAPH_API}/me/messages/${messageId}/move`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ destinationId: 'archive' }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message || 'Failed to archive message');
  }
}
