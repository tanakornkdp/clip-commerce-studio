// Transfer each joint's world-space rotation delta between the two bind poses.
// Neither the loaded motion library nor the target's rest transforms are mutated.
export function retargetYung(T,source,target){
 source.scene.updateMatrixWorld(true);
 target.scene.updateMatrixWorld(true);
 const transforms=new Map(),world=o=>o.getWorldQuaternion(new T.Quaternion());
 target.scene.traverse(dst=>{
  if(!dst.isBone)return;
  const name=dst.name,src=source.scene.getObjectByName(name);
  if(!src||transforms.has(name)||src.parent.name!==dst.parent.name)
   throw Error('Incompatible joint: '+name);
  const finger=/^(Index|Middle|Ring|Little|Thumb)[123][LR]$/.test(name);
  if(!finger&&(src.position.distanceTo(dst.position)>.0001||src.quaternion.angleTo(dst.quaternion)>.0001))
   throw Error('Changed body bind pose: '+name);
  transforms.set(name,finger?{
   left:world(dst.parent).invert().multiply(world(src.parent)),
   right:world(src).invert().multiply(world(dst)),pivot:dst.position
  }:null);
 });
 if(transforms.size!==54||source.animations.length!==18)throw Error('Unexpected Yung rig or motion count');
 const root=target.scene.getObjectByName('Root').parent;
 if(root.name!==source.scene.getObjectByName('Root').parent.name)throw Error('Root hierarchy mismatch');
 transforms.set(root.name,null);
 return source.animations.map(original=>{
  const clip=original.clone(),q=new T.Quaternion();
  for(const track of clip.tracks){
   const [name,property]=track.name.split('.');
   if(!transforms.has(name)||!['position','quaternion','scale'].includes(property)||!track.validate())
    throw Error('Invalid motion track: '+track.name);
   const joint=transforms.get(name);
   if(!joint)continue;
   const v=track.values;
   if(property==='position'){
    for(let i=0;i<v.length;i+=3)joint.pivot.toArray(v,i);
   }else if(property==='quaternion'){
    for(let i=0;i<v.length;i+=4)
     q.fromArray(v,i).premultiply(joint.left).multiply(joint.right).normalize().toArray(v,i);
   }
  }
  return clip;
 });
}
