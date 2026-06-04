import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';

  if (statusCode >= 500) {
    logger.error(err.message, { stack: err.stack, code });
  } else {
    logger.warn(err.message, { code });
  }

  res.status(statusCode).json({
    error: {
      message: err.message,
      code,
      ...(err.provider && { provider: err.provider }),
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
}

export function notFoundHandler(_req, res) {
  res.status(404).json({
    error: { message: 'Route not found', code: 'NOT_FOUND' },
  });
}
