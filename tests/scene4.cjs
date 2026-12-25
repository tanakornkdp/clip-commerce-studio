const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');
 const shot=async name=>{
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 return p.locator('#view canvas').screenshot({path:'output/scene4-'+name+'.png'})};
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['yung.timeline.68']).seq);
 await p.click('#add');await p.fill('#len','0.2');await p.selectOption('#bg','forest');
 const before=await shot('before');
 await p.click('#scenery summary');
 for(const id of ['pine','oak','rock','bush','grass']){
  await p.selectOption('#pieceType',id);await p.click('#place');
 }
 await p.selectOption('#piece','2');
 for(const [key,val] of Object.entries({x:1.6,z:1,size:.8,yaw:35}))
  await p.locator('#piece-'+key).evaluate((el,v)=>{el.value=v;for(const e of ['input','change'])el.dispatchEvent(new Event(e))},val);
 const a=await shot('front');assert(!a.equals(before));
 await p.click('#clonePiece');await p.click('#removePiece');await p.click('#undoPiece');
 assert.equal((await read())[0].objects.length,6);
 await p.click('#undoPiece');assert(a.equals(await shot('undo')));
 await p.click('#add');await p.fill('#len','0.2');await p.click('#inheritScene');
 const seq=await read();assert.deepEqual(seq[1].objects,seq[0].objects);
 await p.click('#removePiece');assert.equal((await read())[0].objects.length,5);
 await p.selectOption('#cam','three');await shot('three');
 await p.reload();await p.waitForSelector('#strip button');
 assert(a.equals(await shot('reload')));
 await p.click('#scenery summary');await p.locator('#scenery').screenshot({path:'output/scene4-controls.png'});
 await p.setViewportSize({width:390,height:844});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.setViewportSize({width:1280,height:960});
 const file=p.waitForEvent('download',{timeout:180000});await p.click('#movie');
 await (await file).saveAs('output/scene4-v1.mp4');
 const data=fs.readFileSync('output/scene4-v1.mp4');assert.equal(data.readUInt32BE(data.indexOf('stsz')+12),12);
 assert.deepEqual(errors,[]);console.log('PASS scene4');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
