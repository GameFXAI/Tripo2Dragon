import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createDragon} from './creature.mjs'
import {scene,createCloudRenderer} from './index.mjs'
import {flightDeck,controls} from './flight-deck.mjs'
const $=s=>document.querySelector(s),sky=$('#sky'),fly=$('#fly'),panel=$('section')
const params=new URLSearchParams(location.search),film=params.has('film'),preview=params.has('parts')
const id=params.get('build')
const base=/^[a-f0-9]{24}$/.test(id)?'/out/builds/'+id+'/out/':'/out/'
const src=base+(preview?'parts.glb':'rig.glb')
const notice=t=>{$('output').textContent=t}
if((await fetch(src,{method:'HEAD'})).ok)await studio()
else if(film||preview){
 fly.textContent='Build the rig first'
 notice(preview?'npm run build -- --preview':'npm run build')
}else landing()

function landing(){
 panel.innerHTML=`<header>Tripo2Dragon &nbsp; / &nbsp; Creature workshop</header>
 <h1>From stills<br>to <i>flight.</i></h1>
 <p>Start with three Tripo exports. Build the rig, then return here to fly.<br>
 <code>npm run build</code></p>
 <nav><a href="/web/build.html">Build a dragon</a><button id="watch">Watch the film &nbsp; ▷</button>
 <a href="https://www.tripo3d.ai/" target="_blank" rel="noopener">Open Tripo ↗</a></nav>`
 const video=document.createElement('video')
 video.src='/docs/launch.mp4';video.poster='/docs/launch.jpg'
 video.playsInline=true;video.loop=true;video.muted=true
 video.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:cover'
 document.body.prepend(video)
 video.play().catch(()=>{})
 $('#watch').onclick=()=>{
  panel.hidden=true;video.currentTime=0;video.muted=false;video.loop=false;video.controls=true
  video.style.objectFit='contain';video.play()
 }
 video.onended=()=>{panel.hidden=false;video.controls=false;video.muted=true;video.loop=true;video.style.objectFit='cover';video.play()}
 addEventListener('keydown',e=>{if(e.code==='Escape'&&video.controls)video.onended()})
}
async function studio(){
 const [clouds,g]=await Promise.all([createCloudRenderer(sky),new GLTFLoader().loadAsync(src)])
 const world=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,580)
 const renderer=new T.WebGLRenderer({canvas:$('#hero'),alpha:true,antialias:true,preserveDrawingBuffer:film})
 function resize(){
  const k=Math.min(1,1280/innerWidth)
  sky.width=innerWidth*k;sky.height=innerHeight*k
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize();addEventListener('resize',resize)
 const dragon=new T.Group(),position=new T.Vector3(),asset=g.scene
 dragon.add(asset);world.add(dragon)
 const rig=preview?null:createDragon(asset)
 if(preview){asset.scale.setScalar(80);asset.rotation.y=Math.PI;asset.position.y=-8}
 const sun=new T.DirectionalLight(),fill=new T.HemisphereLight(),bounce=new T.DirectionalLight(0xffe6c1,1.1)
 world.add(sun,sun.target,fill,bounce)
 bounce.position.set(1,1,1)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(2048)
 Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:300})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.054;sun.shadow.bias=-.00009
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 world.fog=new T.FogExp2(0xffebcd,.003)
 const skies=['gold','alpine','ember','moon'].map((lighting,i)=>scene({cloud:'sea',lighting,bearing:[22,35,-19,12][i],elevation:[9,24,3,12][i],seed:18,rays:1.75,haze:.86,wind:2.4}))
 const {damp,clamp}=T.MathUtils,rad=Math.PI/180
 let light=0,time=0,power=0,tuck=0,roll=0,pitch=0,speed=40,yaw=0,mode=0,zoom=0,vignette=.42,breath=0,first=false
 const deck=rig&&flightDeck({camera,dragon,bones:rig.bones,position,autoSave:!film,notify:notice,
  read:()=>[time,power,breath,light,vignette,Number(first),...rig.riderState,speed,pitch,roll,tuck],
  write:v=>{
   time=v[0];power=v[1];breath=v[2];light=Math.round(v[3]);vignette=v[4];first=v[5]>.5
   rig.showRider(!first);rig.riderPose(time,v[6],v[7],v[8])
   speed=v[9];pitch=v[10];roll=v[11];tuck=v[12]
  }
 })
 const angles=new T.Euler(),eye=new T.Vector3()
 function draw(studio=false){
  const s=skies[light]
  const a=s.bearing*rad
  sun.position.set(Math.sin(a),Math.tan(s.elevation*rad),-Math.cos(a)).normalize().multiplyScalar(118)
  sun.color.set([0xffdbac,0xfff6ec,0xffb075,0xa0c9ff][light]);sun.intensity=studio?2.4:light===3?1.8:3.7
  fill.color.set([0xc3d7ff,0xd1e4ff,0xffcfca,0x94b9ff][light]);fill.intensity=studio?2.2:light===3?.85:1.85
  fill.groundColor.set([0xe7bbb0,0xc0c6d2,0xd99791,0x657595][light])
  world.fog.color.set([0xffe6ce,0xdbe4f3,0xe29d93,0x596a92][light])
  eye.copy(position).add(camera.position)
  const h=2.58+1.68*Math.tanh(eye.y*.004/1.68)
  world.fog.density=studio?0:film&&!params.has("replay")?.0021:.0029+.005*(1-T.MathUtils.smoothstep(h,1.3,2.4))
  angles.setFromQuaternion(camera.quaternion,'YXZ')
  if(!studio)clouds.draw(s,{position:[eye.x*.004,h,-8-eye.z*.004],yaw:-angles.y,pitch:angles.x,roll:angles.z,fov:camera.fov,pulse:[0,0,.045+.06*power]},4+time,{quality:0,accumulate:false})
  renderer.render(world,camera);$('#glass').style.opacity=vignette
 }
 const keys=new Set(),offset=new T.Vector3(),axis=new T.Quaternion(),center=new T.Vector3(),axisTarget=new T.Quaternion()
 function orbit(angle,elevation,distance,z=12,fov=42){
  center.set(0,-6,z).applyQuaternion(dragon.quaternion).add(dragon.position)
  camera.position.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)).multiplyScalar(distance).applyQuaternion(dragon.quaternion).add(center)
  camera.up.set(0,1,0).applyQuaternion(dragon.quaternion);camera.lookAt(center)
  camera.fov=fov;camera.updateProjectionMatrix()
 }
 function step(dt,bank,up,flap,dive){
  time+=dt
  power=damp(power,flap&&!dive?1:0,4,dt);tuck=damp(tuck,dive?1:0,4,dt)
  roll=damp(roll,bank*1.25,2.6,dt)
  pitch=damp(pitch,dive?-1.1:up*.76,2,dt)
  speed=damp(speed,36+power*29-48*Math.sin(pitch),.66,dt)
  yaw-=Math.sin(roll)*18*dt/speed
  dragon.quaternion.setFromEuler(angles.set(pitch,yaw,-roll,'YXZ'))
  position.addScaledVector(offset.set(0,0,-1).applyQuaternion(dragon.quaternion),speed*dt)
  rig?.step(dt,{time,power,tuck,bank:roll/1.25,normalLoad:18*power,neckPitch:pitch*.32,neckYaw:-roll*.23},0,pitch*.2,breath,bank*.4)
  if(mode===2)orbit(1.3,.16,94+zoom,0)
  else{
   axis.slerp(axisTarget.setFromEuler(angles.set(pitch,yaw,mode?0:-roll,'YXZ')),1-Math.exp(-3.2*dt))
   camera.position.set(0,6+zoom*.14,23+zoom).applyQuaternion(axis)
   camera.quaternion.copy(axis);camera.rotateX(-.11);camera.fov=49;camera.updateProjectionMatrix()
  }
 }
 if(film){
  panel.hidden=true
  const {director}=await import('./director.mjs')
  window.studio=await director({step,draw,orbit,camera,world,asset,rig,dragon,deck,sky,renderer,light:n=>light=n})
  return
 }
 let running=false,last=0,acc=0,az=1.57,el=.18
 const ui=deck?controls(deck,draw):null
 if(preview){
  panel.hidden=true
  notice('Drag to orbit   ·   Wheel to zoom   ·   1 Top   ·   2 Profile')
  onpointermove=e=>{if(e.buttons&1){az-=e.movementX*.008;el=clamp(el+e.movementY*.008,-1.569,1.569)}}
  addEventListener('keydown',e=>{
   if(e.code==='Digit1'){az=0;el=1.569}
   if(e.code==='Digit2'){az=Math.PI/2;el=0}
  })
 }
 function loop(now){
  const dt=Math.min(.1,(now-last)/1000);last=now
  if(ui?.busy()){requestAnimationFrame(loop);return}
  if(running){
   acc+=dt
   while(acc>=1/60){
    step(1/60,+keys.has('KeyD')-keys.has('KeyA'),+keys.has('ArrowUp')-keys.has('ArrowDown'),keys.has('KeyW'),keys.has('ShiftLeft')||keys.has('ShiftRight'))
    deck.capture();acc-=1/60
   }
   draw()
  }else if(!deck?.status().playing&&(!deck||!deck.status().seconds)){
   if(rig)step(dt,0,0,false,false)
   if(preview)orbit(az,el,145+zoom,0)
   else orbit(2.16+.2*Math.sin(now*.00032),.18,90+zoom,0)
   draw()
  }
  requestAnimationFrame(loop)
 }
 fly.disabled=preview;fly.textContent=preview?'Socket inspection':'Take flight  ↗'
 fly.onclick=()=>document.body.requestPointerLock()
 document.onpointerlockchange=()=>{
  running=!!document.pointerLockElement;panel.hidden=running;keys.clear();acc=0
  if(running){deck.start();notice('')}else{deck.stop();ui.refresh()}
 }
 onkeydown=e=>{if(!running||e.repeat)return;keys.add(e.code);if(e.code==='KeyV')mode=(mode+1)%3;if(e.code==='KeyT')light=(light+1)%4}
 onkeyup=e=>keys.delete(e.code)
 onwheel=e=>zoom=clamp(zoom+e.deltaY*.09,preview?-112:-9,180)
 onblur=()=>{if(running)document.exitPointerLock()}
 requestAnimationFrame(loop)
}
