// One error shape for the whole mock: { error: { code, message, fields, details } }.
export const error = (status, code, message, fields = {}, details = {}) => ({
  status,
  body: { error: { code, message, fields, details } },
});
export const invalid = (fields, message = 'Some fields are invalid.') => error(400, 'VALIDATION', message, fields);
export const notFound = (message = 'Not found.') => error(404, 'NOT_FOUND', message);
export const forbidden = (message = 'You do not have access to this.') => error(403, 'FORBIDDEN', message);
export const unauthenticated = () => error(401, 'UNAUTHENTICATED', 'Sign in first.');
export const serverError = () => error(500, 'SERVER_ERROR', 'Something went wrong on the server.');
