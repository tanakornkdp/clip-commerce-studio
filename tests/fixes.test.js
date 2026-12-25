const assert = require('node:assert/strict');
const { test } = require('node:test');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { createServer } = require('../server');

const source = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
const cut = (from, to) => source.slice(source.indexOf(from), source.indexOf(to));
const app = vm.runInNewContext(
  'const uid = () => Math.random().toString(); const validHttps = v => v.startsWith("https://");'
  + cut('// Re-importing', 'function esc(') + cut('function csvRows', 'function readTrends')
  + cut('function normalizePlatform', 'function chartSvg') + ';({ readOffers, mergeBy, offerKey })');
const head = 'platform,title,price,commission_rate,affiliate_url\n';

test('a blank commission rate is skipped, an explicit zero is kept', () => {
  const { offers, skipped } = app.readOffers(head + 'shopee,A,100,,https://x.co/a\nshopee,B,100,0,https://x.co/b');
  assert.equal(offers.map(o => o.title).join(), 'B');
  assert.equal(skipped.join(), '2');
});

test('re-importing updates the offer and keeps its id', () => {
  const list = app.readOffers(head + 'shopee,A,100,5,https://x.co/a').offers;
  const id = list[0].id;
  const result = app.mergeBy(list, app.readOffers(head + 'shopee,A,120,5,https://x.co/a').offers, app.offerKey);
  assert.deepEqual([result.added, result.updated, list.length, list[0].price], [0, 1, 1, 120]);
  assert.equal(list[0].id, id);
});

async function listen(options, host, run) {
  const server = createServer(options);
  await new Promise(resolve => server.listen(0, host, resolve));
  try { await run(server.address().port); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

test('a missing render file returns 404 and the server stays up', async () => {
  const forkWorker = () => {
    const worker = new EventEmitter();
    setImmediate(() => worker.emit('message', { done: true, output: path.join(os.tmpdir(), 'missing-render.mp4') }));
    return worker;
  };
  await listen({ forkWorker }, '127.0.0.1', async port => {
    const base = `http://127.0.0.1:${port}`;
    const { id } = await (await fetch(base + '/api/animation/render', { method: 'POST', headers: { Origin: base } })).json();
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal((await fetch(`${base}/api/animation/render/${id}/download`)).status, 404);
    assert.equal((await fetch(base + '/api/keys/status')).status, 200);
  });
});
