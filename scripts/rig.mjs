import {sizeDragon} from './size.mjs'
import fs from 'node:fs'
import {MeshoptSimplifier as S} from 'meshoptimizer'
await S.ready
const root='out/'
const src=fs.readFileSync(root+'flight.glb'),end=20+src.readUInt32LE(12)
const g=JSON.parse(src.subarray(20,end)),bin=src.subarray(end+8)
const buffers=g.bufferViews.map(v=>bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength))
// Recalculate dimensions after LOD generation and include the armature.
if(g.nodes.at(-1).name==='DragonMetres')g.scenes[0].nodes=g.nodes.pop().children
const joints=[],points=[]
function bone(name,p,parent){
 const o=points[parent]||[0,0,0],node={name:'V_'+name,translation:p.map((x,i)=>x-o[i])}
 const id=g.nodes.push(node)-1
 if(parent!=null)(g.nodes[joints[parent]].children??=[]).push(id)
 else g.scenes[0].nodes.push(id)
 points.push(p)
 return joints.push(id)-1
}
const base=bone('Root',[0,0,0])
const hip=bone('Hips',[0,.1,.132],base)
function chain(name,list,parent=base){
 return list.map((p,i)=>parent=bone(name+i,p,parent))
}
const neck=chain('Neck',[[0,.106,.24],[0,.099,.302],[0,.08,.36],[0,.067,.417]])
const jaw=bone('Jaw',[0,.054,.472],neck.at(-1))
const spine=chain('Tail',Array.from({length:9},(_,i)=>[0,.108,.023-i*.055]),hip)
const sides=[-1,1].map(s=>({
 wing:chain('Wing'+(s<0?'L':'R'),[[.058,.136,.217],[.192,.15,.25],[.361,.162,.305],[.61,.145,.372],[.773,.135,.438]].map(([x,y,z])=>[x*s,y,z])),
 leg:bone(s<0?'LegL':'LegR',[s*.046,.073,.06],hip)
}))
function add(data,type,size,componentType=5126){
 const bufferView=g.bufferViews.push({buffer:0})-1
 buffers.push(Buffer.from(data.buffer,data.byteOffset,data.byteLength))
 return g.accessors.push({bufferView,type,count:data.length/size,componentType})-1
}
const ibm=new Float32Array(points.flatMap(([x,y,z])=>[1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1]))
g.skins=[{joints,skeleton:joints[0],inverseBindMatrices:add(ibm,'MAT4',16)}]
for(const node of g.nodes)if(node.mesh!=null)node.skin=0
function smooth(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
function weights(x,y,z){
 const {wing,leg}=sides[+(x>0)],a=Math.abs(x)
 const map=new Map([[base,1]])
 function mix(id,t){
  if(t<=0)return
  if(t===1)map.clear()
  else for(const [k,v] of map)map.set(k,v*(1-t))
  map.set(id,t)
 }
 // Evaluate in shared bind space, including across material and UV splits.
 if(z>.2){
  neck.forEach((id,i)=>mix(id,smooth(.202+i*.061,.282+i*.061,z)))
  mix(jaw,smooth(.452,.488,z)*smooth(.055,.041,y))
 }else{
  mix(hip,smooth(.188,.054,z))
  spine.forEach((id,i)=>mix(id,smooth(.063-i*.055,-.017-i*.055,z)))
  mix(leg,smooth(-.142,-.065,z)*smooth(.13,.05,z)*smooth(.089,.043,y)*smooth(.013,.032,a))
 }
 // Spread shoulder rotation gradually across the dorsal muscles. Keep the
 // sternum, saddle and flank stable when the wing folds around the wrist.
 const dorsal=smooth(.069,.139,y)*smooth(.066,.14,z)*(1-smooth(.25,.32,z))
 const rootWeight=smooth(.072,.124,a)
 mix(wing[0],(rootWeight+(smooth(.012,.139,a)-rootWeight)*dorsal)*smooth(-.02,.08,z))
 for(let i=1;i<5;i++){
  const p=points[wing[i]],r=i===1?.088:.114
  mix(wing[i],smooth(Math.abs(p[0])-r,Math.abs(p[0])+r,a))
 }
 const w=[...map].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const total=w.reduce((s,v)=>s+v[1],0)
 return w.map(([k,v])=>[k,v/total])
}
// A single deformation field for both sides of each material boundary.
// Raise the web over the ribs and taper the front shoulder cap into the neck.
function shoulderHeight(x,y,z){
 const span=Math.abs(x)
 const back=smooth(.064,.168,z)*smooth(.321,.245,z)
 const sling=smooth(.012,.065,span)*smooth(.202,.104,span)
 const top=.175-.04*smooth(.018,.155,span)-.044*smooth(.215,.082,z)
 const amount=back*sling*smooth(.023,.090,y)
 return y+.64*(top-y)*amount
}
function sculpt(v,n){
 const h=.0001
 for(let i=0;i<v.length;i+=3){
  const x=v[i],y=v[i+1],z=v[i+2]
  if(Math.abs(x)>.226||y<.017||z<.043||z>.323)continue
  v[i+1]=shoulderHeight(x,y,z)
  // Inverse transpose of the local deformation, retaining the shared
  // smooth normals even where mesh simplification changed triangle areas.
  const dx=(shoulderHeight(x+h,y,z)-shoulderHeight(x-h,y,z))/(2*h)
  const dy=(shoulderHeight(x,y+h,z)-shoulderHeight(x,y-h,z))/(2*h)
  const dz=(shoulderHeight(x,y,z+h)-shoulderHeight(x,y,z-h))/(2*h)
  if(dy<=0)throw Error('Inverted shoulder')
  const b=n[i+1]/dy,a=n[i]-dx*b,c=n[i+2]-dz*b
  const u=(mantle(x+h,v[i+1],z)-mantle(x-h,v[i+1],z))/(2*h)
  const r=(mantle(x,v[i+1]+h,z)-mantle(x,v[i+1]-h,z))/(2*h)
  const t=(mantle(x,v[i+1],z+h)-mantle(x,v[i+1],z-h))/(2*h)
  const nz=c/t,nx=a-u*nz,ny=b-r*nz
  const size=Math.hypot(nx,ny,nz)||1
  v[i+2]=mantle(x,v[i+1],z)
  n.set([nx/size,ny/size,nz/size],i)
 }
}
// Fan the elevated leading edge back over the ribs. This shear fills
// the channel alongside the rider without moving the spine or elbow.
function mantle(x,y,z){
 return z-.031*smooth(.008,.066,Math.abs(x))*smooth(.206,.084,Math.abs(x))
  *smooth(.043,.123,y)*smooth(.045,.15,z)*smooth(.32,.259,z)
}
const patches=[]
// Area weighting prevents the dense boolean cut from dominating the smooth normals.
function fairShoulder(){
 const bins=new Map(),cell=.048
 const id=(x,y,z)=>Math.floor(x/cell)*10000+Math.floor(y/cell)*100+Math.floor(z/cell)
 for(const {v,faces} of patches){
  for(let i=0;i<faces.length;i+=3){
   const a=3*faces[i],b=3*faces[i+1],c=3*faces[i+2]
   const x=(v[a]+v[b]+v[c])/3,y=(v[a+1]+v[b+1]+v[c+1])/3,z=(v[a+2]+v[b+2]+v[c+2])/3
   if(Math.abs(x)>.23||y<.01||z<.035||z>.37)continue
   const u=v[b]-v[a],w=v[b+1]-v[a+1],t=v[b+2]-v[a+2]
   const j=v[c]-v[a],k=v[c+1]-v[a+1],l=v[c+2]-v[a+2]
   const nx=w*l-t*k,ny=t*j-u*l,nz=u*k-w*j
   const key=id(x,y,z),list=bins.get(key)??[]
   list.push({x,y,z,nx,ny,nz,area:Math.hypot(nx,ny,nz)})
   bins.set(key,list)
  }
 }
 for(const {v,n} of patches)for(let i=0;i<v.length;i+=3){
  const x=v[i],y=v[i+1],z=v[i+2],a=Math.abs(x)
  const mask=smooth(.008,.04,a)*smooth(.18,.10,a)*smooth(.043,.106,y)*smooth(.025,.109,z)*smooth(.308,.257,z)
  if(!mask)continue
  const key=id(x,y,z)
  let nx=0,ny=0,nz=0,d=0,total=0
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)for(let l=-1;l<=1;l++){
   const list=bins.get(key+j*10000+k*100+l)
   if(!list)continue
   for(const p of list){
    const dx=p.x-x,dy=p.y-y,dz=p.z-z
    const r=1-(dx*dx+dy*dy+dz*dz)/(cell*cell)
    if(r<=0||p.nx*n[i]+p.ny*n[i+1]+p.nz*n[i+2]<-.15*p.area)continue
    const f=r*r
    nx+=p.nx*f;ny+=p.ny*f;nz+=p.nz*f
    d+=f*(dx*p.nx+dy*p.ny+dz*p.nz)
    total+=p.area*f
   }
  }
  if(!total)continue
  const len=Math.hypot(nx,ny,nz)||1
  for(let k=0;k<3;k++){
   const unit=[nx,ny,nz][k]/len
   v[i+k]-=.28*mask*unit*d/total
   n[i+k]+=.94*mask*(unit-n[i+k])
  }
  // Guide the upper surface into a convex scapula, leaving the
  // underside free to fold independently during the recovery stroke.
  const blend=.91*mask*smooth(.05,.103,y)*smooth(-.68,.17,n[i+1]-.65*n[i+2])
  const dir=[Math.sign(x)*.22,.95,-.58*smooth(.225,.084,z)]
  for(let k=0;k<3;k++)n[i+k]+=blend*(dir[k]-n[i+k])
  const norm=Math.hypot(n[i],n[i+1],n[i+2])||1
  for(let k=0;k<3;k++)n[i+k]/=norm
 }
}
for(const m of g.meshes){
 const {attributes:a,indices}=m.primitives[0]
 const read=(id,T=Float32Array)=>new T(buffers[g.accessors[id].bufferView].buffer,buffers[g.accessors[id].bufferView].byteOffset,g.accessors[id].count*({VEC2:2,VEC3:3,SCALAR:1}[g.accessors[id].type]))
 const pos=read(a.POSITION),idx=read(indices,Uint32Array)
 const [faces,error]=S.simplify(idx,pos,3,Math.floor(idx.length/3*.18)*3,.003,['LockBorder'])
 const [remap,n]=S.compactMesh(faces)
 console.log(m.name,n,faces.length/3,error)
 function replace(id,data,count){
  const u=g.accessors[id]
  buffers[u.bufferView]=Buffer.from(data.buffer,data.byteOffset,data.byteLength)
  u.count=count
  if(id!==a.POSITION){delete u.min;delete u.max}
 }
 replace(indices,faces,faces.length)
 for(const id of Object.values(a)){
  const src=read(id),stride=src.length/(pos.length/3),dst=new Float32Array(n*stride)
  for(let i=0;i<remap.length;i++)if(remap[i]<n)dst.set(src.subarray(i*stride,i*stride+stride),remap[i]*stride)
  replace(id,dst,n)
 }
 const v=read(a.POSITION),j=new Uint8Array(n*4),w=new Float32Array(n*4)
 const normals=read(a.NORMAL)
 sculpt(v,normals)
 patches.push({v,n:normals,faces,a,j,w})
}
fairShoulder()
for(const {v,a,j,w} of patches){
 const n=v.length/3
 const ac=g.accessors[a.POSITION]
 ac.min=[Infinity,Infinity,Infinity];ac.max=ac.min.map(x=>-x)
 for(let i=0;i<n;i++){
  for(let k=0;k<3;k++){
   ac.min[k]=Math.min(ac.min[k],v[3*i+k]);ac.max[k]=Math.max(ac.max[k],v[3*i+k])
  }
  weights(...v.subarray(3*i,3*i+3)).forEach(([id,t],k)=>{j[i*4+k]=id;w[i*4+k]=t})
 }
 a.JOINTS_0=add(j,'VEC4',4,5121)
 a.WEIGHTS_0=add(w,'VEC4',4)
}
sizeDragon(g)
let len=0
const blocks=[]
buffers.forEach((b,i)=>{
 const view=g.bufferViews[i]
 view.byteOffset=len;view.byteLength=b.length
 const pad=Buffer.alloc((4-b.length%4)%4)
 blocks.push(b,pad);len+=b.length+pad.length
})
g.buffers[0].byteLength=len
const j=Buffer.from(JSON.stringify(g)),json=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)])
const h=Buffer.alloc(20),tail=Buffer.alloc(8)
h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length+len,8);h.writeUInt32LE(json.length,12);h.write('JSON',16)
tail.writeUInt32LE(len);tail.write('BIN',4)
fs.writeFileSync(root+'rig.glb',Buffer.concat([h,json,tail,...blocks]))





