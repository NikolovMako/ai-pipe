import { z } from 'zod';

const Attribute = z.object({
  name: z.string().describe('What the value is, e.g. "fire rating", same wording for every item'),
  text: z.string().describe('The value exactly as written in the quote'),
  number: z.number().nullable().describe('Numeric value, or null if there is none (TBD, Not rated)'),
  unit: z.string().nullable(),
  page: z.int().describe('1-based page where THIS value is written'),
  quote: z.string().describe('Short exact quote from that page containing THIS value'),
});

const Item = z.object({ label: z.string(), attributes: z.array(Attribute) });

// One schema does two jobs: it tells the model what to return and checks what it did return.
export const Extraction = z.object({
  documentType: z.string().describe('What kind of document this is'),
  summary: z.string(),
  items: z.array(Item),
  fields: z.array(
    z.object({
      name: z.string(),
      value: z.string().describe('The value as stated in the document, including units'),
      page: z.int().describe('1-based page number of the PDF'),
      quote: z.string().describe('Short exact quote from that page supporting the value'),
    }),
  ),
});
export type Extraction = z.infer<typeof Extraction>;
export const extractionJsonSchema = z.toJSONSchema(Extraction);
