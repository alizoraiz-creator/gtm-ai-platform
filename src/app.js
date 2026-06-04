import express from 'express';
import pipelineRoutes from './routes/pipeline.js';
import promptRoutes from './routes/prompts.js';
import mcpRoutes from './routes/mcp.js';
import playbookRoutes from './routes/playbook.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { config } from './config/index.js';

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '2mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'gtm-ai-platform',
      env: config.nodeEnv,
    });
  });

  app.use('/api/pipeline', pipelineRoutes);
  app.use('/api/prompts', promptRoutes);
  app.use('/api/mcp', mcpRoutes);
  app.use('/playbook', playbookRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
