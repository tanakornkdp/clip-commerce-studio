const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');await p.click('#interactions summary');
 for(const [action,points] of Object.entries({sip:[55],fetch:[10,40,65,96],logSeat:[85],rockSeat:[90],hike:[35],spin:[50],ignite:[19,60,96]})){
  await p.click('[data-action="'+action+'"]');
  if(action==='sip')await p.click('#cine summary');
  for(const time of points){
   await p.fill('#lensTime',String(time));await p.waitForTimeout(250);
   await p.locator('#view canvas').screenshot({path:'output/act-'+action+time+'.png'});
  }
  console.log(action);
 }
 await p.reload();await p.waitForSelector('#strip button');assert.equal(await p.locator('#strip button').count(),7);
 await p.click('#scenery summary');await p.locator('#layouts button').first().click();
 await p.check('#guard');
 await p.click('#interactions summary');await p.click('[data-action="hike"]');
 assert.equal(await p.inputValue('#travel'),'route');
 await p.fill('#destX','1.8');
 assert.equal(await p.inputValue('#destX'),'0');assert.match(await p.innerText('#note'),/ชน/);
 assert.deepEqual(errors,[]);console.log('PASS 7');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
