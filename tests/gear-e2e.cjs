const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1120,height:780}});
 p.on('pageerror',console.error);
 await p.goto('http://127.0.0.1:8774/library');
 const click=id=>p.click('#'+id,{timeout:8000});
 const gear=async()=>{await p.waitForSelector('#list button',{timeout:15000});await p.click('[data-panel=gear]')};
 const shot=async name=>{await p.waitForTimeout(500);await p.screenshot({path:'output/gear-'+name+'.png'})};
 await gear();await click('backView');await shot('all');
 await click('Tent');await shot('pack');await click('Tent');await click('Pack');
 assert(await p.isDisabled('#Tent'));await shot('none-back');
 await click('Pack');assert(await p.isChecked('#Tent'));
 await click('unequip');await click('reset');await shot('none');
 await p.reload();await gear();assert(!await p.isChecked('#Watch'));
 await p.setViewportSize({width:390,height:820});await click('equip');await shot('mobile');
 await p.click('[data-panel=motions]');await p.locator('#list button').nth(12).click();await gear();
 await click('unequip');await p.locator('#time').evaluate(e=>{e.value=5.6;e.dispatchEvent(new Event('input'))});
 await shot('sit');assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 }finally{await browser.close()}
})();
