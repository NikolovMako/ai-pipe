import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Saves one run as JSON, so it can be read after the response is gone. */
export async function saveRun(dir: string, runId: string, record: unknown) {
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${runId}.json`), JSON.stringify(record, null, 2));
}
