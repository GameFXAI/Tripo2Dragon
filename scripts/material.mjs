import {sizeDragon} from './size.mjs'
/** Bake a continuous object-space shoulder material into the GLB's two UV sets. */
import fs from 'node:fs'
import {PNG} from 'pngjs'
const root='out/'
const src=fs.readFileSync(root+'parts.glb')
const end=20+src.readUInt32LE(12)
const g=JSON.parse(src.subarray(20,end)),bin=src.subarray(end+8)
const buffers=g.bufferViews.map(v=>bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength))
const clamp=x=>Math.max(0,Math.min(x,1))
function fade(x){x=clamp(x);return 1-x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t
function hash(i,j,k){
 let v=Math.imul(i,15485863)^Math.imul(j,32452843)^Math.imul(k,86028121)
 v=Math.imul(v^(v>>>16),0x7feb352d)
 return ((v^(v>>>15))>>>0)/4294967296
}
// A field of irregular overlapping pebble scales in anatomical coordinates.
// Both sides of the socket sample this same field, independent of UV islands.
function grain(x,y,z){
 x=x*380+1.3*Math.sin(z*45);y*=370;z*=280
 let d=4,next=4,h=0
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(let c=k-1;c<=k+1;c++){
  const r=hash(a,b,c)
  const l=(x-a-.1-.8*r)**2+(y-b-.1-.8*hash(c,b,a+41))**2+(z-c-.1-.8*hash(b,c,a+12))**2
  if(l<d){next=d;d=l;h=r}else if(l<next)next=l
 }
 return (h-.5)*16+6-15*fade((next-d)*6)-6*d
}
for(const [part,mi] of [['body',0],['wing',2],['head',1]]){
 const wing=mi===2,head=mi===1
 const raw=fs.readFileSync(root+part+'.verts'),ib=fs.readFileSync(root+part+'.faces')
 const v=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4),f=new Uint32Array(ib.buffer,ib.byteOffset,ib.length/4)
 for(let k=7;k<v.length;k+=9)v[k]=1-v[k]
 const prim=g.meshes[mi].primitives[0],mat=g.materials[prim.material]
 const index=g.images[g.textures[mat.pbrMetallicRoughness.baseColorTexture.index].source].bufferView
 const img=PNG.sync.read(buffers[index].subarray(0,buffers[index].lastIndexOf('IEND')+8)),{width:w,height:h,data}=img
 const used=new Uint8Array(w*h),edge=new Uint8Array(w*h)
 function shade(px,x,y,z,d){
  const u=Math.abs(x)
  const seam=fade(d/(z>.32&&!wing?.022:.033))
  edge[px]=Math.round(255*fade(d/.012))
  const blend=wing?fade((u-.085)/.26):fade(d/(head?.043:.064))
  if(blend<.001)return
  const a=px*4
  const variation=grain(u,y,z)+4*Math.sin(u*115+y*57)*Math.sin(z*151-y*92)+2*Math.sin(z*440+x*80)
  for(let c=0;c<3;c++){
   const ref=[89,86,73][c]
   const old=data[a+c]
   const tinted=wing?ref+(old-[63,59,47][c])*.74:ref+(old-(head?[79,74,60]:[96,91,78])[c])*.77
   const target=mix(tinted,ref,.97*seam)+variation*(wing?1.12:1)
   data[a+c]=Math.max(0,Math.min(255,Math.round(mix(old,target,blend))))
  }
  used[px]=1
 }
 for(let i=0;i<f.length;i+=3){
  const a=f[i]*9,b=f[i+1]*9,c=f[i+2]*9
  if(wing?(v[a]<0||Math.min(v[a],v[b],v[c])>.345):Math.min(v[a+8],v[b+8],v[c+8])>.064)continue
  const x=v[a+6]*w-.5,y=v[a+7]*h-.5,X=v[b+6]*w-.5,Y=v[b+7]*h-.5,U=v[c+6]*w-.5,V=v[c+7]*h-.5
  const det=(Y-V)*(x-U)+(U-X)*(y-V)
  if(Math.abs(det)<1e-8)continue
  for(let j=Math.max(0,Math.ceil(Math.min(y,Y,V)));j<=Math.min(h-1,Math.max(y,Y,V));j++)
  for(let k=Math.max(0,Math.ceil(Math.min(x,X,U)));k<=Math.min(w-1,Math.max(x,X,U));k++){
   const l=((Y-V)*(k-U)+(U-X)*(j-V))/det,m=((V-y)*(k-U)+(x-U)*(j-V))/det,n=1-l-m
   if(Math.min(l,m,n)<-1e-5||used[j*w+k])continue
   const field=t=>l*v[a+t]+m*v[b+t]+n*v[c+t]
   shade(j*w+k,field(0),field(1),field(2),field(8))
  }
 }
 // Pad the UV borders to keep mipmap filtering from reintroducing a dark line.
 for(let pass=1;pass<=5;pass++)for(let i=w;i<used.length-w;i++){
  if(used[i]!==pass)continue
  for(const j of [i-1,i+1,i-w,i+w])if(!used[j]){
   used[j]=pass+1;edge[j]=edge[i]
   data.writeUInt32LE(data.readUInt32LE(4*i),4*j)
  }
 }
 buffers[index]=PNG.sync.write(img,{colorType:2,deflateLevel:3})
 // Tangent frames change at the UV split. Fade both normal maps to
 // the shared geometric normal at the center of the shoulder transition.
 const ni=g.images[g.textures[mat.normalTexture.index].source].bufferView
 const normal=PNG.sync.read(buffers[ni].subarray(0,buffers[ni].lastIndexOf('IEND')+8))
 if(normal.width!==w||normal.height!==h)throw Error('Expected aligned normal map')
 for(let j=0;j<edge.length;j++)if(edge[j]){
  const t=edge[j]/255
  for(let k=0;k<3;k++)normal.data[4*j+k]=Math.round(mix(normal.data[4*j+k],k===2?255:128,t))
 }
 buffers[ni]=PNG.sync.write(normal,{colorType:2,deflateLevel:3})
 mat.pbrMetallicRoughness.baseColorFactor=[.665,.8,.745,1]
 mat.pbrMetallicRoughness.metallicFactor=.15
 mat.pbrMetallicRoughness.roughnessFactor=wing ? .945 : 1
 mat.normalTexture.scale=wing ? .68 : head ? .96 : .88
 const ids=[prim.attributes.POSITION,prim.attributes.NORMAL,prim.attributes.TEXCOORD_0]
 for(const [ch,id] of ids.entries()){
  const acc=g.accessors[id],size=ch===2?2:3
  const out=new Float32Array(v.length/9*size)
  acc.count=v.length/9
  const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
  for(let j=0;j<acc.count;j++)for(let k=0;k<size;k++){
   const x=out[j*size+k]=v[9*j+ch*3+k]
   min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x)
  }
  acc.min=min.slice(0,size);acc.max=max.slice(0,size)
  buffers[acc.bufferView]=Buffer.from(out.buffer)
 }
 const ind=g.accessors[prim.indices]
 ind.count=f.length;ind.max=[v.length/9-1];ind.min=[0]
 buffers[ind.bufferView]=ib
 console.log(part,f.length/3,'triangles')
}
g.nodes=g.nodes.slice(0,2)
g.scenes[0].nodes=[0,1]
g.meshes[2].name='Joined wings'
g.nodes.push({mesh:2,name:'Joined wings'})
g.scenes[0].nodes.push(2)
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
fs.writeFileSync(root+'flight.glb',Buffer.concat([h,json,tail,...blocks]))


