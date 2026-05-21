import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';
import { categorizeFeedback } from '@/lib/ai/categorize';
import { extractTags } from '@/lib/ai/tag';
import { triageFeedback } from '@/lib/ai/triage';
import { dispatchWebhooks } from '@/lib/webhook';
import { notifySlackNewFeedback } from '@/lib/slack';

const limiter = new RateLimiter(10, 60_000);

interface FormField {
  id: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!limiter.check(ip)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { slug } = await params;
  const body = await req.json();

  const form = await db.form.findUnique({
    where: { slug },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          webhookUrls: true,
          apiKeySecret: true,
          slackWebhookUrl: true,
        },
      },
    },
  });

  if (!form) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (form.status === 'disabled') {
    return NextResponse.json({ error: 'This form is no longer accepting responses' }, { status: 410 });
  }

  const fields = form.fields as unknown as FormField[];

  const fieldValues: Record<string, string> = {};
  for (const field of fields) {
    const value = (body[field.id] || '').toString().trim();
    if (field.required && !value) {
      return NextResponse.json({ error: `${field.label} is required` }, { status: 400 });
    }
    if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return NextResponse.json({ error: `${field.label} must be a valid email` }, { status: 400 });
    }
    if (value) fieldValues[field.label] = value;
  }

  const primaryParts = Object.entries(fieldValues).map(([label, value]) => `${label}: ${value}`);
  const primary = primaryParts.join('\n');

  const emailField = fields.find((f) => f.type === 'email');
  const nameField = fields.find((f) => f.type === 'text' && f.label.toLowerCase().includes('name'));
  const submitterEmail = emailField ? (body[emailField.id] || '').toString().trim() : undefined;
  const submitterName = nameField ? (body[nameField.id] || '').toString().trim() : undefined;

  const category = form.type === 'contact' ? 'contact_form' : 'survey';

  const feedback = await db.feedback.create({
    data: {
      projectId: form.project.id,
      sentiment: 3,
      type: 'feedback',
      category,
      responses: { primary, fields: fieldValues },
      metadata: {
        formId: form.id,
        formSlug: form.slug,
        formName: form.name,
        submitterEmail: submitterEmail || undefined,
        submitterName: submitterName || undefined,
      },
    },
  });

  if (submitterEmail) {
    await db.subscription.upsert({
      where: { feedbackId_email: { feedbackId: feedback.id, email: submitterEmail } },
      create: {
        feedbackId: feedback.id,
        email: submitterEmail,
        name: submitterName || submitterEmail,
      },
      update: {},
    });
  }

  processFormSubmissionAsync(
    form.project.id,
    feedback.id,
    primary,
    category,
    form.project.webhookUrls,
    form.project.apiKeySecret,
    form.project.slackWebhookUrl,
    form.project.name,
    submitterEmail,
  ).catch((err) => console.error('Form submission async processing failed:', err));

  return NextResponse.json({ success: true, feedbackId: feedback.id }, { status: 202 });
}

async function processFormSubmissionAsync(
  projectId: string,
  feedbackId: string,
  text: string,
  category: string,
  webhookUrls: unknown,
  apiKeySecret: string,
  slackWebhookUrl: string | null,
  projectName: string,
  submitterEmail?: string,
) {
  try {
    if (!text) return;

    let aiCategory: string | undefined;
    let tagNames: string[] = [];

    if (process.env.ANTHROPIC_API_KEY) {
      aiCategory = await categorizeFeedback(text);
      await db.feedback.update({ where: { id: feedbackId }, data: { category: aiCategory || category } });

      tagNames = await extractTags(text);
      for (const name of tagNames) {
        const tag = await db.tag.upsert({
          where: { projectId_name: { projectId, name } },
          create: { projectId, name, feedbackCount: 1 },
          update: { feedbackCount: { increment: 1 } },
        });
        await db.feedbackTag.create({ data: { feedbackId, tagId: tag.id } });
      }

      const triage = await triageFeedback(text, 'feedback', projectId);
      await db.feedback.update({
        where: { id: feedbackId },
        data: {
          aiDifficulty: triage.difficulty,
          aiRisk: triage.risk,
          aiAgentCodeable: triage.agentCodeable,
          aiReasoning: triage.reasoning,
        },
      });
    }

    const urls = (webhookUrls as string[]) || [];
    if (urls.length > 0) {
      const payload = { event: 'feedback.created', feedback: { id: feedbackId, category: aiCategory || category, tags: tagNames, source: 'form' } };
      await dispatchWebhooks(urls, payload, apiKeySecret);
    }

    if (slackWebhookUrl) {
      notifySlackNewFeedback(slackWebhookUrl, projectName, 'feedback', text, aiCategory || category, 3, submitterEmail || null)
        .catch((err) => console.error('Slack notification failed:', err));
    }
  } catch (err) {
    console.error('Async processing failed for form submission', feedbackId, err);
  }
}
