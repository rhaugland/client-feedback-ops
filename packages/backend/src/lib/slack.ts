/**
 * Slack incoming webhook notifications.
 * Posts formatted messages to a project's configured Slack channel.
 */

interface SlackBlock {
  type: string;
  text?: { type: string; text: string; emoji?: boolean };
  elements?: { type: string; text: string }[];
  fields?: { type: string; text: string }[];
}

function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + '...' : str;
}

async function postToSlack(webhookUrl: string, blocks: SlackBlock[], text: string): Promise<void> {
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, blocks }),
    });
    if (!res.ok) {
      console.error('Slack webhook failed:', res.status, await res.text().catch(() => ''));
    }
  } catch (err) {
    console.error('Slack webhook error:', err);
  }
}

/**
 * Notify Slack when new feedback or support is submitted.
 */
export async function notifySlackNewFeedback(
  webhookUrl: string,
  projectName: string,
  type: string,
  text: string,
  category: string | null,
  sentiment: number,
  submitterEmail: string | null,
): Promise<void> {
  const emoji = type === 'support' ? ':headphones:' : type === 'fanmail' ? ':heart:' : ':speech_balloon:';
  const typeLabel = type === 'support' ? 'Support Request' : type === 'fanmail' ? 'Fan Mail' : 'Feedback';
  const sentimentEmoji = sentiment >= 4 ? ':smile:' : sentiment >= 3 ? ':neutral_face:' : ':disappointed:';

  const blocks: SlackBlock[] = [
    {
      type: 'header',
      text: { type: 'plain_text', text: `${emoji} New ${typeLabel}`, emoji: true },
    },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: `*${truncate(text, 500)}*` },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Project:*\n${projectName}` },
        { type: 'mrkdwn', text: `*Sentiment:*\n${sentimentEmoji} ${sentiment}/5` },
        ...(category ? [{ type: 'mrkdwn', text: `*Category:*\n${category}` }] : []),
        ...(submitterEmail ? [{ type: 'mrkdwn', text: `*From:*\n${submitterEmail}` }] : []),
      ],
    },
    {
      type: 'context',
      elements: [{ type: 'mrkdwn', text: `via Too Cents · ${new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` }],
    },
  ];

  await postToSlack(webhookUrl, blocks, `New ${typeLabel} on ${projectName}: ${truncate(text, 100)}`);
}

/**
 * Notify Slack when a team member replies to a support thread.
 */
export async function notifySlackSupportReply(
  webhookUrl: string,
  projectName: string,
  author: string,
  replyText: string,
  originalText: string,
): Promise<void> {
  const blocks: SlackBlock[] = [
    {
      type: 'header',
      text: { type: 'plain_text', text: ':reply: Support Reply Sent', emoji: true },
    },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: `*${author}* replied to a support thread:` },
    },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: `> ${truncate(replyText, 400)}` },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Project:*\n${projectName}` },
        { type: 'mrkdwn', text: `*Original:*\n${truncate(originalText, 100)}` },
      ],
    },
    {
      type: 'context',
      elements: [{ type: 'mrkdwn', text: `via Too Cents · ${new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` }],
    },
  ];

  await postToSlack(webhookUrl, blocks, `${author} replied to support on ${projectName}: ${truncate(replyText, 100)}`);
}
