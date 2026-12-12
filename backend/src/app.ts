import express from 'express';
import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import eventRoutes from './routes/events';

const app = express();

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/events', eventRoutes);

export default app;
