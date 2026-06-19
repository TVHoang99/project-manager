import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/user/stats', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const now = new Date();

    const memberships = await prisma.membership.findMany({
      where: { userId },
      select: { projectId: true }
    });
    const projectIds = memberships.map(m => m.projectId);

    const tasks = await prisma.task.findMany({
      where: { projectId: { in: projectIds } },
      include: { section: { include: { status: true } } }
    });

    let inProgress = 0;
    let completed = 0;
    let overdue = 0;

    for (const task of tasks) {
      const statusName = task.section?.status?.name;
      if (statusName === 'Done') {
        completed++;
      } else if (statusName) {
        inProgress++;
      }
      if (statusName !== 'Done' && task.dueDate && task.dueDate < now) {
        overdue++;
      }
    }

    res.json({ inProgress, completed, overdue });
  } catch (error) {
    console.error('Get task stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/project/:projectId', async (req: AuthRequest, res: Response) => {
  try {
    const membership = await prisma.membership.findFirst({
      where: {
        projectId: req.params.projectId,
        userId: req.userId
      }
    });

    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { status, priority, assigneeId, search } = req.query;

    const where: any = { projectId: req.params.projectId };

    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;
    if (search) {
      where.OR = [
        { title: { contains: search as string } },
        { description: { contains: search as string } }
      ];
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        section: { include: { status: true } },
        subtasks: true,
        tags: { include: { tag: true } },
        assignmentHistory: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
          orderBy: { assignedAt: 'desc' }
        },
        _count: { select: { comments: true, subtasks: true, attachments: true } }
      },
      orderBy: { position: 'asc' }
    });

    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        section: { include: { status: true } },
        project: {
          include: {
            memberships: { include: { user: { select: { id: true, name: true, email: true, avatar: true } } } }
          }
        },
        subtasks: true,
        tags: { include: { tag: true } },
        assignmentHistory: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
          orderBy: { assignedAt: 'desc' }
        },
        attachments: { orderBy: { createdAt: 'desc' } },
        comments: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const membership = task.project.memberships.find(m => m.userId === req.userId);
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(task);
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/project/:projectId', [
  body('title').trim().notEmpty()
], async (req: AuthRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const membership = await prisma.membership.findFirst({
      where: {
        projectId: req.params.projectId,
        userId: req.userId!,
        role: { in: ['OWNER', 'ADMIN', 'MEMBER'] }
      }
    });

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const { title, description, priority, dueDate, sectionId, assigneeId } = req.body;

    let position = 0;
    if (sectionId) {
      const maxPosition = await prisma.task.findFirst({
        where: { sectionId },
        orderBy: { position: 'desc' },
        select: { position: true }
      });
      position = (maxPosition?.position ?? -1) + 1;
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        priority: priority || 'MEDIUM',
        dueDate: dueDate ? new Date(dueDate) : null,
        position,
        projectId: req.params.projectId,
        sectionId,
        assigneeId
      },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        section: { include: { status: true } },
        tags: { include: { tag: true } },
        _count: { select: { subtasks: true, comments: true, attachments: true } }
      }
    });

    if (assigneeId) {
      await prisma.assignmentHistory.create({
        data: {
          taskId: task.id,
          userId: assigneeId
        }
      });
    }

    res.status(201).json(task);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/reorder', async (req: AuthRequest, res: Response) => {
  try {
    const { tasks } = req.body;

    const taskIds = tasks.map((t: { id: string }) => t.id);
    const existingTasks = await prisma.task.findMany({
      where: { id: { in: taskIds } },
      include: { project: { include: { memberships: true } } }
    });

    if (existingTasks.length !== taskIds.length) {
      return res.status(404).json({ error: 'One or more tasks not found' });
    }

    const projectIds = [...new Set(existingTasks.map(t => t.projectId))];

    for (const projectId of projectIds) {
      const membership = await prisma.membership.findFirst({
        where: {
          projectId,
          userId: req.userId!,
          role: { in: ['OWNER', 'ADMIN', 'MEMBER'] }
        }
      });

      if (!membership) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
    }

    const sectionIds = tasks
      .filter((t: { sectionId?: string }) => t.sectionId)
      .map((t: { sectionId: string }) => t.sectionId);

    let sectionMap: Record<string, string> = {};
    if (sectionIds.length > 0) {
      const sections = await prisma.section.findMany({
        where: { id: { in: sectionIds } },
        include: { status: true, project: { include: { memberships: true } } }
      });

      for (const s of sections) {
        if (s.status?.name) sectionMap[s.id] = s.status.name;
      }

      const sectionProjectIds = [...new Set(sections.map(s => s.projectId))];

      for (const projectId of sectionProjectIds) {
        const membership = await prisma.membership.findFirst({
          where: {
            projectId,
            userId: req.userId!,
            role: { in: ['OWNER', 'ADMIN', 'MEMBER'] }
          }
        });

        if (!membership) {
          return res.status(403).json({ error: 'Insufficient permissions' });
        }
      }
    }

    const getProgress = (statusName: string): number => {
      const name = statusName.toLowerCase();
      if (name === 'to do' || name === 'todo') return 0;
      if (name === 'in progress') return 10;
      if (name === 'code review') return 80;
      if (name === 'testing') return 90;
      if (name === 'done') return 100;
      return 0;
    };

    const updates = tasks.map((t: { id: string; sectionId?: string; position: number }) => {
      const progress = t.sectionId && sectionMap[t.sectionId] !== undefined
        ? getProgress(sectionMap[t.sectionId])
        : undefined;
      return prisma.task.update({
        where: { id: t.id },
        data: {
          position: t.position,
          sectionId: t.sectionId,
          ...(progress !== undefined ? { progress } : {}),
        }
      });
    });

    await prisma.$transaction(updates);
    res.json({ success: true });
  } catch (error) {
    console.error('Reorder tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: { project: { include: { memberships: true } } }
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const membership = task.project.memberships.find(
      m => m.userId === req.userId && ['OWNER', 'ADMIN', 'MEMBER'].includes(m.role)
    );

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const { title, description, priority, dueDate, sectionId, assigneeId } = req.body;

    const updated = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        title,
        description,
        priority,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        sectionId,
        assigneeId
      },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        section: { include: { status: true } },
        tags: { include: { tag: true } },
        _count: { select: { subtasks: true, comments: true, attachments: true } }
      }
    });

    if (assigneeId && assigneeId !== task.assigneeId) {
      await prisma.assignmentHistory.create({
        data: {
          taskId: task.id,
          userId: assigneeId
        }
      });
    }

    res.json(updated);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: { project: { include: { memberships: true } } }
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const membership = task.project.memberships.find(
      m => m.userId === req.userId && ['OWNER', 'ADMIN', 'MEMBER'].includes(m.role)
    );

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    await prisma.task.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/subtasks', [
  body('title').trim().notEmpty()
], async (req: AuthRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: { project: { include: { memberships: true } } }
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const membership = task.project.memberships.find(
      m => m.userId === req.userId && ['OWNER', 'ADMIN', 'MEMBER'].includes(m.role)
    );

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const subtask = await prisma.subtask.create({
      data: {
        title: req.body.title,
        taskId: req.params.id
      }
    });

    res.status(201).json(subtask);
  } catch (error) {
    console.error('Create subtask error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/subtasks/:id', async (req: AuthRequest, res: Response) => {
  try {
    const subtask = await prisma.subtask.findUnique({
      where: { id: req.params.id },
      include: { task: { include: { project: { include: { memberships: true } } } } }
    });

    if (!subtask) {
      return res.status(404).json({ error: 'Subtask not found' });
    }

    const membership = subtask.task.project.memberships.find(
      m => m.userId === req.userId && ['OWNER', 'ADMIN', 'MEMBER'].includes(m.role)
    );

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const { title, completed } = req.body;

    const updated = await prisma.subtask.update({
      where: { id: req.params.id },
      data: {
        title,
        completed
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Update subtask error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/subtasks/:id', async (req: AuthRequest, res: Response) => {
  try {
    const subtask = await prisma.subtask.findUnique({
      where: { id: req.params.id },
      include: { task: { include: { project: { include: { memberships: true } } } } }
    });

    if (!subtask) {
      return res.status(404).json({ error: 'Subtask not found' });
    }

    const membership = subtask.task.project.memberships.find(
      m => m.userId === req.userId && ['OWNER', 'ADMIN', 'MEMBER'].includes(m.role)
    );

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    await prisma.subtask.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Delete subtask error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
