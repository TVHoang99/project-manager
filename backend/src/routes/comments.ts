import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/task/:taskId', async (req: AuthRequest, res: Response) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.taskId },
      include: { project: { include: { memberships: true } } }
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const membership = task.project.memberships.find(
      m => m.userId === req.userId
    );

    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const comments = await prisma.comment.findMany({
      where: { taskId: req.params.taskId },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(comments);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/task/:taskId', [
  body('content').trim().notEmpty()
], async (req: AuthRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.taskId },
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

    const comment = await prisma.comment.create({
      data: {
        content: req.body.content,
        taskId: req.params.taskId,
        userId: req.userId!
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } }
      }
    });

    res.status(201).json(comment);
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const comment = await prisma.comment.findUnique({
      where: { id: req.params.id }
    });

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.userId !== req.userId) {
      return res.status(403).json({ error: 'Only the author can delete the comment' });
    }

    await prisma.comment.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
