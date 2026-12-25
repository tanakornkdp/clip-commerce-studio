import {setupFace} from './face.mjs';
import * as T from 'three';
import {GLTFLoader} from '/vendor/loaders/GLTFLoader.js';
import {OrbitControls} from '/vendor/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
async function main(){
 const data=await (await fetch('/library-assets/catalog.json')).json();
 const url=new URL(location.href),revision=$('revision');
 const legacy='yung.timeline.1';
 let preferred;
 try{
  preferred=localStorage.getItem('yung.revision');
  if(!preferred&&JSON.parse(localStorage.getItem(legacy))?.seq?.length)preferred='43.1';
 }catch{}
 const requested=url.searchParams.get('rig')||preferred;
 const modern=!!data.pilot51&&requested!=='43.1';
 const profile=modern&&Object.hasOwn(rigRevisions,requested)?rigRevisions[requested]:null;
 if(data.pilot51)for(const id of Object.keys(rigRevisions).reverse())
  revision.add(new Option('ยุ้ง V'+id+' · ทดสอบ',id));
 const asset=profile?{...data.pilot51,...profile}:modern?data.pilot51:data.pilot43,view=$('view');
 const rig=modern?'yung-fk54/2':'yung-fk22/1';
 revision.value=asset.revision;
 revision.options[0].disabled=!data.pilot51;
 revision.disabled=false;
 revision.onchange=()=>{
  const target=revision.value;revision.value=asset.revision;
  if($('speech').src&&!confirm('เปลี่ยนรุ่นแล้วต้องโหลดเสียงใหม่ ไทม์ไลน์แต่ละรุ่นจะบันทึกแยกกัน เปลี่ยนรุ่นหรือไม่?'))return;
  url.searchParams.set('rig',target);location.assign(url.href);
 };
 $('exportSpec').textContent=revision.selectedOptions[0].text+' · 1080 × 1920 · 30 fps';
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
 view.append(renderer.domElement);
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.1,100);
 const orbit=new OrbitControls(camera,renderer.domElement);
 orbit.maxPolarAngle=Math.PI*.53; orbit.minDistance=4;orbit.maxDistance=30;
 let portrait=false; function reset(){if(portrait)return;
  orbit.target.set(0,3.5,0);camera.position.set(.6,4.2,Math.max(14.1,8/camera.aspect));orbit.update();
 }
 let film=false,exporting=false;
 function resize(){
  if(exporting)return;
  if(film){
   camera.aspect=9/16;camera.updateProjectionMatrix();
   const h=Math.min(view.clientHeight,view.clientWidth*16/9);
   renderer.setSize(Math.round(h*9/16),h);
   $('caption').style.fontSize=h*.029+'px';dirty=true;return;
  }
  camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();
  renderer.setSize(view.clientWidth,view.clientHeight);reset();
 }
 new ResizeObserver(resize).observe(view);
 $('reset').onclick=reset;
 scene.add(new T.HemisphereLight(0xfff8ed,0xd3dfdc,1.55));
 for(const [p,c,i] of [[[4,7,6],0xffedcf,2], [[-3,4,-4],0xfffbe0,2.4]]){
  const light=new T.DirectionalLight(c,i);light.position.set(...p);scene.add(light);
 }
 const load=file=>new GLTFLoader().loadAsync('/library-assets/'+file);
 const [gltf,motion,gear26]=await Promise.all([load(asset.file),profile?load(profile.motions):null,loadCamp26(load)]);
 if(profile){
  gltf.animations=retargetYung(T,motion,gltf);
  $('modelLink').textContent='โมเดล GLB';
  $('motionLink').href='/library-assets/'+profile.motions;$('motionLink').hidden=false;
  $('compatHeadline').textContent='ใช้ท่าจาก V51.1 · '+(profile.hairVertices?'ผมและโครงมือ':'โครงมือ')+' V'+profile.revision+' · สีหน้าเวอร์ชันเว็บ';
  $('compatDetail').textContent='ต้นฉบับ '+profile.sourceBones+' กระดูก · ลำตัวและแขนขาตรงกัน '+profile.body+' จุด · ปรับแกนนิ้ว '+profile.fingers+' จุด · เพิ่มจุดจับ '+profile.sockets+' จุดบนเว็บ ใช้ลำตัวและระบบปากเดิมของเว็บ ยังไม่รวมสีหน้าและฉากแสดงจาก Blender';
  $('compatReport').hidden=false;
 }
 const model=gltf.scene;scene.add(model);
 model.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false;});
 const joints=new Set();model.traverse(o=>{if(o.isBone)joints.add(o.name)});
 if(modern&&(joints.size!==54||!['GripL','GripR','Thumb3L','Thumb3R'].every(n=>joints.has(n))))throw Error('Rig mismatch');
 $('modelInfo').textContent=joints.size+' กระดูก · แยกไทม์ไลน์ตามรุ่น';
 $('modelLink').href='/library-assets/'+asset.file;$('modelLink').hidden=false;
 try{localStorage.setItem('yung.revision',asset.revision)}catch{}
 const mixer=new T.AnimationMixer(model);
 const shadow=new T.Mesh(new T.CircleGeometry(1.7,64),new T.MeshBasicMaterial({color:0x304e3c,transparent:true,opacity:.13}));
 shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 let current,playing=false,loop=false,dirty=true;
 orbit.addEventListener('change',()=>dirty=true);
 const facial=await setupFace(model,asset.face,()=>dirty=true);
 const parts={Pack:[],Tent:[],Watch:[]};
 model.traverse(o=>{
  if(o.isSkinnedMesh)parts[o.material.name.split('__')[0]]?.push(o);
 });
 const ids=Object.keys(parts);
 const key='yung.v43.equipment';
 let equipment={Pack:true,Tent:true,Watch:true};
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  for(const id of ids)if(typeof saved?.[id]==='boolean')equipment[id]=saved[id];
 }catch{}
 function applyGear(){
  let count=0;
  for(const id of ids){
   const locked=id==='Tent'&&!equipment.Pack;
   const visible=equipment[id]&&!locked;
   $(id).disabled=locked;
   $(id).checked=visible;
   for(const mesh of parts[id])mesh.visible=visible;
   if(visible)count++;
  }
  $('gearCount').textContent='สวมอยู่ '+count+' / 3';
  $('gearNote').textContent=equipment.Pack?'เลือกอุปกรณ์ได้ระหว่างเล่นท่า':'สวมเป้เพื่อใช้ถุงเต็นท์อีกครั้ง';
  try{localStorage.setItem(key,JSON.stringify(equipment))}catch{}
  dirty=true;
 }
 for(const id of ids)$(id).onchange=()=>{equipment[id]=$(id).checked;applyGear()};
 for(const id of ['equip','unequip'])$(id).onclick=()=>{
  for(const part of ids)equipment[part]=id==='equip';
  applyGear();
 };
 $('backView').onclick=()=>{reset();camera.position.z*=-1;orbit.update();dirty=true};
 applyGear();
 const target=new T.Vector3();
 function closeUp(on){
  if(film&&on)return;
  portrait=on;$('portrait').textContent=on?'เต็มตัว':'ดูใบหน้า';
  $('portrait').setAttribute('aria-pressed',on);orbit.minDistance=on?1.8:4;orbit.maxDistance=on?8:30;
  if(on){camera.position.copy(orbit.target).add(new T.Vector3(0,0,3.85));orbit.update();}
  else reset();
  dirty=true;
 }
 $('portrait').onclick=()=>closeUp(!portrait);
 $('reset').onclick=()=>closeUp(false);
 for(const b of $('tabs').children)b.onclick=()=>{
  for(const other of $('tabs').children){
   $(other.dataset.panel).hidden=other!==b;other.setAttribute('aria-pressed',other===b);
  }
  closeUp(['express','voice'].includes(b.dataset.panel));
 };
 const stage=forest43(T,scene,model,renderer,camera,gear26);
 const items=asset.animations;
 const walk=gltf.animations.find(c=>c.name==='WalkSit');
 for(const [id,label,from,to] of [['walk','เดิน',0,61],['sit','ลงนั่ง',60,144]]){
  const clip=T.AnimationUtils.subclip(walk,id,from,to,24);
  for(const tr of walk.tracks)if(!clip.tracks.some(v=>v.name===tr.name))clip.tracks.push(tr.clone());
  clip.duration=(to-from-1)/24;gltf.animations.push(clip);
  items.push({id,label,clip:id,version:1,rig:asset.rig,character:asset.id,loop:false});
 }
 const clips=items.map(item=>gltf.animations.find(c=>c.name===item.clip));
 let seq=[],selected=-1,active=-1,sequence=false,pos=0,recording=false,drag=null;
 if(clips.some(c=>!c))throw Error('Missing library motion');
 const storage=modern?'yung.timeline.'+asset.revision:legacy, audio=facial.audio;
 const fields=[...$('shot').querySelectorAll('input,select')];
 const duration=x=>x.len??clips[x.i].duration;
 let frameShot=null,pilotAudio=false;
 const groupOf=id=>['nod','shake','tilt','left','right','lookdown'].includes(id)?'head':
  ['walk','march','walksit','sit'].includes(id)?'move':['bottle','pole','torch','drill'].includes(id)?'prop':'body';
 const samples=clips.map(c=>c.tracks.map(track=>{
  const [name,key]=track.name.split('.');
  const node=model.getObjectByName(name);
  if(!node||!['position','quaternion','scale'].includes(key))return null;
  return {node,key,sample:track.createInterpolant(),rest:node[key].clone()};
 }).filter(Boolean));
 const gestures=new Map();
 items.forEach((item,i)=>{
  if(groupOf(item.id)!=='head')return;
  const tracks=samples[i].filter(a=>a.key==='quaternion'&&['Neck','Head'].includes(a.node.name));
  if(!tracks.length)return;
  gestures.set(item.id,{tracks,duration:clips[i].duration});
  $('gesture').add(new Option(item.label,item.id));
 });
 const motionIndex=id=>items.findIndex(a=>a.id===id);
 for(let j=1;j<=16;j++)$('gaze').add(new Option('วัตถุ '+j,String(j)));
 function overlay(id,pattern,t){
  const i=motionIndex(id);if(i<0)return;
  for(const {node,key,sample} of samples[i]){
   if(key!=='quaternion'||!pattern.test(node.name))continue;
   preserve(node.quaternion);node.quaternion.fromArray(sample.evaluate(t%clips[i].duration));
  }
 }
 function filterMoves(){
  const q=$('findMove').value.trim().toLowerCase(),cat=$('category').value;
  let count=0;
  items.forEach(({id,label},i)=>{
   const show=(!cat||cat===groupOf(id))&&(label+' '+id).toLowerCase().includes(q);
   $('list').children[i].style.display=show?'':'none';
   if(show)count++;
  });
  $('count').textContent=count+' ท่า';$('emptyMoves').hidden=!!count;
 }
 $('category').onchange=$('findMove').oninput=filterMoves;
 const preset=x=>({...styles43,bg:'studio',dof:'0',shots:[],gesture:'',strength:80,blend:0,travel:'off',destX:0,destZ:2,bend:0,carry:'',reach:0,gaze:'',breath:'0',acting:'',actIn:0,actOut:100,sweat:'auto',len:clips[x.i].duration,id:items[x.i].id,...x});
 const emotions={tired:5,pant:5,shock:4,spent:8,joy:10,doubt:3,deadpan:9};
 function actingAt(x,t,len){
  const u=100*t/len;
  if(u<x.actIn||u>=x.actOut)return null;
  const time=t-len*x.actIn/100;
  const at=sequence?start(active)+t:t;
  const speech=voice()&&(!pilotAudio||at<=1.43);
  const power=speech?facial.energy(at):0;
  let mood=x.acting;
  if(mood==='auto'){
   const text=x.subtitle||'';
   mood=/หมดแรง|ไม่ไหว|ได้แต่ควัน/.test(text)?'spent':/เหนื่อย|อีกนิด/.test(text)?'tired':
    /หอบ|แฮ่ก/.test(text)?'pant':/ตกใจ|โอ๊ย|เฮ้ย|ว้าย/.test(text)?'shock':
    /สงสัย|ทำไม|เหรอ|\?/.test(text)?'doubt':/ดีใจ|เย้|สำเร็จ|สวัสดี/.test(text)?'joy':
    /คนป่ายุคใหม่/.test(text)?'deadpan':x.id==='drill'?'pant':power>.64?'joy':'';
  }
  if(!mood&&x.sweat!=='on'&&!x.acting)return null;
  const tired=['pant','tired','spent'].includes(mood);
  const pulse=.5-.5*Math.cos(time*(mood==='pant'?10:5));
  const strength=T.MathUtils.smoothstep(time,0,.16)*T.MathUtils.smoothstep(len*x.actOut/100-t,0,.16);
  return {mood,face:emotions[mood]??x.face,time,power,tired,pulse,strength,wet:x.sweat==='on'||x.sweat==='auto'&&tired};
 }
 const faceLabel=x=>x.acting?$('acting').querySelector('option[value="'+x.acting+'"]').textContent+' '+x.actIn+'–'+x.actOut+'%':asset.face.expressions[x.face];
 const axes=['az','slide','lift','pushIn'];
 const validKeys=a=>Array.isArray(a)&&a.length<=64&&a.every((p,i)=>p&&Number.isInteger(p.at)&&p.at>=0&&p.at<=1000&&(!i||p.at>a[i-1].at)&&axes.every(k=>Number.isFinite(p[k])&&p[k]>=+$(k).min&&p[k]<=+$(k).max));
 const types={pine:'ต้นสน',oak:'ไม้พุ่มกลม',rock:'ก้อนหิน',bush:'พุ่มไม้',grass:'กอหญ้า'};
 const limits={x:['ซ้าย / ขวา',-8,8,.1],z:['ไกล / ใกล้',-12,4,.1],size:['ขนาด',.2,3,.05],yaw:['หมุน (°)',-180,180,1]};
 const keys=Object.keys(limits);
 const validObjects=objects=>Array.isArray(objects)&&objects.length<=16&&objects.every(o=>
  o&&typeof o.type==='string'&&Object.hasOwn(types,o.type)&&Object.keys(o).length===5&&keys.every(k=>
   Number.isFinite(o[k])&&o[k]>=limits[k][1]&&o[k]<=limits[k][2]));
 const climate=[...$('climate').querySelectorAll('select')];
 const validClimate=c=>!c||climate.every(el=>c[el.id]===undefined||[...el.options].some(o=>o.value===c[el.id]));
 const actions=[
  ['fetch','เดินหยิบและวางขวด','bottle',5,'follow'],
  ['sip','ยกขวดดื่ม','bottle',3,'three'],
  ['hike','เดินค้ำไม้','pole',4,'follow'],
  ['rockSeat','นั่งบนหิน','idle',3,'three'],
  ['logSeat','นั่งบนท่อนไม้','idle',3,'three'],
  ['spin','ปั่นไม้สองมือ','drill',3.8,'front'],
  ['ignite','หยิบแก๊สจุดไฟ','torch',4,'front']
 ];
 function checkShot(x){
  if(!Number.isInteger(x.actIn??0)||!Number.isInteger(x.actOut??100)||(x.actIn??0)>=(x.actOut??100))return false;
  if(x.action!==undefined&&!actions.some(([id,,motion])=>x.action===id&&items[x.i]?.id===motion))return false;
  if(!validClimate(x.weather)||x.shots!==undefined&&!validKeys(x.shots))return false;
  if(x.objects!==undefined&&!validObjects(x.objects))return false;
  if(!items[x.i]||x.id!==undefined&&x.id!==items[x.i].id)return false;
  return fields.every(el=>{
   const v=x[el.id];if(v===undefined)return true;
   if(el.tagName==='SELECT')return [...el.options].some(o=>o.value===v);
   if(el.type==='number')return Number.isFinite(v)&&v>=+el.min&&v<=+el.max;
   return typeof v==='string'&&v.length<=64;
  });
 }
 function screen(on){
  if(film===on)return;
  $('portrait').disabled=on;$('backView').disabled=on;
  $('reset').hidden=on;
  film=on;view.classList.toggle('film',on);orbit.enabled=!on;
  if(on)stage.show();else{stage.hide();$('caption').textContent=''}
  resize();
 }
 // Restore the raw mixer pose before every sample, including reverse seeks.
 const modified=new Map();
 function clearPose(){
  stage.clearTurn();facial.look();facial.act(null);
  for(const [dst,raw] of modified)dst.copy(raw);
  modified.clear();
 }
 function preserve(dst){if(!modified.has(dst))modified.set(dst,dst.clone())}
 const clipTime=(x,t)=>['seated','idle','bottle','pole'].includes(items[x.i].id)?t%clips[x.i].duration:Math.min(t/duration(x),1)*clips[x.i].duration;
 function pose(x,t){
  const len=duration(x),kind=items[x.i].id;
  current.time=clipTime(x,t);
  clearPose();mixer.update(0);
  const prev=sequence&&active>0?seq[active-1]:null;
  const fade=Math.min(x.blend,len);
  if(prev&&t<fade){
   const weight=1-T.MathUtils.smoothstep(t,0,fade);
   const end=clipTime(prev,duration(prev));
   for(const {node,key,sample,rest} of samples[prev.i]){
    const dst=node[key];preserve(dst);
    const value=rest.clone().fromArray(sample.evaluate(end));
    if(key==='quaternion')dst.slerp(value,weight);else dst.lerp(value,weight);
   }
  }
  const route=x.travel==='route',carry=x.carry||(route&&['bottle','pole'].includes(kind)?kind:'');
  if(route){
   for(const {node,key} of samples[x.i])if(!node.isBone&&key==='position'){
    preserve(node.position);node.position.set(0,0,0);
   }
   overlay('march',/^(Spine|Chest|Clavicle|UpperArm|Forearm|Hand|Thigh|Shin|Foot|Toe)/,t);
  }
  if(carry){
   const side=carry==='bottle'?'L':'R';
   overlay(carry,new RegExp('^(Clavicle|UpperArm|Forearm|Hand|Index|Middle|Ring|Little|Thumb|Grip).*'+side+'$'),t);
  }
  const layer=gestures.get(x.gesture);
  if(layer&&x.strength){
   const u=t/len,w=x.strength/100*T.MathUtils.smoothstep(Math.min(u,1-u),0,.16);
   for(const {node,sample} of layer.tracks){
    const delta=new T.Quaternion().fromArray(sample.evaluate(0)).invert();
    delta.multiply(new T.Quaternion().fromArray(sample.evaluate(layer.duration*u)));
    preserve(node.quaternion);
    node.quaternion.multiply(new T.Quaternion().slerp(delta,w));
   }
  }
  if(modern)facial.blink(current.time);
  if(film){
   const cue=Math.floor(t/1.25)*1.25+Math.min(.35,len/2);
   const speaking=voice()&&active>=0&&facial.speaking(start(active)+(x.cam==='director'?cue:t));
   const performanceCue=actingAt(x,t,len);
   frameShot={...x,kind:x.action?kind:carry||(route?'march':kind),speaking,performanceCue};
   if(prev&&t<fade&&(prev.travel==='route'||route)){
    const origin=prev.travel==='route'?pathPose(prev,1):{x:prev.x,z:prev.z,yaw:prev.yaw*Math.PI/180};
    frameShot.fromPose={origin,weight:1-T.MathUtils.smoothstep(t,0,fade)};
   }
   stage.render(frameShot,t,len);
   facial.look(...(frameShot.eyeAim||[]));
   facial.act(performanceCue);
   const info=performanceCue?asset.face.expressions[performanceCue.face]+(performanceCue.mood==='pant'?' · หอบ':'')+(performanceCue.wet?' · เหงื่อ':''):'';
   if($('actingState').textContent!==info)$('actingState').textContent=info;
   shadow.visible=x.bg==='studio';$('caption').textContent=x.subtitle;
  }else shadow.visible=true;
  dirty=true;
 }
 const start=i=>seq.slice(0,i).reduce((a,x)=>a+duration(x),0);
 const total=()=>start(seq.length);
 const endTime=()=>sequence?total():current.getClip().duration;
 const voice=()=>sequence&&$('withVoice').checked&&!!audio.src;
 const snapshot=i=>preset({i,face:[...$('faces').children].findIndex(b=>b.classList.contains('selected')),gear:{...equipment}});
 const project=()=>({version:1,rig,revision:asset.revision,...(profile?{model:asset.file,motions:profile.motions}:{}),name:$('project').value.trim()||'ยุ้ง',seq});
 function save(){
  try{localStorage.setItem(storage,JSON.stringify(project()))}
  catch{$('note').textContent='บันทึกในเครื่องไม่ได้ กรุณาดาวน์โหลด JSON'}
 }
 function openProject(data,force=false){
  if(data?.version!==1||data.rig&&!['yung-fk22/1','yung-fk54/2'].includes(data.rig)||typeof data.name!=='string'||data.name.length>64||!Array.isArray(data.seq)||data.seq.length>100||
    !data.seq.every(x=>Number.isInteger(x?.i)&&clips[x.i]&&checkShot(x)&&Number.isInteger(x.face)&&$('faces').children[x.face]&&ids.every(id=>typeof x.gear?.[id]==='boolean')))throw Error('รูปแบบไฟล์ไม่ถูกต้อง');
  const different=data.rig&&data.rig!==rig||data.revision&&data.revision!==asset.revision;
  if(!force&&different&&!confirm('คัดลอกท่าไปยังยุ้ง V'+asset.revision+' โดยเก็บงานรุ่นเดิมไว้หรือไม่?'))return;
  if(!force&&seq.length&&!confirm('แทนที่ไทม์ไลน์ในเครื่องด้วยงานที่เลือก?'))return;
  $('project').value=data.name;
  seq=data.seq.map(x=>preset({i:x.i,face:x.face,gear:Object.fromEntries(ids.map(id=>[id,x.gear[id]])),...Object.fromEntries(fields.filter(el=>x[el.id]!==undefined).map(el=>[el.id,x[el.id]]))}));
  seq.forEach((shot,i)=>{shot.objects=structuredClone(data.seq[i].objects||[]);shot.weather=structuredClone(data.seq[i].weather)});
  seq.forEach((s,i)=>{s.shots=structuredClone(data.seq[i].shots||[]);s.action=data.seq[i].action});
  rebuild(seq.length?0:-1);
 }
 function activate(i){
  clearPose();mixer.stopAllAction();current=mixer.clipAction(clips[i]).reset();
  current.setLoop(T.LoopOnce,1);current.clampWhenFinished=true;current.play();current.paused=true;
  $('title').textContent=asset.name+' · '+items[i].label;
  [...$('list').children].forEach((b,k)=>b.classList.toggle('selected',i===k));
 }
 const audible=s=>s.bg==='forest'&&Number(s.weather?.nature)>0;
 let outdoor,source;
 // A repeatable eight-second sound bed, shared by preview and offline mix.
 function ambience(ctx,s,offset,length,rate=1,delay=0){
  const c=s.weather,buf=ctx.createBuffer(1,384000,48000),a=buf.getChannelData(0);
  const rain=c.rain==='heavy'?1:c.rain==='light'?.45:0;
  const dark=c.daylight==='dark'||(c.daylight==='auto'&&s.fx==='fire');
  let seed=573,low=0,mid=0;
  for(let i=0;i<a.length;i++){
   const t=i/48000,n=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1;
   low+=.017*(n-low);mid+=.21*(n-mid);
   const f=dark?t%.48:t%3.7;
   const call=dark?.017*Math.sin(27000*t)*Math.max(0,Math.sin(42*f))**5:
    f<.42?.028*Math.sin(6.283*(1800*f+730*f*f))*Math.sin(22*f)**4:0;
   a[i]=Math.min(1,t*40,(8-t)*40)*(.5*c.nature)*(
    low*(.23+.18*Number(c.breeze))*(1+.25*Math.sin(2.36*t))+
    (c.brook==='1'?.24*mid:0)+rain*(.11*n+.13*mid)+(1-rain)*call);
  }
  const node=ctx.createBufferSource();node.buffer=buf;node.loop=true;node.playbackRate.value=rate;
  const gain=ctx.createGain();node.connect(gain);gain.connect(ctx.destination);
  const now=ctx.currentTime+delay,span=length/rate,fade=Math.min(.035,span/3);
  gain.gain.setValueAtTime(0,now).linearRampToValueAtTime(1,now+fade).setValueAtTime(1,now+span-fade).linearRampToValueAtTime(0,now+span);
  node.start(now,offset%8, length);return node;
 }
 function listen(){
  source?.stop();source=null;
  if(!playing||!sequence||!seq[active]||!audible(seq[active]))return;
  outdoor??=new AudioContext();outdoor.resume();
  const offset=Math.max(0,pos-start(active)),left=duration(seq[active])-offset;
  if(left>0)source=ambience(outdoor,seq[active],offset,left,parseFloat($('rate').value));
 }
 function play(flag){
  playing=flag;$('play').textContent=flag?'หยุด':'เล่น';dirty=true;listen();
  if(voice()){
   audio.playbackRate=parseFloat($('rate').value);
   if(flag&&pos<audio.duration){audio.currentTime=pos;audio.play().catch(()=>{})}
   else audio.pause();
  }
 }
 function seek(t){
  pos=t;
  if(sequence){
   let i=0;
   while(i<seq.length-1&&t>=duration(seq[i]))t-=duration(seq[i++]);
   if(active!==i){
    active=i;const x=seq[i];activate(x.i);if(playing)listen();
    equipment={...x.gear};applyGear();$('faces').children[x.face].click();
    [...$('strip').children].forEach((b,k)=>b.classList.toggle('active',i===k));
   }
  }
  if(sequence)pose(seq[active],t);
  else pose(preset({i:clips.indexOf(current.getClip())}),t);
 }
 function preview(t,run){
  play(false);audio.pause();audio.playbackRate=1;
  sequence=true;active=-1;loop=false;closeUp(false);screen(true);
  $('time').max=total();seek(t);
  if(audio.src)audio.currentTime=voice()?t:0;
  play(run);
 }
 let pieceIndex=0,historyScene=[];
 const sceneShot=()=>seq[selected];
 const controls={};
 const plans=[
  ['ทางเดินในป่า','none',[['pine',-2.4,-3,.85],['oak',2.7,-4,.75],['rock',1.8,.8,.6],['grass',-1.6,1,.9]]],
  ['ลานกองไฟ','fire',[['pine',2.5,-4,1],['bush',-2,-1,.8],['rock',-1.8,1,.6],['rock',2,1,.45]]],
  ['สวนหิน','none',[['rock',-2,-1,.9],['rock',2,-2,1.1],['grass',1.6,1,1],['bush',-2.1,1,.65],['oak',-2,-5,.8]]]
 ];
 const radius=o=>({pine:.56,oak:.54,bush:.87,rock:1.05,grass:.24})[o.type]*o.size;
 function obstacles(s){
  const r=s.scale||1,a=(s.yaw||0)*Math.PI/180;
  const result=[{x:s.x||0,z:s.z||0,r:r*.92}];
  if(s.fx==='fire'||['drill','torch'].includes(s.id))result.push({x:s.x+1.95*r*Math.sin(a),z:s.z+1.95*r*Math.cos(a),r:r*1.05});
  return result;
 }
 function intersects(s,o){
  const hit=b=>Math.hypot(o.x-b.x,o.z-b.z)<radius(o)+b.r;
  if(obstacles(s).some(hit))return true;
  if(s.action){
   const p=s.travel==='route'?pathPose(s,1):{x:s.x,z:s.z,yaw:s.yaw*Math.PI/180};
   const anchors={fetch:[[1.12,.79,.49]],ignite:[[-1.59,.83,.64]],rockSeat:[[0,-.45,1.45]],logSeat:[[-1.25,-.42,.78],[0,-.42,.78],[1.25,-.42,.78]]};
   for(const [x,z,r] of anchors[s.action]||[]){
    if(hit({x:p.x+s.scale*(x*Math.cos(p.yaw)+z*Math.sin(p.yaw)),z:p.z+s.scale*(z*Math.cos(p.yaw)-x*Math.sin(p.yaw)),r:r*s.scale}))return true;
   }
  }
  if(s.travel==='route'){
   for(let j=1;j<=60;j++)if(hit({...pathPose(s,j/60),r:.92*s.scale}))return true;
  }
  return false;
 }
 function blocked(s,o,i){
  if(!$('guard').checked)return false;
  const hits=(b,r)=>Math.hypot(o.x-b.x,o.z-b.z)<radius(o)+r;
  return intersects(s,o)||s.objects.some((b,j)=>j!==i&&hits(b,radius(b)));
 }
 function warn(msg=''){ $('collision').textContent=msg }
 function freeSpot(s,o){
  if(!blocked(s,o,-1))return o;
  for(let j=1;j<=180;j++){
   const x=Math.round((o.x+Math.cos(j*2.4)*Math.sqrt(j)*.5)*10)/10;
   const z=Math.round((o.z+Math.sin(j*2.4)*Math.sqrt(j)*.5)*10)/10;
   const candidate={...o,x,z};
   if(Math.abs(x)<=8&&z>=-12&&z<=4&&!blocked(s,candidate,-1))return candidate;
  }
  throw new Error('ไม่มีพื้นที่ว่าง ลองลดขนาดวัตถุ');
 }
 const plan=$('plan'),ctx=plan.getContext('2d');
 function paintPlan(){
  const s=sceneShot();if(!s)return;
  ctx.fillStyle=s.bg==='forest'?'#dce9d7':'#e0e6e5';ctx.fillRect(0,0,600,600);
  ctx.fillStyle='#91aa9655';
  for(let i=28;i<=572;i+=34){ctx.fillRect(i,28,1,544);ctx.fillRect(28,i,544,1)}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 22px system-ui';
  function dot(o,r,color,label,selected){
   const x=300+34*o.x,y=436+34*o.z;
   ctx.beginPath();ctx.arc(x,y,Math.max(19,r*34),0,Math.PI*2);
   ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=selected?'#ffcc49':'#ffffff';ctx.lineWidth=selected?7:2;ctx.stroke();
   ctx.fillStyle='white';ctx.fillText(label,x,y);
  }
  const route=s.travel==='route';
  const distance=Math.hypot(s.destX-s.x,s.destZ-s.z);
  $('motionInfo').textContent=route?(distance<.01?'กำหนดปลายทางให้ต่างจากจุดเริ่ม':(distance/duration(s)>3*s.scale?'ระยะไกลเกินจังหวะเดิน แนะนำเพิ่มเวลาช็อต · ':'')+'ดูเส้นทางในแผนที่จัดฉาก · แนะนำกล้องติดตามยุ้ง'):'ใช้ตำแหน่งซ้ายขวาและความลึกเป็นจุดเริ่มต้น';
  if(route){
   ctx.beginPath();ctx.lineWidth=6;ctx.strokeStyle='#147775';
   for(let i=0;i<=50;i++){const p=pathPose(s,i/50);ctx.lineTo(300+p.x*34,436+p.z*34)}
   ctx.stroke();dot(pathPose(s,1),.48,'#147775','จบ');
  }
  obstacles(s).forEach((o,i)=>dot(o,o.r,i?'#984438':'#b55b19',i?'ไฟ':'ยุ้ง'));
  s.objects.forEach((o,i)=>dot(o,radius(o),o.type==='rock'?'#72665b':'#23624c',i+1,i===pieceIndex));
 }
 $('scenery').ontoggle=()=>{view.classList.toggle('arrange',$('scenery').open);paintPlan()};
 $('focusShot').onclick=()=>{drawScene();view.scrollIntoView({block:'center'})};
 plans.forEach(([name,fx,rows])=>{
  const b=document.createElement('button');b.textContent=name;$('layouts').append(b);
  b.onclick=()=>editScene(s=>{
   s.bg='forest';s.fx=fx;s.objects=[];pieceIndex=0;
   for(const [type,x,z,size] of rows)s.objects.push(freeSpot(s,{type,x,z,size,yaw:0}));
   $('bg').value=s.bg;$('fx').value=fx;
  });
 });
 function tryMove(o){
  const s=sceneShot();
  if(blocked(s,o,pieceIndex)){warn('ตำแหน่งชนกับวัตถุหรือพื้นที่ของยุ้ง');return false}
  warn();s.objects[pieceIndex]=o;drawScene();return true;
 }
 const ray=new T.Raycaster();
 for(const surface of [plan,renderer.domElement]){
  const map=surface===plan;
  let grab;
  function coords(e){
   const box=surface.getBoundingClientRect(),u=(e.clientX-box.left)/box.width,v=(e.clientY-box.top)/box.height;
   if(map)return {x:(600*u-300)/34,z:(600*v-436)/34};
   const pointer=new T.Vector2(2*u-1,1-2*v);
   if(grab)pointer.add(grab.offset);
   ray.setFromCamera(pointer,camera);
   if(!grab)return pointer;
   return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  }
  surface.addEventListener('pointerdown',e=>{
   if(grab||recording||selected<0||!$('scenery').open||e.button!==0)return;
   if(!map&&(!sequence||playing||selected!==active)){warn('หยุดเล่นแล้วเลือกดูช่วงนี้ในพรีวิวก่อนลาก');return}
   const p=coords(e);if(!p)return;
   const list=sceneShot().objects;
   let i=map?-1:stage.pick(ray);
   if(map){
    let nearest=Infinity;
    list.forEach((o,j)=>{const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<nearest&&d<=Math.max(.68,radius(o))){nearest=d;i=j}});
   }
   if(i<0)return;
   pieceIndex=i;refreshPieces();warn();paintPlan();
   const o=list[i];
   // Anchor at ground level even if the canopy was picked above the horizon.
   const base=map?null:new T.Vector3(o.x,0,o.z).project(camera);
   const offset=map?null:new T.Vector2(base.x,base.y).sub(p);
   grab={id:e.pointerId,p:map?p:o,offset,o,moved:false};surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove',e=>{
   if(!grab||grab.id!==e.pointerId)return;
   const p=coords(e);if(!p)return;
   const o={...grab.o};
   for(const k of ['x','z'])o[k]=T.MathUtils.clamp(Math.round((o[k]+p[k]-grab.p[k])*10)/10,limits[k][1],limits[k][2]);
   if(!grab.moved){
    if(o.x===grab.o.x&&o.z===grab.o.z)return;
    if(blocked(sceneShot(),o,pieceIndex)){warn('ตำแหน่งชนกับวัตถุหรือพื้นที่ของยุ้ง');return}
    remember();grab.moved=true;
   }
   if(tryMove(o))refreshPieces();
  });
  surface.addEventListener('lostpointercapture',()=>grab=null);
 }
 for(const [id,label] of Object.entries(types))$('pieceType').add(new Option(label,id));
 function remember(){
  const {bg,fx,objects}=sceneShot();
  historyScene.push({bg,fx,weather:sceneShot().weather,objects:structuredClone(objects),pieceIndex});
  if(historyScene.length>40)historyScene.shift();
  $('undoPiece').disabled=false;
 }
 function drawScene(){
  const t=sequence&&active===selected?Math.max(0,Math.min(duration(sceneShot())-.001,pos-start(selected))):0;
  save();preview(start(selected)+t,false);paintPlan();
 }
 const shelfKey='yung.forest.layouts.1';
 function shelf(){
  const data=JSON.parse(localStorage.getItem(shelfKey)||'[]');
  if(!Array.isArray(data)||!data.every(s=>s&&typeof s.name==='string'&&validObjects(s.objects)&&validClimate(s.weather)&&['forest','studio'].includes(s.bg)&&['none','smoke','fire'].includes(s.fx)))throw Error('คลังฉากเสียหาย');
  return data;
 }
 function updateShelf(rows){
  $('storedLayouts').replaceChildren(...rows.map((s,i)=>new Option(s.name,i)));
  $('dropLayout').disabled=$('useLayout').disabled=!rows.length;
 }
 try{updateShelf(shelf())}catch{updateShelf([])}
 for(const el of climate)el.onchange=()=>editScene(s=>{
  s.bg=$('bg').value='forest';
  s.weather=Object.fromEntries(climate.filter((c,i)=>i<5||c.value!==c.options[0].value).map(c=>[c.id,c.value]));
 });
 for(const id of ['storeLayout','useLayout','dropLayout'])$(id).onclick=()=>{
  try{
   const rows=shelf(),i=+$('storedLayouts').value;
   if(id==='useLayout')return editScene(s=>applyLayout(s,rows[i]));
   if(id==='storeLayout'){
    const name=$('layoutName').value.trim();
    if(!name||rows.some(r=>r.name===name))return warn('กรุณาใส่ชื่อฉากที่ยังไม่ซ้ำ');
    const {bg,fx,objects,weather}=sceneShot();
    rows.unshift({name,bg,fx,objects,weather});
   }else{
    if(!confirm('ลบฉาก '+rows[i].name+' จากคลังในเครื่อง?'))return;
    rows.splice(i,1);
   }
   localStorage.setItem(shelfKey,JSON.stringify(rows));updateShelf(rows);$('layoutName').value='';warn();
  }catch{warn('เปิดหรือบันทึกคลังฉากไม่ได้ กรุณาตรวจพื้นที่ในเบราว์เซอร์')}
 };
 function refreshPieces(){
  for(const el of climate)el.value=sceneShot().weather?.[el.id]??el.options[0].value;
  const list=sceneShot().objects??=[];paintPlan();
  pieceIndex=Math.max(0,Math.min(pieceIndex,list.length-1));
  $('pieceCount').textContent=list.length+' / 16 ชิ้น';
  $('pieceTools').hidden=!list.length;
  $('place').disabled=$('clonePiece').disabled=list.length>=16;
  $('undoPiece').disabled=!historyScene.length;$('inheritScene').disabled=selected===0;
  $('piece').replaceChildren();
  list.forEach((o,i)=>$('piece').add(new Option((i+1)+' · '+types[o.type],i)));
  $('piece').selectedIndex=pieceIndex;
  if(list.length)for(const k of keys){
   const {input,out}=controls[k];out.value=input.value=list[pieceIndex][k];
  }
 }
 function editScene(fn){
  remember();warn();
  try{fn(sceneShot())}catch(err){$('undoPiece').click();warn(err.message);return}
  refreshPieces();drawScene();
 }
 for(const [k,[name,min,max,step]] of Object.entries(limits)){
  const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');
  Object.assign(input,{type:'range',id:'piece-'+k,min,max,step});
  input.setAttribute('aria-label',name);label.append(name+' ',out,input);$('transform').append(label);
  controls[k]={input,out};
  let moving=false;
  input.oninput=()=>{
   if(!moving)remember();moving=true;
   if(!tryMove({...sceneShot().objects[pieceIndex],[k]:+input.value}))input.value=sceneShot().objects[pieceIndex][k];
   out.value=input.value;
  };
  input.onchange=input.onblur=()=>moving=false;
 }
 $('piece').onchange=e=>{pieceIndex=+e.target.value;refreshPieces();drawScene()};
 $('place').onclick=()=>editScene(({objects})=>{
  const type=$('pieceType').value,tree=['oak','pine'].includes(type);
  pieceIndex=objects.length;
  objects.push(freeSpot(sceneShot(),{type,x:(pieceIndex%2?-1:1)*(tree?2.3:1.8),z:(tree?-3:0)-Math.floor(pieceIndex/2),size:tree?.75:.65,yaw:0}));
 });
 $('clonePiece').onclick=()=>editScene(({objects})=>{
  const o=objects[pieceIndex];objects.push(freeSpot(sceneShot(),{...o,x:o.x===0?1:-o.x}));pieceIndex=objects.length-1;
 });
 $('removePiece').onclick=()=>editScene(x=>x.objects.splice(pieceIndex,1));
 function setLayout(x,{objects,bg,fx,weather}){
  x.weather=structuredClone(weather);
  x.objects=structuredClone(objects||[]);x.bg=$('bg').value=bg;x.fx=$('fx').value=fx;
 }
 function applyLayout(x,layout){
  setLayout(x,layout);pieceIndex=0;
  const source=x.objects;x.objects=[];
  for(const o of source)x.objects.push(freeSpot(x,o));
 }
 $('inheritScene').onclick=()=>editScene(x=>applyLayout(x,seq[selected-1]));
 $('undoPiece').onclick=()=>{
  const prior=historyScene.pop();setLayout(sceneShot(),prior);pieceIndex=prior.pieceIndex;refreshPieces();drawScene();
 };
 const stamp=()=>Math.round(+$('lensTime').value*10);
 function keyPanel(sync=true){
  const s=seq[selected];if(!s)return;
  const a=s.shots||=[],at=stamp(),p=cameraCurve(a,at);
  $('keyCount').textContent=a.length+' คีย์เฟรม';
  $('keyDelete').disabled=!a.some(k=>k.at===at);
  $('keyInfo').textContent=(at*duration(s)/1000).toFixed(2)+' วิ · บันทึกที่เวลาเดิมเพื่อแก้ไขจุด';
  if(sync)for(const k of axes)$(k).value=+p[k].toFixed(3);
  $('marks').replaceChildren(...a.map(k=>{
   const b=document.createElement('button');b.textContent='◆ '+(k.at*duration(s)/1000).toFixed(2)+' วิ';
   b.classList.toggle('selected',k.at===at);
   b.onclick=()=>{$('lensTime').value=k.at/10;$('lensTime').oninput()};return b;
  }));
 }
 function keySeek(){
  const len=duration(seq[selected]);
  preview(start(selected)+Math.min(len-.00001,len*stamp()/1000),false);
 }
 $('lensTime').oninput=()=>{keyPanel();keySeek()};
 for(const k of axes)$(k).oninput=()=>{
  if(!axes.every(id=>$(id).value&&$(id).checkValidity()))return;
  keySeek();
  const shot={...frameShot,cam:'keys',shots:[Object.fromEntries(axes.map(id=>[id,+$(id).value]))]};
  clearPose();pose(shot,pos-start(selected));
  $('keyInfo').textContent='กำลังทดลองมุมกล้อง · กดบันทึกเพื่อเก็บจุดนี้';
 };
 function changeKey(add){
  const s=seq[selected],at=stamp(),next=(s.shots||[]).filter(k=>k.at!==at);
  if(add)next.push({at,...Object.fromEntries(axes.map(k=>[k,$(k).valueAsNumber]))});
  next.sort((a,b)=>a.at-b.at);
  if(!validKeys(next)){$('keyInfo').textContent='ตรวจค่ากล้องและจำนวนจุดสูงสุด 64 จุด';return}
  s.shots=next;s.cam=$('cam').value=next.length?'keys':'front';save();keyPanel();keySeek();
 }
 $('keySave').onclick=()=>changeKey(true);
 $('keyDelete').onclick=()=>changeKey(false);
 function rebuild(index){
  selected=index;$('strip').replaceChildren();
  $('cine').hidden=$('scenery').hidden=$('shot').hidden=index<0;
  $('lensTime').value=0;if(index>=0)keyPanel();
  $('carry').disabled=$('travel').disabled=!!seq[index]?.action;
  pieceIndex=0;historyScene=[];
  if(index>=0)refreshPieces();
  if(index>=0)for(const el of fields)el.value=seq[index][el.id];
  $('total').textContent=seq.length+' ท่า · '+total().toFixed(1)+' วินาที';
  for(const id of ['run','movie','remove','copy','update'])$(id).disabled=!seq.length;
  $('left').disabled=index<=0;$('right').disabled=index<0||index>=seq.length-1;
  seq.forEach((x,i)=>{
   const b=document.createElement('button'),sub=document.createElement('small');
   b.textContent=(i+1)+' · '+(actions.find(a=>a[0]===x.action)?.[1]||items[x.i].label);
   sub.textContent=duration(x).toFixed(1)+' วิ · '+faceLabel(x);
   b.append(sub);b.classList.toggle('selected',i===index);b.draggable=true;
   b.ondragstart=e=>{drag={from:i};e.dataTransfer.setData('text/plain',b.textContent)};
   b.onclick=()=>rebuild(i);$('strip').append(b);
  });
  if(index>=0){
   preview(start(index),false);
   $('strip').children[index].scrollIntoView({block:'nearest',inline:'nearest'});
   $('note').textContent='เลือกช่วงที่ '+(index+1)+' · เปลี่ยนสีหน้าหรืออุปกรณ์แล้วกด “ใช้สีหน้าและอุปกรณ์ปัจจุบัน”';
  }else{
   $('note').textContent='เพิ่มท่าเพื่อเริ่มตัดต่อ';
   if(sequence)$('list').firstChild.click();
  }
  save();
 }
 function insert(x,to=seq.length){
  if(seq.length>=100){$('note').textContent='เพิ่มได้สูงสุด 100 ท่า';return}
  seq.splice(to,0,x);rebuild(to);
 }
 function move(from,to){const [x]=seq.splice(from,1);insert(x,Math.min(to,seq.length))}
 $('strip').ondragover=e=>e.preventDefault();
 document.addEventListener('dragend',()=>drag=null);
 $('strip').ondrop=e=>{
  e.preventDefault();if(!drag)return;
  const target=e.target.closest('button');
  const i=target?[...$('strip').children].indexOf(target):seq.length;
  if(drag.from!=null)move(drag.from,i);else insert(snapshot(drag.i),i);
  drag=null;
 };
 $('project').oninput=save;
 $('interactions').hidden=!modern;
 for(const [action,label,id,len,cam] of actions){
  const b=document.createElement('button');b.textContent=label;b.dataset.action=action;
  $('actions').append(b);
  b.onclick=()=>{
   const s=seq[selected],route=['fetch','hike'].includes(action);
   const x={...snapshot(motionIndex(id)),action,len,cam,bg:s?.bg||'forest',weather:structuredClone(s?.weather),
    objects:structuredClone(s?.objects||[]),fx:action==='spin'?'smoke':'none',
    travel:route?'route':'off',z:route?-2:0,destZ:action==='fetch'?0:2,gaze:action==='fetch'?'held':''};
   const i=x.objects.findIndex(o=>intersects(x,o));
   if(i>=0&&$('guard').checked){
    $('contactStatus').textContent='วัตถุ '+(i+1)+' ขวางพื้นที่ท่า กรุณาย้ายออกก่อนเพิ่มช็อต';return;
   }
   insert(x);$('contactStatus').textContent=label+' · '+len+' วิ';
  };
 }
 $('add').onclick=()=>insert(snapshot(+$('moves').value));
 $('left').onclick=()=>move(selected,selected-1);
 $('right').onclick=()=>move(selected,selected+1);
 $('remove').onclick=()=>{seq.splice(selected,1);rebuild(Math.min(selected,seq.length-1))};
 $('copy').onclick=()=>insert(structuredClone(seq[selected]),selected+1);
 $('update').onclick=()=>{seq[selected]={...seq[selected],gear:{...equipment},face:snapshot(seq[selected].i).face};rebuild(selected)};
 $('run').onclick=()=>preview(0,true);
 $('rate').onchange=()=>{if(voice())audio.playbackRate=parseFloat($('rate').value);listen()};
 $('withVoice').onchange=()=>{if(sequence)preview(pos,playing)};
 $('count').textContent=items.length+' ท่า';
 items.forEach((item,i)=>{
  $('moves').add(new Option(item.label,i));
  const b=document.createElement('button');b.draggable=true;
  b.innerHTML='<small></small><span></span><small></small>';
  b.children[0].textContent=String(i+1).padStart(2,'0');b.children[1].textContent=item.label;b.children[2].textContent=clips[i].duration.toFixed(1)+' s';
  b.ondragstart=e=>{drag={i};e.dataTransfer.setData('text/plain',item.label)};
  b.onclick=()=>{
   play(false);sequence=false;screen(i>=13);audio.playbackRate=1;activate(i);$('moves').value=i;
   loop=item.loop;seek(0);play(true);$('time').max=clips[i].duration;
   for(const c of $('strip').children)c.classList.remove('active');
  };
  $('list').append(b);
 });
 $('time').oninput=()=>{play(false);seek(+$('time').value);if(voice())audio.currentTime=pos};
 $('play').onclick=()=>{if(pos>=endTime())seek(0);play(!playing)};
 $('list').firstChild.click();$('play').disabled=false;$('status').hidden=true;$('edit').hidden=false;
 try{openProject(JSON.parse(localStorage.getItem(storage)))}catch{rebuild(-1)}
 if(profile){
  const draft=()=>JSON.parse(localStorage.getItem('yung.timeline.51.1'));
  try{$('copyDraft').hidden=!draft()?.seq?.length}catch{}
  $('copyDraft').onclick=()=>{
   try{
    const prior=draft();
    if(!prior?.seq?.length)throw Error();
    openProject(prior);
   }catch{$('copyNotice').textContent=' เปิดฉบับร่าง V51.1 ไม่ได้'}
  };
 }
 const backup=profile?'yung.before.pilot.'+asset.revision:modern?'yung.before.pilot51':'yung.before.pilot43';
 $('restore').hidden=!localStorage.getItem(backup);
 $('restore').onclick=()=>{
  const prior=JSON.parse(localStorage.getItem(backup));
  if(!prior||!confirm('กลับไปงานที่เก็บไว้ก่อนเปิดตอนตัวอย่าง?'))return;
  $('clearVoice').click();openProject(prior,true);localStorage.removeItem(backup);$('restore').hidden=true;
 };
 async function loadSound(){
  await pilotSound43(facial,asset,modern);pilotAudio=!modern;$('withVoice').checked=true;
 }
 $('file').addEventListener('change',()=>pilotAudio=false);
 for(const id of ['demo','clearVoice'])$(id).addEventListener('click',()=>pilotAudio=false);
 $('sound43').onclick=()=>loadSound().catch(e=>$('note').textContent=e.message);
 $('pilot').disabled=false;
 $('pilot').onclick=async()=>{
  if(seq.length&&!confirm('เปิด EP.01 แทนงานปัจจุบัน? ระบบจะเก็บไทม์ไลน์เดิมไว้ในเครื่อง'))return;
  $('pilot').disabled=true;
  try{
   if(seq.length&&!localStorage.getItem(backup)){localStorage.setItem(backup,JSON.stringify(project()));$('restore').hidden=false}
   openProject(modern?episode9(items):pilot43(items),true);await loadSound();preview(0,true);
   view.scrollIntoView({block:'nearest'});
  }catch(e){$('note').textContent=e.message}
  finally{$('pilot').disabled=false}
 };
 for(const el of fields)el.oninput=()=>{
  if(selected<0||!el.checkValidity()||el.type==='number'&&!el.value)return;
  const x=seq[selected],old=x[el.id];x[el.id]=el.type==='number'?+el.value:el.value;
  if(x.actIn>=x.actOut){x[el.id]=old;el.value=old;$('note').textContent='เวลาเริ่มต้องน้อยกว่าเวลาจบ';return}
  if(['x','z','scale','yaw','fx','destX','destZ','bend','travel'].includes(el.id)&&x.objects.some(o=>intersects(x,o))&&$('guard').checked){
   x[el.id]=old;el.value=old;
   $('note').textContent='ตำแหน่งชนวัตถุในฉาก กรุณาย้ายวัตถุหรือปิดกันชนในแผงจัดฉาก';return;
  }
  const t=sequence&&active===selected?Math.min(pos-start(selected),duration(x)-.001):0;
  $('strip').children[selected].lastChild.textContent=duration(x).toFixed(1)+' วิ · '+faceLabel(x);
  $('total').textContent=seq.length+' ท่า · '+total().toFixed(1)+' วินาที';
  save();preview(start(selected)+Math.max(0,t),false);paintPlan();if(el.id==='len')keyPanel();
 };
 function syncFace(t){
  facial.update(pilotAudio&&t>1.43?-1:t);
 }
 const filename=()=>project().name.replace(/[^a-zA-Z0-9ก-๙ _-]/gu,'_');
 $('saveFile').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(project())],{type:'application/json'}));
  a.download=filename()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
 $('openFile').onchange=async e=>{
  try{const f=e.target.files[0];if(!f||f.size>300000)throw Error();openProject(JSON.parse(await f.text()))}
  catch{$('cloudState').textContent='เปิดไฟล์ไม่ได้ กรุณาตรวจ JSON'}
  e.target.value='';
 };
 let token='',base='',pub='',saved=[];
 async function api(path,body){
  const headers={apikey:pub,'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  const res=await fetch(base+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error(res.status===401?'กรุณาเข้าสู่ระบบใหม่':'ตรวจสอบบัญชีและตาราง yung_projects ('+res.status+')');
  return res.status===204?null:res.json();
 }
 async function refresh(){
  saved=await api('/rest/v1/yung_projects?select=id,created_at,document&order=created_at.desc&limit=50');
  $('saved').replaceChildren(...saved.map((r,i)=>new Option(r.document.name+' · '+new Date(r.created_at).toLocaleString('th-TH'),i)));
  $('pull').disabled=!saved.length;
 }
 function session(value){
  token=value;$('online').hidden=!value;$('login').hidden=!!value;
  if(!value){saved=[];$('saved').replaceChildren()}
 }
 function cloud(id,event,fn){
  $(id)[event]=async e=>{
   e.preventDefault();$('cloudState').textContent='กำลังเชื่อมต่อ…';
   $('online').inert=$('login').inert=true;
   try{$('cloudState').textContent=await fn()}
   catch(err){$('cloudState').textContent=err.message}
   finally{$('online').inert=$('login').inert=false}
  };
 }
 cloud('login','onsubmit',async()=>{
  base='https://'+$('ref').value+'.supabase.co';pub=$('pub').value;
  const password=$('pass').value;$('pass').value='';
  const auth=await api('/auth/v1/token?grant_type=password',{email:$('email').value,password});
  session(auth.access_token);await refresh();return 'เชื่อมต่อแล้ว · แสดง 50 ฉบับล่าสุด';
 });
 cloud('push','onclick',async()=>{await api('/rest/v1/yung_projects',{document:project()});await refresh();return 'บันทึกฉบับใหม่แล้ว'});
 cloud('pull','onclick',async()=>{openProject(saved[$('saved').value].document);return 'เชื่อมต่อแล้ว'});
 cloud('logout','onclick',async()=>{try{await api('/auth/v1/logout?scope=local',{})}finally{session('')}return 'ออกจากระบบแล้ว'});
 $('movie').onclick=async()=>{
  const state=$('renderState'),link=$('download'),bar=$('progress');
  let video,speech,error;
  const prior=$('rate').value;
  try{
   revision.disabled=true;$('copyDraft').disabled=true;
   const speechOn=$('withVoice').checked&&!!audio.src,soundOn=speechOn||seq.some(audible);
   if(!window.VideoEncoder||(soundOn&&!window.AudioEncoder))throw Error('กรุณาใช้ Chrome บนคอมพิวเตอร์');
   if(link.href)URL.revokeObjectURL(link.href);link.hidden=true;
   document.querySelector('main').inert=$('edit').inert=true;
   $('rate').value='1×';preview(0,false);recording=true;
   const count=Math.round(total()*30);
   exporting=true;renderer.setPixelRatio(1);renderer.setSize(1080,1920,false);$('pilot').disabled=true;
   bar.hidden=false;bar.value=0;state.textContent='กำลังเตรียม MP4';
   const out=document.createElement('canvas');out.width=1080;out.height=1920;
   const ctx=out.getContext('2d'),bg=ctx.createRadialGradient(540,720,0,540,720,1300);
   bg.addColorStop(0,'#faf9e9');bg.addColorStop(1,'#c7d8c8');
   const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width:1080,height:1920,frameRate:30},
    ...(soundOn?{audio:{codec:'aac',numberOfChannels:1,sampleRate:48000}}:{}),fastStart:'in-memory',firstTimestampBehavior:'offset'});
   const fail=e=>{error=e};
   if(soundOn){
    const offline=new OfflineAudioContext(1,count*1600,48000);
    if(speechOn){
     const node=offline.createBufferSource();
     node.buffer=await offline.decodeAudioData(await (await fetch(audio.src)).arrayBuffer());
     const gain=offline.createGain();gain.gain.value=seq.some(audible)?.74:1;
     node.connect(gain);gain.connect(offline.destination);node.start();
    }
    seq.forEach((s,i)=>{if(audible(s))ambience(offline,s,0,duration(s),1,start(i))});
    const pcm=(await offline.startRendering()).getChannelData(0);
    speech=new AudioEncoder({output:(chunk,m)=>mux.addAudioChunk(chunk,m),error:fail});
    speech.configure({codec:'mp4a.40.2',numberOfChannels:1,sampleRate:48000,bitrate:96000});
    for(let i=0;i<pcm.length;i+=48000){
     const data=pcm.subarray(i,i+48000);
     const samples=new AudioData({format:'f32',sampleRate:48000,numberOfFrames:data.length,numberOfChannels:1,timestamp:Math.round(i*1e6/48000),data});
     speech.encode(samples);samples.close();
     if(speech.encodeQueueSize>8)await speech.flush();
    }
    await speech.flush();
   }
   video=new VideoEncoder({output:(chunk,m)=>mux.addVideoChunk(chunk,m),error:fail});
   video.configure({codec:'avc1.420028',width:1080,height:1920,bitrate:9500000,framerate:30,avc:{format:'avc'}});
   const stamp=i=>Math.round(i*1e6/30);
   for(let i=0;i<count;i++){
    if(error)throw error;
    seek(i/30);syncFace(speechOn?i/30:-1);shadow.position.z=model.children[0].position.z;
    stage.draw(frameShot.dof);
    ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920);
    ctx.drawImage(renderer.domElement,0,0);subtitle43(ctx,1080,1920,frameShot.subtitle);
    const frame=new VideoFrame(out,{timestamp:stamp(i),duration:stamp(i+1)-stamp(i)});
    video.encode(frame,{keyFrame:i%48===0});frame.close();
    bar.value=(i+1)/count;state.textContent='กำลังเรนเดอร์ '+(i+1)+' / '+count+' เฟรม';
    if(i%3===0||video.encodeQueueSize>5)await new Promise(r=>setTimeout(r,8));
   }
   await video.flush();if(error)throw error;mux.finalize();
   link.href=URL.createObjectURL(new Blob([mux.target.buffer],{type:'video/mp4'}));link.download=filename()+'.mp4';link.hidden=false;
   state.textContent='พร้อมดาวน์โหลด · 1080 × 1920 · 30 fps'+(soundOn?' · รวมเสียงตามความยาวไทม์ไลน์':' · ไม่มีเสียง');
   link.click();
  }catch(e){state.textContent='ส่งออกไม่ได้ · '+e.message}
  finally{
   for(const encoder of [video,speech])if(encoder&&encoder.state!=='closed')encoder.close();
   exporting=false;renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));resize();$('pilot').disabled=false;
   recording=false;revision.disabled=false;$('copyDraft').disabled=false;bar.hidden=true;$('rate').value=prior;dirty=true;
   if(sequence)preview(0,false);
   document.querySelector('main').inert=$('edit').inert=false;
  }
 };
 let prev=performance.now();
 renderer.setAnimationLoop(now=>{
  const delta=Math.min(.2,(now-prev)/1000);prev=now;
  if(recording)return;
  if(!playing&&!dirty&&facial.audio.paused)return;
  const end=endTime();
  if(playing){
   let next=voice()&&!audio.paused?audio.currentTime:pos+delta*parseFloat($('rate').value);
   if(next>=end){if(loop)next%=end;else{next=end;play(false)}}
   seek(next);
  }
  $('time').value=pos;$('clock').textContent=pos.toFixed(1)+' / '+end.toFixed(1);
  if(sequence)syncFace(voice()?pos:-1);else facial.update();
  if(portrait&&!film){
   facial.head.getWorldPosition(target);target.y+=.58;
   camera.position.add(target).sub(orbit.target);orbit.target.copy(target);orbit.update();
  }
  shadow.position.z=model.children[0].position.z; stage.draw(film&&frameShot?.dof);dirty=false;
 });
}
main().catch(e=>{console.error(e);$('status').hidden=false;$('status').textContent='โหลดคลังไม่สำเร็จ โปรดตรวจไฟล์และ WebGL'});


