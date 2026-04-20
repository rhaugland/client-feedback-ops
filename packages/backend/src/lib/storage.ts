import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

function createS3Client(): S3Client | null {
  if (!process.env.S3_ACCESS_KEY || !process.env.S3_SECRET_KEY) {
    return null;
  }
  return new S3Client({
    region: process.env.S3_REGION || 'auto',
    endpoint: process.env.S3_ENDPOINT,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY,
      secretAccessKey: process.env.S3_SECRET_KEY,
    },
  });
}

const BUCKET = process.env.S3_BUCKET || 'twocents-screenshots';

export function isS3Configured(): boolean {
  return !!(process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY);
}

export async function uploadFile(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  const s3 = createS3Client();
  if (!s3) {
    throw new Error('S3 not configured');
  }

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return `${process.env.S3_PUBLIC_URL || ''}/${key}`;
}
