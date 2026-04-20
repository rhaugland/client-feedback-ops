import { db } from '@/lib/db';

export async function seedDemoData(userId: string) {
  // Create Demo Project
  const project = await db.project.create({
    data: { name: 'Demo Project', members: { create: { userId, role: 'owner' } } },
  });

  // Create tags
  const tags = await Promise.all(
    ['navigation', 'checkout', 'mobile', 'performance', 'onboarding'].map((name) =>
      db.tag.create({ data: { projectId: project.id, name, feedbackCount: 0 } })
    )
  );

  // Create a cluster
  const cluster = await db.cluster.create({
    data: { projectId: project.id, count: 3 },
  });

  // Create feedback entries
  const feedbackData = [
    { sentiment: 1, category: 'bug', responses: { primary: 'The checkout page crashes when I add more than 3 items to my cart', secondary: 'I was trying to buy gifts for my team' }, tags: ['checkout'], clusterId: cluster.id },
    { sentiment: 1, category: 'bug', responses: { primary: 'Cart breaks with multiple items, had to refresh and start over' }, tags: ['checkout'], clusterId: cluster.id },
    { sentiment: 2, category: 'ux_issue', responses: { primary: 'The navigation menu is confusing on mobile - I can never find settings' }, tags: ['navigation', 'mobile'] },
    { sentiment: 2, category: 'bug', responses: { primary: 'Same cart issue here, lost my whole order' }, tags: ['checkout'], clusterId: cluster.id },
    { sentiment: 3, category: 'feature_request', responses: { primary: 'It would be nice to have a dark mode option' }, tags: [] },
    { sentiment: 4, category: 'praise', responses: { primary: 'The new onboarding flow is really smooth, much better than before' }, tags: ['onboarding'] },
    { sentiment: 5, category: 'praise', responses: { primary: 'Absolutely love the search feature - it finds everything instantly' }, tags: ['performance'] },
    { sentiment: 4, category: 'feature_request', responses: { primary: 'Would be great to export my data as CSV' }, tags: [] },
    { sentiment: 3, category: 'ux_issue', responses: { primary: 'The loading spinner stays forever on slow connections' }, tags: ['performance', 'mobile'] },
    { sentiment: 5, category: 'praise', responses: { primary: 'Best onboarding experience I have had with any SaaS tool' }, tags: ['onboarding'] },
  ];

  for (const item of feedbackData) {
    const fb = await db.feedback.create({
      data: {
        projectId: project.id,
        sentiment: item.sentiment,
        category: item.category,
        responses: item.responses,
        metadata: { url: 'https://demo-app.example.com', viewport: '1440x900', timestamp: new Date().toISOString() },
        clusterId: item.clusterId || null,
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      },
    });

    // Link tags
    for (const tagName of item.tags) {
      const tag = tags.find((t) => t.name === tagName);
      if (tag) {
        await db.feedbackTag.create({ data: { feedbackId: fb.id, tagId: tag.id } });
        await db.tag.update({ where: { id: tag.id }, data: { feedbackCount: { increment: 1 } } });
      }
    }
  }

  return project;
}
