const assert = require('node:assert/strict');
const { test } = require('node:test');
const os = require('node:os');
process.env.HOST = '0.0.0.0';
const { createServer } = require('../server');

const lan = Object.values(os.networkInterfaces()).flat().find(i => i.family === 'IPv4' && !i.internal);

test('LAN clients cannot reach the key API', { skip: !lan }, async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '0.0.0.0', resolve));
  const { port } = server.address();
  try {
    assert.equal((await fetch(`http://${lan.address}:${port}/`)).status, 200);
    assert.equal((await fetch(`http://${lan.address}:${port}/api/keys/status`)).status, 403);
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/keys/status`)).status, 200);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
