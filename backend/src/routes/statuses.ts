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

    const statuses = await prisma.status.findMany({
      where: {
        sections: {
          some: { projectId: req.params.projectId }
        }
      },
      orderBy: { position: 'asc' }
    });

    res.json(statuses);
  } catch (error) {
    console.error('Get statuses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/project/:projectId', [
  body('name').trim().notEmpty(),
  body('color').optional().trim().notEmpty()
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
        role: { in: ['OWNER', 'ADMIN'] }
      }
    });

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const existingSections = await prisma.section.findMany({
      where: { projectId: req.params.projectId },
      include: { status: true }
    });

    const usedStatusIds = existingSections
      .filter(s => s.statusId)
      .map(s => s.statusId as string);

    const maxPosition = await prisma.status.findFirst({
      where: { id: { in: usedStatusIds } },
      orderBy: { position: 'desc' },
      select: { position: true }
    });

    const status = await prisma.status.create({
      data: {
        name: req.body.name,
        color: req.body.color || '#6366f1',
        position: (maxPosition?.position ?? -1) + 1
      }
    });

    res.status(201).json(status);
  } catch (error) {
    console.error('Create status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/reorder', async (req: AuthRequest, res: Response) => {
  try {
    const { statusIds } = req.body;

    const statuses = await prisma.status.findMany({
      where: { id: { in: statusIds } },
      include: { sections: { select: { projectId: true } } }
    });

    if (statuses.length !== statusIds.length) {
      return res.status(404).json({ error: 'One or more statuses not found' });
    }

    const projectIds = [...new Set(statuses.flatMap(s => s.sections.map(sec => sec.projectId)))];

    for (const projectId of projectIds) {
      const membership = await prisma.membership.findFirst({
        where: {
          projectId,
          userId: req.userId!,
          role: { in: ['OWNER', 'ADMIN'] }
        }
      });

      if (!membership) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
    }

    const updates = statusIds.map((id: string, index: number) =>
      prisma.status.update({
        where: { id },
        data: { position: index }
      })
    );

    await prisma.$transaction(updates);
    res.json({ success: true });
  } catch (error) {
    console.error('Reorder statuses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', [
  body('name').optional().trim().notEmpty(),
  body('color').optional().trim().notEmpty(),
  body('position').optional().isInt()
], async (req: AuthRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const status = await prisma.status.findUnique({
      where: { id: req.params.id },
      include: { sections: { select: { projectId: true } } }
    });

    if (!status) {
      return res.status(404).json({ error: 'Status not found' });
    }

    const projectIds = [...new Set(status.sections.map(s => s.projectId))];

    const hasPermission = await prisma.membership.findFirst({
      where: {
        projectId: { in: projectIds },
        userId: req.userId!,
        role: { in: ['OWNER', 'ADMIN'] }
      }
    });

    if (!hasPermission) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const updated = await prisma.status.update({
      where: { id: req.params.id },
      data: {
        name: req.body.name,
        color: req.body.color,
        position: req.body.position
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const status = await prisma.status.findUnique({
      where: { id: req.params.id },
      include: { sections: { select: { projectId: true } } }
    });

    if (!status) {
      return res.status(404).json({ error: 'Status not found' });
    }

    const projectIds = [...new Set(status.sections.map(s => s.projectId))];

    const hasPermission = await prisma.membership.findFirst({
      where: {
        projectId: { in: projectIds },
        userId: req.userId!,
        role: { in: ['OWNER', 'ADMIN'] }
      }
    });

    if (!hasPermission) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    await prisma.section.updateMany({
      where: { statusId: req.params.id },
      data: { statusId: null }
    });

    await prisma.status.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Delete status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
