// Date-times in ISO 8601 with the Vietnam offset, e.g. 2026-11-24T21:30:00+07:00.
export function nowVietnam() {
  const t = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 19);
  return `${t}+07:00`;
}
