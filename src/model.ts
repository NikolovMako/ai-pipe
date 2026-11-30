import { GoogleGenAI } from '@google/genai';
import { extractionJsonSchema } from './schema.ts';

export interface ModelReply { text: string; usage?: unknown; finishReason?: string }
export type CallModel = (pdf: Uint8Array, system: string, prompt: string) => Promise<ModelReply>;

export function createGemini(apiKey: string, model: string): CallModel {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 120_000 } });
  return async (pdf, system, prompt) => {
    const res = await ai.models.generateContent({
      model,
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { mimeType: 'application/pdf', data: Buffer.from(pdf).toString('base64') } },
          { text: prompt },
        ],
      }],
      config: {
        systemInstruction: system,
        responseMimeType: 'application/json',
        responseJsonSchema: extractionJsonSchema,
      },
    });
    return { text: res.text ?? '', usage: res.usageMetadata, finishReason: res.candidates?.[0]?.finishReason };
  };
}
