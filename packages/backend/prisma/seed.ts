import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main() {
  // Create or find the internal "Two Cents" project
  const existingProject = await db.project.findFirst({
    where: { name: 'Two Cents' },
  });

  if (existingProject) {
    console.log(`Internal project already exists: ${existingProject.apiKeyPublic}`);
    console.log('Set TC_INTERNAL_KEY=' + existingProject.apiKeyPublic + ' in your .env');
    return;
  }

  const project = await db.project.create({
    data: {
      name: 'Two Cents',
      widgetModes: { feedback: true, support: false, fanmail: true },
    },
  });

  console.log('Created internal "Two Cents" project');
  console.log(`  Public key:  ${project.apiKeyPublic}`);
  console.log(`  Secret key:  ${project.apiKeySecret}`);
  console.log('');
  console.log(`Add to your .env and Vercel:`);
  console.log(`  TC_INTERNAL_KEY=${project.apiKeyPublic}`);
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect());
