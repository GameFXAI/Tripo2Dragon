import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
export async function saveTake(req,res,dir,port){
 const host='127.0.0.1:'+port
 if(req.method!=='POST'||req.headers.host!==host||req.headers.origin!=='http://'+host||
  req.headers['content-type']!=='application/octet-stream'){
  res.writeHead(403);res.end();return
 }
 const size=Number(req.headers['content-length'])
 if(!Number.isSafeInteger(size)||size<32||size>256*1024*1024){res.writeHead(413);res.end();return}
 try{
  const parts=[]
  for await(const data of req)parts.push(data)
  const b=Buffer.concat(parts)
  if(b.length!==size||b.readUInt32LE(0)!==0x32443254||b.readUInt32LE(12)!==60||
   b.readUInt32LE(8)<31||(size-16)%(b.readUInt32LE(8)*4))throw Error('Bad take')
  await mkdir(dir,{recursive:true})
  const file='flight-'+new Date().toISOString().replaceAll(':','-')+'.t2d'
  await writeFile(join(dir,file),b,{flag:'wx'})
  res.writeHead(201,{'Content-Type':'text/plain'});res.end(file)
 }catch{res.writeHead(400);res.end()}
}
