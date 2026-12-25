const styles43={bg:'forest',cam:'front',fx:'none',x:0,z:0,yaw:0,scale:1,zoom:1,turn:0,subtitle:''};
function pilot43(items){
 const shot=(id,len,face,cam,subtitle,fx='none',zoom=1,turn=0)=>({
  ...styles43,i:items.findIndex(a=>a.id===id),id,len,face,cam,subtitle,fx,zoom,turn,gear:{Pack:true,Tent:true,Watch:true}
 });
 return {version:1,rig:'yung-fk22/1',name:'ยุ้งทำได้ • การก่อไฟสไตล์คนป่า',seq:[
  shot('wave',1.6,2,'front','สวัสดีครับ', 'none',1.12),
  shot('walksit',4.4,2,'pan','วันนี้จะก่อไฟแบบคนป่า'),
  shot('drill',3.8,5,'detail','อีกนิดเดียว…','smoke'),
  shot('seated',1.1,8,'three','ได้แต่ควัน'),
  shot('torch',2.1,2,'front','งั้นขอใช้ภูมิปัญญา…'),
  shot('seated',2,9,'pan','คนป่ายุคใหม่ครับ','fire')
 ]};
}
function episode9(items){
 const weather={hills:'1',pathWidth:'1',brook:'1',breeze:'1',daylight:'dusk',ridge:'far',rays:'on'};
 const shot=(id,len,face,cam,subtitle,extra={})=>({
  ...styles43,i:items.findIndex(a=>a.id===id),id,len,face,cam,subtitle,weather,
  gear:{Pack:true,Tent:false,Watch:true},breath:'1',...extra
 });
 return {version:1,rig:'yung-fk54/2',name:'ยุ้งทำได้ EP.01 • การก่อไฟสไตล์คนป่า',seq:[
  shot('march',3,2,'follow','วันนี้ยุ้งจะก่อไฟแบบคนป่า',{travel:'route',z:-3.6,destZ:0,bend:.25,zoom:1.05}),
  shot('sit',3,2,'pan','ใช้แค่ไม้ กับสองมือ',{zoom:.96}),
  shot('drill',2,5,'front','อีกนิดเดียว…',{action:'spin',fx:'smoke',acting:'pant',zoom:1.02}),
  shot('seated',2,8,'three','ได้แต่ควัน',{acting:'spent',fx:'smoke',zoom:1.03}),
  shot('torch',3,2,'front','เคล็ดลับของผมก็คือ…',{action:'ignite',zoom:.9}),
  shot('seated',2,9,'keys','แก๊สกระป๋องครับ',{acting:'deadpan',fx:'fire',shots:[
   {at:0,az:8,slide:0,lift:.1,pushIn:.94},{at:1000,az:0,slide:0,lift:1,pushIn:1.52}]})
 ]};
}
const epCues='0.16=วัน 0.36=นี้ 0.85=ยุ้ง 1.12=จะ 1.32=ก่อ 1.61=ไฟ 1.81=แบบ 2.06=คน 2.41=ป่า 3.32=ใช้ 3.55=แค่ 3.82=ไม้ 4.21=กับ 4.51=สอง 4.83=มือ 6.48=อีก 6.75=นิด 7.03=เดียว 8.31=ได้ 8.62=แต่ 8.91=ควัน 11.04=เคล็ด 11.31=ลับ 11.56=ของ 11.81=ผม 12.15=ก็ 12.38=คือ 13.41=แก๊ส 13.76=กระ 13.96=ป๋อง 14.35=ครับ';
function subtitle43(ctx,w,h,text){
 if(!text)return;
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 let fs=Math.round(w*.052);
 do{ctx.font='bold '+fs--+'px Tahoma, sans-serif'}while(ctx.measureText(text).width>w*.88&&fs>w*.024);
 const width=ctx.measureText(text).width+w*.075,y=h*.837;
 ctx.fillStyle='rgba(13,24,23,.83)';ctx.beginPath();ctx.roundRect((w-width)/2,y-fs*.96,width,fs*1.92,fs*.39);ctx.fill();
 ctx.fillStyle='#fff5db';ctx.fillText(text,w/2,y,w*.88);ctx.restore();
}
async function pilotSound43(facial,asset,full=false){
 const ac=new OfflineAudioContext(1,15*48000,48000);
 const src=ac.createBufferSource();
 src.buffer=await ac.decodeAudioData(await (await fetch(full?epVoice:'/library-assets/'+asset.face.demo)).arrayBuffer());
 src.connect(ac.destination);src.start(0,0,full?15:1.43);
 const pcm=(await ac.startRendering()).getChannelData(0);
 const bytes=new ArrayBuffer(44+pcm.length*2),v=new DataView(bytes);
 function str(i,x){for(let c of x)v.setUint8(i++,c.charCodeAt(0))}
 str(0,'RIFF');v.setUint32(4,bytes.byteLength-8,true);str(8,'WAVEfmt ');
 [16,1,1,48000,96000,2,16].forEach((x,i)=>{const off=[16,20,22,24,28,32,34][i];if([0,3,4].includes(i))v.setUint32(off,x,true);else v.setUint16(off,x,true)});
 str(36,'data');v.setUint32(40,pcm.length*2,true);
 let seed=11,low=0,bass=0;
 for(let i=0;i<pcm.length;i++){
  const t=i/48000,noise=((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  low+=.16*(noise-low);bass+=.014*(noise-bass);
  const env=(a,b)=>T.MathUtils.smoothstep(t,a,a+.1)*(1-T.MathUtils.smoothstep(t,b-.13,b));
  const pulse=(time,k)=>t<time?0:Math.exp(-(t-time)*k);
  const birds=[1.6,1.87,4.9,10.18].reduce((s,k)=>s+.042*Math.sin(6.283*(2320*(t-k)+1430*(t-k)**2))*pulse(k,17),0);
  const steps=(full?[.48,.98,1.48,1.98,2.48,2.98,4.83]:[1.79,2.25,2.72,3.16,4.83]).reduce((s,k)=>s+pulse(k,16),0);
  const rasp=env(6.25,full?7.74:9.08)*(.22+.78*Math.abs(Math.cos((t-6)*10.08)));
  const heat=env(full?11.84:12.28,15);
  const sound=pcm[i]+birds+.084*bass+steps*(.39*low+.74*bass)+rasp*(.22*low+.03*noise)+pulse(full?11.36:11.39,117)*.39*noise+
    env(11.43,12.98)*(.18*low+.38*bass)+heat*(.44*bass+.09*low+(noise>.998?.26:0));
  const mix=full?pcm[i]+.32*(sound-pcm[i]):sound;
  v.setInt16(44+2*i,Math.max(-1,Math.min(1,mix))*31500,true);
 }
 await facial.load(new Blob([bytes],{type:'audio/wav'}),full?src.buffer:null);
 $('script').value=full?epCues:'0.16=สะ 0.39=หวัด 0.58=ดี 0.95=ครับ';$('apply').click();
}
