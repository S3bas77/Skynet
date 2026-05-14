import 'dotenv/config';
import app from './app';
import { scheduleInactivityJob } from './jobs/inactivity.job';

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  // Start background scheduled jobs
  try {
    scheduleInactivityJob();
    console.log('Inactivity job scheduler started');
  } catch (err) {
    console.error('Failed to start inactivity scheduler:', err);
  }
});
