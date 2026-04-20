import { db } from '@/lib/db';

export async function seedDemoData(userId: string) {
  // Create Demo Project
  const project = await db.project.create({
    data: { name: 'Demo Project', members: { create: { userId, role: 'owner' } } },
  });

  // Create a cluster
  const cluster = await db.cluster.create({
    data: { projectId: project.id, count: 3 },
  });

  // Create feedback entries with votes and statuses
  const feedbackData = [
    { sentiment: 1, category: 'bug', responses: { primary: 'The checkout page crashes when I add more than 3 items to my cart' }, clusterId: cluster.id, votes: 8, status: 'in_dev' },
    { sentiment: 1, category: 'bug', responses: { primary: 'Cart breaks with multiple items, had to refresh and start over' }, clusterId: cluster.id, votes: 5, status: 'in_dev' },
    { sentiment: 2, category: 'ux_issue', responses: { primary: 'The navigation menu is confusing on mobile - I can never find settings' }, clusterId: null, votes: 3, status: 'waiting' },
    { sentiment: 2, category: 'bug', responses: { primary: 'Same cart issue here, lost my whole order' }, clusterId: cluster.id, votes: 4, status: 'in_dev' },
    { sentiment: 1, category: 'bug', responses: { primary: 'Payment form resets if I switch tabs, lost all my card info twice' }, clusterId: null, votes: 6, status: 'waiting' },
    { sentiment: 3, category: 'feature_request', responses: { primary: 'It would be nice to have a dark mode option' }, clusterId: null, votes: 12, status: null },
    { sentiment: 4, category: 'praise', responses: { primary: 'The new onboarding flow is really smooth, much better than before' }, clusterId: null, votes: 2, status: null },
    { sentiment: 5, category: 'praise', responses: { primary: 'Absolutely love the search feature - it finds everything instantly' }, clusterId: null, votes: 7, status: null },
    { sentiment: 4, category: 'feature_request', responses: { primary: 'Would be great to export my data as CSV' }, clusterId: null, votes: 9, status: 'waiting' },
    { sentiment: 3, category: 'ux_issue', responses: { primary: 'The loading spinner stays forever on slow connections' }, clusterId: null, votes: 1, status: null },
    { sentiment: 5, category: 'praise', responses: { primary: 'Best onboarding experience I have had with any SaaS tool' }, clusterId: null, votes: 3, status: null },
    { sentiment: 2, category: 'ux_issue', responses: { primary: 'Clicking back from the settings page takes me to the homepage instead of the previous page' }, clusterId: null, votes: 2, status: null },
    { sentiment: 4, category: 'praise', responses: { primary: 'The dashboard redesign looks great - way cleaner than before' }, clusterId: null, votes: 4, status: null },
    { sentiment: 3, category: 'feature_request', responses: { primary: 'Can we get Slack notifications when new feedback comes in?' }, clusterId: null, votes: 11, status: 'waiting' },
    { sentiment: 1, category: 'bug', responses: { primary: 'Got a 500 error three times today trying to upload a screenshot' }, clusterId: null, votes: 3, status: 'in_dev' },
    { sentiment: 5, category: 'praise', responses: { primary: 'Your support team replied in 5 minutes. Incredible.' }, clusterId: null, votes: 1, status: null },
    { sentiment: 2, category: 'ux_issue', responses: { primary: 'The font is too small on the analytics page, hard to read on my laptop' }, clusterId: null, votes: 0, status: null },
    { sentiment: 4, category: 'feature_request', responses: { primary: 'Would love to be able to tag feedback manually from the dashboard' }, clusterId: null, votes: 6, status: null },
    { sentiment: 3, category: 'other', responses: { primary: 'Not sure where to leave this but the pricing page still shows old plans' }, clusterId: null, votes: 0, status: 'delete' },
    { sentiment: 5, category: 'praise', responses: { primary: 'This tool paid for itself in week one - found a critical UX issue we missed' }, clusterId: null, votes: 5, status: null },
  ];

  for (const item of feedbackData) {
    await db.feedback.create({
      data: {
        projectId: project.id,
        sentiment: item.sentiment,
        category: item.category,
        responses: item.responses,
        metadata: { url: 'https://demo-app.example.com', viewport: '1440x900' },
        clusterId: item.clusterId || null,
        votes: item.votes,
        status: item.status,
        deletedAt: item.status === 'delete' ? new Date() : null,
        createdAt: new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000),
      },
    });
  }

  return project;
}
