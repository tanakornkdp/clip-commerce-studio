// Yung 43.1 • scene units are in the FK22 rig's world coordinates.
export async function loadCamp26(load){
 const entries=await Promise.all(['bottle','pole','torch'].map(async id=>{
  const {scene}=await load('camp-v26-'+id+'.glb');
  return [id,scene];
 }));
 return Object.fromEntries(entries);
}
function pathPose(s,u){
 const dx=s.destX-s.x,dz=s.destZ-s.z,d=Math.hypot(dx,dz);
 if(d<.001)return {x:s.x,z:s.z,yaw:s.yaw*Math.PI/180};
 const k=4*s.bend*u*(1-u)/d,m=4*s.bend*(1-2*u)/d;
 return {x:s.x+dx*u+dz*k,z:s.z+dz*u-dx*k,yaw:Math.atan2(dx+dz*m,dz-dx*m)};
}
function cameraCurve(keys=[],at){
 if(!keys.length)return {az:0,lift:0,slide:0,pushIn:1};
 const i=keys.findIndex(k=>k.at>=at);
 if(i<1)return i===0?keys[0]:keys.at(-1);
 const a=keys[i-1],b=keys[i],u=(at-a.at)/(b.at-a.at),f=u*u*(3-2*u);
 return Object.fromEntries(['az','lift','slide','pushIn'].map(k=>[k,a[k]+f*(b[k]-a[k])]));
}
export function forest43(T,scene,model,renderer,camera,gear){
 const V=(...v)=>new T.Vector3(...v), group=parent=>{const g=new T.Group();parent.add(g);return g};
 const env=group(scene),props=group(scene),camp=group(props),trees=group(env);
 let seed=743;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const tau=2*Math.PI, sin=Math.sin, cos=Math.cos;
 const mat=(color,glow=false)=>glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.88});
 function mesh(parent,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m.isMaterial?m:mat(m));parent.add(o);o.position.set(x,y,z);return o;
 }
 function cyl(g,r,h,m,x=0,y=0,z=0,top=r,n=16){
  return mesh(g,new T.CylinderGeometry(top,r,h,n),m,x,y,z);
 }
 const box=(g,w,h,d,m,x,y,z)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
 const ball=(g,r,m,x,y,z)=>mesh(g,new T.SphereGeometry(r,14,10),m,x,y,z);
 const rig2=!!model.getObjectByName('GripL');
 const bones={},skin=[];env.visible=props.visible=false;
 const soles=[];
 model.traverse(o=>{
  if(o.isBone)bones[o.name]=o;
  if(!o.isSkinnedMesh)return;
  o.castShadow=true;
  if(o.material.name==='Grip'||o.material.name==='Rubber')soles.push(o);
  if(/Skin warm|Natural nails/.test(o.material.name)){
   const p=o.geometry.attributes.position;
   const verts=[];
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(y<(rig2?3.12:2.94)&&Math.abs(x)>.84)verts.push([i,x,y,z]);
   }
   skin.push({p,verts,o});
  }
 });
 // Include every unique skinned point. UV seams often duplicate tread vertices.
 const groundPoints=soles.map(mesh=>{
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const seen=new Set(),indices=[];
  for(let i=0;i<position.count;i++){
   const key=[position,skinIndex,skinWeight].map(a=>a.array.subarray(i*a.itemSize,(i+1)*a.itemSize).join(',')).join('|');
   if(!seen.has(key)){indices.push(i);seen.add(key)}
  }
  return {mesh,indices};
 });
 if(!groundPoints.length)throw Error('Missing shoe sole');
 function floor(terrain=false){
  model.updateMatrixWorld(true);
  const p=V();let y=Infinity;
  for(const {mesh,indices} of groundPoints)for(const i of indices){
   mesh.getVertexPosition(i,p);p.applyMatrix4(mesh.matrixWorld);y=Math.min(y,p.y-(terrain?height(p.x,p.z):0));
  }
  model.position.y-=y;
  model.updateMatrixWorld(true);
 }
 let lastGrip='';
 function curl(mode){
  if(lastGrip===mode)return;
  lastGrip=mode;
  for(const {p,verts} of skin){
   for(const [i,x,y,z] of verts){
    const s=Math.sign(x),side=s>0?'bottle':'pole';
    const bend=mode==='drill'?-.19:mode===side||s<0&&mode==='torch'?1.18:0;
    if(rig2){p.setXYZ(i,x,y,z);continue}
    const a=bend*T.MathUtils.smoothstep(2.83-y,0,.26)*T.MathUtils.smoothstep(3.79+z,0,.07);
    const dx=Math.abs(x)-1.16,dy=y-2.715;
    p.setXYZ(i,s*(1.16+cos(a)*dx+sin(a)*dy),2.715-sin(a)*dx+cos(a)*dy,z);
   }
   p.needsUpdate=true;
  }
 }
 // V26 is authored Y-up with the origin at the base. The outer groups are grip frames.
 const bottle=group(props),pole=group(props),torch=group(props);
 const up=V(0,1,0);
 for(const [id,frame] of Object.entries({bottle,pole,torch})){
  frame.name='held-'+id;
  frame.add(gear[id]);
  gear[id].traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=true;
   if(o.material.name==='Brushed steel')o.material.metalness=.35;
  });
 }
 gear.bottle.scale.set(.90,1.13,.90);
 gear.bottle.position.y=-.38;
 gear.pole.rotation.y=1.45;
 gear.pole.scale.set(.84,1.1,.84);
 // The lower shaft stays planted. Slide the upper section with the grip.
 const upper=group(gear.pole);
 for(const o of [...gear.pole.children[0].children]){
  if(o.position.y>2.3||o.name==='Grip'||o.name==='Wrist_loop')upper.add(o);
 }
 const extension=gear.pole.getObjectByName('Band002');
 function plantPole(){
  gear.pole.position.y=-pole.position.y;
  const shift=pole.position.y/gear.pole.scale.y-3.78;
  upper.position.y=shift;
  extension.position.y=1.81+shift/2;
  extension.scale.y=1+shift/1.04;
 }
 gear.torch.scale.set(.80,1.19,.80);
 gear.torch.position.y=-.45;
 // Wrap the original GAS lettering onto the lower wall, below the little finger.
 const shell=gear.torch.children[0];
 const label=shell.children.find(o=>o.name==='Canister_label');
 label.position.set(0,.089,0);
 label.rotation.set(0,0,0);
 const letters=label.geometry.attributes.position;
 for(let i=0;i<letters.count;i++){
  const angle=letters.getX(i)*.82/.193,r=.195+letters.getY(i);
  letters.setXYZ(i,r*sin(angle),-letters.getZ(i)*.86,r*cos(angle));
 }
 label.geometry.computeVertexNormals();
 const burner=group(gear.torch);
 burner.position.y=.934;
 for(const o of [...shell.children]){
  if(o.isMesh&&o.position.x<-.2){
   burner.add(o);o.position.y-=.934;
  }
 }
 // Keep a brass elbow between the valve and the downturned barrel.
 const elbow=ball(gear.torch,.072,0xb47634,-.205,.934,0);
 burner.position.x=elbow.position.x;
 for(const piece of burner.children)piece.position.x-=burner.position.x;
 burner.scale.x=1.7;
 const jet=group(torch);
 const flame=(radius,color,opacity)=>{
  const m=mat(color,true);m.transparent=true;m.opacity=opacity;m.depthWrite=false;m.blending=T.AdditiveBlending;
  return cyl(jet,radius,1,m,0,.5,0,.001,24);
 };
 flame(.045,0x1254ff,.78);flame(.027,0x4bdcff,.78).scale.y=.74;
 function aimBurner(t){
  const target=V(-.1,.32,1.98).sub(torch.position).applyQuaternion(torch.quaternion.clone().invert());
  gear.torch.rotation.y=Math.atan2(target.z,-target.x);
  const pivot=gear.torch.position.y+.934*gear.torch.scale.y;
  const forward=Math.hypot(target.x,target.z);
  const pitch=Math.atan2(pivot-target.y,forward+burner.position.x*gear.torch.scale.x);
  const outward=V(-.55,0,1).applyQuaternion(torch.quaternion.clone().invert());
  label.rotation.y=Math.atan2(outward.x,outward.z)-gear.torch.rotation.y;
  burner.rotation.z=Math.atan2(Math.sin(pitch)/gear.torch.scale.y,Math.cos(pitch)/gear.torch.scale.x);
  burner.updateMatrix();gear.torch.updateMatrix();
  jet.position.set(-.483-burner.position.x,0,0).applyMatrix4(burner.matrix).applyMatrix4(gear.torch.matrix);
  const delta=target.sub(jet.position);
  // The firewood apex is above the target. Stop inside the pile.
  jet.scale.y=Math.max(.05,delta.length()-.22+.024*sin(t*33));
  jet.quaternion.setFromUnitVectors(up,delta.normalize());
  jet.visible=t>.42&&t<1.81;
 }
 const stick=group(camp);stick.position.set(-.1,0,1.83);
 cyl(stick,.043,1.58,0x9a592c,0,.99);cyl(stick,.009,1.54,0xe3b87b,.037,.99);
 const plank=box(stick,1.84,.16,.35,0x99603b,0,.108,0);
 const fire=group(camp);fire.position.set(-.1,0,1.98);
 for(let i=0;i<9;i++){
  const log=group(fire);log.rotation.y=i*tau/9;
  const trunk=cyl(log,.118,.97,i%2?0x63331c:0x49251b,0,.34,.4,.094,10);trunk.rotation.x=-1;
  cyl(trunk,.108,.012,0xc89058,0,-.49);
 }
 const light=new T.PointLight(0xff7823,0,8,1.65);light.position.set(.08,1.04,.04);fire.add(light);
 const tongues=[];
 for(let i=0;i<17;i++){
  const a=i*2.4,r=.48*Math.sqrt(i/17);
  const f=mesh(fire,new T.SphereGeometry(1,12,12),mat(i%3?0xff9021:0xffda57,true),r*sin(a),.24,r*cos(a));
  const p=f.geometry.attributes.position;
  for(let j=0;j<p.count;j++){
   const h=(p.getY(j)+1)/2;p.setXYZ(j,p.getX(j)*(1-h*.87)+h*h*.62,h,p.getZ(j)*(1-h*.87));
  }
  tongues.push(f);
 }
 function soft(rgb){
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const c=tile.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [k,a] of [[0,1],[.42,.38],[1,0]])g.addColorStop(k,'rgba('+rgb+','+a+')');
  c.fillStyle=g;c.fillRect(0,0,128,128);return new T.CanvasTexture(tile);
 }
 const ao=mesh(env,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft('17,11,6'),transparent:true,opacity:.88,depthWrite:false}),0,.013,0);
 ao.rotation.x=-Math.PI/2;
 const cloud=soft('207,214,213'),glow=soft('255,147,39');
 function sprite(parent,map,add=false){
  const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}));
  parent.add(o);return o;
 }
 const halo=sprite(fire,glow,true);halo.position.set(0,.85,.15);halo.scale.setScalar(3.5);
 const smoke=Array.from({length:26},()=>sprite(camp,cloud));
 const sparks=Array.from({length:29},()=>sprite(fire,glow,true));
 // A level campsite joins a curved sandy trail between rolling banks.
 const smooth=T.MathUtils.smoothstep;
 const trail=z=>2.9*sin(-z*.39)*smooth(-z,2,7)+.6*sin(z*.8);
 const edge=(x,z)=>Math.abs(x-trail(z))-(1.28+1.22*(1-smooth(Math.abs(z),1,6)));
 const baseHeight=(x,z)=>smooth(Math.hypot(x,z),4,12)*(.48+.36*sin(x*.57)+.32*cos(z*.63)+.75*smooth(edge(x,z),0,4))+
  2.1*smooth(Math.hypot(x,z),11,22);
 const land=new T.PlaneGeometry(76,76,320,320).rotateX(-Math.PI/2);
 let hills=1,width=1,wet=false;
 const center=x=>-5+.55*sin(x*.92);
 const channel=(x,z)=>Math.max(Math.abs(z-center(x)),x-2.4);
 const height=(x,z)=>T.MathUtils.lerp(hills*baseHeight(x,z),-.16,wet?1-smooth(channel(x,z),.76,1.36):0);
 const pts=land.attributes.position,colors=[];
 function sculpt(){
 colors.length=0;
 for(let i=0;i<pts.count;i++){
  const x=pts.getX(i),z=pts.getZ(i);
  pts.setY(i,height(x,z));
  const meadow=new T.Color(0x74a043).lerp(new T.Color(0xc4d960),.5+.25*cos(x*1.3)+.25*sin(z*1.4));
  const c=new T.Color(0xdeb990).lerp(meadow,smooth(edge(x,z)+(1-width)*1.28+.09*sin(z*5),-.17,.14));
  colors.push(...c.multiplyScalar(.94+.06*cos(x*4+z)*sin(z*3)).toArray());
 }
 pts.needsUpdate=true;
 if(!land.attributes.color)land.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 else{land.attributes.color.array.set(colors);land.attributes.color.needsUpdate=true}
 land.computeVertexNormals();land.computeBoundingSphere();
 }
 sculpt();
 // Tileable mineral grain. Separate seed keeps the campsite layout stable.
 let grainSeed=1843;
 const noise=()=>((grainSeed=Math.imul(grainSeed,1664525)+1013904223>>>0)/4294967296);
 const grain=new Uint8Array(256*256*4);
 for(let i=0;i<grain.length;i+=4){
  const g=150+105*noise();
  grain.set([g,g,g,255],i);
 }
 const grit=new T.DataTexture(grain,256,256);
 grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.repeat.set(16,16);
 grit.generateMipmaps=true;grit.minFilter=T.LinearMipmapLinearFilter;grit.magFilter=T.LinearFilter;grit.needsUpdate=true;
 const ground=mesh(env,land,new T.MeshStandardMaterial({vertexColors:true,map:grit,bumpMap:grit,bumpScale:.022,roughness:1}));
 ground.receiveShadow=true;
 function tint(geo,shade){
  const pos=geo.attributes.position,values=[];
  for(let i=0;i<pos.count;i++){
   const k=shade(pos.getX(i),pos.getY(i),pos.getZ(i));
   values.push(k,k*.98+.02,.14+.86*k);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(values,3));
  return geo;
 }
 const batches=new Map();
 function scatter(geo,rows,flat=false){
  const batch=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:!!geo.attributes.color,flatShading:flat,roughness:.92,side:T.DoubleSide}),rows.length);
  const obj=new T.Object3D();
  rows.forEach(([x,y,z,w,h,d,color,rx=0,ry=0,rz=0],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
   batch.setMatrixAt(i,obj.matrix);batch.setColorAt(i,new T.Color(color));
  });
  batch.receiveShadow=true;batch.castShadow=true;trees.add(batch);
  batches.set(rows,batch);
  batch.userData.original=batch.instanceMatrix.array.slice();
 }
 // Curled, scalloped skirts give each evergreen a distinct silhouette.
 const skirt=new T.CylinderGeometry(.002,1,1,80,9,true),p=skirt.attributes.position;
 for(let i=0;i<p.count;i++){
  const a=Math.atan2(p.getZ(i),p.getX(i)),t=.5-p.getY(i);
  const lobe=(1+cos(9*a+.75*sin(3*a)+.7*t))/2;
  const r=.002+.76*t+(.1+.32*lobe+.045*cos(19*a))*t**4;
  p.setXYZ(i,r*cos(a),.5-t+.25*t**5-.20*lobe*t**3+.075*sin(4*a)*t*t,r*sin(a));
 }
 tint(skirt,(x,y,z)=>.38+.63*smooth(Math.hypot(x,z),.32,.93)+.06*sin(17*Math.atan2(z,x)));
 skirt.computeVertexNormals();
 const needles=[],bark=[],rocks=[],leaves=[],crowns=[],bushes=[],broadleaf=new Set();
 function tree(x,z,h,round){
  const y=height(x,z)-.15,a=rand()*tau;
  bark.push([x,y+h*.34,z,h*.041,h*.74,h*.041,0x765039,0,a]);
  if(round){
   broadleaf.add(bark.at(-1));
   for(let j=0;j<8;j++){
    const b=a+j*2.4,r=j?.145*h:0,w=h*(.15+.052*rand());
    crowns.push([x+r*cos(b),y+h*(j?.73+.1*rand():.88),z+r*sin(b),w,w*.85,w,[0xa5cc46,0x83b63e,0xc1d955][j%3],0,b]);
   }
  }else for(let j=0;j<5;j++){
   const w=h*(.194-.023*j);
   needles.push([x,y+h*(.335+.132*j),z,w,h*(.38-.018*j),w,[0x1f6343,0x297948,0x389055,0x58a84c,0x85bc48][j],0,a+j*.51]);
  }
 }
 for(const t of [[-3.8,-4,8.6,false],[4.2,-5,8,true],[-2.65,-9,7,true],[2.8,-11,9,false],[-7,2,9,false],[-8,-2,7,true]])tree(...t);
 for(let i=0;i<115;i++){
  const a=i*2.4,r=10+rand()*18,x=sin(a)*r,z=cos(a)*r;
  if(r<19&&(z>0||x>0&&z>-4))continue;
  tree(x,z,4+rand()*8,i%6===0);
 }
 for(let i=0;i<850;i++){
  const a=i*2.4,r=2.1+rand()*13,x=r*sin(a),z=r*cos(a),y=height(x,z),d=edge(x,z);
  if(d<-.55||z>2&&Math.abs(x)<2.2)continue;
  const w=(.1+rand()**3*.82)*(.35+.65*smooth(d,-.3,1.5));
  if(i%4===0||d<0)rocks.push([x,y,z,w,w*(d<0?.23:.73),w*.77,[0xb89b79,0x998e80,0xe4c99d][i%3],0,a,.18]);
  else if(i%5===0){
   for(let j=0;j<4;j++)bushes.push([x+w*.46*sin(j*2),y+w*.2,z+w*.46*cos(j*2),w*.72,w*(j?.57:.88),w*.72,[0x548739,0x82ad37,0x467948][i%3],0,a]);
  }else for(let j=0;j<6;j++){
   const b=a+j*2.4;
   leaves.push([x+.08*cos(b),y+.08,z+.08*sin(b),.044,.18+.22*rand(),.024,j%2?0xb9d641:0x639636,.53*sin(b),0,-.53*cos(b)]);
  }
 }
 // Forks and root flares connect the canopy and the ground.
 const branches=[],flowers=[],petals=[];
 for(const trunkRow of bark){
  const [x,y,z,w,h]=trunkRow;
  if(Math.hypot(x,z)>17)continue;
  for(let j=0;j<5;j++){
   const a=j*2.4+x;
   branches.push([x+w*cos(a),y-h*.44,z+w*sin(a),w*.47,w*3.8,w*.47,0x66422c,0,-a,.89]);
   if(broadleaf.has(trunkRow))branches.push([x+w*1.35*cos(a),y+h*.29,z+w*1.35*sin(a),w*.34,h*.38,w*.34,0x66422c,0,-a,-.42]);
  }
 }
 for(let i=0;i<490;i++){
  const x=noise()*12-6,z=noise()*12-8,d=edge(x,z),y=height(x,z),a=noise()*tau;
  if(Math.abs(x)<1.15&&Math.abs(z)<3.5)continue;
  if(d<0){
   const r=.018+.105*noise()**3;
   rocks.push([x,y,z,r,.28*r,r*.7,i%2?0xab8965:0xe8cda4,0,a]);
  }else if(d<1.8&&i%4===0){
   for(let j=0;j<4;j++){
    const xx=x+.24*sin(a+j),zz=z+.23*cos(a+j),h=.16+noise()*.23,base=height(xx,zz);
    flowers.push([xx,base+h*.5,zz,.009,h,.009,0x60822c]);
    petals.push([xx,base+h,zz,.046,.032,.046,i%3?0xffce42:0xfffce0]);
   }
  }
 }
 // Bake contact shadows under static scenery and irregular canopy shadows into the terrain.
 const albedo=land.attributes.color;
 for(let i=0;i<pts.count;i++){
  const x=pts.getX(i),z=pts.getZ(i);
  const light=.72+.28*smooth(sin(x*2+sin(z*4))+sin(z*1.9+x)+.6*cos(5*x-3*z),-1.6,.6);
  albedo.setXYZ(i,albedo.getX(i)*light,albedo.getY(i)*light,albedo.getZ(i)*(.16+.84*light));
 }
 for(const [x,,z,w] of [...rocks,...bushes,...bark]){
  if(w<.13)continue;
  const r=w*2+.19,step=76/320;
  for(let j=Math.max(0,Math.floor(160+(z-r)/step));j<=Math.min(320,160+(z+r)/step);j++)
   for(let k=Math.max(0,Math.floor(160+(x-r)/step));k<=Math.min(320,160+(x+r)/step);k++){
    const i=j*321+k,f=.47+.53*smooth(Math.hypot(pts.getX(i)-x,pts.getZ(i)-z),0,r);
    albedo.setXYZ(i,albedo.getX(i)*f,albedo.getY(i)*f,albedo.getZ(i)*f);
   }
 }
 scatter(skirt,needles);
 const trunk=new T.CylinderGeometry(.48,1,1,26,7);
 tint(trunk,(x,y,z)=>.68+.19*sin(Math.atan2(z,x)*11+sin(y*5))+.23*y);
 scatter(trunk,bark);scatter(trunk,branches);
 const stone=new T.DodecahedronGeometry(1,1);
 const sp=stone.attributes.position;
 for(let i=0;i<sp.count;i++){
  const x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i);
  sp.setXYZ(i,x+.11*sin(z*5+y),Math.min(y,.79)+.07*cos(x*5),z+.09*sin(x*4));
 }
 scatter(tint(stone,(x,y,z)=>.53+.54*smooth(y,-.25,.65)),rocks,true);
 const crown=new T.SphereGeometry(1,16,10),cp=crown.attributes.position;
 for(let i=0;i<cp.count;i++){
  const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i);
  const r=1+.045*sin(6*x+3*z)*cos(5*y);
  cp.setXYZ(i,x*r,y*r,z*r);
 }
 crown.computeVertexNormals();
 tint(crown,(x,y,z)=>.24+.77*smooth(y,-.72,.78)+.08*sin(x*8+z*7));
 scatter(crown,crowns);scatter(crown,bushes);
 scatter(new T.CylinderGeometry(.6,1,1,5),flowers);scatter(new T.IcosahedronGeometry(1,0),petals);
 scatter(tint(new T.ConeGeometry(1,1,5,3),(x,y)=>.68+.83*y),leaves);
 // Reuse the forest geometry. Pool the instances across cuts and timeline scrubbing.
 const setPieces=group(props.parent),pool=[];
 const layouts={
  pine:[[bark,0,1],[needles,0,5]],oak:[[bark,1,1],[crowns,0,8]],
  rock:[[rocks,0,1]],bush:[[bushes,0,4]],grass:[[leaves,0,6]]
 };
 function makePiece(type){
  const root=group(setPieces),matrix=new T.Matrix4(),color=new T.Color();
  for(const [rows,start,count] of layouts[type]){
   const source=batches.get(rows),part=new T.InstancedMesh(source.geometry,source.material,count);
   for(let i=0;i<count;i++){
    matrix.fromArray(source.userData.original,(start+i)*16);source.getColorAt(start+i,color);
    const e=matrix.elements;
    if(type==='pine'||type==='oak'){
     const [x,y,z]=bark[start===0&&type==='pine'?0:1];
     e[12]-=x;e[13]-=baseHeight(x,z);e[14]-=z;
    }else{
     const [x,,z,w]=rows[start];
     const factor=type==='rock'?1/w:type==='bush'?.68/w:1.6;
     e[12]-=x;e[13]-=baseHeight(x,z);e[14]-=z;
     matrix.premultiply(new T.Matrix4().makeScale(factor,factor,factor));
    }
    part.setMatrixAt(i,matrix);part.setColorAt(i,color);
   }
   part.castShadow=part.receiveShadow=true;root.add(part);
  }
  return root;
 }
 function dress(objects,forest){
  setPieces.visible=!!objects?.length;
  if(!setPieces.visible)return;
  for(const slot of pool)for(const child of slot.values())child.visible=false;
  objects.forEach(({type,x,z,size,yaw},i)=>{
   const slot=pool[i]??=new Map();
   if(!slot.has(type))slot.set(type,makePiece(type));
   const o=slot.get(type);o.visible=true;
   o.position.set(x,forest?height(x,z):0,z);o.scale.setScalar(size);o.rotation.y=yaw*Math.PI/180;
  });
 }
 const key=scene.children.find(o=>o.isDirectionalLight),hemi=scene.children.find(o=>o.isHemisphereLight);
 key.position.set(-4,8,5);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-5,right:5,top:8,bottom:-5,near:.1,far:23});key.shadow.camera.updateProjectionMatrix();
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.028;key.shadow.bias=-.0003;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const studio=new T.Color(0xe0e8df),sky=new T.Color(0xffd8a3),haze=new T.Fog(0xb2bbc1,9,34);
 const all={bottle,torch,pole};
 const originalLight=key.color.clone();
 const times={
  dawn:[0xffdfbc,0xffe6c8,0xffd4ab,2.35,1.1,-8],
  day:[0xb6e5ff,0xd3edec,0xfff9ea,2.55,1.48,-3],
  dusk:[0xff9364,0xf89a77,0xffac74,2.1,.86,8],
  dark:[0x142844,0x243856,0x91bcff,.67,.46,5]
 };
 const wind={value:0},clock={value:0};
 for(const rows of [needles,crowns,leaves,bushes]){
  const material=batches.get(rows).material;
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{wind,clock});
   shader.vertexShader='uniform float wind,clock;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec4 anchor=modelMatrix*instanceMatrix[3];
    transformed.x+=wind*.038*clamp(position.y+.52,0.,1.5)*sin(clock*2.3+anchor.x*.83+anchor.z);
    #include <project_vertex>`);
  };
 }
 const river=group(env),water=new T.MeshStandardMaterial({color:0x349994,roughness:.19,side:T.DoubleSide});
 const peaks=group(env);
 for(let i=0;i<35;i++){
  const a=i*2.4,d=27+i%2*6,h=11+6*sin(i*7.1)+4*cos(i);
  const mountain=mesh(peaks,new T.ConeGeometry(9,h,9,4),i%2?0x627d89:0x516d70,d*sin(a),h/2-1,d*cos(a));
  mountain.rotation.z=.15*cos(i);mountain.material.flatShading=true;
 }
 const rainGeo=new T.BufferGeometry(),lines=new T.BufferAttribute(new Float32Array(1400*6),3);
 rainGeo.setAttribute('position',lines);
 const rainMesh=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xcdeaff,transparent:true,opacity:.42,depthWrite:false}));
 rainMesh.frustumCulled=false;env.add(rainMesh);
 const beams=group(env);
 const glowCanvas=document.createElement('canvas');glowCanvas.width=128;glowCanvas.height=256;
 const g=glowCanvas.getContext('2d'),gradient=g.createLinearGradient(0,0,128,0);
 for(const k of [0,.5,1])gradient.addColorStop(k,k===.5?'white':'transparent');
 g.fillStyle=gradient;g.fillRect(0,0,128,256);g.globalCompositeOperation='destination-in';
 const fade=g.createLinearGradient(0,0,0,256);
 fade.addColorStop(0,'transparent');fade.addColorStop(.33,'white');fade.addColorStop(1,'transparent');
 g.fillStyle=fade;g.fillRect(0,0,128,256);
 const sunMap=new T.CanvasTexture(glowCanvas);
 for(let i=0;i<9;i++){
  const beam=mesh(beams,new T.PlaneGeometry(.42+i%3*.38,14),new T.MeshBasicMaterial({map:sunMap,color:0xffe7a4,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),-6+i*1.45,5,-2-i%3*1.9);
  beam.rotation.z=-.49;
 }
 function atmosphere(c,t){
  peaks.visible=!!c?.ridge&&c.ridge!=='off';
  if(peaks.visible){
   haze.near=c.ridge==='mist'?6:13;haze.far=c.ridge==='mist'?34:46;
  }
  const storm=c?.rain==='heavy',cloudy=!!c?.rain&&c.rain!=='clear';
  beams.visible=c?.rays==='on'&&!cloudy&&c.daylight!=='dark'&&!(c.daylight==='auto'&&key.intensity<1);
  beams.scale.x=c?.daylight==='dusk'?-1:1;
  beams.children.forEach((o,i)=>o.material.opacity=.115+.046*sin(i*2+t*1.6));
  if(cloudy){
   key.intensity*=storm?.42:.68;hemi.intensity*=.84;
   const grey=new T.Color(key.intensity<.6?0x253647:0x8a9fab);
   haze.color.lerp(grey,.69);sky.lerp(grey,.82);haze.far=Math.min(haze.far,storm?24:33);
  }
  rainMesh.visible=storm||c?.rain==='light';
  if(!rainMesh.visible)return;
  const count=storm?1400:480;rainGeo.setDrawRange(0,count*2);
  for(let i=0;i<count;i++){
   const y=12-((i*.75487+t*(storm?1.34:.92))%1)*12;
   const x=(i*.618034%1)*18-9+y*.09,z=(i*.41421%1)*17-11;
   lines.setXYZ(i*2,x,y,z);lines.setXYZ(i*2+1,x+.017,y+(storm?.21:.125),z);
  }
  lines.needsUpdate=true;
 }
 const stream=new T.PlaneGeometry(1,1,120,6).rotateX(-Math.PI/2);
 const wave=stream.attributes.position;
 for(let i=0;i<wave.count;i++){
  const x=-34+37.2*(i%121)/120;
  wave.setXYZ(i,x,0,center(x)+(Math.floor(i/121)-3)*.39);
 }
 mesh(river,stream,water);
 const lip=2.28,bank=center(lip);
 for(let i=0;i<17;i++){
  const x=lip+sin(i*4)*1.05,z=bank-1.82-(i%3)*.33;
  const o=mesh(river,stone,i%2?0x857e70:0x636660,x,.22,z);
  o.scale.set(.78,1.1+.58*cos(i*3),.72);o.rotation.y=i;o.castShadow=true;
 }
 const foam=mat(0xc5f7ff),drops=[],falls=[];
 mesh(river,stone,0x706c61,lip,.38,bank-1.46).scale.set(.99,1.22,.55);
 for(let i=0;i<15;i++){
  const x=lip+(i-7)*.073;
  const strand=cyl(river,.093,1.55,i%4?0x77c6c8:0xb3e4e5,x,.73,bank-.69,.059,8);
  strand.rotation.x=-.32;
  const bead=ball(river,.045,foam,x,1,bank-.7);
  bead.scale.set(1,4,1);bead.rotation.x=-.32;
  falls.push({bead,strand});
  drops.push(ball(river,.13,foam,x,.05,bank-.42));
 }
 const glints=Array.from({length:55},()=>ball(river,.048,foam,0,0,0));
 function landscape(c,t){
  clock.value=t;wind.value=Number(c?.breeze||0);
  if(hills!==Number(c?.hills||1)||width!==Number(c?.pathWidth||1)||wet!==(c?.brook==='1')){
   hills=Number(c?.hills||1);width=Number(c?.pathWidth||1);wet=c?.brook==='1';sculpt();
   for(const [rows,b] of batches){
    const a=b.instanceMatrix.array;a.set(b.userData.original);
    rows.forEach(([x,y,z],i)=>{
     const k=i*16+13;
     a[k]+=height(x,z)-baseHeight(x,z);
     if(wet&&channel(x,z)<1.25&&![bark,branches,needles,crowns].includes(rows))a[k]-=15;
    });
    b.instanceMatrix.needsUpdate=true;b.boundingSphere=null;
   }
  }
  river.visible=wet;
  if(!wet)return;
  for(let i=0;i<wave.count;i++){
   const x=wave.getX(i),z=wave.getZ(i),r=Math.hypot(x-lip,z-bank+.42);
   wave.setY(i,.016*sin(x*5+t*4+z*2)+.012*cos(9*z+3*t+x)+.055*sin(r*13-t*8)/(1+3*r));
  }
  wave.needsUpdate=true;stream.computeVertexNormals();
  falls.forEach(({bead:o,strand},i)=>{
   strand.scale.x=.96+.14*sin(t*8+i);
   strand.rotation.x=-.32+.026*cos(7*t+i);
   const u=(t*1.6+i*.618)%1;
   o.position.y=1.38-1.26*u*u;o.position.z=bank-.82+.42*u*u;
  });
  drops.forEach((o,i)=>{
   const u=(t*1.45+i*.37)%1;
   o.position.y=.09+.21*sin(u*Math.PI);o.position.z=bank-.46+u*.52;o.scale.setScalar(1-u*.78);
  });
  glints.forEach((o,i)=>{
   const x=2.8-(i*3.72+t*1.24)%13;
   o.position.set(x,.04,center(x)+.8*sin(i*17));o.scale.set(2+sin(i+t*4),.23,.55);
  });
 }
 const adjusted=new Map(),Q=()=>new T.Quaternion();
 const world=b=>b.getWorldPosition(V());
 const restFeet={};
 model.updateMatrixWorld(true);
 for(const side of ['L','R']){
  const b=bones['Foot'+side];
  if(b)restFeet[side]=b.getWorldQuaternion(Q());
 }
 function change(b){
  if(!adjusted.has(b))adjusted.set(b,b.quaternion.clone());
  return b;
 }
 function orient(b,q){
  change(b).quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q));b.updateMatrixWorld(true);
 }
 function aim(b,end,target){
  const origin=world(b),dir=world(end).sub(origin).normalize();
  orient(b,Q().setFromUnitVectors(dir,target.clone().sub(origin).normalize()).multiply(b.getWorldQuaternion(Q())));
 }
 // Analytic two-link IK with a bend pole and a reachable wrist/ankle target.
 function solve(a,b,end,target,pole,rotation){
  const start=world(a),middle=world(b),l=start.distanceTo(middle),r=middle.distanceTo(world(end));
  const dir=target.clone().sub(start),d=T.MathUtils.clamp(dir.length(),Math.abs(l-r)+.001,l+r-.001);
  dir.normalize();pole.addScaledVector(dir,-dir.dot(pole)).normalize();
  const along=(d*d+l*l-r*r)/(2*d);
  aim(a,b,start.clone().addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along))));
  aim(b,end,start.addScaledVector(dir,d));orient(end,rotation);
 }
 function stride(x,u,forest){
  const scale=x.scale,d=Math.hypot(x.destX-x.x,x.destZ-x.z);
  const steps=Math.max(2,Math.ceil((d+Math.abs(x.bend)*1.4)/(.68*scale)));
  const phase=u*steps;
  for(const side of ['L','R']){
   const sign=side==='L'?1:-1,foot=bones['Foot'+side];if(!foot)continue;
   const n=sign===1?0:1,begin=2*Math.floor((phase-n)/2)+n;
   const f=T.MathUtils.clamp(phase-begin,0,1),w=f*f*(3-2*f);
   const point=i=>{
    const p=pathPose(x,T.MathUtils.clamp(i/steps,0,1));
    const px=p.x+sign*.31*scale*cos(p.yaw),pz=p.z-sign*.31*scale*sin(p.yaw);
    return V(px,(forest?height(px,pz):0)+.46*scale,pz);
   };
   const dest=point(begin-1).lerp(point(begin+1),w);
   if(x.fromPose){
    const nominal=pathPose(x,u);
    dest.x+=model.position.x-nominal.x;dest.z+=model.position.z-nominal.z;
   }
   dest.y+=.22*scale*sin(Math.PI*f);
   const yaw=model.rotation.y;
   solve(bones['Thigh'+side],bones['Shin'+side],foot,dest,V(sin(yaw),0,cos(yaw)),Q().setFromAxisAngle(up,yaw).multiply(restFeet[side]));
  }
 }
 let applied=0;
 let wrist=null;
 function clearTurn(){
  perspiration.visible=false;
  if(wrist){bones.HandR.quaternion.copy(wrist);wrist=null}
  for(const [bone,q] of adjusted)bone.quaternion.copy(q);
  adjusted.clear();
  if(applied)bones.Head.rotateY(-applied);applied=0;
 }
 function alignWrist(mode){
  const hand=bones.HandR,parent=hand.parent.getWorldQuaternion(new T.Quaternion());
  wrist=hand.quaternion.clone();
  const gripAxis=up.clone().transformDirection(bones.GripR.matrixWorld);
  const desired=mode==='pole'?up:V(.22,.94,.28).normalize().transformDirection(props.matrixWorld);
  const delta=new T.Quaternion().setFromUnitVectors(gripAxis,desired);
  hand.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));
  hand.updateMatrixWorld(true);
 }
 const furniture=group(scene),stump=group(furniture),bench=group(furniture),seat=group(furniture);
 function timber(parent,r,h){
  const wood=cyl(parent,r,h,0x78492d,0,h/2,0,r*.94,18);wood.castShadow=true;
  for(const side of [0,h]){
   cyl(parent,r*.86,.018,0xe0ae70,0,side,0);
   for(let j=1;j<=3;j++){
    const ring=mesh(parent,new T.TorusGeometry(r*.2*j,.009,6,30),0xae7744,0,side+(side?.012:-.012),0);
    ring.rotation.x=Math.PI/2;
   }
  }
 }
 timber(stump,.49,3.03);timber(bench,.69,3.6);
 const ledge=mesh(furniture,new T.CylinderGeometry(.52,.64,1.15,9),0x89796a,-1.59,.575,.83);
 ledge.castShadow=true;
 const capParts=[];gear.bottle.traverse(o=>{if(/^(Cap|Bar)/.test(o.name))capParts.push(o)});
 bench.rotation.z=-Math.PI/2;bench.position.set(-1.8,.67,-.42);
 const slab=mesh(seat,stone,0x827e72,0,.48,-.45);slab.scale.set(1.45,1.05,1.03);slab.castShadow=true;
 const neckHeight=new T.Box3().setFromObject(bottle).max.y;
 const perspiration=group(bones.Head);
 perspiration.visible=false;
 perspiration.quaternion.copy(bones.Head.getWorldQuaternion(Q()).invert());
 const beads=[-1,1].map(side=>{
  const bead=group(perspiration);
  const drop=mesh(bead,new T.LatheGeometry([[0,-.068],[.036,-.052],[.046,-.022],[.042,.013],[0,.1]].map(([x,y])=>new T.Vector2(x,y)),14),
   new T.MeshStandardMaterial({color:0x92e9ff,emissive:0x24586c,roughness:.12}));
  ball(bead,.014,mat(0xffffff,true),-.016,.007,.039);
  return {bead,side};
 });
 function perform(c,locked){
  perspiration.visible=!!c?.wet;
  if(!c)return;
  const {mood,time,strength:w,pulse,tired,power}=c;
  if(c.wet)for(const {bead,side} of beads){
   const f=(time*.76+(side===1?.53:0))%1;
   bead.position.set(side*(.39-.09*f),.55-.28*f,.69);
   bead.scale.setScalar(w*Math.sin(Math.PI*f)**.5);
  }
  const surprise=mood==='shock'?Math.exp(-time*2):0;
  const nod=tired?.06+.045*pulse:0;
  const head=change(bones.Head);
  head.rotateX(w*(nod+(mood==='spent'?.08:0)-.24*surprise+.047*power*Math.sin(10*time)));
  head.rotateZ(w*(mood==='doubt'?.15:mood==='joy'?.06*Math.sin(time*5):0));
  if(locked)return;
  change(bones.Chest).rotateX(w*((tired?.06+.078*pulse:0)+(mood==='spent'?.16:0)-.14*surprise));
  for(const side of ['L','R']){
   const sign=side==='L'?1:-1;
   const shoulder=bones['Clavicle'+side];
   if(shoulder)change(shoulder).rotateZ(sign*w*(.14*surprise+(tired?.07*pulse:0)));
   const arm=bones['UpperArm'+side];
   if(arm&&surprise)change(arm).rotateZ(sign*w*.38*surprise);
  }
 }
 function placeGrip(side,target,axis,w){
  const hand=bones['Hand'+side],socket=bones['Grip'+side],a=bones['UpperArm'+side],b=bones['Forearm'+side];
  const q=Q().setFromUnitVectors(up.clone().transformDirection(socket.matrixWorld),axis.normalize());
  const turn=Q().slerp(q,w),rotation=turn.clone().multiply(hand.getWorldQuaternion(Q()));
  const wrist=world(socket).lerp(target,w).add(world(hand).sub(world(socket)).applyQuaternion(turn));
  solve(a,b,hand,wrist,V(side==='L'?1:-1,-1,-.5).applyQuaternion(model.quaternion),rotation);
 }
 function render(x,t,seconds){
  const mode=x.kind,u=t/seconds,forest=x.bg==='forest',fx=x.fx;
  landscape(forest?x.weather:null,t);
  dress(x.objects,forest);
  env.visible=forest;scene.background=forest?sky:studio;scene.fog=forest?haze:null;
  const night=fx==='fire';
  haze.near=sitDistance(mode)?10:17;haze.far=haze.near+21;
  function sitDistance(id){return ['drill','torch','seated'].includes(id)}
  key.intensity=night?.64:1.93;hemi.intensity=night?.58:1.58;
  haze.color.setHex(night?0x395068:0xfff2cd);sky.setHex(night?0x223951:0xfff6dc);
  if(forest&&!night){
   haze.near=sitDistance(mode)?9:14;haze.far=haze.near+24;
   haze.color.setHex(0xdbe6ce);sky.setHex(0xfff4d9);
   key.intensity=2.32;hemi.intensity=1.12;
  }
  const lighting=forest&&times[x.weather?.daylight];
  key.color.copy(originalLight);key.position.set(-4,8,5);
  if(lighting){
   const [sun,fog,color,power,ambient,dx]=lighting;
   sky.setHex(sun);haze.color.setHex(fog);key.color.setHex(color);
   key.intensity=power;hemi.intensity=ambient;key.position.set(dx,5,4);
  }
  if(forest)atmosphere(x.weather,t);
  const walking=x.travel==='route'&&Math.hypot(x.destX-x.x,x.destZ-x.z)>.001;
  const action=x.action,fetching=action==='fetch',sitting=action==='logSeat'||action==='rockSeat';
  const progress=fetching?Math.min(1,u/.32):u;
  const path=walking?pathPose(x,progress):{x:x.x,z:x.z,yaw:x.yaw*Math.PI/180};
  const end=walking?pathPose(x,1):path;
  furniture.position.set(end.x,forest?height(end.x,end.z):0,end.z);
  furniture.rotation.y=end.yaw;furniture.scale.setScalar(x.scale);
  ledge.visible=action==='ignite';
  for(const part of capParts)part.visible=action!=='sip';
  stump.visible=fetching;stump.position.set(1.12,0,.79);
  bench.visible=action==='logSeat';seat.visible=action==='rockSeat';
  furniture.updateMatrixWorld(true);
  if(x.fromPose){
   const {origin,weight}=x.fromPose;
   path.x+=(origin.x-path.x)*weight;path.z+=(origin.z-path.z)*weight;
   path.yaw+=Math.atan2(sin(origin.yaw-path.yaw),cos(origin.yaw-path.yaw))*weight;
  }
  model.position.set(path.x,0,path.z);model.rotation.y=path.yaw;model.scale.setScalar(x.scale);
  props.position.copy(model.position);props.rotation.copy(model.rotation);props.scale.copy(model.scale);
  applied=x.turn*Math.PI/180*sin(Math.PI*u)**2;bones.Head.rotateY(applied);
  perform(x.performanceCue,!!x.action||!!all[mode]||mode==='drill');
  if(x.breath==='1'){
   change(bones.Chest).rotateX(.016*sin(t*2.7));
   change(bones.Head).rotateX(.013*sin(t*2.7+.6)+(x.speaking?.024*sin(t*7):0));
  }
  if(walking){
   model.position.y=(forest?height(path.x,path.z):0)-.085*x.scale;
   model.updateMatrixWorld(true);stride(x,progress,forest);
  }
  floor(walking&&forest);curl(mode);
  if(sitting){
   const w=smooth(u,.08,.7),ground=forest?height(path.x,path.z):0;
   const feet=['L','R'].map(s=>world(bones['Foot'+s]));
   model.position.y+=ground-.99*w*x.scale;
   model.position.addScaledVector(V(0,0,-.54).applyQuaternion(model.quaternion),w*x.scale);
   change(bones.Chest).rotateX(.28*sin(w*Math.PI)+.09*w);
   model.updateMatrixWorld(true);
   for(const [i,s] of ['L','R'].entries()){
    const foot=bones['Foot'+s];
    const to=feet[i].add(V(0,0,.61*w*x.scale).applyQuaternion(model.quaternion));
    to.y+=ground;
    solve(bones['Thigh'+s],bones['Shin'+s],foot,to,V(0,.15,1).applyQuaternion(model.quaternion),foot.getWorldQuaternion(Q()));
   }
   floor(forest);
  }
  if(walking)props.position.y=model.position.y;
  ao.position.y=model.position.y+.013;
  if(rig2&&['pole','bottle'].includes(mode)&&(x.carry||x.reach||walking)){
   const side=mode==='bottle'?'L':'R',hand=bones['Hand'+side],elbow=bones['Forearm'+side];
   const goal=world(hand);goal.y+=(x.reach||0)*x.scale;
   const pole=world(elbow).sub(world(bones['UpperArm'+side]));
   solve(bones['UpperArm'+side],elbow,hand,goal,pole,hand.getWorldQuaternion(Q()));
  }
  const localPoint=(a,b,c)=>props.localToWorld(V(a,b,c));
  const dir=(a,b,c)=>V(a,b,c).applyQuaternion(model.quaternion);
  const sip=smooth(u,.1,.42)*(1-smooth(u,.67,.95));
  const grab=smooth(u,.4,.56)*(1-smooth(u,.73,.9));
  const standPoint=stump.localToWorld(V(0,3.42,0));
  const gasPoint=localPoint(-1.59,1.60,.83);
  let poleLift=0;
  if(action==='sip'){
   change(bones.Head).rotateX(-.16*sip);bones.Head.updateMatrixWorld(true);
   const axis=dir(-.24,-.13,-1).normalize();
   const lip=world(bones.Head).addScaledVector(dir(0,.01,.64),x.scale);
   placeGrip('L',lip.addScaledVector(axis,-neckHeight*x.scale),axis,sip);
  }else if(fetching){
   placeGrip('L',standPoint,up.clone(),smooth(u,.29,.4)*(1-grab)*(1-smooth(u,.9,1)));
  }else if(action==='hike'){
   const cycle=progress*Math.max(2,Math.ceil((Math.hypot(x.destX-x.x,x.destZ-x.z)+1.4*Math.abs(x.bend))/(.68*x.scale)))/2;
   const f=cycle%1;poleLift=.21*sin(Math.PI*smooth(f,.5,1));
   placeGrip('R',localPoint(-1.23,3.54+poleLift,1.02-1.25*f+1.25*smooth(f,.5,1)),up.clone(),1);
  }else if(action==='ignite'){
   placeGrip('R',gasPoint,up.clone(),smooth(u,0,.19)*(1-smooth(u,.19,.38)));
  }
  let focusPoint;
  if(x.gaze==='held'&&all[mode])focusPoint=world(bones[mode==='bottle'?'HandL':'HandR']);
  else if(x.gaze==='target')focusPoint=V(x.destX,2,x.destZ);
  else if(x.gaze&&x.objects?.[+x.gaze-1]){
   const o=x.objects[+x.gaze-1];focusPoint=V(o.x,(forest?height(o.x,o.z):0)+o.size,o.z);
  }
  if(focusPoint){
   const dir=focusPoint.sub(world(bones.Head)).applyAxisAngle(up,-path.yaw);
   const yaw=T.MathUtils.clamp(Math.atan2(dir.x,dir.z),-.88,.88),pitch=T.MathUtils.clamp(-Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),-.36,.59);
   x.eyeAim=[yaw,pitch];
   change(bones.Head).rotateY(yaw*.82);bones.Head.rotateX(pitch*.85);bones.Head.updateMatrixWorld(true);
  }
  props.updateMatrixWorld(true);
  // In Rig 2 the +Y axis of the grip is the handle axis. Keep the flame independent.
  const held=rig2?all[mode]:null;
  if(held){
   if(mode!=='bottle'&&action!=='ignite')alignWrist(mode);
   const socket=mode==='bottle'?bones.GripL:bones.GripR;
   const local=props.matrixWorld.clone().invert().multiply(socket.matrixWorld);
   held.position.setFromMatrixPosition(local);
   held.quaternion.setFromRotationMatrix(new T.Matrix4().extractRotation(local));
   if(mode==='pole'){
    pole.quaternion.identity();
    plantPole();
    gear.pole.position.y+=poleLift;
   }else if(mode==='torch'){
    if(action==='ignite'&&u<.19){torch.position.copy(props.worldToLocal(gasPoint.clone()));torch.quaternion.identity()}
    aimBurner(action==='ignite'?(u-.33)*3.35:t);
   }
   if(fetching&&(u<.4||u>.9)){
    bottle.position.copy(props.worldToLocal(standPoint.clone()));bottle.quaternion.copy(props.quaternion).invert().multiply(furniture.quaternion);
   }
   held.updateMatrix();
  }
  if(mode==='drill'||held){
   // Correct the inner palm in bind space, leaving the wrist seam untouched.
   // The two hands move in opposite directions along the spindle tangent.
   const contact=held?1:T.MathUtils.smoothstep(u,.08,rig2?.147:.18)*(1-T.MathUtils.smoothstep(u,rig2?.69:.65,.81));
   const axis=held?.quaternion.clone(),inverse=axis?.clone().invert();
   for(const {p,verts,o} of skin){
    const g=o.geometry.attributes;
    const transform=props.matrixWorld.clone().invert().multiply(o.matrixWorld).multiply(o.bindMatrixInverse);
    const matrices=o.skeleton.bones.map((bone,j)=>transform.clone().multiply(bone.matrixWorld).multiply(o.skeleton.boneInverses[j]).multiply(o.bindMatrix));
    const m=new T.Matrix4(),point=V();
    for(const [i,x,y,z] of verts){
     const sign=Math.sign(x),dx=Math.abs(x)-1.16,dy=y-2.715;
     const a=-.19*T.MathUtils.smoothstep(2.83-y,0,.26);
     const forward=1.16+cos(a)*dx+sin(a)*dy;
     if(held&&sign!==(mode==='bottle'?1:-1))continue;
     const weight=contact*T.MathUtils.smoothstep((rig2?3.12:2.94)-y,0,rig2?.10:.16);
     if(rig2)p.setXYZ(i,x,y,z);
     else p.setXYZ(i,sign*forward,2.715-sin(a)*dx+cos(a)*dy,z);
     if(!weight)continue;
     m.elements.fill(0);
     for(let k=0;k<4;k++){
      const w=g.skinWeight.getComponent(i,k);
      if(!w)continue;
      const a=matrices[g.skinIndex.getComponent(i,k)].elements;
      for(let j=0;j<16;j++)m.elements[j]+=w*a[j];
     }
     point.fromBufferAttribute(p,i).applyMatrix4(m);
     if(rig2){
      if(held){
       point.sub(held.position).applyQuaternion(inverse);
       const distance=Math.hypot(point.x,point.z);
       const radius=mode==='pole'?.081:.158;
       if(distance<1e-7||distance>=radius+.105||Math.abs(point.y)>.34)continue;
       // Preserve the thickness of the curled fingers outside the contact surface.
       const fitted=Math.max(radius,distance+(mode==='pole'?.018:.064)*
        (1-T.MathUtils.smoothstep(distance,.105,radius+.105)));
       point.x*=fitted/distance;point.z*=fitted/distance;
       point.applyQuaternion(axis).add(held.position);
      }else{
       const gap=(point.x+.1)*sign;
       const pull=.024*(1-T.MathUtils.smoothstep(Math.abs(point.z-1.83),.08,.31));
       point.x=T.MathUtils.lerp(point.x,-.1+sign*Math.max(.044,gap-pull),weight);
      }
      point.applyMatrix4(m.invert());p.setXYZ(i,point.x,point.y,point.z);
      continue;
     }
     // Keep the original thickness across the knuckles, straighten the finger fan.
     const gap=(point.x+.1)*sign;
     const desired=.046+Math.max(0,gap-.055)*.69;
     const tip=T.MathUtils.smoothstep(2.81-y,0,.26);
     const flatten=.046+.78*Math.max(0,Math.abs(x)-1.068);
     point.x=T.MathUtils.lerp(point.x,-.1+sign*T.MathUtils.lerp(desired,flatten,tip),weight);
     point.applyMatrix4(m.invert());p.setXYZ(i,point.x,point.y,point.z);
    }
    p.needsUpdate=true;
   }
  }
  for(const [name,o] of Object.entries(all)){
   o.visible=name===mode;
   if(!o.visible||held)continue;
   const side=name==='bottle'?1:-1;
   const hand=bones[side===1?'HandL':'HandR'];
   o.position.copy(props.worldToLocal(hand.localToWorld(V(-side*.14,.29,.005))));
   if(name==='torch'){
    const to=V(-.1,.32,1.98).sub(o.position);
    o.rotation.order='YXZ';o.rotation.y=-Math.atan2(to.z,to.x);
    o.rotation.z=-Math.atan2(-to.y,Math.hypot(to.x,to.z))-.25+.052*sin(t*4);
    aimBurner(t);
   }
   if(name==='pole')plantPole();
  }
  stick.visible=mode==='drill';stick.rotation.y=sin(t*10.08)*5.5;
  plank.rotation.y=-stick.rotation.y;
  fire.visible=night||mode==='torch';
  const heat=action==='ignite'?smooth(u,.58,.82):night?1:mode==='torch'?T.MathUtils.smoothstep(t,1.12,1.96):0;
  const flicker=.94+.06*sin(t*21)+.04*sin(t*31);
  light.intensity=heat*13*flicker;halo.material.opacity=.43*heat;
  tongues.forEach((o,i)=>{
   const w=heat*(.31+.08*sin(t*12+i));
   o.scale.set(w,heat*(1.44-i*.058)*(.85+.2*sin(t*8+i*2)),w);o.rotation.z=.19*sin(t*6+i);
  });
  sparks.forEach((o,i)=>{
   const h=(t*.7+i*.618)%1;
   o.position.set(.36*sin(i)+.25*h*sin(t*4+i),.63+h*1.95,.32*cos(i));
   o.scale.set(.048,.114,.048);o.material.opacity=heat*(1-h);
  });
  smoke.forEach((o,i)=>{
   const h=(t*.56+i*.618)%1;
   o.position.set(-.1+.35*h*sin(h*6+t*3)+.52*h*h,.21+h*2.26,1.85+.16*cos(i));
   o.scale.setScalar(.19+h*.87);o.material.opacity=fx==='smoke'?.55*(1-h)*T.MathUtils.smoothstep(t,.66,1.89):0;
  });
  const sit=['drill','seated','torch'].includes(mode);
  const hip=bones.Hips.getWorldPosition(V());
  ao.position.set(hip.x,.013+(walking&&forest?height(hip.x,hip.z):0),hip.z+(sit?.83:0));ao.scale.set(sit?4.6:2.9,sit?3.5:1.8,1);
  const look=V(0,sit?1.98:3.52,0);
  if(mode==='walksit'||mode==='sit')look.y-=1.48*T.MathUtils.smoothstep(u,mode==='sit'?0:.43,.88);
  const angles={front:0,side:1.52,three:.69,pan:.32-.61*u,detail:-.72+.27*u};
  let angle=angles[x.cam],dist=(sit?10:15)*(1-.105*u)/x.zoom;
  if(mode==='walksit'||mode==='sit')dist-=3.5*T.MathUtils.smoothstep(u,mode==='sit'?0:.43,.88);
  if(mode==='torch')dist+=1.6;
  if(x.cam==='detail'){
   if(held){
    held.getWorldPosition(look);
    if(mode==='bottle')angle=-angle;
    if(mode==='torch'){angle=-.33;look.y-=.10*x.scale;look.x+=.14*x.scale}
    dist=(mode==='torch'?4.35:3.6)*x.scale/x.zoom;
   }
   else if(rig2&&mode==='drill'){stick.getWorldPosition(look);look.y+=1.3*x.scale;dist=(5.7-.32*u)*x.scale/x.zoom}
   else{look.set(-.1,1.63,1.3);dist=(7.32-.42*u)/x.zoom}
  }
  if(x.cam==='pan'&&night){look.y=1.87;dist=(11.55-.73*u)/x.zoom}
  if(['follow','circle','director','keys'].includes(x.cam)){
   const head=bones.Head.getWorldPosition(V());
   look.set(hip.x,.57*head.y+.23*hip.y,hip.z);
   dist=(sit?10:15)*x.scale/x.zoom;angle=0;
   if(x.cam==='circle')angle=tau*u;
   if(x.cam==='keys'){
    const k=cameraCurve(x.shots,u*1000);
    angle=k.az*Math.PI/180;dist/=k.pushIn;
    look.x+=k.slide*cos(angle);look.z-=k.slide*sin(angle);look.y+=k.lift;
   }
   if(x.cam==='director'){
    const cut=Math.floor(t/1.25);
    if(x.speaking||x.subtitle&&!cut||['nod','shake','tilt'].includes(mode)){
     look.copy(head);look.y+=.42*x.scale;dist=6.8*x.scale/x.zoom;angle=.14;
    }else if(held&&cut%2){
     held.getWorldPosition(look);dist=6*x.scale/x.zoom;angle=-.32;
    }else angle=['walk','march'].includes(mode)?.91:cut%2?.63:0;
   }
   camera.position.set(look.x+dist*sin(angle),look.y+.105*dist,look.z+dist*cos(angle));
  }else camera.position.set((x.cam==='detail'&&held===torch?look.x:0)+dist*sin(angle),look.y+dist*(sit?.19:.105),look.z+dist*cos(angle));
  focus=camera.position.distanceTo(look);
  camera.lookAt(look);camera.updateMatrixWorld();
 }
 function pick(ray){
  if(!setPieces.visible)return -1;
  setPieces.updateWorldMatrix(true,true);
  const visible=setPieces.children.filter(o=>o.visible);
  const root=ray.intersectObjects(visible,true)[0]?.object.parent;
  return root?pool.findIndex(slot=>[...slot.values()].includes(root)):-1;
 }
 let focus=15,pass;
 function draw(strength){
  if(!Number(strength)||!renderer.capabilities.isWebGL2)return renderer.render(scene,camera);
  const {x:w,y:h}=renderer.getDrawingBufferSize(new T.Vector2());
  if(!pass){
   const target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h)});
   const quad=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
   const uniforms={image:{value:target.texture},depthMap:{value:target.depthTexture},distanceToSubject:{value:0},size:{value:new T.Vector2()}};
   const shader=new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;
    uniform sampler2D image,depthMap;
    uniform float distanceToSubject;
    uniform vec2 size;
    float zAt(vec2 p){return 10./(100.-texture2D(depthMap,p).x*99.9);}
    void main(){
     float blur=smoothstep(0.7,5.,zAt(v)-distanceToSubject);
     vec4 color=texture2D(image,v);float weight=1.;
     if(blur>0.01)for(int i=1;i<=24;i++){
      float n=float(i),a=n*2.39996;
      vec2 p=v+vec2(cos(a),sin(a))*sqrt(n/24.)*size*blur;
      if(zAt(p)>distanceToSubject+.55){color+=texture2D(image,p);weight+=1.;}
     }
     gl_FragColor=color/weight;
     #include <colorspace_fragment>
    }`});
   quad.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));pass={target,quad,ortho,uniforms};
  }
  const {target,quad,ortho,uniforms}=pass;
  target.setSize(w,h);uniforms.distanceToSubject.value=focus;
  uniforms.size.value.set(.005*strength,.005*strength*w/h);
  renderer.setRenderTarget(target);
  try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}
  renderer.render(quad,ortho);
 }
 return {render,draw,clearTurn,pick,hide(){clearTurn();setPieces.visible=false;ledge.visible=stump.visible=seat.visible=bench.visible=false;
  key.color.copy(originalLight);key.position.set(-4,8,5);
  env.visible=props.visible=false;scene.background=scene.fog=null;key.intensity=2;hemi.intensity=1.55;
  model.position.setScalar(0);model.scale.setScalar(1);model.rotation.y=0;curl('');
 },show(){props.visible=true}};
}
