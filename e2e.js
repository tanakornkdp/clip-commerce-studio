const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto('http://127.0.0.1:8767/');
    await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('clip-commerce-studio'); });
    await page.reload();
    assert.match(await page.getByRole('heading', { level: 1 }).innerText(), /สำรวจความต้องการ/);
    await page.locator('#trend-file').setInputFiles({ name: 'trend.csv', mimeType: 'text/csv', buffer: Buffer.from('Category: All categories\n\nWeek,กระเป๋าเดินทาง: (Thailand)\n2026-11-01,30\n2026-11-08,52\n2026-11-15,75\n') });
    await page.getByRole('button', { name: 'นำเข้ากราฟ' }).click();
    await page.locator('.chart .line').waitFor();
    assert.equal(await page.locator('.chart .line').count(), 1);
    assert.match(await page.locator('.metric').nth(1).innerText(), /75/);
    await page.getByRole('link', { name: /แหล่งข้อมูล/ }).click();
    await page.locator('#offer-file').setInputFiles({ name: 'offers.csv', mimeType: 'text/csv', buffer: Buffer.from('platform,title,price,commission_rate,affiliate_url,category,shop\ntiktok,กระเป๋าเดินทาง A,1000,8,https://example.com/a,กระเป๋าเดินทาง,ร้าน A\nshopee,กระเป๋าเดินทาง B,1200,5,https://example.com/b,กระเป๋าเดินทาง,ร้าน B\n') });
    await page.getByRole('button', { name: 'นำเข้าสินค้า' }).click();
    await page.getByText('นำเข้าสินค้า 2 รายการ', { exact: true }).waitFor();
    await page.getByRole('link', { name: /เทียบสินค้าค่าคอม/ }).click();
    await page.locator('.compare-table tbody tr').first().waitFor();
    assert.equal(await page.locator('.compare-table tbody tr').count(), 2);
    assert.match(await page.locator('.compare-table tbody').innerText(), /฿80/);
    await page.locator('.product-card').first().getByRole('button', { name: 'เลือกสินค้า' }).click();
    await page.getByRole('link', { name: /สินค้าที่เลือก/ }).click();
    await page.getByRole('heading', { name: 'สินค้าที่เลือก', exact: true }).waitFor();
    assert.equal(await page.locator('.product-card').count(), 1);
    await page.getByRole('link', { name: /คลิปของฉัน/ }).click();
    await page.getByRole('heading', { name: 'คลิปของฉัน', exact: true }).waitFor();
    await page.locator('#clip-offer').selectOption({ index: 1 });
    const videoBase64 = await page.evaluate(async () => {
      const canvas = document.createElement('canvas'); canvas.width = 90; canvas.height = 160;
      const context = canvas.getContext('2d');
      const draw = setInterval(() => { context.fillStyle = '#2c5b39'; context.fillRect(0, 0, 90, 160); }, 50);
      const recorder = new MediaRecorder(canvas.captureStream(15), { mimeType: 'video/webm' });
      const chunks = []; recorder.ondataavailable = event => chunks.push(event.data);
      const done = new Promise(resolve => { recorder.onstop = async () => { const blob = new Blob(chunks, { type: 'video/webm' }); const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.readAsDataURL(blob); }; });
      recorder.start(); await new Promise(resolve => setTimeout(resolve, 1200)); recorder.stop(); clearInterval(draw); return done;
    });
    await page.locator('#clip-file').setInputFiles({ name: 'review.webm', mimeType: 'video/webm', buffer: Buffer.from(videoBase64, 'base64') });
    await page.getByRole('button', { name: 'บันทึกคลิป' }).click();
    await page.waitForTimeout(1000);
    console.log('Clip upload feedback:', await page.locator('#toast').innerText());
    await page.getByText('review.webm').waitFor();
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.goto('http://127.0.0.1:8767/');
    assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false);
    console.log('PASS: Google Trends CSV → affiliate offer comparison → product selection → video upload; mobile no horizontal overflow');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
