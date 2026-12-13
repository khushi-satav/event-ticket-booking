import { Request, Response, Router } from 'express';
import { AppError } from '../errors/AppError';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import {
  addSeats,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from '../services/eventService';
import { bookTickets } from '../services/bookingService';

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

router.get('/search', authenticate, async (req: Request, res: Response) => {
  try {
    const events = await searchEvents({
      name: typeof req.query.name === 'string' ? req.query.name : undefined,
      venue: typeof req.query.venue === 'string' ? req.query.venue : undefined,
      category:
        typeof req.query.category === 'string' ? req.query.category : undefined,
      from: typeof req.query.from === 'string' ? req.query.from : undefined,
      to: typeof req.query.to === 'string' ? req.query.to : undefined,
      minPrice:
        typeof req.query.minPrice === 'string' ? req.query.minPrice : undefined,
      maxPrice:
        typeof req.query.maxPrice === 'string' ? req.query.maxPrice : undefined,
    });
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

router.post(
  '/:id/add-seats',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const { seats } = req.body ?? {};
      const event = await addSeats(String(req.params.id), seats);
      res.status(200).json({ event });
    } catch (err: unknown) {
      handleRouteError(res, err);
    }
  }
);

router.post('/:id/book', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { tickets } = req.body ?? {};
    const booking = await bookTickets(
      req.user.id,
      String(req.params.id),
      tickets
    );
    res.status(201).json({ booking });
  } catch (err: unknown) {
    handleRouteError(res, err);
  }
});

export default router;
