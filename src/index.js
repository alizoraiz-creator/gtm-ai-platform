import { createApp } from './app.js';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';

const app = createApp();

const server = app.listen(config.port, () => {
  logger.info(`GTM AI Platform listening on port ${config.port}`, {
    env: config.nodeEnv,
    promptsDir: config.paths.prompts,
    health: `http://localhost:${config.port}/health`,
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    logger.error(
      `Port ${config.port} is already in use. Another server is running, or a stale process is blocking it.`,
      {
        fix: `Run: npm run stop   then: npm run dev`,
        or: `Use another port: PORT=3002 npm run dev`,
      }
    );
    process.exit(1);
  }
  logger.error('Server failed to start', { message: err.message });
  process.exit(1);
});
