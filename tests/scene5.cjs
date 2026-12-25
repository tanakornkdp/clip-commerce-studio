const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');await p.click('#add');await p.click('#scenery summary');
 await p.fill('#len','0.4');
 await p.selectOption('#bg','forest');await p.click('#cine summary');
 const shot=async name=>{await p.waitForTimeout(400);return p.locator('#view canvas').screenshot({path:'output/cine-'+name+'.png'})};
 for(const m of ['follow','circle','director']){await p.selectOption('#cam',m);await p.fill('#lensTime','32');await shot(m)}
 await p.fill('#lensTime','0');await p.click('#keySave');
 await p.fill('#lensTime','100');await p.fill('#az','38');await p.fill('#lift','1.6');await p.fill('#pushIn','1.8');await p.click('#keySave');
 await p.fill('#lensTime','70');const a=await shot('sharp');
 await p.selectOption('#dof','2');const b1=await shot('blur');assert(!a.equals(b1));
 await p.reload();await p.waitForSelector('#strip button');await p.click('#cine summary');
 assert.equal(await p.locator('#marks button').count(),2);await p.fill('#lensTime','70');assert(b1.equals(await shot('reload')));
 const file=p.waitForEvent('download',{timeout:180000});await p.click('#movie');
 await (await file).saveAs('output/cine-test.mp4');
 const video=await p.evaluate(async()=>{
 const v=document.createElement('video');v.src=document.querySelector('#download').href;
 await new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=fail});return [v.videoWidth,v.videoHeight,v.duration]});
 console.log(video);assert.deepEqual(video.slice(0,2),[1080,1920]);assert.deepEqual(errors,[]);console.log('PASS 5');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
