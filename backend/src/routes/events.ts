import { Request, Response, Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import Event from '../models/Event';

const router = Router();

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: unknown }).code === 11000
  );
}

router.post('/', authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    await Event.init();

    const { code, name, venue, category, dateTime, price, seatsAvailable } =
      req.body;

    const event = await Event.create({
      code,
      name,
      venue,
      category,
      dateTime,
      price,
      seatsAvailable,
    });

    res.status(201).json({
      event: {
        id: event._id.toString(),
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime,
        price: event.price,
        seatsAvailable: event.seatsAvailable,
      },
    });
  } catch (err: unknown) {
    if (isDuplicateKeyError(err)) {
      res.status(409).json({ error: 'Event code already exists' });
      return;
    }

    throw err;
  }
});

export default router;
