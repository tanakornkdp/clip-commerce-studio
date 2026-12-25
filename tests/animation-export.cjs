const assert = require('node:assert/strict');
const { createServer } = require('../server.js');
const { spawnSync } = require('node:child_process');
const ffmpeg = require('ffmpeg-static');
const fs = require('node:fs/promises');
const path = require('node:path');

(async () => {
  const server = createServer(); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    const start = await fetch(origin + '/api/animation/render', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(start.status, 202);
    const { id } = await start.json();
    let job;
    for (let i = 0; i < 180; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      job = await (await fetch(`${origin}/api/animation/render/${id}`)).json();
      if (job.status !== 'running') break;
    }
    assert.equal(job.status, 'done', job.error || 'Render timeout');
    const mp4 = await fetch(`${origin}/api/animation/render/${id}/download`);
    assert.equal(mp4.status, 200);
    const bytes = Buffer.from(await mp4.arrayBuffer());
    assert.ok(bytes.length > 100000);
    assert.equal(bytes.toString('ascii', 4, 8), 'ftyp');
    const probe = spawnSync(ffmpeg, ['-hide_banner', '-i', 'pipe:0', '-f', 'null', '-'], { input: bytes, maxBuffer: 8 * 1024 * 1024 });
    assert.equal(probe.status, 0, probe.stderr?.toString());
    assert.match(probe.stderr.toString(), /1080x1920/);
    assert.match(probe.stderr.toString(), /30 fps/);
    if (process.env.SAVE_ANIMATION_MP4) {
      const target = path.resolve(process.env.SAVE_ANIMATION_MP4);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, bytes);
      console.log(`Saved: ${target}`);
    }
    console.log(`MP4 export passed: ${bytes.length} bytes`);
  } finally { await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
