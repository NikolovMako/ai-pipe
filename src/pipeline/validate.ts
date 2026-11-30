import { Extraction } from '../schema.ts';

type Validation = { ok: true; data: Extraction } | { ok: false; error: string };

/** Checks the model's raw reply against the schema. */
export function validateReply(text: string): Validation {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'response is not valid JSON' };
  }
  const parsed = Extraction.safeParse(json);
  if (parsed.success) return { ok: true, data: parsed.data };
  const error = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
  return { ok: false, error };
}
