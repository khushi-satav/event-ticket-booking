import { Router, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { authenticate } from '../middleware/authMiddleware';
import { getUserById, loginUser, registerUser } from '../services/authService';
import { validateRegisterInput } from '../validators/authValidator';

const router = Router();

function handleRouteError(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  throw err;
}

router.post('/register', async (req: Request, res: Response) => {
  const validationError = validateRegisterInput(req.body);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }

  try {
    const { name, email, password } = req.body as {
      name: string;
      email: string;
      password: string;
    };
    const user = await registerUser({ name, email, password });
    res.status(201).json({ user });
  } catch (err: unknown) {
    handleRouteError(res, err);
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body ?? {};
    const result = await loginUser({ email, password });
    res.status(200).json(result);
  } catch (err: unknown) {
    handleRouteError(res, err);
  }
});

router.get('/me', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const user = await getUserById(req.user.id);
    res.status(200).json({ user });
  } catch (err: unknown) {
    handleRouteError(res, err);
  }
});

export default router;
