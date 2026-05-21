import { describe, it, expect, vi, beforeEach } from 'vitest';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

import { refreshAccessToken, fetchMessages, fetchMessage, sendMessage, modifyMessage } from '../../../src/lib/gmail/client';

describe('gmail client', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  describe('refreshAccessToken', () => {
    it('returns new tokens on success', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'new-access-token',
          expires_in: 3600,
        }),
      });

      const result = await refreshAccessToken('my-refresh-token', 'client-id', 'client-secret');
      expect(result.accessToken).toBe('new-access-token');
      expect(result.expiresAt).toBeInstanceOf(Date);
      expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());

      const body = new URLSearchParams(fetchMock.mock.calls[0][1].body);
      expect(body.get('grant_type')).toBe('refresh_token');
      expect(body.get('refresh_token')).toBe('my-refresh-token');
    });

    it('throws on failed refresh', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'invalid_grant' }),
      });

      await expect(refreshAccessToken('bad-token', 'cid', 'cs')).rejects.toThrow('invalid_grant');
    });
  });

  describe('fetchMessages', () => {
    it('calls messages.list with query and returns message IDs', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          messages: [{ id: 'msg1' }, { id: 'msg2' }],
          nextPageToken: null,
        }),
      });

      const result = await fetchMessages('access-tok', { query: 'in:inbox after:1700000000' });
      expect(result.messageIds).toEqual(['msg1', 'msg2']);
      expect(fetchMock.mock.calls[0][0]).toContain('messages?q=');
    });

    it('returns empty array when no messages', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ resultSizeEstimate: 0 }),
      });

      const result = await fetchMessages('access-tok', { query: 'in:inbox' });
      expect(result.messageIds).toEqual([]);
    });
  });

  describe('fetchMessage', () => {
    it('returns full message payload', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'msg1',
          threadId: 'thread1',
          labelIds: ['INBOX', 'UNREAD'],
          payload: {
            headers: [
              { name: 'From', value: 'alice@example.com' },
              { name: 'Subject', value: 'Hello' },
            ],
            body: { data: btoa('Hello world') },
          },
        }),
      });

      const result = await fetchMessage('access-tok', 'msg1');
      expect(result.id).toBe('msg1');
      expect(result.threadId).toBe('thread1');
    });
  });

  describe('sendMessage', () => {
    it('posts base64url-encoded raw message', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'sent1', threadId: 'thread1' }),
      });

      const result = await sendMessage('access-tok', 'raw-rfc2822-content', 'thread1');
      expect(result.id).toBe('sent1');

      const callBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(callBody.threadId).toBe('thread1');
      expect(callBody.raw).toBeDefined();
    });
  });

  describe('modifyMessage', () => {
    it('adds and removes labels', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'msg1' }),
      });

      await modifyMessage('access-tok', 'msg1', { addLabels: ['STARRED'], removeLabels: ['UNREAD'] });

      const callBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(callBody.addLabelIds).toEqual(['STARRED']);
      expect(callBody.removeLabelIds).toEqual(['UNREAD']);
    });
  });
});
