import { randomUUID } from 'node:crypto';
import type { Context } from 'koa';
import type { CallModel } from '../model.ts';
import { runPipeline } from '../pipeline/index.ts';
import { DEFAULT_PROMPT } from '../pipeline/prompts.ts';
import { PipelineError, type Step } from '../pipeline/steps.ts';
import { saveRun } from '../runs.ts';
import { isPdf, uploadedFile, uploadedPrompt } from './upload.ts';

/** Collects a run's steps for the response and prints each one to the console. */
function createTrace(runId: string) {
  const steps: Step[] = [];
  const log = (step: Step) => {
    steps.push(step);
    console.log(`[${runId.slice(0, 8)}] ${step.ok ? 'ok  ' : 'FAIL'} ${step.stage} ${step.ms}ms`);
  };
  return { steps, log };
}

export function extractRoute(callModel: CallModel | undefined, runsDir: string) {
  return async (ctx: Context) => {
    const file = uploadedFile(ctx);
    if (!file) return ctx.throw(400, 'Send the PDF as multipart field "file"');
    if (!isPdf(file)) return ctx.throw(415, 'The uploaded file is not a PDF');
    if (!callModel) return ctx.throw(503, 'GEMINI_API_KEY is not set');

    const runId = randomUUID();
    const { steps, log } = createTrace(runId);
    const prompt = uploadedPrompt(ctx) || DEFAULT_PROMPT;

    let payload: Record<string, unknown>;
    try {
      const result = await runPipeline(new Uint8Array(file.buffer), prompt, callModel, log);
      payload = { runId, result, steps };
    } catch (e) {
      if (!(e instanceof PipelineError)) throw e;
      ctx.status = e.status;
      payload = { runId, error: { stage: e.stage, message: e.message }, steps };
    }

    await saveRun(runsDir, runId, { file: { name: file.originalname, bytes: file.size }, ...payload });
    ctx.body = payload;
  };
}
