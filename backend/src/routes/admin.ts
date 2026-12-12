import { Request, Response, Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';

const router = Router();

router.get('/ping', authenticate, requireAdmin, (_req: Request, res: Response) => {
  res.status(200).json({ message: 'pong' });
});

export default router;
