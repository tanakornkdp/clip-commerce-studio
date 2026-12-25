const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1200,height:920}});
 p.setDefaultTimeout(150000);p.on('pageerror',console.error);
 await p.goto('http://127.0.0.1:8774/library');
 await p.waitForSelector('#add');await p.click('#add');
 await p.locator('#list button').nth(1).dragTo(p.locator('#strip'));
 assert.equal(await p.locator('#strip button').count(),2);
 await p.click('#left');await p.reload();await p.waitForSelector('#strip button');
 console.log(await p.locator('#strip').innerText());
 await p.click('#run');await p.waitForTimeout(850);await p.screenshot({path:'output/editor.png',fullPage:true});
 for(const name of ['silent','sound']){
 if(name==='sound'){await p.click('[data-panel=voice]');await p.click('#demo');await p.waitForFunction(()=>document.querySelector('#speech').currentTime>0)}
 const pending=p.waitForEvent('download');
 await p.click('#movie');
 await p.waitForFunction(()=>document.querySelector('#renderState').textContent.match(/พร้อม|ไม่ได้/));
 console.log(await p.locator('#renderState').textContent());
 assert(await p.locator('#download').isVisible());
 await (await pending).saveAs('output/'+name+'.mp4');
 }
 }finally{await b.close()}
})();
