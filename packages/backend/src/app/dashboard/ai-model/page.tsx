import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { AiModelContent } from './ai-model-content';

export default async function AiModelPage() {
  const session = await getSession();
  if (!session) redirect('/');

  // Check admin access
  const membership = await db.projectMember.findFirst({
    where: { userId: session.userId, role: { in: ['owner', 'admin'] } },
  });
  if (!membership) redirect('/dashboard');

  const setting = await db.systemSetting.findUnique({ where: { key: 'ai_provider' } });
  const currentProvider = (setting?.value as string) || 'morpheus';

  return <AiModelContent currentProvider={currentProvider} />;
}
