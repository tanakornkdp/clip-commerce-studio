"""Read only. Executed in Blender on a private copy with auto-execution off."""
import bpy, json, sys
import numpy as np
from mathutils import Matrix
from pathlib import Path

out=Path(sys.argv[sys.argv.index('--')+1])
s=bpy.context.scene
rig=s.objects['Yung sculpt'].parent
bones=rig.data.bones
rest={}
for b in bones:
    m=b.parent.matrix_local.inverted()@b.matrix_local if b.parent else Matrix.Rotation(-1.57079632679,4,'X')@b.matrix_local
    p,q,k=m.decompose()
    rest[b.name]=[b.parent.name if b.parent else None,[*p,*q[1:],q.w,*k]]
report=dict(rest=rest,faceKeys=len(s.objects['Yung sculpt'].data.shape_keys.key_blocks),fps=s.render.fps)
for key in ['Arm and hand','Nail']:
    coords=[];weights=[]
    for obj in rig.children:
        if not obj.name.startswith(key):continue
        ids={g.index:bones.find(g.name) for g in obj.vertex_groups if g.name in bones}
        for v in obj.data.vertices:
            if v.co.z>3.18:continue
            w=np.zeros(len(bones),dtype='f')
            for g in v.groups:
                if g.group in ids:w[ids[g.group]]=g.weight
            coords.append(v.co[:]);weights.append(w)
    np.savez(out/(key.split()[0]+'.npz'),co=coords,w=weights)
(out/'rig.json').write_text(json.dumps(report),encoding='utf8')
print('Snapshot',len(rest),report['faceKeys'])
hair=[o for o in rig.children if o.type=='MESH' and o.active_material and o.active_material.name.startswith('Hair')]
# V68 adds strand attributes. Sample them on the undeformed mesh for the web.
if any('Root shade' in o.data.attributes for o in hair):
    for index,name in enumerate(('Hair dark umber','Hair strand mid')):
        points=[];normals=[];indices=[];colors=[]
        for obj in hair:
            if not obj.active_material.name.startswith(name):continue
            if obj.matrix_basis!=Matrix.Identity(4):raise ValueError('Transformed hair '+obj.name)
            mesh=obj.data
            mesh.calc_loop_triangles()
            start=len(points)
            indices.extend(np.array([t.vertices[:] for t in mesh.loop_triangles])+start)
            points.extend(v.co[:] for v in mesh.vertices)
            normals.extend(v.normal[:] for v in mesh.vertices)
            shade=mesh.attributes.get('Root shade')
            colors.extend([d.value for d in shade.data] if shade else [1]*len(mesh.vertices))
        np.savez(out/f'hair{index}.npz',points=points,normals=normals,indices=indices,colors=colors)

