import { logger } from '../lib/logger.js';

const BODY_ERRORS = {
  'entity.parse.failed': [400, 'INVALID_JSON', 'Request body is not valid JSON'],
  'entity.too.large': [413, 'PAYLOAD_TOO_LARGE', 'Request body is too large'],
};

export function errorHandler(error, req, res, _next) {
  const [status, code, message] = BODY_ERRORS[error.type] ??
    (error.status && error.code
      ? [error.status, error.code, error.message]
      : [500, 'INTERNAL_ERROR', 'Something went wrong']);

  logger[status >= 500 ? 'error' : 'warn']({ requestId: req.id, code, err: error }, error.message);
  res.status(status).json({ error: { code, message, requestId: req.id } });
}
