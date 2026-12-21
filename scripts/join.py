"""Fuse the two shoulder sockets. Run after assemble.py."""
from pathlib import Path
import numpy as np
import sys
root=Path('out')
import trimesh
from manifold3d import Mesh,Manifold
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

def solid(m,tag):
    v=np.array(m.vertices)
    p=np.c_[v,m.visual.uv,np.full(len(v),tag)]
    _,idx=np.unique(v,axis=0,return_inverse=True)
    idx=idx.ravel()
    f=np.array(m.faces)
    e=m.edges
    k=np.sort(idx[e],axis=1)
    _,rev,count=np.unique(k,axis=0,return_inverse=True,return_counts=True)
    a,b=e[count[rev.ravel()]==1].T
    # Temporarily close neck cut and membrane perforations for the Boolean.
    # Mark the fans in a separate channel so they can be removed afterwards.
    ids,inv=np.unique(idx[np.r_[a,b]],return_inverse=True)
    graph=coo_matrix((np.ones(len(a)),tuple(inv.reshape(2,-1))),shape=(len(ids),)*2)
    num,label=connected_components(graph,directed=False)
    labels=label[inv[:len(a)]]
    centers=np.array([v[a[labels==i]].mean(0) for i in range(num)]).reshape(-1,3)
    faces=np.vstack([f,np.c_[b,a,len(v)+labels]])
    props=np.vstack([p,np.c_[centers,np.zeros((num,2)),np.full(num,-1)]])
    mesh=Mesh(props.astype('f'),faces.astype('uint32')).merge()
    s=Manifold(mesh)
    print(tag,s.status(),s.num_tri(),num,flush=True)
    assert s.num_tri()>0
    return s

source=root/'parts.glb'
s=trimesh.load(source,process=False)
body,wing=s.geometry['Body03'],s.geometry['Wing_R']
b=solid(body,0)
w=solid(wing,1)
head=solid(s.geometry['Head'],2)
merged=(b+head)+(w+w.mirror((1,0,0)))
out=merged.to_mesh()
print(merged.status(),merged.num_tri())
# Collapse position duplicates for the sculpt pass only. Material boundaries
# and texture coordinates stay independent through the export.
p=out.vert_properties.astype(float)
f=out.tri_verts
f=f[(p[f,5]>=0).all(1)]
v,idx=np.unique(p[:,:3],axis=0,return_inverse=True)
idx=idx.ravel()
is_body=p[:,5]==0
seam=np.intersect1d(idx[is_body],idx[p[:,5]==1])
neck=np.intersect1d(idx[is_body],idx[p[:,5]==2])
print('Shared neck vertices',len(neck))
if min(len(neck),len(seam))<4: raise ValueError('Missing socket contact. Check out/parts.glb and adjust fit.json')
seam=np.r_[seam,neck]
dist=cKDTree(v[seam]).query(v,distance_upper_bound=.09)[0]
def fade(t):
    t=np.clip(t,0,1)
    return 1-t*t*(3-2*t)
