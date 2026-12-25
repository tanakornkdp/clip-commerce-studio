const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:960}});
  const errors=[],assets=[];
  p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.url().includes('/camp-v26-')&&r.ok())assets.push(r.url())});
  await p.goto('http://127.0.0.1:8774/library?rig=68');await p.waitForSelector('#list button');
  const shot=async(t,name)=>{
   await p.locator('#time').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   return p.locator('#view canvas').screenshot({path:'output/camp-'+name+'.png'});
  };
  for(const [i,kind] of ['bottle','pole','torch'].entries()){
   await p.locator('#list button').nth(15+i).evaluate(el=>el.click());
   await shot(.86,kind+'-front');
   await p.click('#add');await p.selectOption('#cam','detail');await p.fill('#len','2');
   await shot(2*i+.86,kind);
  }
  const a=await shot(2.5,'pole-a');await shot(.6,'bottle-b');assert(a.equals(await shot(2.5,'pole-b')));
  assert.equal(assets.length,3);assert.deepEqual(errors,[]);
  console.log('PASS camp props, reverse seek');
  if(process.argv.includes('export')){
   const pending=p.waitForEvent('download',{timeout:480000});
   await p.click('#movie');
   await (await pending).saveAs('output/yung-camp-gear.mp4');
   console.log('Exported');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
