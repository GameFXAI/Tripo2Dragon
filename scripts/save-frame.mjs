import {mkdirSync,writeFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
export async function saveFrame(req,res,host){
 if(req.method!=='POST'||req.headers.origin!=='http://'+host||!['image/png','image/jpeg'].includes(req.headers['content-type'])){res.writeHead(403);res.end();return}
 try{
  let size=0
  const chunks=[]
  for await(const b of req){
   if((size+=b.length)>8000000)throw Error()
   chunks.push(b)
  }
  const bytes=Buffer.concat(chunks)
  const jpeg=bytes.subarray(0,3).toString('hex')==='ffd8ff'
  if(!jpeg&&bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error()
  mkdirSync('out/captures',{recursive:true})
  const name=Date.now()+'-'+randomUUID()+(jpeg?'.jpg':'.png')
  writeFileSync('out/captures/'+name,bytes,{flag:'wx'})
  res.end(name)
 }catch{res.writeHead(400);res.end()}
}
