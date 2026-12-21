const $=q=>document.querySelector(q),names=['body','head','wing']
const steps=['Tripo models','Spine','Mirror & fit','Join','Blend skin','Rig']
const stages=['unpack.mjs','refine.py','assemble.py','join.py','material.mjs','rig.mjs']
const verbs=['Reading Tripo models','Shaping the spine','Fitting the head and both wings','Joining the shoulders','Blending the skin','Building the flight rig']
const go=$('#go'),auth=$('#auth'),flight=$('#flight'),download=$('#download'),check=$('#approve input')
const track=$('#track')
let data,custom=false,busy=false
const chosen={},urls={}
const cards=names.map((part,i)=>{
 const el=document.createElement('label')
 el.className='card'
 el.innerHTML='<div class="art"><span></span><img hidden alt=""><div class="number">0'+(i+1)+'</div><input hidden type="file" accept="image/png" aria-label="'+part+'"></div><strong>'+['Body','Head','Wing'][i]+'<em></em></strong>'
 $('.cards').append(el)
 const file=el.querySelector('input')
 file.onchange=()=>{
  const f=file.files[0]
  if(!f)return
  if(urls[part])URL.revokeObjectURL(urls[part])
  chosen[part]=f;urls[part]=URL.createObjectURL(f)
  check.checked=false;mode(true)
 }
 return el
})
function report(label,headline,sub,index=-1){
 $('#eyebrow').textContent=label;$('h2').textContent=headline;$('p').textContent=sub
 track.replaceChildren(...steps.map((s,i)=>{
  const div=document.createElement('div')
  div.textContent=(i<index?'✓  ':'')+s
  div.className=i<index?'done':i===index?'active':''
  return div
 }))
}
function mode(images){
 custom=images
 $('#images').setAttribute('aria-pressed',images);$('#saved').setAttribute('aria-pressed',!images)
 flight.hidden=download.hidden=auth.hidden=true;go.hidden=false
 const paid=images||data.inputs.some(x=>!x.model)
 const ready=images?names.every(n=>chosen[n]):data.inputs.every(x=>x.model||x.image)
 cards.forEach((card,i)=>{
  const part=names[i],x=data.inputs[i],img=card.querySelector('img')
  const src=images?urls[part]:x.image?'/input/'+part+'.png':null
  img.hidden=!src
  if(src)img.src=src
  card.querySelector('input').hidden=!images
  card.querySelector('span').textContent=src?'':images?'+  Choose PNG':x.model?'Tripo GLB':'Missing'
  card.querySelector('em').textContent=images?(src?'PNG READY':'PNG'):(x.model?'✓  SAVED GLB':x.image?'PNG READY':'MISSING')
 })
 $('#approve').hidden=!paid||!ready
 go.disabled=!ready||paid&&!check.checked
 if(!ready)report('TRIPO   /   IMAGE TO MODEL','Choose three matching profiles','Body and open jaw in profile, one fully extended wing. PNG up to 20 MB each.')
 else if(paid)report('TRIPO   /   IMAGE TO MODEL','Generate missing models and build','Tripo charges credits. Sign in when prompted. Saved results are reused.')
 else report('TRIPO   /   LOCAL BUILD','Three models ready','Using saved Tripo exports. No new credits needed.')
}
function lock(on){
 busy=on
 for(const el of document.querySelectorAll('button, input'))el.disabled=on
 go.hidden=on;$('#approve').hidden=true
}
async function status(){
 const r=await fetch('/build')
 if(!r.ok)throw Error('Start the latest version of the local server.')
 data=await r.json()
 const {stage,id,link,joints,faces,part}=data
 auth.hidden=!link
 if(link)auth.href=link
 if(stage==='idle'){mode(!data.inputs.some(x=>x.image||x.model));return}
 if(!busy){
  if(data.inputs.some(x=>x.model||x.image))mode(false)
  lock(true)
 }
 if(stage==='ready'){
  lock(false);go.hidden=true
  flight.href='/?build='+id;download.href='/out/builds/'+id+'/out/rig.glb'
  flight.hidden=download.hidden=false
  report('BUILD COMPLETE','Your dragon is ready',joints+' bones   ·   '+faces.toLocaleString('en-US')+' triangles   ·   '+Math.round((data.finished-data.started)/1000)+' seconds',6)
  return
 }
 if(stage==='error')throw Error('Stopped at '+data.failedAt+'. Check the terminal and the model fit before retrying.')
 const i=Math.max(0,stages.indexOf(stage))
 report('BUILD IN PROGRESS',link?'Sign in to Tripo':stage==='generate'?'Generating the '+part:verbs[i],link?'Continue in the sign-in tab.':'This page updates automatically.',i)
 setTimeout(()=>status().catch(fail),400)
}
function fail(err){
 lock(false)
 if(data)mode(custom)
 report('BUILD PAUSED',err.message,'Your original files are unchanged.')
}
$('#saved').onclick=()=>{check.checked=false;mode(false)}
$('#images').onclick=()=>{check.checked=false;mode(true)}
check.onchange=()=>mode(custom)
go.onclick=async()=>{
 const form=new FormData()
 if(custom)for(const name of names)form.append(name,chosen[name])
 const headers={'X-Dragon':'build','X-Source':custom?'images':'project','X-Credits':!$('#approve').hidden&&check.checked?'approved':'no'}
 lock(true);report('BUILD IN PROGRESS','Preparing the models','Checking files…',0)
 try{
  const r=await fetch('/build',{method:'POST',headers,body:form})
  if(!r.ok)throw Error((await r.json()).error||'Build unavailable.')
  await status()
 }catch(err){fail(err)}
}
status().catch(fail)
