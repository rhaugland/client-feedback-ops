import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { OnboardingFlow } from './onboarding-flow';

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect('/');

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, onboardedAt: true },
  });
  if (!user) redirect('/');
  if (user.onboardedAt) redirect('/dashboard');

  // Find projects this user is already a member of (invited before signup)
  const memberships = await db.projectMember.findMany({
    where: { userId: user.id },
    include: { project: { select: { id: true, name: true, apiKeyPublic: true, apiKeySecret: true } } },
  });

  const existingProjects = memberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
    apiKeyPublic: m.project.apiKeyPublic,
    apiKeySecret: m.project.apiKeySecret,
  }));

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: 'var(--bg, #f2f3f8)' }}
    >
      <OnboardingFlow
        userName={user.name || user.email.split('@')[0]}
        existingProjects={existingProjects}
        appUrl={process.env.NEXT_PUBLIC_APP_URL || 'https://isotropicbackend-production.up.railway.app'}
      />
    </div>
  );
}
