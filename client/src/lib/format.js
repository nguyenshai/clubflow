// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// Dates from the API are ISO 8601 with +07:00. They are shown as written (campaign time), not converted
// to the browser's time zone: formatDate → "16/12/2026 09:00", formatDay → "16/12/2026", formatTime → "09:00".
const ISO = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/;

function parts(iso) {
  const m = ISO.exec(String(iso ?? ''));
  return m ? { y: m[1], mo: m[2], d: m[3], h: m[4], mi: m[5] } : null;
}

export function formatDay(iso) {
  const p = parts(iso);
  return p ? `${p.d}/${p.mo}/${p.y}` : '';
}

export function formatTime(iso) {
  const p = parts(iso);
  return p && p.h ? `${p.h}:${p.mi}` : '';
}

export function formatDate(iso) {
  const p = parts(iso);
  if (!p) return '';
  return p.h ? `${formatDay(iso)} ${formatTime(iso)}` : formatDay(iso);
}

export function formatTimeRange(start, end) {
  return `${formatTime(start)}–${formatTime(end)}`;
}
