const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { fork } = require('node:child_process');
const crypto = require('node:crypto');

const root = __dirname;
const port = Number(process.env.PORT || 8767);
const bindHost = process.env.HOST || '127.0.0.1';
const providers = Object.freeze({
  openai: { url: 'https://api.openai.com/v1/models', header: 'Authorization', prefix: 'Bearer ' },
  gemini: { url: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', header: 'x-goog-api-key', prefix: '' },
});
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.mp4': 'video/mp4',
};

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') throw new Error('invalid body');
  let size = 0; const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2048) throw new Error('invalid body');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new Error('invalid body'); }
}

function publicFile(pathname) {
  if (pathname === '/library') return 'animation/library.html';
  if (pathname === '/animation/face.mjs') return 'animation/face.mjs';
  if (pathname === '/animation/library.mjs') return 'animation/library.mjs';
  if (['/vendor/loaders/GLTFLoader.js', '/vendor/controls/OrbitControls.js',
       '/vendor/utils/BufferGeometryUtils.js', '/vendor/utils/SkeletonUtils.js'].includes(pathname))
    return 'node_modules/three/examples/jsm/' + pathname.slice(8);
  if (pathname === '/') return 'index.html';
  if (['/index.html', '/app.js', '/styles.css'].includes(pathname)) return pathname.slice(1);
  if (/^\/assets\/(?:ui|brands)\/[a-z0-9-]+\.svg$/.test(pathname)) return pathname.slice(1);
  if (pathname === '/assets/ai-reviewer-sample.png') return pathname.slice(1);
  if (/^\/output\/yung-ep01-pilot-v[1-7]\.mp4$/.test(pathname)) return pathname.slice(1);
  if (/^\/assets\/characters\/yung-(?:head-front|torso-front|right-upper-arm|right-forearm|right-hand-open|hand-grip|right-thigh|right-shin|right-boot)-v1\.png$/.test(pathname)) return pathname.slice(1);
  if (pathname === '/assets/characters/yung-hand-grip-v2.png') return pathname.slice(1);
  if (pathname === '/assets/characters/yung-hand-rub-v1.png') return pathname.slice(1);
  if (pathname === '/assets/characters/yung-torch-hand-v1.png' || pathname === '/assets/characters/yung-gas-torch-v1.png') return pathname.slice(1);
  if (pathname === '/assets/characters/yung-torso-front-v2.png') return pathname.slice(1);
  if (pathname === '/assets/characters/yung-right-sleeve-v1.png') return pathname.slice(1);
  if (/^\/animation\/(?:pilot|registry|engine|renderer|studio)\.mjs$/.test(pathname)) return pathname.slice(1);
  if (pathname === '/vendor/three.module.js') return 'node_modules/three/build/three.module.js';
  if (pathname === '/vendor/three.core.js') return 'node_modules/three/build/three.core.js';
  return null;
}

