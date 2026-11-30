import type { Middleware } from 'koa';

interface HttpishError { status?: number; code?: string; message: string }

function statusFor({ status, code }: HttpishError): number {
  if (code === 'LIMIT_FILE_SIZE') return 413;
  if (code?.startsWith('LIMIT_')) return 400; // other multer limits, such as a wrong field name
  return status ?? 500;
}

/** Turns any thrown error into a JSON response. */
export const errorHandler: Middleware = async (ctx, next) => {
  try {
    await next();
  } catch (e) {
    const err = e as HttpishError;
    ctx.status = statusFor(err);
    const hideMessage = ctx.status >= 500 && !err.status;
    ctx.body = { error: { message: hideMessage ? 'Internal error' : err.message } };
    if (ctx.status === 500) console.error(e);
  }
};
