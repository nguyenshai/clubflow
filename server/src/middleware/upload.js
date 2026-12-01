// Multipart parsing for the application form: one file field `cv`, kept in memory, 5 MB at most.
// A larger file stops the upload with LIMIT_FILE_SIZE, which the error handler answers as 400 (cv).
import multer from 'multer';
import { MAX_CV_BYTES } from '../services/files.js';

export const cvUpload = multer({
  storage: multer.memoryStorage(),
  // Browsers send file names as UTF-8; Multer would otherwise read them as latin1 ("Hồ sơ" would be garbled).
  defParamCharset: 'utf8',
  limits: { fileSize: MAX_CV_BYTES, files: 1, fields: 40, fieldSize: 64 * 1024, parts: 50 },
}).single('cv');
