const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');await p.click('#add');await p.click('#scenery summary');
 await p.click('#cine summary');await p.fill('#len','2');await p.selectOption('#cam','director');await p.fill('#subtitle','เหนื่อยมาก');
 const snap=async(t,name)=>{await p.fill('#lensTime',String(t));await p.waitForTimeout(300);return p.locator('#view canvas').screenshot({path:'output/acting-'+name+'.png'})};
 for(const mood of ['shock','spent','pant','auto']){
  await p.selectOption('#acting',mood);await snap(23,mood);
  assert.match(await p.innerText('#mouthTag'),mood==='shock'?/ตกใจ/:mood==='spent'?/หมดแรง/:/เหนื่อย/);
 }
 await p.fill('#actIn','20');await p.fill('#actOut','70');await snap(10,'before');assert.equal(await p.innerText('#actingState'),'');
 const a=await snap(35,'during');await snap(85,'after');assert.equal(await p.innerText('#actingState'),'');
 await p.reload();await p.waitForSelector('#strip button');await p.click('#cine summary');
 const repeat=await snap(35,'repeat');
 assert.equal(await p.inputValue('#acting'),'auto');assert.equal(await p.inputValue('#actIn'),'20');
 const diff=await p.evaluate(async urls=>{
 const [a,b]=await Promise.all(urls.map(async url=>{
 const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');
 c.width=img.width;c.height=img.height;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(0,0,c.width,c.height).data;
 }));
 return a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length;
 },[a,repeat].map(x=>'data:image/png;base64,'+x.toString('base64')));
 console.log('Mean channel error /255',diff);assert(diff<.1);
 await p.click('[data-panel="voice"]');await p.click('#demo');await p.waitForSelector('#apply:enabled',{state:'attached'});
 await p.fill('#len','1.1');await p.fill('#actIn','0');await p.fill('#actOut','100');await p.selectOption('#acting','pant');
 await snap(40,'talk');console.log(await p.innerText('#mouthTag'));
 const file=p.waitForEvent('download',{timeout:240000});await p.click('#movie');
 await (await file).saveAs('output/acting8.mp4');
 const result=await p.evaluate(async()=>{
 const v=document.createElement('video');v.src=document.querySelector('#download').href;
 await new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=fail});
 const a=await new AudioContext().decodeAudioData(await (await fetch(v.src)).arrayBuffer());
 return [v.videoWidth,v.videoHeight,v.duration,Math.max(...a.getChannelData(0).subarray(0,45000))]});
 console.log(result);assert(result[3]>.01);assert.deepEqual(errors,[]);console.log('PASS 8');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
