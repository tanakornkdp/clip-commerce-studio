const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { createServer } = require('../server.js');

(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--disable-gpu-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/#animation');
    await page.waitForFunction(() => Boolean(window.__animationPilot), { timeout: 10000 }).catch(error => { throw new Error(`${error.message}; browser errors: ${errors.join(' | ')}`); });
    assert.equal(await page.locator('#animation-frame').count(), 1);
    assert.equal(await page.evaluate(() => window.__animationPilot.assetCount), 10);
    await page.evaluate(frame => window.__animationPilot.renderFrame(frame), Number(process.env.CAPTURE_FRAME || 210));
    if (process.env.CAPTURE_ANIMATION_PREVIEW) await page.locator('#animation-canvas').screenshot({ path: process.env.CAPTURE_ANIMATION_PREVIEW });
    assert.equal(await page.locator('#animation-time').textContent(), `${(Number(process.env.CAPTURE_FRAME || 210) / 30).toFixed(1)} / 15.0 วินาที`);
    assert.equal(await page.evaluate(() => window.__animationPilot.canvas.width), 360);
    assert.deepEqual(errors, []);
    console.log('Animation preview passed');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
