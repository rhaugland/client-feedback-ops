'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface ReplyFormProps {
  token: string;
}

export function ReplyForm({ token }: ReplyFormProps) {
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError(null);

    try {
      const res = await fetch(`/api/v1/support/${token}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: trimmed }),
      });

      if (res.status === 429) {
        setError('Too many requests. Please wait a moment before sending again.');
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Something went wrong. Please try again.');
        return;
      }

      setBody('');
      setSent(true);
      router.refresh();
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div
        className="rounded-lg px-4 py-3 flex items-center gap-3 text-sm mt-4"
        style={{
          background: 'var(--accent-light)',
          border: '1px solid var(--accent)',
          color: 'var(--accent)',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
          <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
          <path d="M4.5 8l2.5 2.5L11 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Reply sent. The support team will follow up with you shortly.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-4">
      <label
        htmlFor="reply-body"
        className="text-sm font-medium"
        style={{ color: 'var(--text)' }}
      >
        Your reply
      </label>
      <textarea
        id="reply-body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Type your message..."
        rows={4}
        required
        disabled={sending}
        style={{
          resize: 'vertical',
          minHeight: 96,
          opacity: sending ? 0.6 : 1,
        }}
      />
      {error && (
        <p className="text-sm" style={{ color: '#C07A6E' }}>
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="btn-primary"
          style={{
            opacity: sending || !body.trim() ? 0.4 : 1,
            cursor: sending || !body.trim() ? 'not-allowed' : 'pointer',
          }}
        >
          {sending ? 'Sending...' : 'Send Reply'}
        </button>
      </div>
    </form>
  );
}
