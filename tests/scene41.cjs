const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');await p.click('#add');await p.click('#scenery summary');
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['yung.timeline.68']).seq[0].objects);
 for(const i of [1,2,0]){await p.locator('#layouts button').nth(i).click();assert((await read()).length>=4)}
 const drag=async(sel,x,y,u,v)=>{
 const el=p.locator(sel);await el.scrollIntoViewIfNeeded();const r=await el.boundingBox();
 await p.mouse.move(r.x+x*r.width,r.y+y*r.height);await p.mouse.down();await p.mouse.move(r.x+u*r.width,r.y+v*r.height);await p.mouse.up();
 };
 const before=await read();
 await drag('#plan',361/600,463/600,.5,436/600);assert.deepEqual(await read(),before);assert(await p.textContent('#collision'));
 await drag('#plan',361/600,463/600,435/600,463/600);assert((await read())[2].x>3);
 await p.click('#undoPiece');assert.deepEqual(await read(),before);
 await p.uncheck('#guard');await drag('#plan',361/600,463/600,.5,436/600);assert.equal((await read())[2].x,0);
 await p.click('#undoPiece');await p.check('#guard');
 await p.locator('#scenery').screenshot({path:'output/scene41-map.png'});
 await p.click('#focusShot');await p.waitForTimeout(800);
 await p.locator('#view canvas').screenshot({path:'output/scene41-front.png'});
 await drag('#view canvas',.86,.84,.76,.87);console.log(await read());assert.notDeepEqual(await read(),before);
 const changed=await read();await p.reload();await p.waitForSelector('#strip button');assert.deepEqual(await read(),changed);
 await p.click('#scenery summary');await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);console.log('PASS 4.1');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
