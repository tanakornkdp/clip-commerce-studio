const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');await p.click('#add');await p.click('#scenery summary');
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['yung.timeline.68']).seq[0].weather);
 const config={hills:'1.8',pathWidth:'0.55',brook:'1',breeze:'2',daylight:'dawn'};
 for(const [key,v] of Object.entries(config))await p.selectOption('#'+key,v);
 assert.deepEqual(await read(),config);
 await p.fill('#layoutName','ป่าเช้า');await p.click('#storeLayout');
 for(const v of ['day','dusk','dark'])await p.selectOption('#daylight',v);
 await p.reload();await p.waitForSelector('#strip button');await p.click('#scenery summary');
 assert.equal((await read()).daylight,'dark');
 await p.click('#useLayout');assert.deepEqual(await read(),config);
 await p.click('#undoPiece');assert.equal((await read()).daylight,'dark');
 await p.click('#useLayout');await p.click('#focusShot');await p.waitForTimeout(600);
 await p.locator('#view canvas').screenshot({path:'output/scene42.png'});
 p.once('dialog',d=>d.accept());await p.click('#dropLayout');await p.waitForSelector('#useLayout:disabled');
 await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);console.log('PASS 4.2');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
