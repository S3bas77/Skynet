import express from 'express';
import { setupRequestMiddleware } from './middleware/request.middleware';
import authRouter from './routes/auth';

const app = express();

setupRequestMiddleware(app);

app.use('/api/auth', authRouter);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: 'Ruta no encontrada',
    },
  });
});

export default app;
