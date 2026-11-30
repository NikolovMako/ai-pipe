import { z } from 'zod';

// One schema does two jobs: it tells the model what to return and checks what it did return.
export const Extraction = z.object({
  documentType: z.string().describe('What kind of document this is'),
  summary: z.string(),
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
