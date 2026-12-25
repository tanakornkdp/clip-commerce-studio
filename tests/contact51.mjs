import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {forest43,loadCamp26} from '../animation/forest43.mjs';

// Only the texture loader and drawing surface are omitted in this CPU geometry test.
import {retargetYung} from '../animation/compat.mjs';
import {createHash} from 'node:crypto';
async function load(file){
 const bytes=fs.readFileSync('../../Gen Clip AI/SharedAssetLibrary/public/'+file);
 if(file.startsWith('camp-v26-'))return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 if(file!=='yung-v51-rig2.glb')assert(file.endsWith(createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.glb'));
 const length=bytes.readUInt32LE(12);
 const doc=JSON.parse(bytes.subarray(20,20+length));
 if(doc.materials){
  doc.materials=doc.materials.map(({name})=>({name}));
  const json=Buffer.from(JSON.stringify(doc));
  bytes.fill(32,20,20+length);json.copy(bytes,20);
 }
 return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
}
const revision=process.argv[2]||'51.1',profile=JSON.parse(fs.readFileSync('animation/rig-revisions.json'))[revision];
assert(profile||revision==='51.1');
const gltf=await load(profile?.file||'yung-v51-rig2.glb');
if(profile){
 assert.equal(gltf.animations.length,0);
 const source=await load(profile.motions);
 gltf.animations=retargetYung(T,source,gltf);
 const rigs=[source,gltf];
 const players=rigs.map(g=>new T.AnimationMixer(g.scene));
 const rest=rigs.map(g=>{
  const result=new Map();
  g.scene.traverse(o=>{
   if(/^(Index|Middle|Ring|Little|Thumb)[123][LR]$/.test(o.name))
    result.set(o.name,o.getWorldQuaternion(new T.Quaternion()).invert());
  });
  assert.equal(result.size,30);
  return result;
 });
 let error=0;
 for(let i=0;i<18;i++){
  for(const [k,mixer] of players.entries()){
   mixer.stopAllAction();mixer.clipAction(rigs[k].animations[i]).reset().play();
  }
  for(const t of [0,.35,.75]){
   for(const [k,mixer] of players.entries()){
    mixer.setTime(gltf.animations[i].duration*t);rigs[k].scene.updateMatrixWorld(true);
   }
   for(const name of rest[0].keys()){
    const [a,b]=rigs.map((g,k)=>g.scene.getObjectByName(name).getWorldQuaternion(new T.Quaternion()).multiply(rest[k].get(name)).normalize());
    error=Math.max(error,a.angleTo(b));
   }
  }
 }
 for(const mixer of players)mixer.stopAllAction();
 console.log('Max finger delta (radians)',error);
 assert(error<.0001,'retarget orientation mismatch');
 const hand=gltf.scene.getObjectByName('HandL');
 hand.name='InvalidJoint';assert.throws(()=>retargetYung(T,source,gltf),/Incompatible joint/);hand.name='HandL';
}
console.log('Yung',revision);
assert.equal(gltf.animations.length,18);
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
const model=gltf.scene,scene=new T.Scene(),camera=new T.PerspectiveCamera();
scene.add(model,new T.DirectionalLight(),new T.HemisphereLight());
const gear=await loadCamp26(load);
const stage=forest43(T,scene,model,{shadowMap:{}},camera,gear),mixer=new T.AnimationMixer(model);
assert(gear.bottle.getObjectByName('Water'));
assert(gear.torch.getObjectByName('Blue_canister'));
assert(gear.pole.getObjectByName('Grip'));
const skin=[],v=new T.Vector3(),mat=new T.Matrix4();
model.traverse(o=>{
 if(!o.isSkinnedMesh||!/Skin warm|Natural nails/.test(o.material.name))return;
 const p=o.geometry.attributes.position;
 const ids=Array.from({length:p.count},(_,i)=>i).filter(i=>p.getY(i)<3.25&&Math.abs(p.getX(i))>.84);
 skin.push({o,ids});
});
assert.equal(skin.length,2);
for(const kind of ['bottle','pole','torch','drill']){
 const clip=gltf.animations.find(a=>a.name==='51.1 '+kind);
 mixer.stopAllAction();
 const action=mixer.clipAction(clip).reset().setLoop(T.LoopOnce,1).play();
 action.paused=action.clampWhenFinished=true;
 const drill=kind==='drill',all=[];
 const sides=drill?[-1,1]:[kind==='bottle'?1:-1];
 for(let f=drill?15:1;f<=(drill?66:49);f++){
  stage.clearTurn();action.time=(f-1)/24;mixer.update(0);
  stage.render({kind,bg:'studio',fx:'none',x:0,z:0,scale:1,turn:0,yaw:0,cam:'detail',zoom:1},action.time,clip.duration);
  for(const s of sides){
   let min=Infinity;
   if(!drill){
    const frame=gear[kind].parent;
    frame.updateWorldMatrix(true,true);
    const socket=model.getObjectByName(s===1?'GripL':'GripR');
    assert(frame.getWorldPosition(v).distanceTo(socket.getWorldPosition(new T.Vector3()))<1e-5);
    mat.copy(frame.matrixWorld).invert();
    if(kind==='pole'){
     assert(Math.abs(gear.pole.getWorldPosition(v).y)<1e-6);
     assert(v.set(0,1,0).transformDirection(gear.pole.matrixWorld).distanceTo(new T.Vector3(0,1,0))<1e-6);
     assert(v.set(0,1,0).transformDirection(socket.matrixWorld).distanceTo(new T.Vector3(0,1,0))<1e-6);
    }
   }
   for(const {o,ids} of skin){
    const p=o.geometry.attributes.position;
    for(const i of ids){
     if(Math.sign(p.getX(i))!==s)continue;
     o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);
     if(drill){
      if(v.y>.2&&v.y<1.78)min=Math.min(min,Math.hypot(v.x+.1,v.z-1.83)-.043);
     }else{
      v.applyMatrix4(mat);
      if(Math.abs(v.y)<.19)min=Math.min(min,Math.hypot(v.x,v.z)-({pole:.095*.84,bottle:.171*.90,torch:.193*.80})[kind]);
     }
    }
   }
   all.push(min);
  }
 }
 console.log(kind,all.length,Math.min(...all),Math.max(...all));
 stage.clearTurn();
 assert(Math.min(...all)>-.00001 && Math.max(...all)<.01);
}
mixer.stopAllAction();
const walk=gltf.animations.find(c=>c.name==='WalkSit');
const action=mixer.clipAction(walk).reset().setLoop(T.LoopOnce,1).play();
action.paused=action.clampWhenFinished=true;
const plants=[[1,15,'R'],[16,29,'L'],[30,43,'R'],[44,57,'L']];
let groundError=0,slide=0;
const tread=[];
model.traverse(o=>{if(o.isSkinnedMesh&&['Grip','Rubber'].includes(o.material.name))tread.push(o)});
assert.equal(tread.length,2);
const start=new T.Vector3();
for(let f=1;f<=144;f++){
 action.time=(f-1)/24;mixer.update(0);
 stage.render({kind:'walksit',bg:'studio',fx:'none',x:0,z:0,scale:1,turn:0,yaw:0,cam:'front',zoom:1},action.time,walk.duration);
 let floor=Infinity;
 for(const o of tread)for(let i=0;i<o.geometry.attributes.position.count;i++){
  o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);floor=Math.min(floor,v.y);
 }
 groundError=Math.max(groundError,Math.abs(floor));
 for(const [a,b,side] of plants)if(f>=a&&f<b){
  model.getObjectByName('Foot'+side).getWorldPosition(v);v.y=0;
  if(f===a)start.copy(v);
  slide=Math.max(slide,start.distanceTo(v));
 }
}
console.log('WalkSit',144,{groundError,slide});
assert(groundError<.00001,'tread penetration or gap');
assert(slide<.00001,'planted ankle moved');
