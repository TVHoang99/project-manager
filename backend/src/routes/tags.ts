import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(tags);
  } catch (error) {
    console.error('Get tags error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', [
  body('name').trim().notEmpty(),
  body('color').trim().notEmpty()
], async (req: AuthRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const existingTag = await prisma.tag.findFirst({
      where: { name: req.body.name }
    });

    if (existingTag) {
      return res.status(400).json({ error: 'Tag already exists' });
    }

    const tag = await prisma.tag.create({
      data: {
        name: req.body.name,
        color: req.body.color
      }
    });

    res.status(201).json(tag);
  } catch (error) {
    console.error('Create tag error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/task/:taskId', [
  body('tagId').trim().notEmpty()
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

    const existing = await prisma.taskTag.findUnique({
      where: {
        taskId_tagId: {
          taskId: req.params.taskId,
          tagId: req.body.tagId
        }
      }
    });

    if (existing) {
      return res.status(400).json({ error: 'Tag already assigned to this task' });
    }

    const taskTag = await prisma.taskTag.create({
      data: {
        taskId: req.params.taskId,
        tagId: req.body.tagId
      },
      include: { tag: true }
    });

    res.status(201).json(taskTag);
  } catch (error) {
    console.error('Add tag to task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/task/:taskId/tag/:tagId', async (req: AuthRequest, res: Response) => {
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

    await prisma.taskTag.delete({
      where: {
        taskId_tagId: {
          taskId: req.params.taskId,
          tagId: req.params.tagId
        }
      }
    });
    res.status(204).send();
  } catch (error) {
    console.error('Remove tag from task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
