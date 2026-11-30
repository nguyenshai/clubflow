// Stored CVs: under a name the server makes up, inside UPLOAD_DIR (S5). Never the name the client sent.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from '../config.js';

export const MAX_CV_BYTES = 5 * 1024 * 1024; // 5242880

/** True when the bytes start like a PDF. The name and the declared type are not trusted. */
export const looksLikePdf = (buf) => Buffer.isBuffer(buf) && buf.subarray(0, 5).toString('latin1') === '%PDF-';

/** Writes the CV and returns the stored name (a random UUID). */
export async function storeCv(buffer) {
  await fs.mkdir(config.uploadDir, { recursive: true });
  const name = `${crypto.randomUUID()}.pdf`;
  await fs.writeFile(path.join(config.uploadDir, name), buffer, { flag: 'wx' });
  return name;
}

export async function removeCv(name) {
  await fs.rm(pathOfCv(name), { force: true });
}

/** The path of a stored CV. The stored name comes from the database, never from a request. */
export const pathOfCv = (name) => path.join(config.uploadDir, path.basename(name));

/** Reads a stored CV, or null when the file is missing. */
export async function readCv(name) {
  try {
    return await fs.readFile(pathOfCv(name));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/**
 * Content-Disposition for any file name (RFC 6266): an ASCII `filename` and the real name, UTF-8 encoded,
 * in `filename*`. Quotes, slashes and line breaks are dropped, so the header is always valid.
 */
export function inlineDisposition(name) {
  const clean = String(name || 'cv.pdf').replace(/[\r\n"\\/]/g, ' ').replace(/\s+/g, ' ').trim() || 'cv.pdf';
  const ascii = clean.normalize('NFD').replace(/[\u{300}-\u{36f}]/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\x20-\x7e]/g, '_');
  return `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(clean)}`;
}
