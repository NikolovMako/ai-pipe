## Run

Requires Node 22+ and a Gemini API key.

1. `npm install`
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`. `GEMINI_MODEL` is optional. Restart the server after changing either.
3. `npm run dev`
4. Upload a PDF, 15 MB max (PowerShell or CMD):

```powershell
curl.exe -F "file=@C:\path\to\file.pdf" http://localhost:3000/extract
```

Add `-F "prompt=..."` to override the default prompt.

The response contains `runId`, `steps` (prompt, raw reply, token usage, timings), and either `result` or `error`.
Requests that reach the pipeline are saved to `runs/<runId>.json`, including failed runs.

## Notes

- The schema in `src/schema.ts` sets the output shape. The prompt only guides the content.
- `verified` means the quote is on the cited page. It does not mean the answer is complete or relevant.
- Scanned pages have no text layer, so their quotes can't be checked.
- Uploaded PDFs are sent to Google. `runs/` can contain personal data and is ignored by Git.
- The route has no authentication, so the server listens on localhost only.

`npm test` uses a fake model and needs no key.