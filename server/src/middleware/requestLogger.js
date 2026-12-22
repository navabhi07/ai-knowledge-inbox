import { randomUUID } from 'node:crypto';
import { logger } from '../lib/logger.js';

export function requestLogger(req, res, next) {
  const startedAt = Date.now();
  req.id = randomUUID();
  res.setHeader('X-Request-Id', req.id);
  res.on('finish', () =>
    logger.info(
      { requestId: req.id, method: req.method, path: req.originalUrl, status: res.statusCode, ms: Date.now() - startedAt },
      'request completed'
    )
  );
  next();
}
