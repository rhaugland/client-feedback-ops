export interface FeedbackPayload {
  type?: 'feedback' | 'support' | 'fanmail';
  supportCategory?: string;
  sentiment: number;
  responses: { primary: string; secondary?: string };
  metadata: Record<string, any>;
  idempotencyKey: string;
  screenshotUrl?: string;
  customMetadata?: Record<string, string>;
}

export async function submitFeedback(
  apiUrl: string,
  apiKey: string,
  payload: FeedbackPayload,
): Promise<void> {
  await fetch(`${apiUrl}/api/v1/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'x-idempotency-key': payload.idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
}
