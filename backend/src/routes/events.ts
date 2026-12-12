import { Request, Response, Router } from 'express';
import { AppError } from '../errors/AppError';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import {
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  updateEvent,
} from '../services/eventService';

const router = Router();

function handleRouteError(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  throw err;
}

router.get('/', authenticate, async (_req: Request, res: Response) => {
  try {
    const events = await listUpcomingEvents();
    res.status(200).json({ events });
  } catch (err: unknown) {
    handleRouteError(res, err);
  }
});

router.post('/', authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const event = await createEvent(req.body ?? {});
    res.status(201).json({ event });
  } catch (err: unknown) {
    handleRouteError(res, err);
  }
});

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const event = await updateEvent(String(req.params.id), req.body ?? {});
      res.status(200).json({ event });
    } catch (err: unknown) {
      handleRouteError(res, err);
    }
  }
);

router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      await deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted' });
    } catch (err: unknown) {
      handleRouteError(res, err);
    }
  }
);

export default router;