function createServer({ providerFetch = globalThis.fetch, forkWorker = fork } = {}) {
  const keys = { openai: null, gemini: null };
  const lastCheck = { openai: null, gemini: null };
  const renderJobs = new Map();

  return http.createServer(async (req, res) => {
    const host = req.headers.host;
    const localHost = `${req.socket.localAddress}:${req.socket.localPort}`;
    const loopbackHost = `127.0.0.1:${req.socket.localPort}`;
    if (host !== loopbackHost && !(bindHost === '0.0.0.0' && host === localHost)) return json(res, 403, { error: 'Forbidden' });
    const expectedHost = host;

    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, `http://${expectedHost}`).pathname); }
    catch { return json(res, 400, { error: 'Bad request' }); }

    if (pathname.startsWith('/api/')) {
      const origin = `http://${expectedHost}`;
      if (req.method !== 'GET' && req.headers.origin !== origin) return json(res, 403, { error: 'Forbidden' });
      if (pathname === '/api/animation/render' && req.method === 'POST') {
        if ([...renderJobs.values()].some(job => job.status === 'running')) return json(res, 409, { error: 'Render already running' });
        // Keep only the latest render on disk.
        for (const [oldId, old] of renderJobs) {
          if (old.temp) fs.rm(old.temp, { recursive: true, force: true }, () => {});
          renderJobs.delete(oldId);
        }
        const id = crypto.randomUUID();
        const job = { id, status: 'running', progress: 0 };
        renderJobs.set(id, job);
        const worker = forkWorker(path.join(root, 'animation/export-worker.cjs'), [], { env: { ...process.env, RENDER_ORIGIN: origin }, silent: true });
        worker.on('message', message => {
          if (message.progress !== undefined) job.progress = message.progress;
          if (message.done) { job.status = 'done'; job.progress = 100; job.output = message.output; job.temp = message.temp; }
          if (message.error) { job.status = 'failed'; job.error = message.error; job.temp = message.temp; }
        });
        worker.on('exit', code => { if (job.status === 'running') { job.status = 'failed'; job.error = `Render process exited ${code}`; } });
        worker.on('error', error => { job.status = 'failed'; job.error = error.message; });
        return json(res, 202, { id, status: job.status });
      }
      const renderMatch = /^\/api\/animation\/render\/([0-9a-f-]+)(\/download)?$/.exec(pathname);
      if (renderMatch && req.method === 'GET') {
        const job = renderJobs.get(renderMatch[1]);
        if (!job) return json(res, 404, { error: 'Render not found' });
        if (!renderMatch[2]) return json(res, 200, { id: job.id, status: job.status, progress: job.progress, error: job.error });
        if (job.status !== 'done') return json(res, 409, { error: 'Render not ready' });
        const stream = fs.createReadStream(job.output);
        stream.once('error', () => { if (res.headersSent) res.destroy(); else json(res, 404, { error: 'Render file unavailable' }); });
        stream.once('open', () => {
          res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Disposition': 'attachment; filename="yung-ep01-pilot.mp4"', 'Cache-Control': 'no-store' });
          stream.pipe(res);
        });
        res.once('close', () => stream.destroy());
        return;
      }
      // API keys are managed only from the machine running the server, even in LAN mode.
      if (pathname.startsWith('/api/keys/') && !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return json(res, 403, { error: 'Forbidden' });
      if (pathname === '/api/keys/status') {
        if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' });
        return json(res, 200, { providers: Object.fromEntries(Object.keys(providers).map(id => [id, { configured: Boolean(keys[id]), lastCheck: lastCheck[id] }])) });
      }
      const match = /^\/api\/keys\/(openai|gemini)(\/test)?$/.exec(pathname);
      if (!match) return json(res, 404, { error: 'Not found' });
      const id = match[1];
      if (match[2]) {
        if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
        if (!keys[id]) return json(res, 400, { error: 'Add a key first' });
        const provider = providers[id];
        try {
          const response = await providerFetch(provider.url, {
            method: 'GET', headers: { [provider.header]: `${provider.prefix}${keys[id]}` },
            signal: AbortSignal.timeout(8000),
          });
          const ok = response.ok;
          lastCheck[id] = { ok, checkedAt: new Date().toISOString() };
          return json(res, ok ? 200 : 502, { ok, message: ok ? 'Connection successful' : 'Provider rejected the key or request' });
        } catch {
          lastCheck[id] = { ok: false, checkedAt: new Date().toISOString() };
          return json(res, 502, { ok: false, message: 'Provider connection failed or timed out' });
        }
      }
      if (req.method === 'PUT') {
        let body;
        try { body = await readJson(req); }
        catch { return json(res, 400, { error: 'Invalid JSON body' }); }
        const key = body?.key;
        if (typeof key !== 'string' || key.length < 8 || key.length > 512 || key.trim() !== key || /[\r\n\0]/.test(key)) return json(res, 400, { error: 'Invalid key' });
        keys[id] = key;
        lastCheck[id] = null;
        return json(res, 200, { configured: true });
      }
      if (req.method === 'DELETE') {
        keys[id] = null;
        lastCheck[id] = null;
        return json(res, 200, { configured: false });
      }
      return json(res, 405, { error: 'Method not allowed' });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Method not allowed' });
    // Only expose published library files, never Blender sources or the workspace.
    if (/^\/library-assets\/(?:catalog\.json|face-v43\.bin|mouth-v43\.png|demo-th\.mp3|[a-z0-9-]+\.glb)$/.test(pathname)) {
      const library = process.env.STUDIO_ASSET_ROOT || path.resolve(root, '../../Gen Clip AI/SharedAssetLibrary/public');
      const file = path.join(library, path.basename(pathname));
      return fs.stat(file, (error, stat) => {
        if (error || !stat.isFile()) return json(res, 404, {error:'Asset unavailable'});
        res.writeHead(200, {'Content-Type':mime[path.extname(file)], 'Content-Length':stat.size,
          'Cache-Control':'no-cache', 'X-Content-Type-Options':'nosniff'});
        if (req.method === 'HEAD') return res.end();
        fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
      });
    }
    const relative = publicFile(pathname);
    if (!relative) return json(res, 404, { error: 'Not found' });
    const file = path.join(root, relative);
    fs.readFile(file, (error, data) => {
      if (error) return json(res, error.code === 'ENOENT' ? 404 : 500, { error: 'Not found' });
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  });
}

if (require.main === module) {
  createServer().listen(port, bindHost, () => console.log(`Clip Commerce Studio listening on ${bindHost}:${port}`));
}

module.exports = { createServer };
