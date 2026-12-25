import * as T from 'three';
const $=id=>document.getElementById(id);
const fps=30;
const levels=[0,1,.55,.33,.84,.47,.02,.2,.5,.23];
function analyze(buffer){
 const data=buffer.getChannelData(0),step=buffer.sampleRate/fps,frames=[];
 let peak=0;
 for(let k=0;k*step<data.length;k++){
  let e=0,z=0;
  const start=Math.floor(k*step),end=Math.min(data.length,Math.floor((k+1)*step));
  for(let i=start;i<end;i++){e+=data[i]**2;if(i>start&&data[i]*data[i-1]<0)z++}
  const energy=Math.sqrt(e/(end-start));peak=Math.max(peak,energy);
  frames.push({energy,hz:z*buffer.sampleRate/(2*(end-start))});
 }
 if(peak<.00001)throw Error('ไม่พบเสียงในไฟล์');
 for(const f of frames)f.energy=Math.min(1,f.energy/(peak*.82));
 return frames;
}
function vowel(w){
 if(/เ.*ีย/.test(w))return 3;
 if(/เ.*ือ/.test(w))return 3;
 if(/ัว|[ูุ]/.test(w))return 5;
 if(/โ|อา?ว$/.test(w))return 4;
 if(/[ไใาัแะ]/.test(w))return 1;
 if(/[ิีึื]/.test(w))return 3;
 if(/[เ็]/.test(w))return 2;
 return 4;
}
function timeline(frames,text){
 const words=text.trim()?text.trim().split(/\s+/):[];
 const mass=frames.reduce((s,f)=>s+Math.sqrt(f.energy),0);
 let total=0,idx=0;
 const timed=words.some(w=>w.includes('='));
 const cues=words.map((word,i)=>{
  if(timed){
   const match=/^(\d+(?:\.\d+)?)=(.+)$/.exec(word);
   if(!match)throw Error('ใส่เวลาทุกพยางค์ เช่น 0.1=สะ 0.4=หวัด');
   return [Math.round(+match[1]*fps),match[2]];
  }
  while(idx<frames.length&&total<mass*i/words.length)total+=Math.sqrt(frames[idx++].energy);
  return [i?idx:frames.findIndex(f=>f.energy>.045),word];
 });
 if(cues.some(([k],i)=>k<0||k>=frames.length||(i&&k<=cues[i-1][0])))throw Error('ตรวจเวลาให้เรียงกัน อยู่ในช่วงเสียง และไม่ถี่เกินไป');
 let j=-1;
 return frames.map(({energy:e,hz},k)=>{
  while(cues[j+1]?.[0]<=k)j++;
  let v=hz>2650?9:e>.67?1:hz>1250?3:e>.35?2:4;
  if(j>=0){
   const [start,w]=cues[j],first=w.replace(/[เแโใไ]/g,'')[0]||'';
   v=vowel(w);
   const span=(cues[j+1]?.[0]??frames.length)-start,phase=(k-start)/span;
   if(phase>.48&&/เ.*ีย|เ.*ือ|ัวย?/.test(w))v=1;
   if(phase>.72&&/[ไใ]|าย$/.test(w))v=3;
   if(phase>.72&&/าว$/.test(w))v=5;
   if(k-start<Math.min(2,Math.ceil(span*.22))){
    if(/[มบปพภผ]/.test(first))v=6;
    else if(/[ฟฝ]/.test(first))v=7;
    else if(/[ลร]/.test(first))v=8;
    else if(/[ชจซสศษฉ]/.test(first))v=9;
   }
   const letters=w.replace(/[เแโใไ่้๊๋]/g,'');
   if((k-start>=span-1||frames[k+1]?.energy<.045)&&letters.length>1&&/[มบปพ]$/.test(letters))v=6;
  }
  if(e<.045||words.length&&j<0)v=0;
  return [v,levels[v]*(.4+.6*Math.sqrt(e))];
 });
}
function buildMouth(face){
 const g=face.geometry,uv=g.attributes.uv,p=g.attributes.position;
 const coords=i=>[(uv.getX(i)*5-.5)*128,(1-uv.getY(i))*384-31.6];
 const kept=[],edges=new Map(),shared=new Map();
 function weld(i){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e6)).join('/');
  if(!shared.has(key))shared.set(key,i);
  return shared.get(key);
 }
 for(let k=0;k<g.index.count;k+=3){
  const tri=[0,1,2].map(j=>g.index.getX(k+j));
  const points=tri.map(coords);
  const x=points.reduce((s,v)=>s+v[0],0)/3,y=points.reduce((s,v)=>s+v[1],0)/3;
  if((x/21)**2+(y/10)**2>=1){kept.push(...tri);continue}
  const boundary=tri.map(weld);
  boundary.forEach((a,j)=>{
   const b=boundary[(j+1)%3],key=Math.min(a,b)+'/'+Math.max(a,b);
   if(edges.has(key))edges.delete(key);else edges.set(key,[a,b]);
  });
 }
 if(edges.size<12)throw Error('Mouth boundary unavailable');
 g.setIndex(kept);
 const rim=[...new Set([...edges.values()].flat())],count=rim.length;
 const lookup=new Map(rim.map((id,i)=>[id,i]));
 // Parametrize by distance along the cut. Projecting each irregular edge
 // radially onto the lips can reverse neighboring triangles at the corners.
 const next=new Map(edges.values()),angles=new Map();
 const first=rim.reduce((a,b)=>coords(a)[0]>coords(b)[0]?a:b);
 const ordered=[];let id=first,length=0,area=0;
 do{
  const j=next.get(id);
  if(j===undefined||ordered.length>=count)break;
  const [x,y]=coords(id),[u,v]=coords(j);
  ordered.push([id,length]);length+=Math.hypot((x-u)/21,(y-v)/10);
  area+=x*v-u*y;id=j;
 }while(id!==first);
 const offset=Math.atan2(coords(first)[1]/10,coords(first)[0]/21);
 for(const [vertex,distance] of ordered)angles.set(vertex,offset+Math.sign(area)*2*Math.PI*distance/length);
 const rings=7,geom=new T.BufferGeometry(),indices=[],rgb=[],weights=[],bones=[];
 const position=new T.Float32BufferAttribute(new Float32Array(count*rings*3),3);
 const colors=[0xffffff,0xffffff,0xf1d4c8,0xc48c80,0x532825,0x4b2324,0x371b1e];
 const slope= rim.reduce((s,id)=>s+p.getY(id)-coords(id)[1]*.009,0)/count;
 const centerZ=rim.reduce((s,id)=>s+p.getZ(id),0)/count;
 const skin=new T.Color();
 for(let r=0;r<rings;r++)for(const id of rim){
  const [x,y]=coords(id);
  skin.setHex(colors[r]);
  if(r===5&&y>2&&Math.abs(x)<18)skin.setHex(0xfff2db);
  if(r===5&&y<-2)skin.setHex(0xe09789);
  rgb.push(skin.r,skin.g,skin.b);
  for(let j=0;j<4;j++){weights.push(g.attributes.skinWeight.getComponent(id,j));bones.push(g.attributes.skinIndex.getComponent(id,j))}
 }
 for(const [a,b] of edges.values()){
  const i=lookup.get(a),j=lookup.get(b);
  for(let r=0;r<rings-1;r++){
   const u=r*count+i,v=r*count+j;
   indices.push(u,v,v+count,u,v+count,u+count);
  }
 }
 geom.setAttribute('position',position);geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geom.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));geom.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));geom.setIndex(indices);
 const material=face.material.clone();material.vertexColors=true;material.side=T.DoubleSide;
 // Sample plain cheek skin from the same expression tile on every new vertex.
 const plainUV=new Float32Array(count*rings*2);
 for(let i=0;i<plainUV.length;i+=2){plainUV[i]=.15;plainUV[i+1]=.92}
 geom.setAttribute('uv',new T.Float32BufferAttribute(plainUV,2));
 const mesh=new T.SkinnedMesh(geom,material);mesh.name='Articulated mouth';mesh.frustumCulled=false;
 mesh.position.copy(face.position);mesh.quaternion.copy(face.quaternion);mesh.scale.copy(face.scale);
 face.parent.add(mesh);mesh.bind(face.skeleton,face.bindMatrix);
 const presets=[[11,.25,0],[15,7,4],[11,.3,2],[9,.4,-1],[10,12,-2],[8,4,-1],[11,.3,-2],[13,5,-3],[10,5,-2],[10,.3,0],[15,9,5],[10,.3,-3],[12,3,-2],[8,.3,2],[12,2,3]];
 const widths=[11,12,13,14,8,6,10,11,11,10],gaps=[.2,9,5,3,9,5,.2,2,5,3];
 let previous='';
 return (expr,v,jaw,nextV=v,blend=0)=>{
  const key=[expr,v,nextV,blend.toFixed(3),jaw.toFixed(3)].join('/');if(key===previous)return;previous=key;
  let [w,gap,curve]=presets[expr];
  if(v>=0){w=T.MathUtils.lerp(widths[v],widths[nextV],blend);gap=T.MathUtils.lerp(gaps[v],gaps[nextV],blend)*(.35+.65*jaw);curve*=.4}
  rim.forEach((id,i)=>{
   const [x,y]=coords(id),angle=angles.get(id)??Math.atan2(y/10,x/21),c=Math.cos(angle),s=Math.sin(angle);
   const outer=new T.Vector3().fromBufferAttribute(p,id);
   for(let k=0;k<face.morphTargetInfluences.length;k++)if(face.morphTargetInfluences[k])
    outer.addScaledVector(new T.Vector3().fromBufferAttribute(g.morphAttributes.position[k],id),face.morphTargetInfluences[k]);
   const mouth=new T.Vector3(w*c*.009,slope+(curve*c*c+gap*.5*s-gap*.14)*.009,centerZ+.009*(1.7-2*c*c));
   const lip=mouth.clone();
   const bow=Math.exp(-((Math.abs(c)-.30)**2)/.045);
   lip.y+=s*(s>0?.013+.007*bow:.022);
   lip.z+=Math.abs(s)*(.010+.004*jaw);
   const vertices=[outer,outer.clone().lerp(lip,.48),lip,mouth,mouth.clone(),mouth.clone(),mouth.clone()];
   for(let r=4;r<7;r++){
    const factor=[.95,.75,.001][r-4];
    vertices[r].x*=factor;vertices[r].y=slope+(mouth.y-slope)*factor;vertices[r].z-=.012*(r-3);
   }
   vertices.forEach((pt,r)=>position.setXYZ(r*count+i,pt.x,pt.y,pt.z));
  });
  position.needsUpdate=true;geom.computeVertexNormals();
  for(let i=0;i<count;i++){
   const skinNormal=new T.Vector3().fromBufferAttribute(g.attributes.normal,rim[i]);
   geom.attributes.normal.setXYZ(i,skinNormal.x,skinNormal.y,skinNormal.z);
   const a=angles.get(rim[i])??0,c=Math.cos(a),s=Math.sin(a);
   // Smooth shading follows the lip roll, independent of the cut-edge density.
   for(let r=1;r<=3;r++){
    const normal=new T.Vector3(.17*c,[0,.06,.32,-.26][r]*s,1).normalize();
    if(r===1)normal.lerp(skinNormal,.65).normalize();
    geom.attributes.normal.setXYZ(r*count+i,normal.x,normal.y,normal.z);
   }
  }
  geom.attributes.normal.needsUpdate=true;
 };
}
export async function setupFace(model,config,invalidate){
 let face,head;
 model.traverse(o=>{
  if(o.material?.name.includes('painted eyes'))face=o;
  if(o.isBone&&o.name==='Head')head=o;
 });
 if(!face||!head)throw Error('Missing face or head joint');
 const base='/library-assets/';
 const response=await fetch(base+config.shapes);
 const raw=new Int16Array(await response.arrayBuffer()),size=face.geometry.attributes.position.count*3;
 if(raw.length!==size*17)throw Error('Face version mismatch');
 face.geometry.morphTargetsRelative=true;
 face.geometry.morphAttributes.position=Array.from({length:17},(_,i)=>new T.Float32BufferAttribute(Float32Array.from(raw.subarray(i*size,(i+1)*size),x=>x/100000),3));
 face.updateMorphTargets();
 const weights=face.morphTargetInfluences,atlas=face.material.map.image;
 const tile=document.createElement('canvas');tile.width=tile.height=512;
 const ctx=tile.getContext('2d'),map=new T.CanvasTexture(tile);
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.repeat.set(5,3);map.offset.y=-2;
 face.material.map=map;face.material.needsUpdate=true;
 const articulate=buildMouth(face);
 const audio=$('speech'),info=$('voiceState');
 let expression=0,baseExpression=0,cue=null,frames=[],track=[],last='',url='',serial=0,blink=0,eyeX=0,eyeY=0;
 function setExpression(i){
  if(expression===i)return;
  expression=i;weights.fill(0);if(i)weights[i-1]=1;
 }
 function paint(v,jaw,nextV=v,blend=0){
  const weight=(a,b)=>T.MathUtils.lerp(Number(v===a||v===b),Number(nextV===a||nextV===b),blend);
  weights[14]=jaw;weights[15]=weight(4,5);weights[16]=weight(2,3);
  articulate(expression,v,jaw,nextV,blend);
  const state=[expression,v,blink,eyeX,eyeY].join(':');
  if(last===state)return;
  last=state;
  ctx.drawImage(atlas,(expression%5)*768,(2-Math.floor(expression/5))*768,768,768,0,0,512,512);
  ctx.fillStyle='rgb('+[...ctx.getImageData(384,388,1,1).data].slice(0,3).join(',')+')';
  ctx.fillRect(177,345,158,83);
  // Offset dark iris pixels inside the eye band, fading out at lids and corners.
  if((eyeX||eyeY)&&expression!==5&&expression!==14){
   const image=ctx.getImageData(96,207,320,86),pixels=image.data,raw=pixels.slice();
   for(let y=1;y<85;y++)for(let x=1;x<319;x++){
    const r=Math.hypot(((x%160)-80)/58,(y-43)/34);
    if(r>=1)continue;
    const w=1-T.MathUtils.smoothstep(r,.28,1);
    const src=4*((y-Math.round(w*eyeY))*320+x-Math.round(w*eyeX));
    const dst=4*(y*320+x);
    for(let k=0;k<3;k++)pixels[dst+k]=raw[src+k];
   }
   ctx.putImageData(image,96,207);
  }
  if(blink&&expression!==5&&expression!==14){
   ctx.globalAlpha=blink;
   ctx.drawImage(atlas,0,768+310,768,129,0,207,512,86);
   ctx.globalAlpha=1;
  }
  map.needsUpdate=true;
  $('mouthTag').textContent=config.expressions[expression]+(v>=0?' · '+config.mouths[v]:'');
 }
 config.expressions.forEach((name,i)=>{
  const b=document.createElement('button');b.textContent=name;$('faces').append(b);
  b.onclick=()=>{
   baseExpression=i;setExpression(i);
   for(const child of $('faces').children){child.classList.toggle('selected',child===b);child.setAttribute('aria-pressed',child===b)}
   invalidate();
  };
 });
 $('faces').firstChild.click();
 function clear(){
  serial++;audio.pause();audio.removeAttribute('src');audio.load();
  if(url)URL.revokeObjectURL(url);
  url='';frames=[];track=[];$('script').value='';$('apply').disabled=true;$('clearVoice').hidden=true;
  info.textContent='เลือกเสียงเพื่อเริ่ม';invalidate();
 }
 function apply(){
  try{
   track=timeline(frames,$('script').value);
   info.textContent=($('script').value.trim()?'ใช้บทพูดแล้ว':'ประมาณจากเสียง')+' · '+(frames.length/fps).toFixed(1)+' วินาที';invalidate();
  }catch(err){info.textContent=err.message}
 }
 async function load(file,dialogue=null){
  clear();const id=serial;info.textContent='กำลังวิเคราะห์เสียง…';$('clearVoice').hidden=false;
  try{
   const blob=file||await (await fetch(base+config.demo)).blob();
   const context=new OfflineAudioContext(1,1,16000);
   const buffer=await context.decodeAudioData(await blob.arrayBuffer());
   if(id!==serial)return;
   frames=analyze(dialogue||buffer);$('script').value=file?'':config.script;
   url=URL.createObjectURL(blob);audio.src=url;$('apply').disabled=false;apply();
   if(!file)try{await audio.play()}catch{if(id===serial)info.textContent='กดเล่นเสียงเพื่อเริ่ม'}
  }catch{if(id===serial)info.textContent='อ่านเสียงไม่ได้ โปรดลอง MP3 หรือ WAV ที่มีเสียงพูด'}
 }
 $('demo').onclick=()=>load(null);
 $('file').onchange=e=>{const file=e.target.files[0];if(file)load(file);e.target.value=''};
 $('apply').onclick=apply;$('clearVoice').onclick=clear;
 for(const event of ['play','pause','seeked','ended'])audio.addEventListener(event,invalidate);
 return {head,audio,load,
 energy(t){
  const i=Math.floor(t*fps);
  if(!frames[i])return 0;
  return frames.slice(Math.max(0,i-3),i+4).reduce((v,f)=>v+f.energy,0)/7;
 },
 act(c){
  cue=c;setExpression(c?.face??baseExpression);
  if(!c)return;
  const {mood,time,tired,strength}=c;
  const period=tired?1.55:mood==='shock'?4:2.9;
  const phase=(time+.22)%period;
  blink=1-T.MathUtils.smoothstep(Math.abs(phase-period*.65),0,tired?.18:.1);
  if(mood==='shock'&&time<.65)blink=0;
  eyeX+=Math.round(strength*(mood==='doubt'?6*Math.cos(time*3):mood==='shock'?3*Math.sin(time*12):2*Math.tanh(5*Math.sin(time*3))));
  eyeY+=Math.round(strength*(tired?4:mood==='shock'?-4:0));
 },
 look(x=0,y=0){eyeX=Math.round(x*8);eyeY=Math.round(y*6)},speaking(t){
  const k=Math.floor(t*fps);
  return track.slice(Math.max(0,k-5),k+6).some(pair=>pair[1]>.12);
 },blink(t){
  blink=T.MathUtils.clamp((Math.cos((1+t*24-38)*.070598)-.975)*58,0,1);
 },update(at){
  const time=at??audio.currentTime,k=Math.floor(time*fps),t=time*fps-k;
  const pair=track[k];
  if(cue?.tired&&(!pair||pair[0]===0)){
   paint(1,(.12+.72*cue.pulse)*cue.strength);return;
  }
  if(pair&&(at!=null||(!audio.ended&&(!audio.paused||audio.currentTime>0)))){
   const next=track[k+1]??[0,0],prev=track[k-1]??[0,0];
   const ease=pair[0]===6?0:.19+.81*t*t*(3-2*t);
   const jaw=pair[0]===6?pair[1]:T.MathUtils.lerp(.18*prev[1]+.82*pair[1],next[1],ease);
   paint(pair[0],jaw,next[0],ease);
  }
  else paint(-1,0);
 }};
}
