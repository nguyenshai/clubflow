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
  await fs.rm(path.join(config.uploadDir, path.basename(name)), { force: true });
}
