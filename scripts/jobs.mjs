import {cacheKey} from './generate.mjs'
import {fork} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,mkdirSync,writeFileSync,unlinkSync,openSync,closeSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const localPython=resolve('out/python',process.platform==='win32'?'Scripts/python.exe':'bin/python')
const names=['body','head','wing']
const max=64*1024*1024
const read=async req=>{
 const chunks=[]
 let size=0
 for await(const chunk of req){
  if((size+=chunk.length)>max)throw Error('Up to 64 MB per build.')
  chunks.push(chunk)
 }
 return Buffer.concat(chunks)
}
const inspect=()=>names.map(name=>({name,model:existsSync('input/'+name+'.glb'),image:existsSync('input/'+name+'.png')}))
export function jobs(){
 let state={stage:'idle'},busy=false
 return async (req,res,host)=>{
  const reply=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
  if(req.method==='GET')return reply(200,{...state,inputs:inspect()})
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-dragon']!=='build')return reply(403,{})
  if(busy)return reply(409,{error:'Build in progress.'})
  busy=true
  let lock,fd
  const release=()=>{busy=false;if(fd!==undefined){closeSync(fd);unlinkSync(lock);fd=undefined}}
  try{
   const custom=req.headers['x-source']==='images'
   const paid=req.headers['x-credits']==='approved'
   const inputs=inspect()
   const files={}
   if(custom){
    const type=req.headers['content-type']||''
    if(!type.startsWith('multipart/form-data;'))throw Error('Choose three images.')
    const data=await new Response(await read(req),{headers:{'Content-Type':type}}).formData()
    for(const n of names){
     const f=data.get(n)
     if(!f?.size||f.size>20*1024*1024)throw Error('Choose three PNGs up to 20 MB each.')
     const b=Buffer.from(await f.arrayBuffer())
     if(b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Use PNG images.')
     files[n+'.png']=b
    }
   }else{
    for(const x of inputs){
     if(!x.model&&!x.image)throw Error('Missing '+x.name+'. Choose three PNGs.')
     const f=x.name+(x.model?'.glb':'.png')
     files[f]=readFileSync('input/'+f)
    }
   }
   const fit=readFileSync('fit.json')
   const h=createHash('sha256').update(fit).update(process.env.TRIPO_MODEL||'default')
   for(const [name,b] of Object.entries(files))h.update(name).update(createHash('sha256').update(b).digest())
   const id=h.digest('hex').slice(0,24),cwd=resolve('out/builds',id)
   mkdirSync(cwd+'/input',{recursive:true});mkdirSync(cwd+'/out',{recursive:true})
   lock=cwd+'/active'
   fd=openSync(lock,'wx')
   const cache=resolve('out/models')
   for(const name of names){
    if(!files[name+'.png'])continue
    const saved=cache+'/'+cacheKey(name,files[name+'.png'])+'.glb'
    if(existsSync(saved))files[name+'.glb']=readFileSync(saved)
   }
   const missing=names.filter(n=>!files[n+'.glb']&&!existsSync(cwd+'/input/'+n+'.glb'))
   if(missing.length&&!paid)throw Error('Approve Tripo generation and export first.')
   for(const [name,b] of Object.entries(files))writeFileSync(cwd+'/input/'+name,b)
   writeFileSync(cwd+'/fit.json',fit)
   state={stage:'starting',id,started:Date.now(),missing}
   const child=fork(fileURLToPath(new URL('./create.mjs',import.meta.url)),paid?['--paid']:[],{cwd,windowsHide:true,execArgv:[],env:{...process.env,DRAGON_CACHE:cache,PYTHON:process.env.PYTHON||(existsSync(localPython)?localPython:"python")}})
   child.on('message',m=>{state={...state,link:undefined,...m}})
   child.once('error',()=>{state.stage='error'})
   child.once('close',code=>{
    const ok=code===0&&state.stage==='verified'
    state={...state,link:undefined,finished:Date.now(),failedAt:ok?undefined:state.stage,stage:ok?'ready':'error'}
    release()
   })
   reply(202,state)
  }catch(e){release();reply(400,{error:e.code?'Check the input folder or another active build.':e.message})}
 }
}
