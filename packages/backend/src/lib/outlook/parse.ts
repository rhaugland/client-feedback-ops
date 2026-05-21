export interface ParsedOutlookEmail {
  outlookMessageId: string;
  conversationId: string;
  from: string;
  fromAddress: string;
  to: string;
  cc: string | null;
  subject: string;
  date: string;
  internetMessageId: string;
  body: string;
  hasAttachments: boolean;
  isRead: boolean;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/tr>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatAddress(emailAddress: { name?: string; address: string }): string {
  if (emailAddress.name) {
    return `${emailAddress.name} <${emailAddress.address}>`;
  }
  return emailAddress.address;
}

export function parseOutlookMessage(raw: any): ParsedOutlookEmail {
  const from = raw.from?.emailAddress || { name: '', address: '' };
  const toRecipients = (raw.toRecipients || [])
    .map((r: any) => formatAddress(r.emailAddress))
    .join(', ');
  const ccRecipients = (raw.ccRecipients || [])
    .map((r: any) => formatAddress(r.emailAddress))
    .join(', ');

  let body = '';
  if (raw.body?.content) {
    if (raw.body.contentType === 'html') {
      body = stripHtml(raw.body.content);
    } else {
      body = raw.body.content;
    }
  }

  return {
    outlookMessageId: raw.id,
    conversationId: raw.conversationId,
    from: formatAddress(from),
    fromAddress: from.address,
    to: toRecipients,
    cc: ccRecipients || null,
    subject: raw.subject || '',
    date: raw.receivedDateTime || '',
    internetMessageId: raw.internetMessageId || '',
    body: body || '[No text content]',
    hasAttachments: raw.hasAttachments || false,
    isRead: raw.isRead || false,
  };
}
