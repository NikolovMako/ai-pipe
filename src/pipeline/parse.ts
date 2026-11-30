import { extractText, getDocumentProxy } from 'unpdf';

/** Text of each page, in order. A scanned page gives an empty string. */
export async function parsePages(pdf: Uint8Array): Promise<string[]> {
  // pdf.js takes ownership of the buffer it is given, so hand it a copy.
  const doc = await getDocumentProxy(pdf.slice());
  try {
    const { text } = await extractText(doc, { mergePages: false });
    return text;
  } finally {
    await doc.loadingTask.destroy();
  }
}
