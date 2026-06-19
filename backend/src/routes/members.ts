import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/:projectId/members', async (req: AuthRequest, res: Response) => {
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

    const members = await prisma.membership.findMany({
      where: { projectId: req.params.projectId },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    res.json(members);
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:projectId/members', [
  body('email').isEmail().normalizeEmail(),
  body('role').optional().isIn(['ADMIN', 'MEMBER', 'VIEWER'])
], async (req: AuthRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const projectMembership = await prisma.membership.findFirst({
      where: {
        projectId: req.params.projectId,
        userId: req.userId!,
        role: { in: ['OWNER', 'ADMIN'] }
      }
    });

    if (!projectMembership) {
      return res.status(403).json({ error: 'Only owners and admins can invite members' });
    }

    const user = await prisma.user.findUnique({
      where: { email: req.body.email }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const existingMembership = await prisma.membership.findUnique({
      where: {
        userId_projectId: {
          userId: user.id,
          projectId: req.params.projectId
        }
      }
    });

    if (existingMembership) {
      return res.status(400).json({ error: 'User is already a member' });
    }

    const membership = await prisma.membership.create({
      data: {
        userId: user.id,
        projectId: req.params.projectId,
        role: req.body.role || 'MEMBER'
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } }
      }
    });

    res.status(201).json(membership);
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:projectId/members/:userId', [
  body('role').isIn(['ADMIN', 'MEMBER', 'VIEWER'])
], async (req: AuthRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const projectMembership = await prisma.membership.findFirst({
      where: {
        projectId: req.params.projectId,
        userId: req.userId!,
        role: { in: ['OWNER', 'ADMIN'] }
      }
    });

    if (!projectMembership) {
      return res.status(403).json({ error: 'Only owners and admins can update roles' });
    }

    if (req.params.userId === req.userId) {
      return res.status(400).json({ error: 'Cannot change your own role' });
    }

    const membership = await prisma.membership.findUnique({
      where: {
        userId_projectId: {
          userId: req.params.userId,
          projectId: req.params.projectId
        }
      }
    });

    if (!membership) {
      return res.status(404).json({ error: 'Member not found' });
    }

    if (membership.role === 'OWNER') {
      return res.status(400).json({ error: 'Cannot change the owner role' });
    }

    const updated = await prisma.membership.update({
      where: {
        userId_projectId: {
          userId: req.params.userId,
          projectId: req.params.projectId
        }
      },
      data: { role: req.body.role },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } }
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Update member role error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:projectId/members/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const projectMembership = await prisma.membership.findFirst({
      where: {
        projectId: req.params.projectId,
        userId: req.userId!,
        role: { in: ['OWNER', 'ADMIN'] }
      }
    });

    if (!projectMembership) {
      return res.status(403).json({ error: 'Only owners and admins can remove members' });
    }

    if (req.params.userId === req.userId) {
      return res.status(400).json({ error: 'Cannot remove yourself' });
    }

    const membership = await prisma.membership.findUnique({
      where: {
        userId_projectId: {
          userId: req.params.userId,
          projectId: req.params.projectId
        }
      }
    });

    if (!membership) {
      return res.status(404).json({ error: 'Member not found' });
    }

    if (membership.role === 'OWNER') {
      return res.status(400).json({ error: 'Cannot remove the owner' });
    }

    await prisma.membership.delete({
      where: {
        userId_projectId: {
          userId: req.params.userId,
          projectId: req.params.projectId
        }
      }
    });

    res.status(204).send();
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
