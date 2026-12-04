export function bodyOf(req) {
  const { body } = req;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {};
  return body;
}
