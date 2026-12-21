import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {createInterface as readline} from 'node:readline/promises'
import {connect,tool} from './tripo.mjs'
const sizes={body:550000,head:400000,wing:190000}
import {pathToFileURL} from 'node:url'
const settings=part=>({family:'hd',model_version:process.env.TRIPO_MODEL||'v3.5-20261108',texture:true,texture_quality:'detailed',geometry_quality:'detailed',pbr:true,face_limit:sizes[part]})
export function cacheKey(part,bytes){
 return 't2d-'+part+'-'+createHash('sha256').update(bytes).update(JSON.stringify(settings(part))).digest('hex').slice(0,28)
}
export function prepare(part,dry=false,folder='out'){
if(!Object.hasOwn(sizes,part))throw Error('Choose body, head or wing')
const target='input/'+part+'.glb',source='input/'+part+'.png'
const args=settings(part)
console.log(source,'→',target,args)
if(dry)return
if(fs.existsSync(target))throw Error('Archive the existing GLB first')
const bytes=fs.readFileSync(source)
if(bytes.readUInt32BE(0)!==0x89504e47)throw Error('Expected PNG')
const key=cacheKey(part,bytes)
fs.mkdirSync(folder,{recursive:true})
const file=folder+'/'+key+'.json'
const job=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{}
const save=()=>fs.writeFileSync(file,JSON.stringify(job))
return async function submit(){
async function poll(task_id){
 for(let attempt=0;attempt<120;attempt++){
  const {task}=await tool('get_model_task_progress',{task_id})
  console.log(part,task.status,task.progress??'')
  if(['failed','failure','cancelled','canceled','timeout','expired'].includes(task.status))throw Error('Task ended '+task.status)
  if(['success','succeeded','complete','completed'].includes(task.status))return (await tool('get_model_task',{task_id})).task
  await wait(12000)
 }
 throw Error('Timed out. Re-run the same command to resume.')
}
if(!job.generation){
 const grant=await tool('create_image_upload_grant',{content_type:'image/png',size_bytes:bytes.length})
 const g=grant.upload_grant||grant.data||grant
 if(!g.upload_url.startsWith('https://'))throw Error('Invalid upload URL')
 const response=await fetch(g.upload_url,{method:'PUT',body:bytes,headers:g.required_headers,redirect:'error'})
 if(!response.ok)throw Error('Upload failed '+response.status)
 job.generation=(await tool('image_to_model',{...args,image_key:g.object_key,idempotency_key:key})).task.task_id;save()
}
if(!job.export){
 const source_model_id=(await poll(job.generation)).model_ids[0]
 job.export=(await tool('export_model',{source_model_id,name:part,texture_size:4096,format:'glb',pack_uv:false,idempotency_key:key+'-export'})).task.task_id;save()
}
const {export_id}=await poll(job.export)
const info=await tool('get_model_export',{export_id})
const url=(info.export||info.model_export||info).download_url
if(!url?.startsWith('https://'))throw Error('No signed link')
const r=await fetch(url,{signal:AbortSignal.timeout(300000)})
if(!r.ok)throw Error('Download failed '+r.status)
const model=Buffer.from(await r.arrayBuffer())
if(model.toString('ascii',0,4)!=='glTF')throw Error('Expected a binary glTF')
if(folder!=='out'){
 const tmp=folder+'/'+key+'.'+process.pid+'.tmp'
 fs.writeFileSync(tmp,model)
 fs.renameSync(tmp,folder+'/'+key+'.glb')
}
fs.writeFileSync(target,model,{flag:'wx'})
console.log('Saved',target)


}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [part,...flags]=process.argv.slice(2)
 const submit=prepare(part,flags.includes('--dry-run'))
 if(!submit)process.exit(0)
if(!flags.includes('--submit')){
 const io=readline({input:process.stdin,output:process.stdout})
 const accept=await io.question('Send this PNG to Tripo and spend credits on generation/export? Type yes to proceed. ')
 io.close()
 if(accept.trim()!=='yes')process.exit(0)
}
await connect()
await submit()
}
