import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db/database.js';
import { chunkText } from '../src/services/chunker.js';
import { assertPublicUrl } from '../src/services/urlFetcher.js';

const fakeAi = {
  embeddingModel: 'fake',
  embed: async (texts) => texts.map((t) => [/cat/i.test(t) ? 1 : 0, /car/i.test(t) ? 1 : 0, 0.1]),
  chat: async () => 'Cats sleep a lot [1].',
};

async function withServer(run) {
  const app = createApp({ db: await openDatabase(':memory:'), aiClient: fakeAi, fetchPage: async () => ({ title: 'T', text: 'car' }) });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const call = async (path, body) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, body && {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };
  try { await run(call); } finally { server.close(); }
}

test('ingest, list and query', () => withServer(async (call) => {
  assert.equal((await call('/ingest', { type: 'note', content: 'My cat sleeps a lot' })).status, 201);
  assert.equal((await call('/ingest', { type: 'url', url: 'https://example.com' })).status, 201);
  assert.equal((await call('/items')).body.items.length, 2);
  const { body } = await call('/query', { question: 'What does the cat do?' });
  assert.match(body.sources[0].snippet, /cat/);
  assert.equal(body.sources[0].cited, true);
}));

test('invalid requests get 400', () => withServer(async (call) => {
  assert.equal((await call('/ingest', { type: 'pdf' })).status, 400);
  assert.equal((await call('/query', { question: '  ' })).status, 400);
  assert.equal((await call('/query', '{bad')).body.error.code, 'INVALID_JSON');
}));

test('chunks respect the size limit and keep all text', () => {
  const text = Array.from({ length: 300 }, (_, i) => `w${i}.`).join(' ');
  const chunks = chunkText(text, { size: 100, overlap: 20 });
  assert.ok(chunks.every((c) => c.length <= 100));
  for (let i = 0; i < 300; i++) assert.ok(chunks.some((c) => c.includes(`w${i}.`)));
});

test('private URLs are blocked', async () => {
  for (const url of ['http://127.0.0.1', 'http://localhost', 'http://169.254.169.254', 'http://[::1]', 'file:///etc/passwd']) {
    await assert.rejects(assertPublicUrl(url));
  }
});
