import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock db before importing the route handler
vi.mock('../../src/lib/db', () => ({
  db: {
    project: { findUnique: vi.fn() },
    feedback: { create: vi.fn(), findFirst: vi.fn() },
  },
}));

import { db } from '../../src/lib/db';

// Import the handler after mocking
const { POST } = await import('../../src/app/api/v1/feedback/route');

describe('POST /api/v1/feedback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(db.project.findUnique).mockResolvedValue({
      id: 'proj-1',
      webhookUrls: [],
      apiKeySecret: 'sk_test',
    } as any);
    vi.mocked(db.feedback.create).mockResolvedValue({ id: 'fb-1' } as any);
  });

  it('returns 202 on valid submission', async () => {
    const req = new Request('http://localhost/api/v1/feedback', {
      method: 'POST',
      headers: {
        'x-api-key': 'pk_test',
        'x-idempotency-key': 'uuid-1',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sentiment: 4,
        responses: { primary: 'Nice!' },
        metadata: {},
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(202);
    const json = await res.json();
    expect(json.id).toBe('fb-1');
  });

  it('returns 401 for invalid API key', async () => {
    vi.mocked(db.project.findUnique).mockResolvedValue(null);
    const req = new Request('http://localhost/api/v1/feedback', {
      method: 'POST',
      headers: {
        'x-api-key': 'pk_bad',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sentiment: 3,
        responses: { primary: 'hi' },
        metadata: {},
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('returns 401 when API key header is missing', async () => {
    const req = new Request('http://localhost/api/v1/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        sentiment: 3,
        responses: { primary: 'hi' },
        metadata: {},
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('returns 400 when sentiment missing', async () => {
    const req = new Request('http://localhost/api/v1/feedback', {
      method: 'POST',
      headers: {
        'x-api-key': 'pk_test',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        responses: { primary: 'hi' },
        metadata: {},
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 when responses missing', async () => {
    const req = new Request('http://localhost/api/v1/feedback', {
      method: 'POST',
      headers: {
        'x-api-key': 'pk_test',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sentiment: 4,
        metadata: {},
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('creates feedback with correct data', async () => {
    const req = new Request('http://localhost/api/v1/feedback', {
      method: 'POST',
      headers: {
        'x-api-key': 'pk_test',
        'x-idempotency-key': 'uuid-2',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sentiment: 5,
        responses: { primary: 'Love it!' },
        metadata: { page: '/home' },
        screenshotUrl: 'https://example.com/shot.png',
      }),
    });
    await POST(req);
    expect(db.feedback.create).toHaveBeenCalledWith({
      data: {
        projectId: 'proj-1',
        sentiment: 5,
        responses: { primary: 'Love it!' },
        metadata: { page: '/home' },
        screenshotUrl: 'https://example.com/shot.png',
        idempotencyKey: 'uuid-2',
      },
    });
  });
});
