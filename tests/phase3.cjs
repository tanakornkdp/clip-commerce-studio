const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');
 await p.selectOption('#category','prop');assert.equal(await p.locator('#list button:visible').count(),4);
 await p.fill('#findMove','ขวด');assert.equal(await p.locator('#list button:visible').count(),1);
 await p.fill('#findMove','');await p.selectOption('#category','move');
 const shot=async(t,name)=>{
 await p.locator('#time').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t);
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 return p.locator('#view canvas').screenshot({path:'output/phase3-'+name+'.png'});
 };
 await p.click('#add');await p.fill('#len','0.5');
 await p.selectOption('#moves','18');await p.click('#add');await p.fill('#len','0.5');
 const straight=await shot(.75,'straight');
 await p.selectOption('#gesture','left');await p.fill('#strength','100');
 const turned=await shot(.75,'turned');assert(!turned.equals(straight));
 const cut=await shot(.55,'cut');await p.fill('#blend','0.18');
 const smooth=await shot(.55,'smooth');assert(!smooth.equals(cut));
 await shot(.87,'late');assert(smooth.equals(await shot(.55,'reverse')));
 await p.reload();await p.waitForSelector('#strip button');await p.locator('#strip button').nth(1).click();
 assert.equal(await p.inputValue('#gesture'),'left');assert.equal(+await p.inputValue('#blend'),.18);
 assert(smooth.equals(await shot(.55,'restored')));
 await p.screenshot({path:'output/phase3-editor.png',fullPage:true});
 const download=p.waitForEvent('download',{timeout:240000});await p.click('#movie');
 await (await download).saveAs('output/phase3.mp4');
 const bytes=require('fs').readFileSync('output/phase3.mp4');
 assert.equal(bytes.readUInt32BE(bytes.indexOf('stsz')+12),30);
 assert.deepEqual(errors,[]);console.log('PASS Phase 3');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
