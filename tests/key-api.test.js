const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createServer } = require('../server');

async function withServer(providerFetch, run) {
  const server = createServer({ providerFetch });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await run(base); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

function request(base, path, method = 'GET', body, origin = base) {
  return fetch(base + path, {
    method,
    headers: { Origin: origin, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

test('save, inspect and remove keys without exposing their values', async () => {
  await withServer(async () => ({ ok: true, status: 200 }), async base => {
    const key = 'sk-test-only-do-not-use-123456';
    let response = await request(base, '/api/keys/status');
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).providers.openai, { configured: false, lastCheck: null });

    response = await request(base, '/api/keys/openai', 'PUT', { key });
    assert.equal(response.status, 200);
    assert.equal((await response.text()).includes(key), false);
    response = await request(base, '/api/keys/status');
    const status = await response.text();
    assert.equal(status.includes(key), false);
    assert.equal(JSON.parse(status).providers.openai.configured, true);

    response = await request(base, '/api/keys/openai', 'DELETE');
    assert.equal(response.status, 200);
    response = await request(base, '/api/keys/status');
    assert.equal((await response.json()).providers.openai.configured, false);
  });
});

test('reject cross-origin, unsupported provider, malformed and oversized values', async () => {
  await withServer(async () => ({ ok: true, status: 200 }), async base => {
    assert.equal((await request(base, '/api/keys/openai', 'PUT', { key: 'sk-test-123456' }, 'https://evil.example')).status, 403);
    assert.equal((await request(base, '/api/keys/other', 'PUT', { key: 'sk-test-123456' })).status, 404);
    assert.equal((await request(base, '/api/keys/openai', 'PUT', { key: '' })).status, 400);
    assert.equal((await request(base, '/api/keys/openai', 'PUT', { key: 'x'.repeat(600) })).status, 400);
    const response = await fetch(base + '/api/keys/openai', { method: 'PUT', headers: { Origin: base, 'Content-Type': 'application/json' }, body: '{' });
    assert.equal(response.status, 400);
  });
});

test('connection checks use fixed provider endpoints and never return keys', async () => {
  const calls = [];
  await withServer(async (url, options) => { calls.push({ url, options }); return { ok: true, status: 200 }; }, async base => {
    const openaiKey = 'sk-test-openai-123456';
    const geminiKey = 'gemini-test-123456';
    assert.equal((await request(base, '/api/keys/openai/test', 'POST')).status, 400);
    await request(base, '/api/keys/openai', 'PUT', { key: openaiKey });
    await request(base, '/api/keys/gemini', 'PUT', { key: geminiKey });
    const a = await request(base, '/api/keys/openai/test', 'POST');
    const b = await request(base, '/api/keys/gemini/test', 'POST');
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal((await a.text()).includes(openaiKey), false);
    assert.equal((await b.text()).includes(geminiKey), false);
    assert.equal(calls[0].url, 'https://api.openai.com/v1/models');
    assert.equal(calls[0].options.headers.Authorization, `Bearer ${openaiKey}`);
    assert.equal(calls[1].url, 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1');
    assert.equal(calls[1].options.headers['x-goog-api-key'], geminiKey);
  });
});

test('secrets remain unavailable after restart and private project files are not served', async () => {
  await withServer(async () => ({ ok: true, status: 200 }), async base => {
    await request(base, '/api/keys/openai', 'PUT', { key: 'sk-test-123456' });
    assert.equal((await fetch(base + '/')).status, 200);
    assert.equal((await fetch(base + '/server.js')).status, 404);
    assert.equal((await fetch(base + '/docs/specifications/BYOK-DESIGN.md')).status, 404);
    assert.equal((await fetch(base + '/.git/config')).status, 404);
  });
  await withServer(async () => ({ ok: true, status: 200 }), async base => {
    const response = await request(base, '/api/keys/status');
    assert.equal((await response.json()).providers.openai.configured, false);
  });
});
