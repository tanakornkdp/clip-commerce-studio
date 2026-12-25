const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { createServer } = require('./server.js');

(async () => {
  const server = createServer(); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(origin + '/');
    await page.getByRole('link', { name: 'ตั้งค่า API ของ AI' }).click();
    await page.getByRole('heading', { name: 'ตั้งค่า API ของ AI' }).waitFor();
    const input = page.getByLabel('OpenAI API key');
    assert.equal(await input.getAttribute('type'), 'password');
    await input.fill('sk-test-only-do-not-use-123456');
    await page.getByRole('button', { name: 'บันทึก OpenAI key' }).click();
    await page.getByText('OpenAI: ตั้งค่าแล้ว').waitFor();
    assert.equal(await page.evaluate(() => Object.values(localStorage).some(value => value.includes('sk-test-only-do-not-use-123456'))), false);
    await page.reload();
    await page.getByText('OpenAI: ตั้งค่าแล้ว').waitFor();
    assert.equal((await page.locator('body').innerText()).includes('sk-test-only-do-not-use-123456'), false);
    await page.getByRole('button', { name: 'ลบ OpenAI key' }).click();
    await page.getByText('OpenAI: ยังไม่ตั้งค่า').waitFor();
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.goto(origin + '/#settings');
    await mobile.getByRole('heading', { name: 'ตั้งค่า API ของ AI' }).waitFor();
    assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false);
    console.log('PASS: AI key Settings save/status/reload/remove without displaying the key');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exit(1); });
