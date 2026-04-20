import { cookies } from 'next/headers';
import { db } from '@/lib/db';

export async function getSelectedProject(userId: string) {
  const cookieStore = await cookies();
  const selectedProjectId = cookieStore.get('tc_project')?.value;

  // If a project is selected via cookie, verify the user is a member
  if (selectedProjectId) {
    const membership = await db.projectMember.findFirst({
      where: { userId, projectId: selectedProjectId },
      include: { project: true },
    });
    if (membership) return membership;
  }

  // Fallback to first project
  return db.projectMember.findFirst({
    where: { userId },
    include: { project: true },
    orderBy: { project: { createdAt: 'asc' } },
  });
}
