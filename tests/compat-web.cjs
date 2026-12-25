const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const profiles=require('../animation/rig-revisions.json');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:960}}),errors=[];
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url()+' '+r.status())});
  const ready=async id=>{
   await p.waitForSelector('#list button');
   assert.equal(await p.inputValue('#revision'),id);
   assert.equal(await p.locator('#list button').count(),20);
   assert.match(await p.textContent('#modelInfo'),/54/);
   if(profiles[id]){
    assert.equal(await p.getAttribute('#modelLink','href'),'/library-assets/'+profiles[id].file);
    assert.equal(await p.getAttribute('#motionLink','href'),'/library-assets/'+profiles[id].motions);
   }
   console.log('ready',id);
  };
  async function change(id){
   await Promise.all([p.waitForURL('**/library?rig='+id),p.selectOption('#revision',id)]);
   await ready(id);
  }
  async function seek(t,name){
   await p.locator('#time').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   if(name)return p.locator('#view canvas').screenshot({path:'output/'+name+'.png'});
  }
  const draft=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('yung.timeline.'+id)),id);
  await p.goto('http://127.0.0.1:8774/library?rig=51.1');await ready('51.1');
  for(const i of [15,16,17,13]){
   await p.selectOption('#moves',String(i));await p.click('#add');await p.selectOption('#cam','detail');await p.fill('#len','1');
  }
  const original=await draft('51.1');
  await change('67');
  assert.equal(await p.locator('#strip button').count(),0);
  await p.click('#portrait');await seek(.9,'compat67-face');
  await p.click('#add');
  await change('68');
  await p.click('#portrait');await seek(.9,'compat68-face');await p.click('#portrait');
  for(let i=0;i<20;i++){
   await p.locator('#list button').nth(i).evaluate(el=>el.click());
   await seek(.65);
   assert.match(await p.textContent('#title'),/ยุ้ง/);
  }
  await p.click('#compatReport summary');
  p.once('dialog',d=>d.dismiss());await p.click('#copyDraft');
  assert.equal(await p.locator('#strip button').count(),0);
  p.once('dialog',d=>d.accept());await p.click('#copyDraft');
  await p.waitForSelector('#strip button');
  const copy=await draft('68');
  assert.deepEqual(copy.seq,original.seq);
  assert.equal(copy.model,profiles['68'].file);
  assert.equal(copy.motions,profiles['68'].motions);
  for(const [i,kind] of ['bottle','pole','torch','drill'].entries())await seek(i+.46,'compat68-'+kind);
  const a=await seek(3.45,'compat68-a');await seek(.2);const z=await seek(3.45,'compat68-z');
  assert(a.equals(z),'seek drift');
  await p.setViewportSize({width:390,height:844});await p.evaluate(()=>scrollTo(0,0));
  await p.screenshot({path:'output/compat68-mobile.png'});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1280,height:960});
  await change('67');assert.equal(await p.locator('#strip button').count(),1);
  await change('51.1');assert.deepEqual(await draft('51.1'),original);
  await change('68');assert.deepEqual(await draft('68'),copy);
  await seek(.32);await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:'output/compat68-web.png'});
  console.log('PASS migration, cancel, switch, restore, clips, seek, mobile');
  if(process.argv.includes('export')){
   const download=p.waitForEvent('download',{timeout:480000});
   await p.click('#movie');
   const file='output/compat68-contact.mp4';
   await (await download).saveAs(file);
   const info=await p.evaluate(async data=>{
    const v=document.createElement('video');
    v.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(data),x=>x.charCodeAt(0))],{type:'video/mp4'}));
    await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=no});
    v.currentTime=3.4;await new Promise((ok,no)=>{v.onseeked=ok;v.onerror=no});
    return [v.videoWidth,v.videoHeight,v.duration];
   },fs.readFileSync(file).toString('base64'));
   console.log('Decoded',info);
   assert.deepEqual(info.slice(0,2),[1080,1920]);assert(Math.abs(info[2]-4)<.04);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS compat-web');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
