import type { CallModel } from '../model.ts';
import { extractWithRepair } from './extract.ts';
import { groundFields, groundItems, summarizeEvidence } from './ground.ts';
import { parsePages } from './parse.ts';
import { type Log, runStage } from './steps.ts';

/** parse -> model -> validate -> ground */
export async function runPipeline(pdf: Uint8Array, prompt: string, callModel: CallModel, log: Log) {
  // The model reads the PDF itself. This text is only used to check its answers.
  const pages = await runStage(log, {
    name: 'parse',
    failStatus: 422,
    run: () => parsePages(pdf),
    describe: (p) => ({ pages: p.length, charsPerPage: p.map((text) => text.length) }),
  });

  const extraction = await extractWithRepair(pdf, prompt, callModel, log);

  const fields = await runStage(log, {
    name: 'ground',
    failStatus: 500,
    run: () => groundFields(extraction.fields, pages),
    describe: summarizeEvidence,
  });

  const items = await runStage(log, {
    name: 'ground-items',
    failStatus: 500,
    run: () => groundItems(extraction.items, pages),
    describe: (list) => ({ items: list.length }),
  });
  
  return { ...extraction, fields, items };

}
