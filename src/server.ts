import { createApp } from './app.ts';
import { createGemini } from './model.ts';

const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const port = Number(process.env.PORT) || 3000;
if (!key) console.warn('GEMINI_API_KEY is not set: /extract will answer 503');

// Local only: the route has no authentication.
createApp(key ? createGemini(key, model) : undefined)
  .listen(port, '127.0.0.1', () => console.log(`http://localhost:${port} using ${model}`));
