"""Offline bridge for trusted, local Yung Blender sources. Never save the source file."""
import argparse, hashlib, json, os, shutil, struct, subprocess, tempfile
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.spatial import cKDTree

APP=Path(__file__).resolve().parents[1]
ROOT=APP.parents[1]/'Gen Clip AI'
LIB=ROOT/'SharedAssetLibrary/public'
INDEX=APP/'animation/rig-revisions.json'
BASE='yung-v51-rig2.glb'
BASE_SHA256='9c51dd8fd3a4c3d5437ea0d1225b26698057dcb11a6646c0afc335398ffec040'
def encode(g,buf):
    g['buffers']=[dict(byteLength=len(buf))]
    raw=json.dumps(g,separators=(',',':'),allow_nan=False).encode()
    raw+=b' '*(-len(raw)%4)
    return struct.pack('<4s4I',b'glTF',2,28+len(raw)+len(buf),len(raw),0x4e4f534a)+raw+struct.pack('<2I',len(buf),0x004e4942)+buf

def load(path):
    src=path.read_bytes()
    if hashlib.sha256(src).hexdigest()!=BASE_SHA256:
        raise ValueError('V51.1 base changed. Review bind matrices and catalog before importing')
    n=struct.unpack_from('<I',src,12)[0]
    return json.loads(src[20:20+n]),bytearray(src[28+n:])

def split(g,buf):
    # Our publisher appends consecutive animation accessors after the mesh and skin.
    animations=g.pop('animations')
    used={s[k] for a in animations for s in a['samplers'] for k in ('input','output')}
    start=min(used)
    views=g['bufferViews'];acc=g['accessors']
    first=acc[start]['bufferView'];offset=views[first]['byteOffset']
    if used!=set(range(start,len(acc))) or any(a['bufferView']>=first for a in acc[:start]):
        raise ValueError('Unexpected animation layout')
    motion=dict(asset=dict(version='2.0'),nodes=[{k:v for k,v in n.items() if k in ('name','children','translation','rotation','scale')} for n in g['nodes']],
                scene=g.get('scene',0),scenes=g['scenes'],animations=animations,accessors=acc[start:],bufferViews=views[first:])
    for a in animations:
        for s in a['samplers']:
            for k in ('input','output'):s[k]-=start
    for a in motion['accessors']:a['bufferView']-=first
    for v in motion['bufferViews']:v['byteOffset']-=offset
    del acc[start:];del views[first:]
    binary=buf[offset:];del buf[offset:]
    return encode(motion,binary)

def matrix(tr):
    m=np.eye(4);m[:3,:3]=Rotation.from_quat(tr[3:7]).as_matrix()@np.diag(tr[7:])
    m[:3,3]=tr[:3]
    return m

def adapt(g,buf,snapshot):
    report=json.loads((snapshot/'rig.json').read_text())
    rest=report['rest']
    skin=g['skins'][0];nodes=g['nodes']
    keys=[nodes[i]['name'] for i in skin['joints']]
    aliases={f'{d}{i}.{s}':f'{("Pinky" if d=="Little" else d)}.{i:02}.{s}'
             for d in ['Thumb','Index','Middle','Ring','Little'] for i in [1,2,3] for s in 'LR'}
    mapping={k:k if k in rest else aliases.get(k,k) for k in keys}
    missing=[k for k,n in mapping.items() if n not in rest]
    sockets={'Grip.L','Grip.R'}
    if set(missing)-sockets:raise ValueError('Missing joints '+str(missing))
    if set(rest)-set(mapping.values()):raise ValueError('Unknown joints, review mapping')
    parents={i:n['name'] for n in nodes for i in n.get('children',[])}
    world={};mapped=0
    def attr(i,width):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
        return np.frombuffer(buf,{5126:'<f4',5121:'u1'}[a['componentType']],a['count']*width,
                             v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,width)
    inverse=attr(skin['inverseBindMatrices'],16).reshape(-1,4,4).transpose(0,2,1)
    offset=np.eye(4);offset[:3,3]=[0,.105,3.48]
    for i,k in enumerate(keys):
        node=nodes[skin['joints'][i]]
        parent=parents[skin['joints'][i]] if k!='Root' else None
        if k in missing:
            # The existing web socket is parented to a verified, unchanged hand.
            continue
        source,tr=rest[mapping[k]]
        if source!=mapping.get(parent):raise ValueError('Changed hierarchy '+k)
        m=world[k]=(world[parent]@matrix(tr) if parent else matrix(tr))
        old=offset@np.linalg.inv(inverse[i])
        change=np.linalg.norm(old[:3,3]-m[:3,3])
        if k not in aliases:
            if not np.allclose(old,m,atol=.0001):raise ValueError('Body rest mismatch '+k)
            continue
        if change>.10:raise ValueError('Finger pivot out of range '+k)
        mapped+=int(not np.allclose(old,m,atol=.0001))
        node.update(translation=tr[:3],rotation=tr[3:7],scale=tr[7:])
        inverse[i]=np.linalg.inv(m)@offset
    indices=np.array([keys.index(k) for k in sorted((k for k in keys if k not in missing),key=lambda k:list(rest).index(mapping[k]))])
    used=set()
    for prim in g['meshes'][0]['primitives']:
        mat=g['materials'][prim['material']]['name']
        if not mat.startswith(('Skin warm','Natural nails')):continue
        a=prim['attributes'];pos=attr(a['POSITION'],3)+offset[:3,3]
        mask=(pos[:,1]<3.115)&(np.abs(pos[:,0])>.78)
        with np.load(snapshot/('Arm.npz' if mat.startswith('Skin') else 'Nail.npz')) as src:
            d,j=cKDTree(src['co'][:,[0,2,1]]*[1,1,-1]).query(pos[mask],k=4)
            if d[:,0].max()>.035:raise ValueError('Skin geometry mismatch')
            w=np.einsum('ij,ijk->ik',1/(1e-10+d*d),src['w'][j])
        order=np.argsort(-w,axis=1)[:,:4]
        w=np.take_along_axis(w,order,axis=1)
        if np.any(w.sum(1)<=0) or not np.isfinite(w).all():raise ValueError('Unweighted skin')
        w/=w.sum(1,keepdims=True)
        attr(a['JOINTS_0'],4)[mask]=indices[order];attr(a['WEIGHTS_0'],4)[mask]=w
        used.update(indices[order][w>.1])
    if any(keys.index(k) not in used for k in aliases):raise ValueError('Missing digit weights')
    return dict(sourceBones=len(rest),body=22,fingers=mapped,sockets=len(missing),faceKeys=report['faceKeys'])

