import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.RESEND_FROM || 'Two Cents <team@toocents.co>';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://twocentsbackend-production.up.railway.app';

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

/**
 * Send a password reset link.
 */
export async function sendPasswordReset(recipientEmail: string, token: string) {
  if (!resend) return;

  const resetUrl = `${APP_URL}?reset=${token}`;

  await resend.emails.send({
    from: FROM,
    to: recipientEmail,
    subject: 'Reset your Two Cents password',
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
        <div style="margin-bottom: 24px;">
          <span style="font-size: 20px; font-weight: 700; letter-spacing: -0.02em;">
            <span style="color: #9B7ED8;">Too</span> <span style="color: #6B6560;">Cents</span>
          </span>
        </div>
        <p style="margin: 0 0 16px; font-size: 16px; font-weight: 600;">
          Password reset requested
        </p>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #6B6560;">
          Click the button below to set a new password. This link expires in 1 hour.
        </p>
        <a href="${resetUrl}" style="display: inline-block; padding: 12px 28px; background: #9B7ED8; color: #fff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
          Reset Password
        </a>
        <p style="margin: 20px 0 0; font-size: 13px; color: #8A8580; line-height: 1.5;">
          If you didn't request this, you can safely ignore this email.
        </p>
        <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 24px 0;" />
        <p style="margin: 0; font-size: 11px; color: #8A8580;">
          Two Cents &middot; Closed-loop feedback for teams that ship
        </p>
      </div>
    `,
  });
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
  replyToken?: string | null,
) {
  if (!resend || watchers.length === 0) return;

  const stageLabels: Record<string, string> = {
    pondering: 'Up Next',
    working: 'Working On It',
    completed: 'Completed',
  };

  const stageDescriptions: Record<string, string> = {
    pondering: "Your request is queued up and we'll get to it soon.",
    working: "We're actively working on your request right now.",
    completed: "Your request has been completed!",
  };

  const preview = feedbackText.length > 60 ? feedbackText.slice(0, 60) + '...' : feedbackText;
  const toLabel = stageLabels[toStage] || toStage;
  const description = stageDescriptions[toStage] || `Your request moved to ${toLabel}.`;
  const isCompleted = toStage === 'completed';
  const accentColor = isCompleted ? '#22C55E' : '#9B7ED8';

  await Promise.allSettled(
    watchers.map((sub) => {
      // Build portal link with track token so they land on their ticket
      const trackUrl = replyToken
        ? `${portalUrl}?track=${encodeURIComponent(replyToken)}&tab=tickets`
        : portalUrl;

      return resend.emails.send({
        from: FROM,
        to: sub.email,
        subject: isCompleted
          ? `Done! "${preview}"`
          : `Update on your request: "${preview}"`,
        html: `
          <div style="font-family: 'DM Sans', system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
            <div style="margin-bottom: 24px;">
              <span style="font-size: 20px; font-weight: 700; letter-spacing: -0.02em;">
                <span style="color: #9B7ED8;">Too</span> <span style="color: #6B6560;">Cents</span>
              </span>
            </div>
            <p style="margin: 0 0 16px; font-size: 16px; font-weight: 600;">
              ${isCompleted ? `Hey ${sub.name} — it's done!` : `Hey ${sub.name} — your request is moving!`}
            </p>
            <p style="margin: 0 0 16px; font-size: 14px; padding: 12px; background: #FAF8F5; border-radius: 8px; border: 1px solid #EDE9E4; color: #3D3A36;">
              &ldquo;${feedbackText}&rdquo;
            </p>
            <div style="margin: 0 0 16px; padding: 14px 16px; background: ${accentColor}10; border-radius: 10px; border: 1px solid ${accentColor}25;">
              <p style="margin: 0 0 4px; font-size: 12px; font-weight: 600; color: #8A8580; text-transform: uppercase; letter-spacing: 0.5px;">
                Status
              </p>
              <p style="margin: 0; font-size: 16px; font-weight: 700; color: ${accentColor};">
                ${toLabel}
              </p>
            </div>
            <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #6B6560;">
              ${description}
            </p>
            <a href="${trackUrl}" style="display: inline-block; padding: 12px 28px; background: ${accentColor}; color: #fff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
              ${isCompleted ? 'See Your Ticket' : 'Track Your Request'}
            </a>
            <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 24px 0;" />
            <p style="margin: 0; font-size: 11px; color: #8A8580;">
              You're receiving this because you asked to be notified about this request in ${projectName}.
            </p>
          </div>
        `,
      });
    }),
  );
}

/**
 * Invite a new member to a workspace (from the Members page).
 */
export async function sendMemberInvite(
  recipientEmail: string,
  recipientName: string | null,
  inviterName: string,
  projectName: string,
  role: string,
) {
  if (!resend) return;

  const greeting = recipientName ? `Hi ${recipientName}` : 'Hi there';
  const roleLabel = role === 'admin' ? 'an admin' : 'a team member';

  await resend.emails.send({
    from: FROM,
    to: recipientEmail,
    subject: `You've been added to ${projectName} on Two Cents`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
        <div style="margin-bottom: 24px;">
          <span style="font-size: 20px; font-weight: 700; letter-spacing: -0.02em;">
            <span style="color: #9B7ED8;">Too</span> <span style="color: #6B6560;">Cents</span>
          </span>
        </div>
        <p style="margin: 0 0 16px; font-size: 16px; font-weight: 600;">
          ${greeting} — you're in!
        </p>
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #6B6560;">
          <strong>${inviterName}</strong> added you as ${roleLabel} on <strong>${projectName}</strong>.
          You can now view feedback, triage support requests, and collaborate with the team.
        </p>
        <a href="${APP_URL}?invite=1" style="display: inline-block; padding: 12px 28px; background: #9B7ED8; color: #fff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
          Open Two Cents
        </a>
        <p style="margin: 20px 0 0; font-size: 13px; color: #8A8580; line-height: 1.5;">
          Don't have an account yet? Click the button above and sign up with this email address (<strong>${recipientEmail}</strong>) to get started.
        </p>
        <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 24px 0;" />
        <p style="margin: 0; font-size: 11px; color: #8A8580;">
          You're receiving this because someone invited you to Two Cents.
        </p>
      </div>
    `,
  });
}

/**
 * Invite team members during onboarding project creation.
 */
export async function sendOnboardingInvite(
  recipientEmail: string,
  recipientName: string | null,
  inviterName: string,
  projectName: string,
) {
  if (!resend) return;

  const greeting = recipientName ? `Hi ${recipientName}` : 'Hi there';

  await resend.emails.send({
    from: FROM,
    to: recipientEmail,
    subject: `${inviterName} invited you to ${projectName} on Two Cents`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
        <div style="margin-bottom: 24px;">
          <span style="font-size: 20px; font-weight: 700; letter-spacing: -0.02em;">
            <span style="color: #9B7ED8;">Too</span> <span style="color: #6B6560;">Cents</span>
          </span>
        </div>
        <p style="margin: 0 0 16px; font-size: 16px; font-weight: 600;">
          ${greeting} — you've been invited!
        </p>
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #6B6560;">
          <strong>${inviterName}</strong> just set up <strong>${projectName}</strong> on Two Cents and wants you on the team.
          Two Cents is a closed-loop feedback platform — your users submit feedback, you triage and ship, and they see every step of the journey.
        </p>
        <a href="${APP_URL}?invite=1" style="display: inline-block; padding: 12px 28px; background: #9B7ED8; color: #fff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
          Join ${projectName}
        </a>
        <p style="margin: 20px 0 0; font-size: 13px; color: #8A8580; line-height: 1.5;">
          Sign up with this email address (<strong>${recipientEmail}</strong>) and you'll automatically have access to the workspace.
        </p>
        <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 24px 0;" />
        <p style="margin: 0; font-size: 11px; color: #8A8580;">
          You're receiving this because someone invited you to Two Cents.
        </p>
      </div>
    `,
  });
}

