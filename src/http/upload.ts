import multer from '@koa/multer';
import type { Context } from 'koa';

const MAX_PDF_BYTES = 15 * 1024 * 1024;

interface UploadedFile { buffer: Buffer; originalname: string; size: number }

/** Reads multipart/form-data: file = PDF, prompt = optional instruction. */
export const receivePdf = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_BYTES, files: 1 },
}).single('file');

// multer adds these at runtime; Koa's own types do not know about them.
export const uploadedFile = (ctx: Context) => (ctx as unknown as { file?: UploadedFile }).file;
export const uploadedPrompt = (ctx: Context) =>
  (ctx.request as unknown as { body?: { prompt?: string } }).body?.prompt?.trim();

export const isPdf = (file: UploadedFile) => file.buffer.subarray(0, 5).toString('latin1') === '%PDF-';
