import express, { Express } from 'express';
import { setupRequestMiddleware } from './middleware/request.middleware';

const app: Express = express();

setupRequestMiddleware(app);

// Routes will be registered here
// Example placeholder: app.use('/api', routes);

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

export default app;