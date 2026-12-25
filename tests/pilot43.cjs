const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 p.setDefaultTimeout(35000);
 const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,400))});
 await p.goto('http://127.0.0.1:8774/library');
 await p.waitForSelector('#list button');
 assert.equal(await p.locator('#list button').count(),20);
 async function seek(t,name){
  await p.locator('#time').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t);
  await p.waitForTimeout(240);
  if(name)await p.locator('#view canvas').screenshot({path:'output/ep-'+name+'.png'});
 }
 if(!process.argv.includes('export')){
  for(const i of [15,16,18,19]){
   await p.locator('#list button').nth(i).click();await seek(1.2,i);
  }
 }
 await p.click('#pilot');await p.waitForFunction(()=>!document.getElementById('pilot').disabled);
 console.log(await p.innerText('#total'),await p.textContent('#voiceState'),await p.textContent('#note'));
 assert.equal(await p.locator('#strip button').count(),6);
 assert(await p.evaluate(()=>!!document.querySelector('#speech').src));
 if(process.argv.includes('export')){
  await seek(0);
  const pending=p.waitForEvent('download',{timeout:650000});
  await p.click('#movie');
  await p.waitForFunction(()=>/พร้อม|ไม่ได้/.test(document.getElementById('renderState').textContent),null,{timeout:600000});
  console.log(await p.textContent('#renderState'));
  assert(await p.locator('#download').isVisible());
  await(await pending).saveAs('output/Yung43-EP01.mp4');
  const file=p.waitForEvent('download');await p.locator('#saveFile').evaluate(e=>e.click());
  await(await file).saveAs('output/Yung43-EP01.json');
 }else{
  for(const t of [.7,2,4.8,6.9,8.4,10.4,12.2,14.1])await seek(t,t);
  await p.locator('#strip button').nth(1).click();await p.fill('#turn','30');await p.fill('#len','5');
  await p.selectOption('#cam','side');await seek(4,'side');
  await p.reload();await p.waitForSelector('#strip button');await p.locator('#strip button').nth(1).click();
  assert.equal(await p.inputValue('#turn'),'30');assert.equal(await p.inputValue('#len'),'5');
  await p.setViewportSize({width:390,height:820});await p.waitForTimeout(300);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
