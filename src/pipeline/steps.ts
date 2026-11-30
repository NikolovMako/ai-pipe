export interface Step { stage: string; ok: boolean; ms: number; detail: unknown }
export type Log = (step: Step) => void;

export class PipelineError extends Error {
  constructor(public stage: string, public status: number, message: string) { super(message); }
}

interface StageOptions<T> {
  name: string;
  /** HTTP status to answer with if this stage fails. */
  failStatus: number;
  run: () => Promise<T> | T;
  /** What to show about the result in the trace. */
  describe: (result: T) => unknown;
}

/** Runs one stage, times it, and logs how it went. */
export async function runStage<T>(log: Log, { name, failStatus, run, describe }: StageOptions<T>): Promise<T> {
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  try {
    const result = await run();
    log({ stage: name, ok: true, ms: elapsed(), detail: describe(result) });
    return result;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    log({ stage: name, ok: false, ms: elapsed(), detail: message });
    throw new PipelineError(name, failStatus, message);
  }
}
