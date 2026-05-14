import express, { Express } from 'express';
import { setupRequestMiddleware } from './middleware/request.middleware';
import auditMiddleware from './middleware/audit.middleware';
import routes from './routes';

const app: Express = express();

setupRequestMiddleware(app);

// Register request middleware and audit middleware (non-blocking)
app.use(auditMiddleware);

// Register example API routes
app.use('/api', routes);

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

export default app;