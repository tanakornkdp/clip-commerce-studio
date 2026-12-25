const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1350,height:1100},deviceScaleFactor:1.5});
 p.on('pageerror',console.error);
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');
 await p.click('#add');await p.selectOption('#bg','forest');
 const shot=async(name)=>{
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 return p.locator('#view canvas').screenshot({path:'output/forest-'+name+'.png'})};
 const a=await shot('front');
 for(const cam of ['side','three']){await p.selectOption('#cam',cam);await shot(cam)}
 await p.selectOption('#cam','front');assert(a.equals(await shot('again')));
 await p.selectOption('#moves','14');await p.click('#add');await p.selectOption('#bg','forest');await shot('sit');
 await p.selectOption('#fx','fire');await shot('fire');console.log('PASS forest');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