# Continue the descending neck into the cheek instead of pinching it
# between two separately tapered collars.
x,y,z=v.T.copy()
band=fade(np.abs(z-.375)/.065)
center=.064-.31*(z-.35)
v[:,0]=x*(1+.12*band+.17*fade(abs(z-.372)/.025))
v[:,1]=y+band*(.006+.17*(y-center))-.010*fade(np.abs(z-.408)/.054)*fade((y-.01)/.05)
# Carry the dorsal slope from the nape into the brow and lengthen
# the cervical section without scaling the head, teeth or eyes.
v[:,1]+=.008*fade(abs(z-.37)/.018)-.012*fade(abs(z-.395)/.041)
v[:,1]-=.014*fade(abs(z-.394)/.048)*(1-fade((y-.06)/.05))
v[:,1]+=.018*fade(abs(z-.39)/.047)*fade((y-.015)/.055)
v[:,2]+=.041*(1-fade((z-.27)/.10))
# Fair the silhouette through the back of the skull.
u=v[:,2]
v[:,1]+=(-.009*fade(abs(u-.378)/.065)+.014*fade(abs(u-.438)/.038))*(1-fade((v[:,1]-.038)/.051))
v[:,1]-=.014*fade(abs(u-.408)/.041)*fade((v[:,1]-.013)/.049)
# Round out the shallow vertical crease beneath the cheek so the
# hanging skin spans the joint in profile as well as from below.
mask=fade(abs(u-.414)/.035)*fade((v[:,1]-.032)/.059)
angle=np.arctan2(v[:,0],.053-v[:,1])
v[:,0]+=mask*.85*(.037*np.sin(angle)-v[:,0])
v[:,1]+=mask*.88*(.053-(.064+.19*(u-.414))*np.cos(angle)-v[:,1])
# Taper and round the cervical section. Keep the hanging folds under
# the jaw but take the excess volume out of the middle of the throat.
t=(1-fade((u-.24)/.095))*fade((u-.368)/.085)
v[:,0]*=1-.12*t
v[:,1]+=t*(.029*fade((v[:,1]-.016)/.103)-.006)
# In profile, carry the pectoral folds up into the throat. Compress
# the bag under the cheek without moving either jaw or the tongue.
throat=fade((v[:,1]-.002)/.066)
v[:,1]+=throat*(.023*fade(abs(u-.45)/.065)-.018*fade(abs(u-.295)/.066))
v[:,0]*=1-.108*(1-fade((u-.39)/.065))
# The wing fingers reach forward as far as the jaw in this bind pose.
# Restrict every cervical edit to the central axis.
v[:]=np.c_[x,y,z]+(v-np.c_[x,y,z])*fade((abs(x)-.065)/.04)[:,None]
# Crease the trailing web unevenly on either side while keeping
# the leading edge and the wrist load path intact.
outer=(1-fade((abs(x)-.245)/.22))*fade((z-.14)/.18)
v[:,1]+=outer*(.006*np.sin(56*x+25*z)+.002*np.sin(128*x+94*z))
v[:,2]+=outer*.008*np.sin(61*x+7*z)
# The frontal silhouette has a high breast at the base of the neck,
# a long oblique muscle to the elbow, and a web continuing down the ribs.
xx,yy,zz=v.T.copy()
span=abs(xx)
socket=fade((span-.068)/.138)*fade((abs(zz-.205)-.052)/.099)
cap=socket*(1-fade((yy-.060)/.083))
v[:,1]+=cap*(.006*fade(span/.094)-.009*fade(abs(span-.14)/.164))
v[:,1]-=.043*(1-fade((span-.032)/.23))*fade((span-.27)/.38)
v[:,1]-=.037*fade((zz-.105)/.138)*fade(abs(span-.072)/.145)*(1-fade((span-.031)/.047))
v[:,2]+=.022*cap*fade(abs(span-.068)/.112)
# Fill the deep notch where the web ended high on the flank.
v[:,2]-=.034*fade(abs(span-.079)/.060)*fade((zz-.127)/.079)*(1-fade((yy-.083)/.05))
# Trace the hand, trailing fingertips and leading spar in span.png
# projected onto the nose-tail axis. Spread the central rays while
# redistributing the chord without scaling the torso, hind legs or skull.
from scipy.interpolate import PchipInterpolator
def shape(values):
    return PchipInterpolator([0,.076,.133,.163,.315,.414,.52,.666,.81,.908],values)(span)
u=shape([0,.076,.168,.218,.36,.509,.616,.752,.839,.908])
depth=shape([1,1,.91,.88,.92,.99,1.08,1.12,1.14,1])
advance=shape([0,0,.026,.046,.063,.098,.108,.13,.175,.237])
v[:,0]=np.sign(xx)*np.where(span<.076,span,u)
v[:,2]=.235+(v[:,2]-.235)*depth+advance
# Let the chest fan into the underside of the humerus.
v[:,1]-=.018*fade(abs(span-.075)/.085)*fade((yy-.114)/.048)*fade(abs(zz-.205)/.12)
v[:,0]*=1+.12*fade(abs(span-.06)/.065)*fade(abs(zz-.194)/.12)*fade((yy-.115)/.058)
# Limit shoulder deformation to the upper torso. The thigh and
# loose chest skin underneath have overlapping span coordinates.
joint=np.maximum(1-fade((span-.077)/.028),1-fade((yy-.045)/.080))
rest=np.c_[xx,yy,zz]
v[:]=rest+joint[:,None]*(v-rest)
# Flank tapers into the web rather than a vertical wall.
v[:,0]*=1-.19*fade((yy-.035)/.082)*fade(abs(zz-.194)/.111)*fade((span-.072)/.045)

