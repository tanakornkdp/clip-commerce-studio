const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');await p.click('#pilot');await p.waitForSelector('#pilot:enabled');
 console.log(await p.textContent('#note'),await p.textContent('#voiceState'),await p.textContent('#total'));
 assert.equal(await p.locator('#strip button').count(),6);
 assert.equal(await p.inputValue('#time').then(()=>p.getAttribute('#time','max')),'15');
 const seek=t=>p.locator('#time').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},t);
 await seek(0);
 const json=p.waitForEvent('download');await p.locator('#saveFile').evaluate(el=>el.click());await(await json).saveAs('output/Yung68-EP01.json');
 if(process.argv.includes('export')){
 const dl=p.waitForEvent('download',{timeout:2400000});await p.click('#movie');
 const timer=setInterval(async()=>console.log(await p.textContent('#renderState').catch(()=>'')),40000);
 try{await(await dl).saveAs('output/Yung68-EP01.mp4')}finally{clearInterval(timer)}
 }else for(const t of [1.6,4.7,6.9,8.8,10.6,12.7,13.3,14.8]){
 await seek(t);await p.waitForTimeout(500);
 await p.locator('#view canvas').screenshot({path:'output/p9-'+t+'.png'});
 }
 assert.deepEqual(errors,[]);console.log('PASS pilot9');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
