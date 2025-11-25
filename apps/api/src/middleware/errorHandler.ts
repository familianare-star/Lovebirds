import type { ErrorRequestHandler } from 'express';
import { logger } from '../utils/logger';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  logger.error(err);
  const status = typeof err.status === 'number' ? err.status : 500;
  res.status(status).json({
    message: err.message ?? 'Internal Server Error',
  });
};
