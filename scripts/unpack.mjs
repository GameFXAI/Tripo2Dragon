import {MeshoptDecoder} from 'meshoptimizer'
import {readFile,writeFile} from 'node:fs/promises'
await MeshoptDecoder.ready
for(const f of process.argv.slice(2)){
 const dir='out/'
 const b=await readFile('input/'+f+'.glb')
 const end=20+b.readUInt32LE(12)
 const g=JSON.parse(b.subarray(20,end)),bin=b.subarray(end+8)
 const chunks=[]
 let offset=0
 for(const v of g.bufferViews){
  const c=v.extensions?.EXT_meshopt_compression
  let data
  if(c){
   data=Buffer.alloc(c.count*c.byteStride)
   MeshoptDecoder.decodeGltfBuffer(data,c.count,c.byteStride,bin.subarray(c.byteOffset||0,(c.byteOffset||0)+c.byteLength),c.mode,c.filter)
   delete v.extensions.EXT_meshopt_compression
   if(!Object.keys(v.extensions).length)delete v.extensions
  }else data=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
  v.buffer=0;v.byteOffset=offset
  const pad=Buffer.alloc((4-data.length%4)%4)
  chunks.push(data,pad);offset+=data.length+pad.length
 }
 g.buffers=[{byteLength:offset}]
 for(const key of ['extensionsRequired','extensionsUsed']){
  g[key]=g[key]?.filter(x=>x!=='EXT_meshopt_compression')
  if(!g[key]?.length)delete g[key]
 }
 const j=Buffer.from(JSON.stringify(g)),json=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)])
 const h=Buffer.alloc(20),tail=Buffer.alloc(8)
 h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length+offset,8);h.writeUInt32LE(json.length,12);h.write('JSON',16)
 tail.writeUInt32LE(offset);tail.write('BIN',4)
 await writeFile(dir+f+'-plain.glb',Buffer.concat([h,json,tail,...chunks]))
 console.log(f,g.extensionsRequired,g.accessors[0])
}
