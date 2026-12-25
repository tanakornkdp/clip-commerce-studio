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
 for(const [k,v] of Object.entries({brook:'1',breeze:'1',ridge:'far',daylight:'dawn',rays:'on',nature:'2'}))await p.selectOption('#'+k,v);
 const snap=async name=>{await p.click('#focusShot');await p.waitForTimeout(500);return p.locator('#view canvas').screenshot({path:'output/'+name+'.png'})};
 const sun=await snap('forest-sun');
 await p.selectOption('#rain','heavy');assert(!sun.equals(await snap('forest-rain')));
 await p.click('#run');await p.waitForTimeout(1300);
 const file=p.waitForEvent('download',{timeout:180000});await p.click('#movie');
 await (await file).saveAs('output/forest-rain.mp4');
 const peak=await p.evaluate(async()=>{
 const ctx=new AudioContext(),buf=await ctx.decodeAudioData(await (await fetch(document.querySelector('#download').href)).arrayBuffer());
 return Math.max(...buf.getChannelData(0).subarray(0,18000));
 });
 console.log('audio peak',peak);assert(peak>.01);assert.deepEqual(errors,[]);console.log('PASS 4.3');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
