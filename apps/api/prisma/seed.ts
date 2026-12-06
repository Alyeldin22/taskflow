/**
 * Seeds a demo workspace so the app has something to show right after setup.
 *   npm run db:seed
 * Login: demo@taskflow.dev / Password123
 */
import { PrismaClient, type TaskPriority, type TaskStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123';

const TASKS: Array<{ title: string; status: TaskStatus; priority: TaskPriority }> = [
  { title: 'Set up CI pipeline', status: 'DONE', priority: 'HIGH' },
  { title: 'Design the landing page hero', status: 'DONE', priority: 'MEDIUM' },
  { title: 'Implement refresh token rotation', status: 'IN_REVIEW', priority: 'URGENT' },
  { title: 'Kanban drag & drop', status: 'IN_PROGRESS', priority: 'HIGH' },
  { title: 'Task filters by assignee', status: 'IN_PROGRESS', priority: 'MEDIUM' },
  { title: 'Email notifications for mentions', status: 'TODO', priority: 'LOW' },
  { title: 'Dark mode', status: 'TODO', priority: 'MEDIUM' },
  { title: 'Write API documentation', status: 'TODO', priority: 'HIGH' },
];

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const demo = await prisma.user.upsert({
    where: { email: 'demo@taskflow.dev' },
    update: {},
    create: { email: 'demo@taskflow.dev', name: 'Demo User', passwordHash },
  });
  const teammate = await prisma.user.upsert({
    where: { email: 'sara@taskflow.dev' },
    update: {},
    create: { email: 'sara@taskflow.dev', name: 'Sara Ahmed', passwordHash },
  });

  const existing = await prisma.workspace.findUnique({ where: { slug: 'acme' } });
  if (existing) {
    console.warn('Seed data already present — skipping.');
    return;
  }

  const workspace = await prisma.workspace.create({
    data: {
      name: 'Acme Inc',
      slug: 'acme',
      description: 'Demo workspace',
      memberships: {
        create: [
          { userId: demo.id, role: 'OWNER' },
          { userId: teammate.id, role: 'MEMBER' },
        ],
      },
    },
  });

  const project = await prisma.project.create({
    data: {
      workspaceId: workspace.id,
      name: 'Website Relaunch',
      key: 'WEB',
      description: 'Rebuild the marketing site and customer dashboard.',
      color: '#6366f1',
      taskCounter: TASKS.length,
    },
  });

  const positionByStatus = new Map<TaskStatus, number>();
  await prisma.task.createMany({
    data: TASKS.map((t, i) => {
      const position = (positionByStatus.get(t.status) ?? 0) + 1024;
      positionByStatus.set(t.status, position);
      return {
        projectId: project.id,
        number: i + 1,
        title: t.title,
        status: t.status,
        priority: t.priority,
        position,
        reporterId: demo.id,
        assigneeId: i % 2 === 0 ? demo.id : teammate.id,
      };
    }),
  });

  console.warn(
    `Seeded workspace "${workspace.name}" — login with demo@taskflow.dev / ${DEMO_PASSWORD}`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
