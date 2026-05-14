import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { uploadFile, isS3Configured } from '@/lib/storage';
import { randomUUID } from 'crypto';

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isS3Configured()) {
    return NextResponse.json({ error: 'File upload not configured' }, { status: 501 });
  }

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'No file' }, { status: 400 });
  }

  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    return NextResponse.json({ error: 'File too large (max 5MB)' }, { status: 400 });
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const allowed = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
  if (!allowed.includes(ext)) {
    return NextResponse.json({ error: 'Invalid file type' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const key = `comments/${randomUUID()}.${ext}`;
  const url = await uploadFile(key, buffer, file.type || 'image/png');

  return NextResponse.json({ url }, { status: 201 });
}