def replace_hair(g,buf,snapshot):
    if not (snapshot/'hair0.npz').exists():return 0
    primitives=g['meshes'][0]['primitives']
    materials=g['materials']
    primitives[:]=[p for p in primitives if not materials[p['material']]['name'].startswith('Hair')]
    head=next(i for i,j in enumerate(g['skins'][0]['joints']) if g['nodes'][j]['name']=='Head')
    def add(a,kind='VEC3',component=5126):
        a=np.asarray(a,dtype={5126:'<f4',5125:'<u4',5121:'u1'}[component])
        if not np.isfinite(a).all():raise ValueError('Invalid hair geometry')
        buf.extend(bytes(-len(buf)%4))
        view=dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes,target=34963 if kind=='SCALAR' else 34962)
        item=dict(bufferView=len(g['bufferViews']),componentType=component,count=len(a),type=kind)
        if kind=='VEC3':item.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        g['bufferViews'].append(view);g['accessors'].append(item);buf.extend(a.tobytes())
        return len(g['accessors'])-1
    total=0
    for i,name in enumerate(('Hair dark umber','Hair strand mid')):
        mat=next(j for j,m in enumerate(materials) if m['name']==name)
        materials[mat]['pbrMetallicRoughness']['roughnessFactor']=.53
        with np.load(snapshot/f'hair{i}.npz') as mesh:
            p=mesh['points'][:,[0,2,1]]*[1,1,-1]
            n=mesh['normals'][:,[0,2,1]]*[1,1,-1]
            if p[:,1].min()<5 or p[:,1].max()>7.6:raise ValueError('Review hair position')
            count=len(p);total+=count
            attrs=dict(POSITION=add(p-[0,.105,3.48]),NORMAL=add(n),
                       COLOR_0=add(np.repeat(mesh['colors'][:,None],3,axis=1)),
                       JOINTS_0=add(np.tile([head,0,0,0],(count,1)),'VEC4',5121),
                       WEIGHTS_0=add(np.tile([1,0,0,0],(count,1)),'VEC4'))
            primitives.append(dict(material=mat,attributes=attrs,indices=add(mesh['indices'].flatten(),'SCALAR',5125)))
    return total

def save_asset(prefix,b):
    name=prefix+'-'+hashlib.sha256(b).hexdigest()[:16]+'.glb'
    path=LIB/name
    if path.exists():
        if path.read_bytes()!=b:raise ValueError('Existing asset differs')
    else:
        with path.open('xb') as f:f.write(b)
    return name

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('--blender',default=shutil.which('blender') or 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe')
    parser.add_argument('--revision',required=True,type=int)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    if not 52<=args.revision<=999999 and not args.check:parser.error('Choose a new revision')
    source=args.source.resolve(strict=True)
    if source.suffix.lower()!='.blend':parser.error('Local .blend file required')
    with tempfile.TemporaryDirectory() as temp:
        work=Path(temp)
        copy=work/'snapshot.blend'
        shutil.copyfile(source,copy)
        digest=hashlib.sha256(copy.read_bytes()).hexdigest()
        if digest!=hashlib.sha256(source.read_bytes()).hexdigest():raise ValueError('Source changed, retry')
        version=str(args.revision)
        entries=json.loads(INDEX.read_text()) if INDEX.exists() else {}
        if not args.check and version in entries and entries[version]['sourceHash']!=digest:
            raise ValueError('Revision already pinned. Choose a new revision')
        subprocess.run([args.blender,'-b','-Y','--factory-startup','--python-exit-code','1',str(copy),'-P',
                        str(Path(__file__).with_name('rig_snapshot.py')),'--',temp],check=True)
        g,buf=load(LIB/BASE)
        motions=split(g,buf)
        meta=adapt(g,buf,work)
        hair=replace_hair(g,buf,work)
        if hair:meta['hairVertices']=hair
        print('Compatibility',meta)
        if args.check:return
        meta.update(revision=version,sourceHash=digest,file=save_asset('yung-web-'+version,encode(g,buf)),
                    motions=save_asset('yung-motions-51',motions))
        if version in entries and meta!=entries[version]:raise ValueError('Revision already pinned. Choose a new revision')
        if version in entries:
            print('Verified existing snapshot',version)
            return
        if INDEX.exists() and json.loads(INDEX.read_text())!=entries:raise ValueError('Index changed, retry')
        entries[version]=meta
        temp_index=INDEX.with_suffix('.tmp')
        temp_index.write_text(json.dumps(entries,indent=2)+'\n')
        os.replace(temp_index,INDEX)
        print(meta)
if __name__=='__main__':main()

