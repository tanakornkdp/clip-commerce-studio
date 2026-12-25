const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:960}});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())});
 await p.goto('http://127.0.0.1:8774/library?rig=68');
 await p.waitForSelector('#list button');await p.click('#add');await p.click('#scenery summary');
 await p.fill('#len','3');await p.selectOption('#cam','director');await p.selectOption('#bg','forest');
 const wav=Buffer.alloc(44+32000*3);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
 for(let i=0;i<16000;i++)wav.writeInt16LE(Math.round(19000*Math.sin(i*.14)),44+2*i);
 await p.setInputFiles('#file',{name:'cue.wav',mimeType:'audio/wav',buffer:wav});
 await p.waitForSelector('#apply:enabled',{state:'attached'});
 await p.click('#cine summary');
 for(const [t,name] of [['5','talk'],['55','quiet']]){
 await p.fill('#lensTime',t);await p.waitForTimeout(400);await p.locator('#view canvas').screenshot({path:'output/cine-'+name+'.png'});
 }
 assert.deepEqual(errors,[]);console.log('PASS cue render');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