# Round the square upper corners of the neck and continue the
# hanging skin along the keel, leaving the jaw and teeth undisturbed.
neckBand=(1-fade((zz-.213)/.09))*fade((zz-.37)/.075)*fade((span-.044)/.029)
v[:,0]*=1-.15*neckBand*(1-fade((yy-.086)/.048))
v[:,1]-=.009*neckBand*fade((yy-.033)/.059)
# Frontal reference: a sloping leading edge over a much steeper
# axillary fold. Narrow the upper arm toward its elbow.
a=abs(v[:,0])
muscle=(1-fade((a-.052)/.09))*fade((a-.207)/.108)
v[:,1]+=(.135-v[:,1])*.52*muscle
v[:,1]-=.024*fade(abs(a-.078)/.074)*fade((v[:,1]-.081)/.074)*(1-fade((yy-.044)/.064))
v[:,2]-=.038*fade(abs(a-.088)/.095)*fade((v[:,2]-.126)/.105)*(1-fade((yy-.062)/.061))
# Lateral folds running off the lower jaw break up the smooth neck.
mask=neckBand*fade((v[:,1]-.07)/.05)
groove=np.sin(zz*328-yy*97+2.6*np.sin(yy*48+zz*66)+xx*18)
v[:,0]*=1+.026*mask*groove
v[:,1]+=.00094*mask*groove
strength=fade((dist-.003)/.042)
# Relax the rigid shoulder ridge and rebuild a rounded muscle over the joint.
a,b=idx[f[:,[0,1,1,2,2,0]]].reshape(-1,2).T
adj=coo_matrix((np.ones(len(a)),(a,b)),shape=(len(v),)*2).tocsr()
adj=adj.multiply((1/np.maximum(np.asarray(adj.sum(axis=1)),1))).tocsr()
active=np.where(strength>0)[0]
lap=adj[active]
for _ in range(84):
    v[active]+=(lap@v-v[active])*(strength[active,None]*.60)
def normals():
    n=np.zeros_like(v)
    i,j,k=idx[f].T
    c=np.cross(v[j]-v[i],v[k]-v[i])
    for ix in [i,j,k]:
        np.add.at(n,ix,c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
n=normals()
for _ in range(9):
    n[active]=lap@n
    n[active]/=np.maximum(np.linalg.norm(n[active],axis=1,keepdims=True),1.e-9)
v+=n*strength[:,None]*np.where(z[:,None]>.32,.0016,.003)
# Worn low scutes catch light along the spine. Displace welded
# points only and avoid contact with the saddle and the face.
sx,sy,sz=v.T.copy()
band=fade(abs(sx)/.032)*(1-fade((sy-.10)/.042))*fade((sz-.365)/.072)*(1-fade((sz+.02)/.11))*(1-fade((.048-abs(sz-.189))/.028))
phase=sz*565+1.6*np.sin(sz*119)+abs(sx)*176
ridge=(.5+.5*np.cos(phase))**3
v+=n*(band*ridge*(.0011+.0026*fade(abs(sx)/.009)))[:,None]
n=normals()
for _ in range(10):
    n[active]+=(lap@n-n[active])*strength[active,None]*.72
n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1.e-12)
print('Shared shoulder vertices',len(seam)-len(neck))
for tag,name in enumerate(['body','wing','head']):
    faces=f[p[f[:,0],5]==tag]
    ids,remap=np.unique(faces.ravel(),return_inverse=True)
    loc=idx[ids]
    attr=np.c_[v[loc],n[loc],p[ids,3:5],np.minimum(.1,dist[loc])]
    assert np.isfinite(attr).all()
    attr.astype('<f4').tofile(root/(name+'.verts'))
    remap.astype('<u4').tofile(root/(name+'.faces'))