/**
 * Send widget setup instructions to an IT contact during onboarding.
 */
export async function sendItSetupEmail(
  recipientEmail: string,
  recipientName: string | null,
  senderName: string,
  projectName: string,
  apiKey: string,
) {
  if (!resend) return;

  const greeting = recipientName ? `Hi ${recipientName}` : 'Hi there';
  const widgetSnippet = `&lt;script src=&quot;${APP_URL}/v1/widget.js&quot; data-key=&quot;${apiKey}&quot;&gt;&lt;/script&gt;`;

  await resend.emails.send({
    from: FROM,
    to: recipientEmail,
    subject: `Widget setup request from ${senderName} — Two Cents`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
        <div style="margin-bottom: 24px;">
          <span style="font-size: 20px; font-weight: 700; letter-spacing: -0.02em;">
            <span style="color: #9B7ED8;">Too</span> <span style="color: #6B6560;">Cents</span>
          </span>
        </div>
        <p style="margin: 0 0 16px; font-size: 16px; font-weight: 600;">
          ${greeting} — quick setup request
        </p>
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #6B6560;">
          <strong>${senderName}</strong> is setting up <strong>${projectName}</strong> on Two Cents and needs a small widget snippet added to the site.
          It's a single script tag — takes about 30 seconds.
        </p>
        <div style="margin: 0 0 20px; padding: 14px; background: #FAF8F5; border: 1px solid #EDE9E4; border-radius: 8px; font-family: monospace; font-size: 12px; word-break: break-all; line-height: 1.6;">
          ${widgetSnippet}
        </div>
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #6B6560;">
          Paste the snippet above before the closing <code>&lt;/body&gt;</code> tag. That's it!
        </p>
        <a href="${APP_URL}/dashboard/widgets" style="display: inline-block; padding: 12px 28px; background: #9B7ED8; color: #fff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
          Full Setup Instructions
        </a>
        <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 24px 0;" />
        <p style="margin: 0; font-size: 11px; color: #8A8580;">
          You're receiving this because ${senderName} sent you setup instructions from Two Cents.
        </p>
      </div>
    `,
  });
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
