import {Quaternion} from 'three'
const rate=60
const magic=0x32443254
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
const hash=s=>[...s].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261)
export function flightDeck({camera,dragon,bones,position,read,write,notify=console.warn,autoSave=false}){
 const nodes=[camera,dragon,...bones],signature=hash(bones.map(n=>n.name).join('|'))
 const width=read().length,stride=4+width+nodes.length*7
 const q=new Quaternion()
 let playing=false,snapshot,frames,tick=0,chunk,used=0,part=0,id,db,error=false
 const status=()=>({recording:!!id,playing,id,seconds:tick/rate,saved:!!db&&!error})
 function fail(e){if(!error)notify('Recorder storage unavailable. Export before closing.');error=true;console.warn(e)}
 const ready=(async()=>{
  const r=indexedDB.open('Tripo2Dragon-Takes',1)
  r.onupgradeneeded=()=>{r.result.createObjectStore('chunks');r.result.createObjectStore('takes')}
  db=await request(r)
 })().catch(fail)
 function pack(row,k){
  position.toArray(row,k);row[k+3]=camera.fov;row.set(read(),k+4)
  k+=4+width
  for(const node of nodes){
   node.position.toArray(row,k);node.quaternion.toArray(row,k+3);k+=7
  }
 }
 function restore(row,k,j,f){
  const at=i=>row[k+i]*(1-f)+row[j+i]*f
  position.set(at(0),at(1),at(2));camera.fov=at(3);camera.updateProjectionMatrix()
  for(let i=4+width,n=0;n<nodes.length;n++,i+=7){
   nodes[n].position.set(at(i),at(i+1),at(i+2))
   nodes[n].quaternion.fromArray(row,k+i+3).slerp(q.fromArray(row,j+i+3),f)
  }
  write(Array.from({length:width},(_,i)=>at(i+4)))
 }
 let recent=[]
 function flush(){
  if(!used)return
  const data=chunk.slice(0,used),key=id,index=part++,count=tick
  recent.push(data);used=0
  ready.then(()=>{
   if(!db)return
   const tx=db.transaction(['chunks','takes'],'readwrite')
   tx.objectStore('chunks').put(data,[key,index])
   tx.objectStore('takes').put({id:key,count,signature,parts:index+1},key)
   tx.onabort=()=>fail(tx.error)
   tx.oncomplete=()=>{if(key===id&&recent.length>4)recent[index]=null}
  }).catch(fail)
 }
 function start(){
  if(playing||id)return
  id=new Date().toISOString();tick=part=used=0;recent=[];frames=null
  chunk=new Float32Array(stride*rate*2)
 }
 function capture(){
  if(!id)return
  pack(chunk,used);used+=stride;tick++
  if(used===chunk.length)flush()
 }
 function stop(){
  if(!id)return
  const key=id,count=tick
  flush();id=null
  if(!count)return
  // Only volunteer takes from the interactive studio. Automated film
  // renders have no controls and never write to the user's take folder.
  if(!autoSave)return
  list().then(async entries=>{
   if(!entries.some(t=>t.id===key))throw Error('Browser save pending')
   const chunks=await request(db.transaction('chunks').objectStore('chunks').getAll(IDBKeyRange.bound([key,0],[key,Number.MAX_SAFE_INTEGER])))
   const data=new Blob([new Uint32Array([magic,signature,stride,rate]),...chunks],{type:'application/octet-stream'})
   if(data.size!==16+count*stride*4)throw Error('Incomplete take')
   const r=await fetch('/takes',{method:'POST',body:data})
   if(!r.ok)throw Error('Local folder unavailable')
   notify('Saved to out/takes/'+await r.text())
  }).catch(()=>notify('Folder save failed. Use Export to keep this take.'))
 }
 async function list(){
  await ready
  if(!db)return []
  return (await request(db.transaction('takes').objectStore('takes').getAll())).filter(t=>t.signature===signature).reverse()
 }
 async function load(key){
  if(id)throw Error('Pause flight first')
  const entries=await list()
  const t=key?entries.find(e=>e.id===key):entries[0]
  const parts=t&&!error?await request(db.transaction('chunks').objectStore('chunks').getAll(IDBKeyRange.bound([t.id,0],[t.id,t.parts-1]))):recent
  if(!parts.length||parts.includes(null))throw Error('No complete flight available')
  const row=new Float32Array(parts.reduce((a,b)=>a+b.length,0))
  let k=0
  for(const p of parts){row.set(p,k);k+=p.length}
  if(t&&!error&&row.length!==t.count*stride)throw Error('Incomplete take')
  frames=row
  return duration()
 }
 const duration=()=>frames?(frames.length/stride-1)/rate:0
 function seek(t){
  if(!frames)throw Error('Load a take first')
  if(!playing){snapshot=new Float64Array(stride);pack(snapshot,0);playing=true}
  const frame=Math.min(duration(),Math.max(0,t))*rate,k=Math.floor(frame)*stride
  restore(frames,k,Math.min(frames.length-stride,k+stride),frame%1)
 }
 function end(){
  if(!playing)return
  restore(snapshot,0,0,0);playing=false
 }
 function file(){
  if(!frames)throw Error('No flight loaded')
  return new Blob([new Uint32Array([magic,signature,stride,rate]),frames],{type:'application/octet-stream'})
 }
 function open(buffer){
  if(id||buffer.byteLength<16||buffer.byteLength%4)throw Error('Invalid take or still recording')
  const h=new Uint32Array(buffer,0,4),row=new Float32Array(buffer,16)
  if(h[0]!==magic||h[1]!==signature||h[2]!==stride||h[3]!==rate||!row.length||row.length%stride||!row.every(Number.isFinite))throw Error('Incompatible flight rig or take')
  frames=row;return duration()
 }
 async function remove(key){
  await ready
  if(!db||key===id)return
  const tx=db.transaction(['takes','chunks'],'readwrite')
  tx.objectStore('takes').delete(key)
  await request(tx.objectStore('chunks').delete(IDBKeyRange.bound([key,0],[key,Number.MAX_SAFE_INTEGER])))
 }
 return {start,capture,stop,list,load,seek,end,file,open,duration,status,remove}
}
export function controls(deck,draw){
 const tray=document.createElement('div')
 tray.innerHTML='<select aria-label="Local flights"></select> <button>Replay</button> <button>Export</button> <button>Import</button> <button>Delete</button><input type="file" accept=".t2d" hidden><small></small>'
 tray.style.cssText='display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap;margin:15px auto 0;color:#edd9af;font:12px system-ui'
 const menu=tray.querySelector('select'),[play,save,open,del]=tray.querySelectorAll('button'),input=tray.querySelector('input'),label=tray.querySelector('small')
 for(const e of [menu,play,save,open,del])e.style.cssText='font:12px system-ui;padding:7px 12px;color:#ffeacc;background:#121714cc;border:1px solid #fff3;border-radius:20px;cursor:pointer'
 const panel=document.querySelector('section')
 panel.append(tray)
 let start=null,imported=null
 const safe=f=>async()=>{try{await f()}catch(e){label.textContent=e.message}}
 const refresh=safe(async()=>{
  const takes=await deck.list()
  menu.replaceChildren(...takes.map(t=>new Option(new Date(t.id).toLocaleString()+' · '+(t.count/60).toFixed(1)+'s',t.id)))
  label.textContent='Auto-record · browser + local folder'
  menu.hidden=play.hidden=del.hidden=save.hidden=!takes.length
  imported=null
 })
 const end=()=>{if(start===null)return;start=null;deck.end();panel.hidden=false;draw()}
 async function replay(){
  if(menu.value==='imported')deck.open(imported)
  else await deck.load(menu.value)
  panel.hidden=true;start=performance.now()
  function frame(now){
   if(start===null)return
   const t=Math.max(0,(now-start)/1000)
   deck.seek(t);draw()
   if(t<deck.duration())requestAnimationFrame(frame)
   else end()
  }
  requestAnimationFrame(frame)
 }
 play.onclick=safe(replay)
 save.onclick=safe(async()=>{
  if(menu.value==='imported')deck.open(imported)
  else await deck.load(menu.value)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(deck.file());a.download='flight-'+Date.now()+'.t2d'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
 open.onclick=()=>input.click()
 input.onchange=safe(async()=>{
  const file=input.files[0];if(!file)return
  const data=await file.arrayBuffer();deck.open(data);imported=data;input.value=''
  menu.querySelector('[value=imported]')?.remove()
  menu.add(new Option('Imported flight','imported'));menu.value='imported'
  menu.hidden=play.hidden=save.hidden=false;del.hidden=true
  await replay()
 })
 menu.onchange=()=>{del.hidden=menu.value==='imported'}
 del.onclick=safe(async()=>{if(confirm('Delete the browser copy? Files on disk are kept.')){await deck.remove(menu.value);await refresh()}})
 addEventListener('keydown',e=>{if(e.code==='Escape')end()})
 addEventListener('pagehide',()=>deck.stop())
 refresh()
 return {refresh,busy:()=>start!==null}
}
