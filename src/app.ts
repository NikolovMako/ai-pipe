import Koa from 'koa';
import Router from '@koa/router';
import { errorHandler } from './http/errors.ts';
import { extractRoute } from './http/extract-route.ts';
import { receivePdf } from './http/upload.ts';
import type { CallModel } from './model.ts';

export function createApp(callModel: CallModel | undefined, runsDir = 'runs') {
  const router = new Router();
  router.get('/health', (ctx) => { ctx.body = { ok: true, modelConfigured: !!callModel }; });
  router.post('/extract', receivePdf, extractRoute(callModel, runsDir));

  return new Koa()
    .use(errorHandler)
    .use(router.routes())
    .use(router.allowedMethods());
}
