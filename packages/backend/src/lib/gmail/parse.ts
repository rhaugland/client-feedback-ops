interface GmailMessageRaw {
  id: string;
  threadId: string;
  labelIds: string[];
  payload: any;
}

export interface ParsedEmail {
  gmailMessageId: string;
  gmailThreadId: string;
  from: string;
  to: string;
  cc: string | null;
  subject: string;
  date: string;
  messageId: string;
  body: string;
  attachments: { filename: string; mimeType: string }[];
  isUnread: boolean;
  isInbox: boolean;
}

function getHeader(headers: { name: string; value: string }[], name: string): string {
  return headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';
}

function decodeBase64url(data: string): string {
  return Buffer.from(data, 'base64url').toString('utf8');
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

function extractBodyAndAttachments(
  payload: any,
): { body: string; attachments: { filename: string; mimeType: string }[] } {
  const attachments: { filename: string; mimeType: string }[] = [];

  function findTextPart(part: any): string | null {
    if (!part) return null;

    if (part.body?.data) {
      if (part.mimeType === 'text/plain') return decodeBase64url(part.body.data);
      if (part.mimeType === 'text/html') return stripHtml(decodeBase64url(part.body.data));
    }

    if (part.filename && part.filename.length > 0) {
      attachments.push({ filename: part.filename, mimeType: part.mimeType });
      return null;
    }

    if (part.parts) {
      const plainPart = part.parts.find((p: any) => p.mimeType === 'text/plain');
      if (plainPart?.body?.data) {
        // Collect attachments from sibling parts before returning
        for (const p of part.parts) {
          if (p.filename && p.filename.length > 0) {
            attachments.push({ filename: p.filename, mimeType: p.mimeType });
          }
        }
        return decodeBase64url(plainPart.body.data);
      }

      const htmlPart = part.parts.find((p: any) => p.mimeType === 'text/html');
      if (htmlPart?.body?.data) {
        for (const p of part.parts) {
          if (p.filename && p.filename.length > 0) {
            attachments.push({ filename: p.filename, mimeType: p.mimeType });
          }
        }
        return stripHtml(decodeBase64url(htmlPart.body.data));
      }

      for (const p of part.parts) {
        const result = findTextPart(p);
        if (result) return result;
      }
    }

    return null;
  }

  const body = findTextPart(payload) || '[No text content]';
  return { body, attachments };
}

export function parseGmailMessage(raw: GmailMessageRaw): ParsedEmail {
  const headers = raw.payload.headers || [];
  const { body, attachments } = extractBodyAndAttachments(raw.payload);

  return {
    gmailMessageId: raw.id,
    gmailThreadId: raw.threadId,
    from: getHeader(headers, 'From'),
    to: getHeader(headers, 'To'),
    cc: getHeader(headers, 'Cc') || null,
    subject: getHeader(headers, 'Subject'),
    date: getHeader(headers, 'Date'),
    messageId: getHeader(headers, 'Message-ID'),
    body,
    attachments,
    isUnread: raw.labelIds.includes('UNREAD'),
    isInbox: raw.labelIds.includes('INBOX'),
  };
}

export function buildReplyRfc2822(opts: {
  to: string;
  cc?: string;
  from: string;
  subject: string;
  inReplyTo: string;
  body: string;
  originalBody: string;
  originalFrom: string;
  originalDate: string;
}): string {
  const lines: string[] = [`From: ${opts.from}`, `To: ${opts.to}`];
  if (opts.cc) lines.push(`Cc: ${opts.cc}`);
  lines.push(
    `Subject: ${opts.subject}`,
    `In-Reply-To: ${opts.inReplyTo}`,
    `References: ${opts.inReplyTo}`,
    `Content-Type: text/plain; charset=UTF-8`,
    `MIME-Version: 1.0`,
    ``,
    opts.body,
    ``,
    `---`,
    `On ${opts.originalDate}, ${opts.originalFrom} wrote:`,
    ``,
    opts.originalBody,
  );
  return lines.join('\r\n');
}
