import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import { db } from '@/lib/db';
import Anthropic from '@anthropic-ai/sdk';
import { logAnthropicCost } from '@/lib/cost-logger';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const membership = await getSelectedProject(session.userId);
  if (!membership) return NextResponse.json({ error: 'No project' }, { status: 400 });

  const { prompt, feedbackId, source, projectId: requestedProjectId } = await req.json();
  if (!prompt?.trim()) return NextResponse.json({ error: 'Prompt required' }, { status: 400 });

  // Get feedback context if linked
  let feedbackContext = '';
  if (feedbackId) {
    const fb = await db.feedback.findUnique({
      where: { id: feedbackId },
      include: { comments: { orderBy: { createdAt: 'asc' } } },
    });
    if (fb) {
      feedbackContext = `\n\nOriginal user feedback: "${(fb.responses as any)?.primary || ''}"`;
      if (fb.category) feedbackContext += `\nCategory: ${fb.category}`;
      if (fb.votes > 0) feedbackContext += `\nUpvotes: ${fb.votes}`;
      if (fb.comments.length > 0) {
        feedbackContext += `\nTeam comments:\n${fb.comments.map((c) => `- ${c.author}: ${c.body}`).join('\n')}`;
      }
    }
  }

  if (!process.env.MORPHEUS_API_KEY) {
    return NextResponse.json({ error: 'AI not configured' }, { status: 500 });
  }

  const client = new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY });
  const resp = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1500,
    messages: [{
      role: 'user',
      content: `You are a product development assistant. A user wants to build something based on feedback from their users. Generate a clear, actionable build plan with specific steps.

Project: ${membership.project.name}
${feedbackContext}

User's build request: "${prompt.trim()}"

Generate a build plan with:
1. A short title (one line)
2. A brief summary of what will be built (2-3 sentences)
3. Step-by-step implementation plan (3-7 steps, each with a clear action)
4. Expected outcome

Format as markdown. Keep it practical and concise — this is for a builder, not a stakeholder.`,
    }],
  });

  logAnthropicCost(membership.projectId, resp as any);
  const plan = (resp.content[0] as { text: string }).text.trim();

  // Use requested projectId if provided and user has access, else default
  let targetProjectId = membership.projectId;
  if (requestedProjectId) {
    const hasMembership = await db.projectMember.findFirst({ where: { userId: session.userId, projectId: requestedProjectId } });
    if (hasMembership) targetProjectId = requestedProjectId;
  }

  const build = await db.build.create({
    data: {
      projectId: targetProjectId,
      feedbackId: feedbackId || null,
      prompt: prompt.trim(),
      plan,
      status: 'draft',
      source: source === 'team' ? 'team' : 'ai',
    },
  });

  return NextResponse.json(build);
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });

  const projectIds = memberships.map((m) => m.projectId);

  const builds = await db.build.findMany({
    where: { projectId: { in: projectIds } },
    include: {
      project: { select: { name: true } },
      feedback: { select: { responses: true, votes: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return NextResponse.json(builds);
}
