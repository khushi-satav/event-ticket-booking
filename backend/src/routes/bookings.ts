import { Request, Response, Router } from 'express';
import { AppError } from '../errors/AppError';
import { authenticate } from '../middleware/authMiddleware';
import { cancelBooking, listUserBookings } from '../services/bookingService';

const router = Router();

function handleRouteError(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  throw err;
}

router.get('/me', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const bookings = await listUserBookings(req.user.id);
    res.status(200).json({ bookings });
  } catch (err: unknown) {
    handleRouteError(res, err);
  }
});

router.post('/:id/cancel', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const booking = await cancelBooking(req.user.id, String(req.params.id));
    res.status(200).json({ booking });
  } catch (err: unknown) {
    handleRouteError(res, err);
  }
});

export default router;
