import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.stubEnv('GMAIL_TOKEN_SECRET', 'test-secret-key-that-is-32-bytes!');
vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client-id');
vi.stubEnv('GOOGLE_CLIENT_SECRET', 'test-client-secret');

// Mock gmail client
vi.mock('../../../src/lib/gmail/client', () => ({
  refreshAccessToken: vi.fn().mockResolvedValue({
    accessToken: 'fresh-token',
    expiresAt: new Date(Date.now() + 3600_000),
  }),
  fetchMessages: vi.fn().mockResolvedValue({ messageIds: ['msg1', 'msg2'], nextPageToken: null }),
  fetchMessage: vi.fn(),
  modifyMessage: vi.fn().mockResolvedValue(undefined),
}));

// Mock db
vi.mock('../../../src/lib/db', () => ({
  db: {
    gmailAccount: {
      findMany: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockResolvedValue({}),
    },
    emailMessage: {
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'em1' }),
    },
    feedback: {
      create: vi.fn().mockResolvedValue({ id: 'fb1' }),
      findMany: vi.fn().mockResolvedValue([]),
    },
    comment: {
      create: vi.fn().mockResolvedValue({ id: 'c1' }),
    },
    projectMember: {
      findFirst: vi.fn().mockResolvedValue({ projectId: 'proj1' }),
    },
  },
}));

// Mock crypto
vi.mock('../../../src/lib/gmail/crypto', () => ({
  decryptToken: vi.fn((v: string) => `decrypted-${v}`),
  encryptToken: vi.fn((v: string) => `encrypted-${v}`),
}));

import { processNewMessages, syncStateToGmail } from '../../../src/lib/gmail/sync';
import { fetchMessage } from '../../../src/lib/gmail/client';
import { db } from '../../../src/lib/db';

describe('processNewMessages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset default mock for projectMember
    vi.mocked(db.projectMember.findFirst).mockResolvedValue({ projectId: 'proj1' } as any);
  });

  it('creates a new Feedback for a new thread', async () => {
    const mockGmailMsg = {
      id: 'msg1',
      threadId: 'thread1',
      labelIds: ['INBOX', 'UNREAD'],
      payload: {
        headers: [
          { name: 'From', value: 'alice@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'Hello' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<abc@test.com>' },
        ],
        mimeType: 'text/plain',
        body: { data: Buffer.from('Email body text').toString('base64url') },
      },
    };

    vi.mocked(fetchMessage).mockResolvedValueOnce(mockGmailMsg);

    const account = {
      id: 'acct1',
      userId: 'user1',
      email: 'ryan@example.com',
      accessToken: 'enc-access',
      refreshToken: 'enc-refresh',
      expiresAt: new Date(Date.now() + 3600_000),
      historyId: null,
      lastSyncAt: null,
      connected: true,
      createdAt: new Date(),
    };

    await processNewMessages(account, ['msg1'], 'fresh-token');

    expect(db.feedback.create).toHaveBeenCalledOnce();
    const createCall = vi.mocked(db.feedback.create).mock.calls[0][0];
    expect(createCall.data.type).toBe('email');
    expect(createCall.data.responses.primary).toBe('Email body text');
    expect(createCall.data.metadata.from).toBe('alice@example.com');
    expect(createCall.data.metadata.subject).toBe('Hello');

    expect(db.emailMessage.create).toHaveBeenCalledOnce();
  });

  it('adds a comment for an existing thread', async () => {
    const mockGmailMsg = {
      id: 'msg2',
      threadId: 'thread1',
      labelIds: ['INBOX'],
      payload: {
        headers: [
          { name: 'From', value: 'alice@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'Re: Hello' },
          { name: 'Date', value: 'Tue, 20 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<def@test.com>' },
        ],
        mimeType: 'text/plain',
        body: { data: Buffer.from('Follow up message').toString('base64url') },
      },
    };

    vi.mocked(fetchMessage).mockResolvedValueOnce(mockGmailMsg);

    // Simulate existing thread
    vi.mocked(db.emailMessage.findFirst).mockResolvedValueOnce({
      id: 'em-existing',
      feedbackId: 'fb-existing',
      gmailThreadId: 'thread1',
    } as any);

    const account = {
      id: 'acct1',
      userId: 'user1',
      email: 'ryan@example.com',
      accessToken: 'enc-access',
      refreshToken: 'enc-refresh',
      expiresAt: new Date(Date.now() + 3600_000),
      historyId: null,
      lastSyncAt: null,
      connected: true,
      createdAt: new Date(),
    };

    await processNewMessages(account, ['msg2'], 'fresh-token');

    expect(db.feedback.create).not.toHaveBeenCalled();
    expect(db.comment.create).toHaveBeenCalledOnce();
    const commentCall = vi.mocked(db.comment.create).mock.calls[0][0];
    expect(commentCall.data.body).toBe('Follow up message');
    expect(commentCall.data.feedbackId).toBe('fb-existing');
  });

  it('skips messages that already exist in EmailMessage table', async () => {
    vi.mocked(db.emailMessage.findUnique).mockResolvedValueOnce({ id: 'exists' } as any);

    const account = {
      id: 'acct1',
      userId: 'user1',
      email: 'ryan@example.com',
      accessToken: 'enc-access',
      refreshToken: 'enc-refresh',
      expiresAt: new Date(Date.now() + 3600_000),
      historyId: null,
      lastSyncAt: null,
      connected: true,
      createdAt: new Date(),
    };

    await processNewMessages(account, ['msg-dup'], 'fresh-token');

    expect(fetchMessage).not.toHaveBeenCalled();
    expect(db.feedback.create).not.toHaveBeenCalled();
  });
});

describe('syncStateToGmail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('is a callable function', () => {
    expect(typeof syncStateToGmail).toBe('function');
  });
});
