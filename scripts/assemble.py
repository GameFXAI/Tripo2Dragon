"""Build the static Dragon assembly from the original 03 refined and unpacked Tripo parts."""
import sys
from pathlib import Path
import numpy as np
import json
fit=json.loads(Path("fit.json").read_text())
root=Path('out')
import trimesh

def load(name):
    return trimesh.load(root/f'{name}.glb',process=False).to_mesh()

def ease(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

def reshape(m,xyz):
    m.vertices=np.column_stack(xyz)
    # Share shading normals across split UV edges.
    _,idx=np.unique(m.vertices,axis=0,return_inverse=True)
    idx=idx.ravel()
    normals=np.zeros((idx.max()+1,3))
    np.add.at(normals,idx[m.faces.ravel()],np.repeat(m.triangles_cross,3,axis=0))
    normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-10)
    m.vertex_normals=normals[idx]
    assert np.isfinite(m.vertices).all()

body=load('refined')
body.update_faces(body.triangles[:,:,2].min(axis=1)<.415)
body.remove_unreferenced_vertices()
x,y,z=body.vertices.T.copy()
t=ease(z,.342,.417)
# Extend tucked legs behind hips, leaving the dorsal tail untouched.
leg=(1-ease(z,.009,.112))*(1-ease(y,.060,.086))
reshape(body,[x*(1-.66*t)*(1-.23*leg)-.046*ease(-z,.15,.5),y*(1-.6*t)+.052*.6*t-.031*leg,z-.072*leg])

body.visual.material.baseColorFactor=[.71,.86,.81,1.]
head=load('head-plain')
x,y,z=head.vertices.T.copy()
t=(z+.491)/.982
collar=.52+.48*ease(t,.015,.305)
# Lower the mandible around its hinge while retaining the lip and tongue UVs.
jaw=(1-ease(y,.265,.44))*ease(t,.35,.64)
a=.21*jaw
dy=y-.395
dz=z+.055
reshape(head,[x*.162*collar,(dy*np.cos(a)-dz*np.sin(a))*.164*collar+.055-.003*t+.014*(1-ease(t,0,.32)),
              .35+.164*t+.167*(dy*np.sin(a)+dz*(np.cos(a)-1))])
head.visual.material.baseColorFactor=[.61,.80,.88,1.]

wing=load('wing-plain')
# The thin sail was sealed by reconstruction. Perforate both surfaces
# together in span/chord space away from the long fingers.
_,v,w=wing.triangles_center.T
u=(.49-w)/.98
keep=np.ones(len(u),dtype=bool)
for cx,cy,rx,ry in [(.72,.273,.041,.013),(.675,.28,.009,.006),(.76,.255,.014,.006),
                    (.63,.172,.016,.009),(.407,.158,.016,.01),(.39,.17,.007,.004),
                    (.31,.19,.012,.008),(.322,.203,.006,.005),(.81,.298,.012,.006)]:
    dx=(u-cx)/rx
    dy=(v-cy+(u-cx)*.21)/ry
    keep &= dx*dx+dy*dy>1+.23*np.sin(5*np.arctan2(dy,dx))
wing.update_faces(keep)
wing.remove_unreferenced_vertices()
x,y,z=wing.vertices.T.copy()
u=(.49-z)/.98
# Map the leading edge onto a shallow gull profile. Feather trailing
# membrane height to meet the ribs below the shoulder blade.
chord=(y-.31)
height=.123+.077*np.sin(np.pi*u)-.055*u+.13*chord+.011*np.sin(2*np.pi*u)
span=.020+.887*u-.097*np.sin(np.pi*u)
web=.38+.84*ease(u,.105,.40)
sweep=.256-.047*(1-ease(u,0,.165))+chord*web+.089*u+.059*np.sin(np.pi*u)-.056*np.exp(-((u-.185)/.125)**2)
reshape(wing,[span,height+x*(1.07-.25*ease(u,.05,.35)),sweep])
wing.visual.material.baseColorFactor=[.72,.87,.82,1.]
wing.visual.material.doubleSided=True
for part,m in [('head',head),('wing',wing)]:
    cfg=fit[part]
    pivot=np.array([0,.055,.35] if part=='head' else [.02,.12,.21])
    reshape(m,((m.vertices-pivot)*cfg['scale']+pivot+cfg['offset']).T)
scene=trimesh.Scene()
for name,m in [('Body03',body),('Head',head),('Wing_R',wing)]:
    m.visual.material.name=name
    scene.add_geometry(m,node_name=name,geom_name=name)
# A mirrored node shares the same geometry, PBR maps and UVs.
scene.graph.update(frame_to='Wing_L',frame_from=scene.graph.base_frame,geometry='Wing_R',matrix=np.diag([-1.,1.,1.,1.]))
scene.export(root/'parts.glb')
print(scene.bounds,scene.graph.nodes_geometry)

