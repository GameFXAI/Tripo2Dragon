import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const gold='#f5b96b',ivory='#fff4df',dark='#101819'
export async function director({step,draw,orbit,camera,world,asset,rig,dragon,deck,sky,renderer,light}){
 const c=document.createElement('canvas'),p=c.getContext('2d',{alpha:false})
 c.width=innerWidth;c.height=innerHeight
 const W=1600,H=900
 p.scale(c.width/W,c.height/H)
 const image=()=>c.toDataURL('image/jpeg',.95).split(',')[1]
 function text(t,x,y,size,color=ivory,font='Georgia',spacing=0,align='left'){
  p.fillStyle=color;p.font=size+'px '+font;p.textAlign=align;p.letterSpacing=spacing+'px';p.fillText(t,x,y)
 }
 function rule(x,y,u,v,col=gold,w=1){
  p.lineWidth=w;p.strokeStyle=col;p.beginPath();p.moveTo(x,y);p.lineTo(u,v);p.stroke()
 }
 function dot(x,y,r,col=gold){p.fillStyle=col;p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill()}
 function wash(x,y,u,v,a,b){
  const g=p.createLinearGradient(x,y,u,v);g.addColorStop(0,a);g.addColorStop(1,b);p.fillStyle=g;p.fillRect(0,0,W,H)
 }
 function plate(t){
  const g=p.createRadialGradient(960,380,0,960,380,1050)
  g.addColorStop(0,'#394746');g.addColorStop(1,'#080d10');p.fillStyle=g;p.fillRect(0,0,W,H)
  for(let i=0;i<400;i++)dot((i*567.871+t*4)%W,(i*i*17.27+H-(t*6)%H)%H,1.3*(i%9)/9,'#ffdea436')
 }
 function frame(studio=false){
  draw(studio)
  if(!studio)p.drawImage(sky,0,0,W,H)
  p.save();if(studio)p.filter='brightness(132%)'
  p.drawImage(renderer.domElement,0,0,W,H);p.restore()
 }
 function overlay(t,n,title,desc,detail=''){
  const u=t%6,d=1-(1-clamp(u*1.6))**4
  wash(0,474,0,900,'#08101300','#070c10fa')
  p.save();p.globalAlpha=d;p.translate(0,26*(1-d))
  rule(82,657,82+62*d,657,gold,3)
  text(n,166,664,18,gold,'Arial',3)
  text(title,80,745,65)
  text(desc,84,802,26,'#eee8df','Segoe UI')
  if(detail)text(detail,1515,801,18,gold,'Consolas',2,'right')
  p.restore()
 }
 function mast(t,label){
  wash(0,0,0,140,'#06101583','#06101500')
  text('TRIPO',82,70,21,ivory,'Arial',4)
  text('2',171,70,21,gold,'Georgia')
  text('DRAGON',195,70,21,ivory,'Arial',4)
  text(label,1516,70,16,ivory,'Consolas',3,'right')
  rule(82,851,1518,851,'#ffefcb3d',2);rule(82,851,82+1436*t/72,851,gold,2)
 }
 function shot(target,at,fov){
  camera.up.set(0,1,0);camera.position.fromArray(at);camera.lookAt(...target)
  camera.fov=fov;camera.updateProjectionMatrix()
 }
 function capture(t,view='recorded'){
  deck.seek(t)
  if(view==='profile')orbit(1.33+.36*Math.sin(t*.38),.09,104,0,40)
  if(view==='wide')orbit(.28+.35*Math.sin(t*.38),.43,150,9,47)
  frame();return image()
 }
 if(location.search.includes('replay'))return {open:buf=>deck.open(buf),capture}
 const [refs,parts]=await Promise.all([
  Promise.all(['body','head','wing'].map(async name=>{const img=new Image();img.src='/input/'+name+'.png';await img.decode();return img})),
  new GLTFLoader().loadAsync('/out/parts.glb').then(g=>g.scene)
 ])
 world.add(parts)
 const objects=['Body03','Head','Wing_R','Wing_L'].map(name=>parts.getObjectByName(name))
 const box=new T.Box3(),v=new T.Vector3()
 parts.traverse(m=>{if(m.isMesh){m.material.side=T.DoubleSide;m.material.roughness=.7;m.material.metalness=0}})
 const canvas=renderer.domElement
 let prev=-1
 // Precompute one six-second take once, then use its exact poses for two cuts.
 for(let i=0;i<90;i++)step(1/60,0,0,false,false)
 deck.start()
 for(let i=0;i<=360;i++){
  step(1/60,i<85?.82:i<206?-.92:0,i>243&&i<317?.86:0,i<92||i>255,i>=177&&i<236)
  deck.capture()
 }
 deck.stop();await deck.load()
 const restorePose=()=>{deck.end();dragon.quaternion.identity()}
 function render(t){
  const seq=Math.floor(t/6),u=t/6-seq,a=ease(u),dt=prev<0||t-prev>.15?1/24:Math.max(0,t-prev)
  prev=t;restorePose();light(0);camera.clearViewOffset()
  asset.visible=seq===0||seq>=6;parts.visible=seq>=2&&seq<=5
  p.fillStyle=dark;p.fillRect(0,0,W,H)
  if(seq===0){
   step(dt,0,0,false,false);dragon.quaternion.identity()
   const r=28+73*a,az=2.14+.66*u
   shot([0,-6,-23+19*a],[Math.sin(az)*r,-6+(.12+.18*u)*r,-23+19*a+Math.cos(az)*r],40)
   frame();wash(0,330,0,900,'#080c1100','#080d11e2')
   p.save();p.globalAlpha=ease((u-.1)*4);text('TRIPO  /  CREATURE WORKSHOP',800,612,18,gold,'Arial',6,'center')
   text('Tripo2Dragon',800,738,110,ivory,'Georgia',-4,'center')
   text('THREE MESHES     /     ONE FLYABLE DRAGON',800,799,19,ivory,'Arial',5,'center');p.restore()
  }else if(seq===1){
   plate(t)
   for(let i=0;i<3;i++){
    const x=83+491*i,y=159+85*(1-ease((u-.07*i)*4))
    p.save();p.globalAlpha=ease((u-.07*i)*4)
    p.fillStyle='#ddd';p.fillRect(x,y,452,395)
    const img=refs[i],k=Math.min(453/img.width,342/img.height)
    p.drawImage(img,x+226-k*img.width/2,y+183-k*img.height/2,k*img.width,k*img.height)
    p.globalCompositeOperation='source-over'
    text(['01   /   BODY','02   /   HEAD','03   /   RIGHT WING'][i],x+21,y+368,18,dark,'Consolas',2)
    p.restore()
   }
   overlay(t,'01   /   ART DIRECTION','Give each part the frame.','Make three clean profiles from your references. Keep the whole silhouette visible.')
  }else if(seq<=5){
   plate(t);parts.position.set(0,0,0);parts.scale.setScalar(1);parts.rotation.set(0,0,0)
   objects.forEach((m,i)=>{m.visible=seq===5||i===seq-2;m.position.set(0,0,0)})
   if(seq===5){
    const spread=1-ease((u-.14)*1.6)
    objects[1].position.z=.21*spread
    objects[2].position.x=.34*spread;objects[3].position.x=-.34*spread
    parts.rotation.y=Math.PI+.15-.30*u
    shot([0,.09,0],[0,2.1,1.04],39)
   }else{
    const obj=objects[seq-2]
    box.setFromObject(obj);const center=box.getCenter(v).clone(),size=box.getSize(v).length()
    const az=seq===4?-.31+.62*u:1.04+u*.96
    const dist=size*(seq===3?1.88:1.42)
    const h=seq===4?2.45:.08+.25*u
    shot(center.toArray(),center.clone().add(new T.Vector3(Math.sin(az),h,Math.cos(az)).normalize().multiplyScalar(dist)).toArray(),35)
   }
   camera.setViewOffset(W,H,0,72,W,H)
   frame(true)
   const col='#e4c29080'
   for(const x of [85,1515])for(const y of [146,569]){
    rule(x,y,x+(800-x)*.028,y,col,1.5);rule(x,y,x,y+(350-y)*.09,col,1.5)
   }
   const cmd=['$ npm run generate -- body','$ npm run generate -- head','$ npm run generate -- wing','$ npm run build -- --preview'][seq-2]
   text(cmd.slice(0,Math.floor(clamp(u*3.2)*cmd.length)),116,185,20,'#f9d79c','Consolas')
   if(seq<5){
    const scan=103+1394*ease((u-.12)*1.6)
    p.save();p.globalAlpha=.6*Math.sin(Math.PI*clamp((u-.12)*1.6))
    rule(scan,215,scan,540,gold,1.5);dot(scan,215,3);dot(scan,540,3);p.restore()
    text(['550K','400K','190K'][seq-2]+'   FACE LIMIT',1483,185,16,ivory,'Consolas',2,'right')
   }
   const [label,title,desc,detail]=[
    ['02   /   TRIPO     +     IMAGE TO MODEL','Start with the body.','Generate a wingless torso. Check the spine from above before choosing a variant.','BODY   /   03'],
    ['03   /   TRIPO     +     DETAIL','Give the jaw its own mesh.','Leave a collar behind the skull so the neck has room to overlap.','HEAD   /   PBR'],
    ['04   /   TRIPO     +     SILHOUETTE','Build one wing.','Trace the fingers to the tips. Keep the shoulder thick enough to meet the ribs.','WING   /   R'],
    ['05   /   TRIPO2DRAGON     +     ASSEMBLY','Mirror, align, then fuse.','Slide each root inside the chest. Inspect the fit before joining the surfaces.','FIT.JSON']
   ][seq-2]
   overlay(t,label,title,desc,detail)
  }else if(seq===6||seq===7){
   step(dt,0,0,seq===7||u>.3,false);dragon.quaternion.identity()
   if(seq===6)shot([0,-2,-1],[9-18*u,12+5*u,19+7*u],44)
   else orbit(-.22+.44*u,.84,145,5,39)
   frame()
   if(seq===7){
    const screen=b=>{b.getWorldPosition(v).project(camera);return [(v.x+1)*800,(1-v.y)*450]}
    p.save();p.globalAlpha=.88*ease(u*5)*(1-ease((u-.76)*5))
    for(const bone of rig.bones)if(bone.parent.isBone){
     const x=screen(bone),y=screen(bone.parent)
     rule(...x,...y,'#ffc671',2);dot(...x,5,gold);dot(...x,2,dark)
    }
    p.restore()
   }
   overlay(t,...(seq===6?['06   /   SURFACE','Soften the shoulder seam.','Blend the scales across the join. Check the crease at the top of the stroke.']:['07   /   RIG','Lead with the shoulders.','Delay each joint along the wing so the tips follow the downstroke.',rig.bones.length+' BONES']))
  }else if(seq<11){
   deck.seek(u*6)
   if(seq===8)orbit(2.84-u*.61,-.08+.24*u,109,0,44)
   if(seq===10)orbit(1.2+.63*u,.25-.37*u,112,0,43)
   frame()
   if(seq===8)overlay(t,'08   /   FLIGHT STUDIO','Take the controls.','W   Flap       A / D   Bank       Shift   Dive       ↑   Pull up       Esc   Save')
   else{
    dot(100,136,7,seq===9?'#ff7755':gold)
    for(let j=0;j<=72;j++){
    const x=86+j*4.8
    rule(x,174,x,174-(j%12===0?13:5),j<=72*u?gold:'#fff8',1.5)
   }
   dot(86+346*u,174,4)
   text('TAKE  01    00:0'+Math.floor(u*6)+':'+String(Math.floor(t*24)%24).padStart(2,'0'),120,142,19,ivory,'Consolas',2)
    overlay(t,seq===9?'09   /   RECORD':'10   /   REPLAY',seq===9?'Fly it once.':'Move the camera.',''+(seq===9?'Save the pose, camera and flight path at 60 samples per second.':'Replay the same dive in profile. Export the shot as MP4.'),seq===9?'CAM  A    /    SADDLE':'CAM  B    /    PROFILE')
   }
  }else{
   deck.seek(1+u*4);orbit(.34-u*.67,.13+.27*u,126+u*60,4,43);frame()
   wash(0,0,0,900,'#0b11161f','#080e14ef')
   text('Tripo2Dragon',800,635,96,ivory,'Georgia',-3,'center')
   text('Create your parts at tripo3d.ai',800,712,34,gold,'Segoe UI',0,'center')
   text('github.com/GameFXAI/Tripo2Dragon',800,778,23,ivory,'Consolas',1,'center')
  }
  if(seq>0&&seq<11)mast(t,seq<5?'ASSET STUDY    /    01':seq<8?'WORKSHOP    /    02':'CLOUD FLIGHT    /    03')
  p.fillStyle='rgba(5,9,12,'+Math.max(1-ease(t*1.8),ease(t-71),.35*(1-ease(Math.min(u,1-u)*30)))+')'
  p.fillRect(0,0,W,H)
  return image()
 }
 return {render}
}
