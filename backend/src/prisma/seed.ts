import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.status.count();
  if (count > 0) {
    console.log('Statuses already exist, skipping seed');
    return;
  }

  await prisma.status.createMany({
    data: [
      { name: 'Todo', color: '#94a3b8', position: 0 },
      { name: 'In Progress', color: '#3b82f6', position: 1 },
      { name: 'Code Review', color: '#f59e0b', position: 2 },
      { name: 'Testing', color: '#8b5cf6', position: 3 },
      { name: 'Done', color: '#22c55e', position: 4 },
    ],
  });

  console.log('Statuses seeded successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
