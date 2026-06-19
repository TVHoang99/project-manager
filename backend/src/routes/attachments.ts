import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../uploads'),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|zip|rar/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype) || file.mimetype.startsWith('image/') || file.mimetype.startsWith('application/');
    if (ext || mime) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed'));
    }
  }
});

const router = Router();
router.use(authenticate);

router.post('/task/:taskId', upload.array('files', 10), async (req: AuthRequest, res: Response) => {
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

    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const attachments = await Promise.all(
      files.map(file =>
        prisma.attachment.create({
          data: {
            filename: file.filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            taskId: req.params.taskId
          }
        })
      )
    );

    res.status(201).json(attachments);
  } catch (error) {
    console.error('Upload files error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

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

    const attachments = await prisma.attachment.findMany({
      where: { taskId: req.params.taskId },
      orderBy: { createdAt: 'desc' }
    });

    res.json(attachments);
  } catch (error) {
    console.error('Get attachments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const attachment = await prisma.attachment.findUnique({
      where: { id: req.params.id },
      include: { task: { include: { project: { include: { memberships: true } } } } }
    });

    if (!attachment) {
      return res.status(404).json({ error: 'Attachment not found' });
    }

    const membership = attachment.task.project.memberships.find(
      m => m.userId === req.userId && ['OWNER', 'ADMIN', 'MEMBER'].includes(m.role)
    );

    if (!membership) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const fs = await import('fs');
    const filePath = path.join(__dirname, '../../uploads', attachment.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await prisma.attachment.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Delete attachment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
