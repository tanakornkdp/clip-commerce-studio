const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright-core');
const ffmpeg = require('ffmpeg-static');

async function main() {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'yung-render-'));
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--disable-gpu-sandbox'] });
    const page = await browser.newPage({ viewport: { width: 1100, height: 2000 }, deviceScaleFactor: 1 });
    await page.goto(process.env.RENDER_ORIGIN + '/#animation', { waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(window.__animationPilot), { timeout: 30000 });
    await page.evaluate(() => window.__animationPilot.resize(1080, 1920));
    for (let i = 0; i < 450; i++) {
      const png = await page.evaluate(frame => { window.__animationPilot.renderFrame(frame); return window.__animationPilot.canvas.toDataURL('image/png').split(',')[1]; }, i);
      await fs.writeFile(path.join(temp, `frame-${String(i).padStart(4, '0')}.png`), Buffer.from(png, 'base64'));
      if (i % 15 === 0) process.send?.({ progress: Math.floor(i / 450 * 90) });
    }
    await browser.close(); browser = null;
    const output = path.join(temp, 'yung-ep01-pilot.mp4');
    await new Promise((resolve, reject) => {
      const child = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '30', '-i', path.join(temp, 'frame-%04d.png'), '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output], { stdio: 'ignore' });
      child.on('error', reject); child.on('exit', code => code === 0 ? resolve() : reject(new Error(`FFmpeg exited ${code}`)));
    });
    const frames = (await fs.readdir(temp)).filter(name => name.endsWith('.png'));
    await Promise.all(frames.map(name => fs.rm(path.join(temp, name), { force: true })));
    process.send?.({ done: true, output, temp });
  } catch (error) {
    await fs.rm(temp, { recursive: true, force: true }).catch(() => {});
    process.send?.({ error: error.message });
  } finally { await browser?.close().catch(() => {}); }
}
main();
