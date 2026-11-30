import type { Extraction } from '../schema.ts';

type Field = Extraction['fields'][number];
export type Evidence = 'verified' | 'not_found' | 'page_out_of_range' | 'no_text_layer';
export type GroundedField = Field & { evidence: Evidence };

const normalize = (s: string) => s.normalize('NFKC').replace(/\s+/g, '').toLowerCase();

/** Is the quote really on the page the model cited? */
function checkQuote({ page, quote }: Field, pages: string[]): Evidence {
  if (page < 1 || page > pages.length) return 'page_out_of_range';
  const pageText = normalize(pages[page - 1] ?? '');
  if (!pageText) return 'no_text_layer'; // scanned page: cannot be checked without OCR
  const needle = normalize(quote);
  return needle && pageText.includes(needle) ? 'verified' : 'not_found';
}

export function groundFields(fields: Field[], pages: string[]): GroundedField[] {
  return fields.map((field) => ({ ...field, evidence: checkQuote(field, pages) }));
}

/** Field names grouped by evidence, for the trace. */
export function summarizeEvidence(fields: GroundedField[]) {
  return Object.groupBy(fields.map(({ name, evidence }) => ({ name, evidence })), (f) => f.evidence);
}
