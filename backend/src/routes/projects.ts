import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      where: {
        memberships: {
          some: { userId: req.userId }
        }
      },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
        memberships: { include: { user: { select: { id: true, name: true, email: true, avatar: true } } } },
        _count: { select: { tasks: true } }
      },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(projects);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', [
  body('name').trim().notEmpty()
], async (req: AuthRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { name, description, color } = req.body;

    const defaultStatuses = [
      { name: 'To Do', color: '#6b7280', position: 0 },
      { name: 'In Progress', color: '#3b82f6', position: 1 },
      { name: 'Code Review', color: '#eab308', position: 2 },
      { name: 'Testing', color: '#a855f7', position: 3 },
      { name: 'Done', color: '#22c55e', position: 4 }
    ];

    const createdStatuses = await Promise.all(
      defaultStatuses.map(s => prisma.status.create({ data: s }))
    );

    const project = await prisma.project.create({
      data: {
        name,
        description,
        color,
        ownerId: req.userId!,
        memberships: {
          create: { userId: req.userId!, role: 'OWNER' }
        },
        sections: {
          create: createdStatuses.map((s, i) => ({
            name: s.name,
            position: i,
            statusId: s.id
          }))
        }
      },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
        sections: { include: { status: true } },
        memberships: { include: { user: { select: { id: true, name: true, email: true, avatar: true } } } }
      }
    });

    res.status(201).json(project);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const project = await prisma.project.findFirst({
      where: {
        id: req.params.id,
        memberships: { some: { userId: req.userId } }
      },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
        sections: {
          include: {
            status: true,
            tasks: {
              include: {
                assignee: { select: { id: true, name: true, email: true, avatar: true } },
                subtasks: true,
                tags: { include: { tag: true } },
                assignmentHistory: {
                  include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
                  orderBy: { assignedAt: 'desc' }
                },
                _count: { select: { comments: true, subtasks: true, attachments: true } }
              },
              orderBy: { position: 'asc' }
            }
          },
          orderBy: { position: 'asc' }
        },
        memberships: { include: { user: { select: { id: true, name: true, email: true, avatar: true } } } }
      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', [
  body('name').optional().trim().notEmpty()
], async (req: AuthRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const membership = await prisma.membership.findFirst({
      where: {
        projectId: req.params.id,
        userId: req.userId!,
        role: { in: ['OWNER', 'ADMIN'] }
      }
    });

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const { name, description, color } = req.body;
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: { name, description, color },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } }
      }
    });

    res.json(project);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const membership = await prisma.membership.findFirst({
      where: {
        projectId: req.params.id,
        userId: req.userId!,
        role: 'OWNER'
      }
    });

    if (!membership) {
      return res.status(403).json({ error: 'Only the owner can delete the project' });
    }

    await prisma.project.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
