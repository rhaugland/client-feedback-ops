import { describe, it, expect } from 'vitest';
import { parseGmailMessage, buildReplyRfc2822 } from '../../../src/lib/gmail/parse';

describe('parseGmailMessage', () => {
  it('extracts headers and plain text body from simple message', () => {
    const raw = {
      id: 'msg1',
      threadId: 'thread1',
      labelIds: ['INBOX', 'UNREAD'],
      payload: {
        headers: [
          { name: 'From', value: 'Alice <alice@example.com>' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Cc', value: 'bob@example.com' },
          { name: 'Subject', value: 'Project update' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<abc123@mail.gmail.com>' },
        ],
        mimeType: 'text/plain',
        body: {
          data: Buffer.from('Hey Ryan, here is the update.').toString('base64url'),
        },
      },
    };

    const parsed = parseGmailMessage(raw);
    expect(parsed.from).toBe('Alice <alice@example.com>');
    expect(parsed.to).toBe('ryan@example.com');
    expect(parsed.cc).toBe('bob@example.com');
    expect(parsed.subject).toBe('Project update');
    expect(parsed.messageId).toBe('<abc123@mail.gmail.com>');
    expect(parsed.body).toBe('Hey Ryan, here is the update.');
    expect(parsed.isUnread).toBe(true);
    expect(parsed.isInbox).toBe(true);
  });

  it('extracts text/plain from multipart message', () => {
    const raw = {
      id: 'msg2',
      threadId: 'thread2',
      labelIds: ['INBOX'],
      payload: {
        headers: [
          { name: 'From', value: 'bob@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'Multipart' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<def456@mail.gmail.com>' },
        ],
        mimeType: 'multipart/alternative',
        body: { size: 0 },
        parts: [
          {
            mimeType: 'text/plain',
            body: { data: Buffer.from('Plain text body').toString('base64url') },
          },
          {
            mimeType: 'text/html',
            body: { data: Buffer.from('<b>HTML body</b>').toString('base64url') },
          },
        ],
      },
    };

    const parsed = parseGmailMessage(raw);
    expect(parsed.body).toBe('Plain text body');
  });

  it('strips HTML when only text/html part exists', () => {
    const raw = {
      id: 'msg3',
      threadId: 'thread3',
      labelIds: ['INBOX'],
      payload: {
        headers: [
          { name: 'From', value: 'carol@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'HTML only' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<ghi789@mail.gmail.com>' },
        ],
        mimeType: 'text/html',
        body: {
          data: Buffer.from('<div>Hello <b>World</b></div>').toString('base64url'),
        },
      },
    };

    const parsed = parseGmailMessage(raw);
    expect(parsed.body).toContain('Hello');
    expect(parsed.body).toContain('World');
    expect(parsed.body).not.toContain('<div>');
    expect(parsed.body).not.toContain('<b>');
  });

  it('shows attachment placeholder for multipart/mixed with attachments', () => {
    const raw = {
      id: 'msg4',
      threadId: 'thread4',
      labelIds: ['INBOX'],
      payload: {
        headers: [
          { name: 'From', value: 'dave@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'With attachment' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<jkl012@mail.gmail.com>' },
        ],
        mimeType: 'multipart/mixed',
        body: { size: 0 },
        parts: [
          {
            mimeType: 'text/plain',
            body: { data: Buffer.from('See attached').toString('base64url') },
          },
          {
            mimeType: 'application/pdf',
            filename: 'report.pdf',
            body: { attachmentId: 'att123', size: 50000 },
          },
        ],
      },
    };

    const parsed = parseGmailMessage(raw);
    expect(parsed.body).toContain('See attached');
    expect(parsed.attachments).toEqual([{ filename: 'report.pdf', mimeType: 'application/pdf' }]);
  });
});

describe('buildReplyRfc2822', () => {
  it('builds valid reply with threading headers', () => {
    const raw = buildReplyRfc2822({
      to: 'alice@example.com',
      from: 'ryan@example.com',
      subject: 'Re: Project update',
      inReplyTo: '<abc123@mail.gmail.com>',
      body: 'Thanks for the update!',
      originalBody: 'Hey Ryan, here is the update.',
      originalFrom: 'Alice <alice@example.com>',
      originalDate: 'Mon, 19 May 2026 10:00:00 -0500',
    });

    expect(raw).toContain('To: alice@example.com');
    expect(raw).toContain('From: ryan@example.com');
    expect(raw).toContain('Subject: Re: Project update');
    expect(raw).toContain('In-Reply-To: <abc123@mail.gmail.com>');
    expect(raw).toContain('References: <abc123@mail.gmail.com>');
    expect(raw).toContain('Thanks for the update!');
    expect(raw).toContain('Hey Ryan, here is the update.');
  });

  it('includes Cc when provided', () => {
    const raw = buildReplyRfc2822({
      to: 'alice@example.com',
      cc: 'bob@example.com, carol@example.com',
      from: 'ryan@example.com',
      subject: 'Re: Thread',
      inReplyTo: '<msg@test.com>',
      body: 'Reply',
      originalBody: 'Original',
      originalFrom: 'Alice',
      originalDate: 'Mon, 19 May 2026 10:00:00 -0500',
    });

    expect(raw).toContain('Cc: bob@example.com, carol@example.com');
  });
});
