export interface FeedbackPayload {
  type?: 'feedback' | 'support';
  supportCategory?: string;
  sentiment: number;
  responses: { primary: string; secondary?: string };
  metadata: Record<string, any>;
  idempotencyKey: string;
  screenshotUrl?: string;
  imageAnalysis?: string;
  customMetadata?: Record<string, string>;
}

export interface FeedbackResponse {
  id: string;
  replyToken: string;
}

export async function submitFeedback(
  apiUrl: string,
  apiKey: string,
  payload: FeedbackPayload,
): Promise<FeedbackResponse> {
  const res = await fetch(`${apiUrl}/api/v1/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'x-idempotency-key': payload.idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}
