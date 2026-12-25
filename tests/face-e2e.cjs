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
 await page.click('#play');
 await page.click('[data-panel=express]');
 const faces=page.locator('#faces button');assert.equal(await faces.count(),15);
 for(let i=0;i<15;i++){
  await faces.nth(i).evaluate(b=>b.click());
  await page.waitForFunction(text=>document.querySelector('#mouthTag').textContent===text,await faces.nth(i).innerText(),{timeout:8000});
 }
 await page.screenshot({path:'output/library-wink.png'});
 await faces.nth(1).click();
 await page.click('[data-panel=voice]');
 await page.click('#demo');
 await page.waitForFunction(()=>document.querySelector('#speech').currentTime>0.1,null,{timeout:12000});
 await page.evaluate(()=>{const a=document.querySelector('#speech');a.pause();a.currentTime=2.82});
 await page.waitForTimeout(600);
 await page.screenshot({path:'output/library-voice.png'});
 console.log(await page.locator('#mouthTag').innerText());
 await page.fill('#script','สะ หวัด ดี ครับ');await page.click('#apply');
 assert.match(await page.locator('#voiceState').innerText(),/ใช้บทพูด/);
 await page.click('#clearVoice');
 await page.setInputFiles('#file','../../Gen Clip AI/SharedAssetLibrary/public/demo-th.mp3');
 await page.waitForFunction(()=>!document.querySelector('#apply').disabled,null,{timeout:8000});
 assert.match(await page.locator('#voiceState').innerText(),/ประมาณจากเสียง/);
 await page.click('#clearVoice');await page.waitForTimeout(500);
 await page.locator('#view').screenshot({path:'output/library-smile.png'});
 await page.setViewportSize({width:390,height:844});
 await page.click('[data-panel=motions]');
 await page.locator('#list button').nth(12).evaluate(b=>b.click());
 await page.click('[data-panel=voice]');
 await page.click('#demo');
 await page.waitForFunction(()=>document.querySelector('#speech').currentTime>0.3);
 assert.match(await page.locator('#title').innerText(),/เดินแล้วนั่ง/);
 await page.waitForFunction(()=>document.querySelector('#speech').ended,null,{timeout:25000});
 await page.waitForFunction(()=>document.querySelector('#mouthTag').textContent==='ยิ้ม');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator('#view').screenshot({path:'output/library-speaking-mobile.png'});
 console.log('PASS 15 expressions and demo + file');
 } finally {await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

