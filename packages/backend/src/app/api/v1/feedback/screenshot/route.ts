import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { uploadFile, isS3Configured } from '@/lib/storage';
import { randomUUID } from 'crypto';
import { aiVision } from '@/lib/ai/client';

export async function POST(req: Request) {
  const apiKey = req.headers.get('x-api-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'Missing API key' }, { status: 401 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: apiKey },
  });
  if (!project) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'No file' }, { status: 400 });
  }

  // Validate file type
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ error: 'Invalid file type' }, { status: 400 });
  }

  // Limit to 5MB
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'File too large (max 5MB)' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];

  // Upload to S3 if configured, otherwise store as data URL
  let url: string;
  let key: string;
  if (isS3Configured()) {
    key = `${project.id}/${randomUUID()}.${ext}`;
    url = await uploadFile(key, buffer, file.type);
  } else {
    // Fallback: store as base64 data URL (works without S3)
    key = randomUUID();
    url = `data:${file.type};base64,${buffer.toString('base64')}`;
  }

  // Run AI vision analysis if requested
  const analyze = formData.get('analyze') === 'true';
  let analysis: string | null = null;
  if (analyze) {
    try {
      const base64 = buffer.toString('base64');
      const result = await aiVision({
        imageBase64: base64,
        mediaType: file.type as 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif',
        prompt: `You are analyzing a screenshot submitted as a bug report or feedback for a web/mobile application. Describe what you see concisely:

1. What part of the UI is shown (page, section, component)
2. If there's a visible issue (broken element, error message, misalignment, etc.), describe exactly where it is and what's wrong
3. Note any relevant text, button labels, or error messages visible

Be specific about locations (e.g., "top-right corner", "the third item in the sidebar list"). Keep it under 150 words. Write as a helpful bug report context, not a generic image description.`,
        max_tokens: 300,
      });
      analysis = result?.text || null;
    } catch (err) {
      console.error('Vision analysis failed:', err);
    }
  }

  return NextResponse.json({ id: key, url, analysis }, { status: 201 });
}
