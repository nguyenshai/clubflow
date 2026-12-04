// Date and time helpers for every screen. Dates from the API are ISO 8601 with +07:00.
//
// Numeric, shown as written (campaign time), not converted to the browser's time zone (C5–C7):
//   formatDate → "16/12/2026 09:00", formatDay → "16/12/2026", formatTime → "09:00", formatTimeRange → "09:00–09:20".
// Long, converted to Vietnam time with Intl (C1–C4, C8–C11; was client/src/utils/format.js):
//   formatLongDate → "16 Dec 2026", formatZonedTime → "09:00", formatDateTime → "16 Dec 2026, 09:00".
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

const TZ = 'Asia/Ho_Chi_Minh';

export const formatLongDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' })
    : '';

export const formatZonedTime = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false })
    : '';

export const formatDateTime = (iso) => (iso ? `${formatLongDate(iso)}, ${formatZonedTime(iso)}` : '');
