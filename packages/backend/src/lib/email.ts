import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.RESEND_FROM || 'Two Cents <notifications@twocents.dev>';

export async function notifySubscribers(
  subscribers: { email: string; name: string }[],
  feedbackText: string,
  commentAuthor: string,
  commentBody: string,
  excludeEmail?: string,
) {
  if (!resend || subscribers.length === 0) return;

  const recipients = subscribers.filter((s) => s.email !== excludeEmail);
  if (recipients.length === 0) return;

  const preview = feedbackText.length > 80 ? feedbackText.slice(0, 80) + '...' : feedbackText;

  await Promise.allSettled(
    recipients.map((sub) =>
      resend.emails.send({
        from: FROM,
        to: sub.email,
        subject: `New comment on: "${preview}"`,
        html: `
          <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
            <p style="margin: 0 0 4px; font-size: 13px; color: #8A8580;">New comment on feedback you're watching:</p>
            <p style="margin: 0 0 16px; font-size: 14px; padding: 12px; background: #FAF8F5; border-radius: 8px; border: 1px solid #EDE9E4;">
              "${feedbackText}"
            </p>
            <p style="margin: 0 0 4px;">
              <strong>${commentAuthor}</strong>
              <span style="color: #8A8580; font-size: 13px;"> commented:</span>
            </p>
            <p style="margin: 0; font-size: 14px;">${commentBody}</p>
            <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 20px 0;" />
            <p style="margin: 0; font-size: 11px; color: #8A8580;">
              You're receiving this because you subscribed to updates on this feedback. Reply to this thread in your Two Cents dashboard to unsubscribe.
            </p>
          </div>
        `,
      })
    ),
  );
}
