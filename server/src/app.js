import path from 'node:path';
import express from 'express';
import { createAuthRouter } from './routes/auth.js';
import { createCampaignRouter } from './routes/campaigns.js';
import { createInterviewSetupRouter } from './routes/interview-setup.js';
import { createScheduleRouter } from './routes/schedule.js';
import { createAssessmentsRouter } from './routes/assessments.js';
import { createApplicationsRouter } from './routes/applications.js';
import { createErrorHandler } from './errors.js';

export function createApp({ pool, jwtSecret, uploadDir = path.resolve('./uploads') }) {
  const app = express();

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', createAuthRouter({ pool, jwtSecret }));
  app.use('/api/campaigns', createCampaignRouter({ pool, jwtSecret }));
  app.use('/api', createInterviewSetupRouter({ pool, jwtSecret }));
  app.use('/api', createScheduleRouter({ pool, jwtSecret }));
  app.use('/api', createAssessmentsRouter({ pool, jwtSecret }));
  app.use('/api', createApplicationsRouter({ pool, jwtSecret, uploadDir }));

  app.use((req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: `No route for ${req.method} ${req.path}.`,
        fields: {},
        details: {},
      },
    });
  });
  app.use(createErrorHandler());

  return app;
}
