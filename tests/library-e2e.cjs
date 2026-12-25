const {chromium}=require('playwright-core');
const {createServer}=require('../server.js');
const assert=require('node:assert/strict');
(async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try {
 const base='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(base+'/library-assets/export.py')).status,404);
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader'],headless:true});
 const page=await browser.newPage({viewport:{width:1120,height:780}});
 page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())});
 page.on('pageerror',console.log);
 await page.goto(base+'/library');
 await page.waitForSelector('#list button',{timeout:45000});
 const all=page.locator('#list button');assert.equal(await all.count(),20);
 await page.waitForFunction(()=>+document.querySelector('#time').value>0);
 await page.click('#play');
 await page.screenshot({path:'output/library-desktop.png'});
 for(let i=0;i<20;i++){
  await all.nth(i).evaluate(b=>b.click());
  await page.locator('#time').evaluate(el=>{el.value=+el.max*.92;el.dispatchEvent(new Event('input'))});
  assert.match(await page.locator('#title').innerText(),/ยุ้ง/);
 }
 await all.nth(12).click();await page.locator('#time').evaluate(el=>{el.value=5.8;el.dispatchEvent(new Event('input'))});
 await page.waitForTimeout(600);
 await page.locator('#view').screenshot({path:'output/library-sit.png'});
 await page.setViewportSize({width:390,height:820});await all.nth(1).click();
 await page.waitForTimeout(500);
 await page.locator('#view').screenshot({path:'output/library-mobile.png'});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('PASS 20 clips');
 } finally {await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

