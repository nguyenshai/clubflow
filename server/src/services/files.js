export const MAX_CV_BYTES = 5 * 1024 * 1024;

export const looksLikePdf = (buffer) => Buffer.isBuffer(buffer) && buffer.subarray(0, 5).toString('latin1') === '%PDF-';
