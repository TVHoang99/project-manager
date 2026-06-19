import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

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

    const sections = await prisma.section.findMany({
      where: { projectId: req.params.projectId },
      include: {
        tasks: {
          include: {
            assignee: { select: { id: true, name: true, email: true, avatar: true } },
            tags: { include: { tag: true } },
            assignmentHistory: {
              include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
              orderBy: { assignedAt: 'desc' }
            },
            _count: { select: { subtasks: true, comments: true } }
          },
          orderBy: { position: 'asc' }
        }
      },
      orderBy: { position: 'asc' }
    });

    res.json(sections);
  } catch (error) {
    console.error('Get sections error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/project/:projectId', [
  body('name').trim().notEmpty()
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

    const maxPosition = await prisma.section.findFirst({
      where: { projectId: req.params.projectId },
      orderBy: { position: 'desc' },
      select: { position: true }
    });

    const section = await prisma.section.create({
      data: {
        name: req.body.name,
        projectId: req.params.projectId,
        statusId: req.body.statusId || null,
        position: (maxPosition?.position ?? -1) + 1
      }
    });

    res.status(201).json(section);
  } catch (error) {
    console.error('Create section error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/reorder', async (req: AuthRequest, res: Response) => {
  try {
    const { sectionIds } = req.body;

    const sections = await prisma.section.findMany({
      where: { id: { in: sectionIds } },
      include: { project: { include: { memberships: true } } }
    });

    if (sections.length !== sectionIds.length) {
      return res.status(404).json({ error: 'One or more sections not found' });
    }

    const projectIds = [...new Set(sections.map(s => s.projectId))];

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

    const updates = sectionIds.map((id: string, index: number) =>
      prisma.section.update({
        where: { id },
        data: { position: index }
      })
    );

    await prisma.$transaction(updates);
    res.json({ success: true });
  } catch (error) {
    console.error('Reorder sections error:', error);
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
    const section = await prisma.section.findUnique({
      where: { id: req.params.id },
      include: { project: { include: { memberships: true } } }
    });

    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    const membership = section.project.memberships.find(
      m => m.userId === req.userId && ['OWNER', 'ADMIN', 'MEMBER'].includes(m.role)
    );

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const updated = await prisma.section.update({
      where: { id: req.params.id },
      data: { name: req.body.name }
    });

    res.json(updated);
  } catch (error) {
    console.error('Update section error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const section = await prisma.section.findUnique({
      where: { id: req.params.id },
      include: { project: { include: { memberships: true } } }
    });

    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    const membership = section.project.memberships.find(
      m => m.userId === req.userId && ['OWNER', 'ADMIN', 'MEMBER'].includes(m.role)
    );

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    await prisma.section.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Delete section error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
