const $=s=>document.querySelector(s),video=$('video'),save=$('#save'),start=$('#start'),stop=$('#stop'),status=$('output')
start.onclick=async()=>{
 let stream
 start.disabled=true
 try{
  stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser',width:{ideal:2560},height:{ideal:1440},frameRate:{ideal:60,max:60}},audio:false,selfBrowserSurface:'exclude',monitorTypeSurfaces:'exclude'})
  const [track]=stream.getVideoTracks()
  if(track.getSettings().displaySurface!=='browser')throw Error('Select a browser tab in Chrome.')
  const name=$('select').value+'-'+Date.now()+'.webm',chunks=[]
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:24000000})
  const finish=()=>{if(rec.state!=='inactive')rec.stop();track.stop()}
  rec.ondataavailable=e=>chunks.push(e.data)
  rec.onstop=()=>{
   track.stop();video.srcObject=null
   if(save.href)URL.revokeObjectURL(save.href)
   video.src=save.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}))
   save.download=name;save.hidden=false;stop.disabled=true;start.disabled=false;status.value='Review before sharing'
  }
  track.onended=stop.onclick=finish
  rec.start(1000);save.hidden=true;stop.disabled=false;video.srcObject=stream;video.play();const {width,height,frameRate}=track.getSettings();status.value='● '+width+' × '+height+'  /  '+Math.round(frameRate)+' fps target'
 }catch(e){stream?.getTracks().forEach(t=>t.stop());status.value=e.message;start.disabled=false}
}
$('textarea').oninput=async e=>{
 const s=e.target.value.trim()
 if(!s)return
 e.target.value=''
 try{
  const r=await fetch('/frame',{method:'POST',headers:{'Content-Type':s.startsWith('/9j/')?'image/jpeg':'image/png'},body:Uint8Array.from(atob(s),x=>x.charCodeAt(0))})
  status.value=r.ok?await r.text():'Capture rejected'
 }catch{status.value='Invalid frame'}
}
