import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { uploadFile, isS3Configured } from '@/lib/storage';
import { randomUUID } from 'crypto';

export async function POST(req: Request) {
  if (!isS3Configured()) {
    return NextResponse.json(
      { error: 'Screenshot upload not configured' },
      { status: 501 }
    );
  }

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

  const buffer = Buffer.from(await file.arrayBuffer());
  const key = `${project.id}/${randomUUID()}.png`;
  const url = await uploadFile(key, buffer, 'image/png');

  return NextResponse.json({ id: key, url }, { status: 201 });
}
