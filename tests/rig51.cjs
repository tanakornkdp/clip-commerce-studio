const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:960}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
  p.setDefaultTimeout(60000);
  const url='http://127.0.0.1:8774/library';
  const ready=()=>p.waitForSelector('#list button');
  const shot=async(t,name)=>{
   await p.locator('#time').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   return p.locator('#view canvas').screenshot({path:'output/rig51-'+name+'.png'});
  };
  await p.goto(url+'?rig=51.1');await ready();
  assert.match(await p.textContent('#modelInfo'),/54/);
  assert.equal(await p.locator('#list button').count(),20);
  assert.match(await p.getAttribute('#modelLink','href'),/yung-v51-rig2/);
  await p.click('#portrait');await shot(37/24,'eyes');await p.click('#portrait');
  for(const [i,t] of [[1,.75],[12,5.9],[13,1.42],[15,1],[16,1],[17,1]]){
   await p.locator('#list button').nth(i).evaluate(el=>el.click());await shot(t,'clip'+i);
  }
  for(const id of [15,16,17,13]){
   await p.selectOption('#moves',String(id));await p.click('#add');await p.selectOption('#cam','detail');
   await p.fill('#len','2');await shot((await p.locator('#strip button').count()-1)*2+.85,'detail'+id);
  }
  const first=await shot(6.88,'forward');await shot(.35,'start');
  const last=await shot(6.88,'reverse');assert(first.equals(last),'seek mismatch');
  await p.click('#edit summary');
  await p.fill('#project','rig51 test');
  const file=p.waitForEvent('download');await p.click('#saveFile');const json=JSON.parse(fs.readFileSync(await (await file).path(),'utf8'));
  assert.equal(json.rig,'yung-fk54/2');assert.equal(json.revision,'51.1');assert.equal(json.seq.length,4);
  async function change(version){
   await Promise.all([p.waitForURL('**/library?rig='+version),p.selectOption('#revision',version)]);
   await ready();
  }
  await change('43.1');
  assert.match(await p.textContent('#modelInfo'),/22/);
  assert.equal(await p.locator('#strip button').count(),0);
  await p.click('#add');
  await change('51.1');
  await p.waitForSelector('#strip button');
  assert.equal(await p.locator('#strip button').count(),4);
  assert.equal(await p.inputValue('#project'),'rig51 test');
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:'output/rig51-mobile.png'});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.argv.includes('export')){
   await p.setViewportSize({width:1280,height:960});
   for(const [i,len] of [[0,.5],[1,.5],[2,.5],[3,1.5]]){
    await p.locator('#strip button').nth(i).click();await p.fill('#len',String(len));
   }
   const pending=p.waitForEvent('download',{timeout:360000});
   await p.click('#movie');
   await p.waitForFunction(()=>/พร้อม|ไม่ได้/.test(document.getElementById('renderState').textContent),null,{timeout:360000});
   assert(await p.locator('#download').isVisible(),await p.textContent('#renderState'));
   await (await pending).saveAs('output/rig51-contact.mp4');
  }
  assert.deepEqual(errors,[]);console.log('PASS rig51');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
