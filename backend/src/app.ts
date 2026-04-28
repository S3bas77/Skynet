import express, { Express } from 'express';
import { setupRequestMiddleware } from './middleware/request.middleware';
import apiRoutes from './routes/example.routes';

const app: Express = express();

setupRequestMiddleware(app);

// Register example API routes
app.use('/api', apiRoutes);

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

export default app;