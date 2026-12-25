const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');await p.click('#add');await p.click('#scenery summary');
 await p.fill('#len','4');await p.fill('#z','-2');await p.fill('#bend','.5');
 for(const [k,v] of Object.entries({cam:'follow',travel:'route',carry:'bottle',breath:'1',gaze:'held',bg:'forest'}))await p.selectOption('#'+k,v);
 await p.fill('#reach','0.25');await p.click('#cine summary');
 const snap=async(t,name)=>{await p.fill('#lensTime',String(t));await p.waitForTimeout(400);return p.locator('#view canvas').screenshot({path:'output/motion-'+name+'.png'})};
 const first=await snap(20,'a');await snap(55,'b');await snap(92,'c');assert(first.equals(await snap(20,'repeat')));
 await p.reload();await p.waitForSelector('#strip button');await p.click('#cine summary');assert(first.equals(await snap(20,'reload')));
 await p.selectOption('#carry','pole');await p.selectOption('#gaze','target');await snap(40,'pole');
 await p.selectOption('#carry','bottle');await p.selectOption('#gaze','held');
 await p.click('[data-panel="voice"]');await p.click('#demo');await p.waitForSelector('#apply:enabled',{state:'attached'});
 await p.fill('#len','1');await p.fill('#z','-.7');await p.fill('#destZ','.7');await p.fill('#bend','.1');
 await p.click('#copy');await p.fill('#blend','0.25');await p.selectOption('#travel','off');await p.fill('#z','.7');await p.fill('#len','.4');
 await p.click('#run');await p.waitForTimeout(900);
 const file=p.waitForEvent('download',{timeout:240000});await p.click('#movie');
 await (await file).saveAs('output/motion6.mp4');
 const result=await p.evaluate(async()=>{
 const v=document.createElement('video');v.src=document.querySelector('#download').href;
 await new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=fail});
 const a=await new AudioContext().decodeAudioData(await (await fetch(v.src)).arrayBuffer());
 return [v.videoWidth,v.videoHeight,v.duration,Math.max(...a.getChannelData(0).subarray(0,60000))]});
 console.log(result);assert(result[3]>.01);assert.deepEqual(errors,[]);console.log('PASS 6');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
