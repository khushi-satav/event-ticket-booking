import express from 'express';
import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';

const app = express();

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

export default app;
