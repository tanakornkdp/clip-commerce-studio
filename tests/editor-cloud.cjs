const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:840}});p.setDefaultTimeout(60000);
 const rows=[];
 await p.route('https://abcdefghijklmnopqrst.supabase.co/**',async route=>{
  const req=route.request(),url=new URL(req.url());
  let json={};
  if(url.pathname.endsWith('token'))json={access_token:'test-token'};
  else{
   assert.equal(req.headers().authorization,'Bearer test-token');
   if(req.method()==='POST')rows.push({...req.postDataJSON(),created_at:new Date().toISOString()});
   json=rows;
  }
  await route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
 });
 await p.goto('http://127.0.0.1:8774/library');
 await p.click('#add');await p.click('#edit summary');
 await p.fill('#ref','abcdefghijklmnopqrst');await p.fill('#pub','sb_publishable_test');
 await p.fill('#email','test@example.com');await p.fill('#pass','fixture');
 await p.click('#login button');await p.click('#push');
 await p.waitForFunction(()=>document.querySelector('#saved').length===1);
 await p.click('#remove');await p.click('#pull');
 assert.equal(await p.locator('#strip button').count(),1);
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 console.log('mock cloud roundtrip + mobile OK');
 }finally{await browser.close()}
})();
