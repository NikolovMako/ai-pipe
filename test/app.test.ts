import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.ts';
import type { CallModel } from '../src/model.ts';

function samplePdf(text: string) {
  const stream = `BT /F1 12 Tf 50 700 Td (${text}) Tj ET`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  return out + `trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
}
const PDF = samplePdf('Door rating: 90 minutes');
const field = (quote: string, page = 1) => ({ name: 'rating', value: '90 minutes', page, quote });
const answer = (...fields: unknown[]) => JSON.stringify({ documentType: 'spec', summary: 's', fields });

async function post(callModel: CallModel | undefined, content: string | Uint8Array<ArrayBuffer> | null = PDF, prompt?: string) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'aipipe-'));
  const server = createApp(callModel, dir).listen(0, '127.0.0.1');
  await new Promise((r) => server.listening ? r(0) : server.once('listening', r));
  try {
    const form = new FormData();
    if (content !== null) form.set('file', new Blob([content], { type: 'application/pdf' }), 'a.pdf');
    if (prompt) form.set('prompt', prompt);
    const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/extract`, { method: 'POST', body: form });
    const body = await res.json() as any;
    const saved = body.runId ? JSON.parse(await readFile(path.join(dir, `${body.runId}.json`), 'utf8')) : undefined;
    return { status: res.status, body, saved };
  } finally {
    server.closeAllConnections();
    server.close();
    await rm(dir, { recursive: true });
  }
}

test('extracts, grounds quotes, and saves the run', async () => {
  let seen: string | undefined, bytes = 0;
  const r = await post(async (pdf, _s, prompt) => {
    seen = prompt; bytes = pdf.length;
    return { text: answer(field('Door rating: 90 minutes'), field('120 minutes'), field('x', 7)) };
  }, PDF, 'Find the rating');
  assert.equal(r.status, 200);
  assert.equal(seen, 'Find the rating');
  assert.equal(bytes, PDF.length); // parsing must not detach the bytes sent to the model
  assert.deepEqual(r.body.result.fields.map((f: any) => f.evidence), ['verified', 'not_found', 'page_out_of_range']);
  assert.deepEqual(r.saved.steps.map((s: any) => s.stage), ['parse', 'model#1', 'validate#1', 'ground']);
});
test('repairs invalid model output once', async () => {
  const prompts: string[] = [];
  const r = await post(async (_p, _s, prompt) => {
    prompts.push(prompt);
    return { text: prompts.length === 1 ? '{"fields":1}' : answer(field('90 minutes')) };
  });
  assert.equal(r.status, 200);
  assert.match(prompts[1]!, /rejected/);
});
test('stops after two invalid outputs', async () => {
  let calls = 0;
  const r = await post(async () => { calls++; return { text: 'nope' }; });
  assert.equal(r.status, 502);
  assert.equal(calls, 2);
  assert.equal(r.saved.error.stage, 'validate');
});
test('reports model failures with their stage', async () => {
  const r = await post(async () => { throw new Error('quota'); });
  assert.equal(r.status, 502);
  assert.deepEqual(r.body.error, { stage: 'model#1', message: 'quota' });
});
test('flags pages without a text layer', async () => {
  const r = await post(async () => ({ text: answer(field('x')) }), samplePdf(''));
  assert.equal(r.body.result.fields[0].evidence, 'no_text_layer');
});
test('rejects bad input before calling the model', async () => {
  const never: CallModel = async () => assert.fail('model was called');
  assert.equal((await post(never, null)).status, 400);
  assert.equal((await post(never, 'hello')).status, 415);
  assert.equal((await post(never, '%PDF-broken')).status, 422);
  assert.equal((await post(never, new Uint8Array(16 * 1024 * 1024))).status, 413);
  assert.equal((await post(undefined)).status, 503);
});
