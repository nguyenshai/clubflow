// CSV (RFC 4180): values with a comma, a quote or a line break are quoted, inner quotes doubled.
// A value starting with = + - @ or a tab is prefixed with ' so a spreadsheet does not run it as a formula.
export function csvCell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const csvRows = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
