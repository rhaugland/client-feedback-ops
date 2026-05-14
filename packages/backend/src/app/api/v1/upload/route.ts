import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { uploadFile, isS3Configured } from '@/lib/storage';
import { randomUUID } from 'crypto';

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'No file' }, { status: 400 });
  }

  const maxSize = 2 * 1024 * 1024; // 2MB for base64 fallback, 5MB for S3
  const s3 = isS3Configured();
  if (file.size > (s3 ? 5 * 1024 * 1024 : maxSize)) {
    return NextResponse.json({ error: `File too large (max ${s3 ? '5' : '2'}MB)` }, { status: 400 });
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const allowed = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
  if (!allowed.includes(ext)) {
    return NextResponse.json({ error: 'Invalid file type' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (s3) {
    const key = `comments/${randomUUID()}.${ext}`;
    const url = await uploadFile(key, buffer, file.type || 'image/png');
    return NextResponse.json({ url }, { status: 201 });
  }

  // Fallback: return base64 data URL (stored inline in the comment)
  const base64 = buffer.toString('base64');
  const mimeType = file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`;
  const url = `data:${mimeType};base64,${base64}`;
  return NextResponse.json({ url }, { status: 201 });
}
