const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { createServer } = require('./server.js');

(async () => {
  const server = createServer(); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(origin + '/');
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
    await page.locator('#clip-file').setInputFiles(path.join(__dirname, 'tests/fixtures/flower.webm'));
    await page.getByRole('button', { name: 'บันทึกคลิป' }).click();
    await page.waitForTimeout(1000);
    console.log('Clip upload feedback:', await page.locator('#toast').innerText());
    await page.getByText('flower.webm').waitFor();
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.goto(origin + '/');
    assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false);
    console.log('PASS: Google Trends CSV → affiliate offer comparison → product selection → video upload; mobile no horizontal overflow');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exit(1); });
