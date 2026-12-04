export function sendError(res, status, code, message, fields = {}, details = {}) {
  return res.status(status).json({
    error: { code, message, fields, details },
  });
}

export function createErrorHandler({ logger = console } = {}) {
  return (err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err.type === 'entity.parse.failed') {
      return sendError(res, 400, 'VALIDATION', 'Request body must be valid JSON.');
    }

    if (err.type === 'entity.too.large') {
      return sendError(res, 400, 'VALIDATION', 'Request body is too large.');
    }

    logger.error(err);
    return sendError(res, 500, 'SERVER_ERROR', 'An unexpected server error occurred.');
  };
}
