import type { CallModel } from '../model.ts';
import type { Extraction } from '../schema.ts';
import { repairPrompt, SYSTEM_PROMPT } from './prompts.ts';
import { type Log, PipelineError, runStage } from './steps.ts';
import { validateReply } from './validate.ts';

const MAX_ATTEMPTS = 2;

/** Asks the model and validates the reply, with one repair attempt if it does not match the schema. */
export async function extractWithRepair(pdf: Uint8Array, userPrompt: string, callModel: CallModel, log: Log): Promise<Extraction> {
  let prompt = userPrompt;

  for (let attempt = 1; ; attempt++) {
    const reply = await runStage(log, {
      name: `model#${attempt}`,
      failStatus: 502,
      run: () => callModel(pdf, SYSTEM_PROMPT, prompt),
      describe: ({ text, usage, finishReason }) => ({ system: SYSTEM_PROMPT, prompt, rawResponse: text, usage, finishReason }),
    });

    const checked = validateReply(reply.text);
    log({ stage: `validate#${attempt}`, ok: checked.ok, ms: 0, detail: checked.ok ? 'matches schema' : checked.error });

    if (checked.ok) return checked.data;
    if (attempt === MAX_ATTEMPTS) {
      throw new PipelineError('validate', 502, `Model output failed validation twice: ${checked.error}`);
    }
    prompt = repairPrompt(userPrompt, checked.error);
  }
}
