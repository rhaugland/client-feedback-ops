import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const CONTACT_FIELDS = [
  { id: crypto.randomUUID(), label: 'Name', type: 'text', required: true, placeholder: 'Your name' },
  { id: crypto.randomUUID(), label: 'Email', type: 'email', required: true, placeholder: 'you@example.com' },
  { id: crypto.randomUUID(), label: 'Message', type: 'textarea', required: true, placeholder: 'How can we help?' },
];

const SURVEY_FIELDS = [
  { id: crypto.randomUUID(), label: 'Your feedback', type: 'textarea', required: true, placeholder: 'Tell us what you think...' },
];

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectId, name, type, fields, logoUrl, formColors } = await req.json();

  if (!projectId || !name?.trim()) {
    return NextResponse.json({ error: 'projectId and name required' }, { status: 400 });
  }

  const validTypes = ['contact', 'survey'];
  if (!validTypes.includes(type)) {
    return NextResponse.json({ error: 'type must be "contact" or "survey"' }, { status: 400 });
  }

  if (name.trim().length > 100) {
    return NextResponse.json({ error: 'Name must be 100 characters or less' }, { status: 400 });
  }

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  let formFields = fields;
  if (!formFields || !Array.isArray(formFields) || formFields.length === 0) {
    formFields = type === 'contact' ? CONTACT_FIELDS : SURVEY_FIELDS;
  }

  if (formFields.length > 10) {
    return NextResponse.json({ error: 'Maximum 10 fields allowed' }, { status: 400 });
  }

  let slug = crypto.randomBytes(4).toString('hex');
  let existing = await db.form.findUnique({ where: { slug } });
  while (existing) {
    slug = crypto.randomBytes(4).toString('hex');
    existing = await db.form.findUnique({ where: { slug } });
  }

  const form = await db.form.create({
    data: {
      projectId,
      name: name.trim(),
      type,
      slug,
      fields: formFields,
      logoUrl: logoUrl || null,
      formColors: formColors || null,
    },
  });

  return NextResponse.json(form);
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const forms = await db.form.findMany({
    where: { projectId: { in: projectIds } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(forms);
}
