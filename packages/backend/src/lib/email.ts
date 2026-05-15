import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.RESEND_FROM || 'Two Cents <notifications@twocents.dev>';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';

const CATEGORY_EMOJI: Record<string, string> = {
  who: '\u{1F937}',
  what: '\u{1F9D0}',
  where: '\u{1F50D}',
  when: '\u23F0',
  why: '\u{1F914}',
  how: '\u{1F6E0}\uFE0F',
};

export function getCategoryEmoji(category: string | null | undefined): string {
  return (category && CATEGORY_EMOJI[category]) || '';
}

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

/**
 * Team replies to user — sends email with link to reply page.
 */
export async function notifySupportReply(
  recipientEmail: string,
  replyToken: string,
  teamAuthor: string,
  replyBody: string,
  originalMessage: string,
) {
  if (!resend) return;

  const replyUrl = `${APP_URL}/support/reply/${replyToken}`;

  await resend.emails.send({
    from: FROM,
    to: recipientEmail,
    subject: 'Reply to your support request',
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
        <p style="margin: 0 0 4px;">
          <strong>${teamAuthor}</strong>
          <span style="color: #8A8580; font-size: 13px;"> replied to your support request:</span>
        </p>
        <p style="margin: 0 0 20px; font-size: 14px;">${replyBody}</p>
        <a href="${replyUrl}" style="display: inline-block; padding: 10px 20px; background: #2D2A26; color: #fff; text-decoration: none; border-radius: 6px; font-size: 14px;">View &amp; Reply</a>
        <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 20px 0;" />
        <p style="margin: 0 0 4px; font-size: 13px; color: #8A8580;">Your original request:</p>
        <p style="margin: 0; font-size: 14px; padding: 12px; background: #FAF8F5; border-radius: 8px; border: 1px solid #EDE9E4;">
          "${originalMessage}"
        </p>
        <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 20px 0;" />
        <p style="margin: 0; font-size: 11px; color: #8A8580;">
          You're receiving this because you submitted a support request via Two Cents.
        </p>
      </div>
    `,
  });
}

/**
 * Ship & Tell — notify subscribers that their feedback was shipped.
 */
export async function notifyShipped(
  subscribers: { email: string; name: string }[],
  feedbackText: string,
  changelogText: string,
  changelogUrl: string,
  projectName: string,
) {
  if (!resend || subscribers.length === 0) return;

  const preview = feedbackText.length > 60 ? feedbackText.slice(0, 60) + '...' : feedbackText;

  await Promise.allSettled(
    subscribers.map((sub) =>
      resend.emails.send({
        from: FROM,
        to: sub.email,
        subject: `We shipped it! "${preview}"`,
        html: `
          <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
            <p style="margin: 0 0 16px; font-size: 16px; font-weight: 600;">
              Hey ${sub.name} — great news!
            </p>
            <p style="margin: 0 0 12px; font-size: 14px;">
              Something you asked for in <strong>${projectName}</strong> just shipped:
            </p>
            <p style="margin: 0 0 4px; font-size: 13px; color: #8A8580;">Your feedback:</p>
            <p style="margin: 0 0 16px; font-size: 14px; padding: 12px; background: #FAF8F5; border-radius: 8px; border: 1px solid #EDE9E4;">
              "${feedbackText}"
            </p>
            <p style="margin: 0 0 4px; font-size: 13px; color: #8A8580;">What we did:</p>
            <p style="margin: 0 0 20px; font-size: 14px; padding: 12px; background: #E8F5F2; border-radius: 8px; border: 1px solid #C5E8E0;">
              ${changelogText}
            </p>
            <a href="${changelogUrl}" style="display: inline-block; padding: 10px 20px; background: #1A7F6D; color: #fff; text-decoration: none; border-radius: 6px; font-size: 14px;">
              See full changelog
            </a>
            <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 20px 0;" />
            <p style="margin: 0; font-size: 11px; color: #8A8580;">
              You're receiving this because you submitted feedback via Two Cents.
            </p>
          </div>
        `,
      })
    ),
  );
}

/**
 * Notify watchers when a feedback item changes stage.
 */
export async function notifyStageChange(
  watchers: { email: string; name: string }[],
  feedbackText: string,
  fromStage: string,
  toStage: string,
  projectName: string,
  portalUrl: string,
) {
  if (!resend || watchers.length === 0) return;

  const stageLabels: Record<string, string> = {
    pondering: 'Pondering',
    working: 'Working',
    completed: 'Completed',
  };

  const preview = feedbackText.length > 60 ? feedbackText.slice(0, 60) + '...' : feedbackText;
  const fromLabel = stageLabels[fromStage] || fromStage || 'Inbox';
  const toLabel = stageLabels[toStage] || toStage;

  await Promise.allSettled(
    watchers.map((sub) =>
      resend.emails.send({
        from: FROM,
        to: sub.email,
        subject: `Update: "${preview}" moved to ${toLabel}`,
        html: `
          <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
            <p style="margin: 0 0 16px; font-size: 16px; font-weight: 600;">
              Hey ${sub.name} — an item you're watching moved!
            </p>
            <p style="margin: 0 0 12px; font-size: 14px;">
              In <strong>${projectName}</strong>, this feedback changed stage:
            </p>
            <p style="margin: 0 0 16px; font-size: 14px; padding: 12px; background: #FAF8F5; border-radius: 8px; border: 1px solid #EDE9E4;">
              "${feedbackText}"
            </p>
            <p style="margin: 0 0 20px; font-size: 14px;">
              <span style="color: #8A8580;">${fromLabel}</span>
              <span style="margin: 0 8px;">\u2192</span>
              <strong style="color: #9B7ED8;">${toLabel}</strong>
            </p>
            <a href="${portalUrl}" style="display: inline-block; padding: 10px 20px; background: #1A7F6D; color: #fff; text-decoration: none; border-radius: 6px; font-size: 14px;">
              View Dashboard
            </a>
            <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 20px 0;" />
            <p style="margin: 0; font-size: 11px; color: #8A8580;">
              You're receiving this because you're watching this item. Toggle the bell icon on the card to unsubscribe.
            </p>
          </div>
        `,
      })
    ),
  );
}

/**
 * User replies on support thread — notify the project team.
 */
export async function notifyTeamOfUserReply(
  teamEmails: string[],
  userAuthor: string,
  replyBody: string,
  categoryEmoji: string,
  originalMessage: string,
  feedbackId: string,
) {
  if (!resend || teamEmails.length === 0) return;

  const truncated = originalMessage.length > 60 ? originalMessage.slice(0, 60) + '...' : originalMessage;
  const subject = `New reply on support request: ${categoryEmoji} \u2014 ${truncated}`;
  const dashboardUrl = `${APP_URL}/dashboard`;

  await Promise.allSettled(
    teamEmails.map((email) =>
      resend.emails.send({
        from: FROM,
        to: email,
        subject,
        html: `
          <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
            <p style="margin: 0 0 4px;">
              <strong>${userAuthor}</strong>
              <span style="color: #8A8580; font-size: 13px;"> replied on a support request:</span>
            </p>
            <p style="margin: 0 0 20px; font-size: 14px;">${replyBody}</p>
            <a href="${dashboardUrl}" style="display: inline-block; padding: 10px 20px; background: #2D2A26; color: #fff; text-decoration: none; border-radius: 6px; font-size: 14px;">View in Dashboard</a>
            <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 20px 0;" />
            <p style="margin: 0; font-size: 11px; color: #8A8580;">
              You're receiving this because you're a member of this project on Two Cents.
            </p>
          </div>
        `,
      })
    ),
  );
}
