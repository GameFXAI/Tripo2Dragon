"""Refine the torso. The optional bent preset straightens the third study."""
from pathlib import Path
import sys
import numpy as np
root=Path('out')
import trimesh
body=trimesh.load(root/'body-plain.glb',process=False).to_mesh()
x,y,z=body.vertices.T.copy()
def smooth(a,b):
    f=np.clip((z-a)/(b-a),0,1)
    return f*f*(3-2*f)
# Preserve the wing sockets and tail. Broaden the throat and skull,
# dropping loose ventral skin progressively towards the jaw hinge.
neck=smooth(.19,.30)*(1-smooth(.365,.436))
skull=smooth(.36,.43)
height=np.clip((.125-.46*(z-.25)-y)/.065,0,1)
body.vertices=np.column_stack([x*(1+.29*neck+.22*skull),y-.024*neck*height**2+.005*skull,z])
if '--bent' in sys.argv:
    from scipy.interpolate import CubicSpline
    from scipy.spatial import cKDTree
    # Fit the dorsal midline. Project onto its normal plane before extending
    # the neck, so the two sides of the snout remain at the same station.
    spine=CubicSpline([-.50,-.40,-.30,-.20,-.10,0,.1,.2,.26,.31,.36,.44,.52],
        [-.051,-.066,-.075,-.075,-.07,-.057,-.039,-.019,-.002,.018,.042,.09,.143])
    samples=np.linspace(-.51,.54,4096)
    sx=spine(samples)
    u=samples[cKDTree(np.c_[sx,samples]).query(np.c_[x,z])[1]]
    for _ in range(4):
        slope=spine(u,1)
        u-=((spine(u)-x)*slope+u-z)/(1+slope**2+(spine(u)-x)*spine(u,2))
    lateral=(x-spine(u))*np.sqrt(1+spine(u,1)**2)
    arc=np.interp(u,samples,np.r_[0,np.cumsum(np.hypot(np.diff(samples),np.diff(sx)))])
    z=u
    stretch=np.logaddexp(0,(u-.255)*55)/55-np.logaddexp(0,(u-.39)*55)/55
    length=arc+stretch*1.12-.45*np.logaddexp(0,-u*45)/45
    length=(length-length.min())/np.ptp(length)-.5
    drop=.065*smooth(.255,.46)
    body.vertices=np.c_[lateral*.81,(y-drop)*.81,length]
# Smooth normals through UV seams without merging textured vertices.
_,indices=np.unique(body.vertices,axis=0,return_inverse=True)
normal=np.zeros((indices.max()+1,3))
np.add.at(normal,indices.ravel()[body.faces.ravel()],np.repeat(body.triangles_cross,3,axis=0))
normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-10)
body.vertex_normals=normal[indices.ravel()]
body.visual.material.baseColorFactor=[.82,.94,.85,1.]
body.export(root/'refined.glb')
print(len(body.faces),body.bounds)

