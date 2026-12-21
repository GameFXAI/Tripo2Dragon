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
  const u=t%9,d=1-(1-clamp(u*1.6))**4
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
  rule(82,851,1518,851,'#ffefcb3d',2);rule(82,851,82+1436*t/180,851,gold,2)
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
 const studies=await Promise.all(window.studies.map(async path=>{
  if(!path)return null
  const img=new Image();img.src=path;await img.decode();return img
 }))
 function panel(img,x,y,w,h,zoom=1){
  const k=Math.min(w/img.width,h/img.height)*zoom
  p.save();p.beginPath();p.rect(x,y,w,h);p.clip()
  p.drawImage(img,x+(w-img.width*k)/2,y+(h-img.height*k)/2,k*img.width,k*img.height)
  p.restore()
 }
 // Generate a fallback reel, replaceable by an explicit local take.
 deck.start()
 for(let i=0;i<36*60;i++){
  const t=i/60
  step(1/60,.36*Math.sin(t*.65),.23*Math.sin(t*.8),t%12<7,false)
  deck.capture()
 }
 deck.stop();await deck.load()
 const wire=new T.MeshBasicMaterial({wireframe:true,color:0x9dc6bf,transparent:true,opacity:.32})
 if(window.edit){
  const {launch}=await import('./launch.mjs')
  return launch({p,plate,frame,deck,shot,asset,dragon,parts,objects,refs,studies,wire,world,rig,camera,fly,image,light,panel,wash,rule,dot,text,ease,clamp})
 }
 let custom=false
 function fly(start,length,u,az,el,r,z,fov){
  const duration=deck.duration()
  const t0=start+length<=duration?start:Math.max(0,duration-length)*((start%13)/13)
  deck.seek(t0+u*Math.min(length,duration))
  if(az===null)return
  const center=new T.Vector3(0,-5,z).applyQuaternion(dragon.quaternion).add(dragon.position)
  const dir=new T.Vector3(0,0,-1).applyQuaternion(dragon.quaternion)
  const yaw=Math.atan2(-dir.x,-dir.z)+az
  const offset=new T.Vector3(Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el)).multiplyScalar(r)
  shot(center.toArray(),center.clone().add(offset).toArray(),fov)
 }
 function render(t){
  const n=Math.floor(t/9),u=t/9-n,a=ease(u),seq=[0,-1,-1,-1,1,-1,2,3,4,-1,5,-1,6,7,8,9,10,11,12,13][n]
  deck.end();dragon.quaternion.identity();light(0);camera.clearViewOffset()
  asset.visible=seq===0||seq>=6;parts.visible=seq>=2&&seq<=5
  p.fillStyle=dark;p.fillRect(0,0,W,H)
  if(seq===-1){
   plate(t)
   const [ids,names,title,caption]=({
    1:[[0,1],['JAW   /   CLOSE VIEW','NECK   /   RESTING PROFILE'],'Where does the weight sit?','Follow the throat folds down to the chest. Keep that curve in the body image.'],
    2:[[2,3],['FRONT   /   CHEST','BELOW   /   SPAN'],'Read the shape from below.','Check the width between the shoulders and the length of the tail beyond the feet.'],
    3:[[4,5],['PROFILE   /   ILLUSTRATION','CONCEPT   /   09A'],'Choose what to keep.','Keep the low brow and heavy jaw. Use the screen reference to settle the horn silhouette.'],
    5:[[6,7,8],['01   /   FIRST PASS','02   /   ALTERNATE','03   /   SELECTED'],'Three bodies. One keeper.','Compare the slope of the neck and the depth of the belly before fitting the wings.'],
    9:[[51,59,67],['BODY   /   KEEP','HEAD   /   KEEP','WING   /   RETRY IF NEEDED'],'Change one part at a time.','These three HD previews cost 80 credits each. Check the current quote before you generate.'],
    11:[[9],['EARLY FIT                                          REVISED FIT'],'Inspect the join from the saddle.','Look at the patch behind each shoulder where the wing membrane overlaps the back.']
   })[n]
   const width=1440/ids.length
   ids.forEach((id,i)=>{
    const x=80+i*width,y=120+35*(1-ease(u*6-i*.5))
    p.save();p.globalAlpha=ease(u*6-i*.5)
    const img=studies[id]||refs[i%3]
    if(n===5&&studies[id]){
     p.fillStyle='#192223';p.fillRect(x+8,y,width-16,424)
     p.drawImage(img,0,img.height*.16,img.width,img.height*.68,x+12,y+123,width-24,172)
    }else if(n===9&&studies[id]){
     if(i===1)panel(img,x+8,y+14,width-16,394)
     else p.drawImage(img,0,0,img.width,405,x+8,y+54,width-16,300)
    }else panel(img,x+8,y,width-16,424,1+.03*a)
    const selected=n!==5||i===2
    rule(x+12,570,x+12+(width-24)*ease(u*2.7-i*.2),570,selected?gold:'#98998d',2)
    text(names[i],x+width/2,606,18,selected?gold:ivory,'Consolas',2,'center');p.restore()
   })
   overlay(t,n<4?'REFERENCE STUDY    /    0'+n:n===5?'TRIPO    /    BODY SELECTION':n===9?'TRIPO STUDIO    /    GENERATION PREVIEWS':'TRIPO2DRAGON    /    FIT CHECK',title,caption)
  }else if(seq===0){
   fly(52,5,u,.44+.5*u,.36-.2*u,73+59*a,-4,43)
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
    const az=seq===4?-.43+.86*u:.72+u*1.72
    const dist=size*(seq===3?1.9:1.54)
    const h=seq===4?2.45:-.45+.84*u
    shot(center.toArray(),center.clone().add(new T.Vector3(Math.sin(az),h,Math.cos(az)).normalize().multiplyScalar(dist)).toArray(),35)
   }
   camera.setViewOffset(W,H,seq===5?0:-154,72,W,H)
   frame(true)
   if(seq<5){
    const i=seq-2
    const img=studies[10+i]||refs[i]
    panel(img,84,108,254,507)
    const live=studies[51+i*8]
    const alpha=live?1-ease((u-.24)*6):0
    if(alpha>0){
     p.save();p.globalAlpha=alpha
     p.fillStyle='#192122';p.fillRect(360,197,1137,395)
     const crop=live.height*.77
     if(i===1)panel(live,684,197,498,371)
     else p.drawImage(live,0,0,live.width,crop,654,197,558,363)
     p.restore()
    }
    text(alpha>.5?'TRIPO STUDIO    /    GENERATION PREVIEW':'TRIPO    /    ORIGINAL GLB',944,589,17,gold,'Consolas',3,'center')
   }
   const col='#e4c29080'
   for(const x of [85,1515])for(const y of [146,569]){
    rule(x,y,x+(800-x)*.028,y,col,1.5);rule(x,y,x,y+(350-y)*.09,col,1.5)
   }
   const cmd=['$ npm run generate -- body','$ npm run generate -- head','$ npm run generate -- wing','$ npm run build -- --preview'][seq-2]
   text(cmd.slice(0,Math.floor(clamp(u*3.2)*cmd.length)),seq===5?116:380,185,20,'#f9d79c','Consolas')
   if(seq<5){
    const scan=368+1110*ease((u-.35)*1.6)
    p.save();p.globalAlpha=.6*Math.sin(Math.PI*clamp((u-.35)*1.6))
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
   deck.seek(Math.min(deck.duration(),(seq===6?2:6)+u*3));dragon.quaternion.identity()
   if(seq===6)shot([0,-2,-1],[9-18*u,12+5*u,19+7*u],44)
   else orbit(-.22+.44*u,.84,145,5,39)
   if(seq===6)frame()
   else{
    plate(t);frame(true)
    const cut=1600*(1-ease((u-.17)*1.8))
    if(cut>0){
     world.overrideMaterial=wire
     p.save();p.beginPath();p.rect(0,0,cut,H);p.clip();plate(t);frame(true);p.restore()
     world.overrideMaterial=null
     if(cut<W)rule(cut,138,cut,614,'#f5b96b88',2)
    }
   }
   if(seq===7){
    text("$ npm run build",92,142,21,gold,"Consolas")
    let triangles=0
    asset.traverse(m=>{if(m.isSkinnedMesh)triangles+=(m.geometry.index||m.geometry.attributes.position).count/3})
    text(triangles.toLocaleString('en-US')+' TRIANGLES    /    '+rig.bones.length+' BONES',1512,142,20,gold,'Consolas',2,'right')
    const screen=b=>{b.getWorldPosition(v).project(camera);return [(v.x+1)*800,(1-v.y)*450]}
    p.save();p.globalAlpha=.88*ease(u*5)*(1-ease((u-.76)*5))
    for(const bone of rig.bones)if(bone.parent.isBone&&rig.bones.indexOf(bone)<=u*rig.bones.length*2.5){
     const x=screen(bone),y=screen(bone.parent)
     rule(...x,...y,'#ffc671',2);dot(...x,5,gold);dot(...x,2,dark)
    }
    p.restore()
   }
   overlay(t,...(seq===6?['06   /   SURFACE','Soften the shoulder seam.','Blend the scales across the join. Check the crease at the top of the stroke.']:['07   /   RIG','Lead with the shoulders.','rig.glb contains the skinned mesh. The browser animates each joint during flight.','NO BAKED CLIPS']))
  }else if(n<19){
   if(n===14)fly(100,4.4,u,-.25-.36*u,.45,129,4,43)
   if(n===15)fly(44.35,6,u,null)
   if(n===16)fly(44.35,6,u,1.14+.24*u,.22,163,1,44)
   if(n===17)fly(18,5.5,u,2.52-.49*u,-.25+.12*u,137,-8,42)
   if(n===18)fly(37,6,u,-1.23+.46*u,.19,158+34*a,5,43)
   frame()
   if(n===14)overlay(t,'FLIGHT STUDIO    /    CONTROLS','Let the turn develop.','W   Flap       A / D   Bank       Shift   Dive       ↑   Pull up       Esc   Save')
   if(n===15||n===16){
    wash(0,0,0,220,'#080c11bb','#080c1100')
    dot(100,133,6,n===15?'#ff7755':gold)
    text((n===15?'A   /   PILOT':'B   /   PROFILE')+'      +'+(u*6).toFixed(2)+' s',126,140,21,ivory,'Consolas',2)
    for(let i=0;i<=60;i++)rule(93+i*6,174,93+i*6,174-(i%10?6:15),i<=60*u?gold:'#fff8',2)
   }
  }else{
   fly(16.8,5,u,.72-.45*u,.29,119+58*a,7,42);frame()
   wash(0,290,0,900,'#0b111600','#080e14f5')
   text('Tripo2Dragon',800,635,96,ivory,'Georgia',-3,'center')
   text('Test one wing at tripo3d.ai. Fly with three meshes.',800,712,34,gold,'Segoe UI',0,'center')
   text('github.com/GameFXAI/Tripo2Dragon',800,778,23,ivory,'Consolas',1,'center')
  }
  if(n>0&&n<17)mast(t,n<4?'VHAGAR    /    VISUAL REFERENCES':n<10?'IMAGE TO MODEL    /    TRIPO':n<14?'ASSEMBLY    /    LOCAL RIG':custom?'PILOT TAKE    /    60 HZ':'DEMO TAKE    /    60 HZ')
  p.fillStyle='rgba(5,9,12,'+Math.max(1-ease(t*1.8),ease(t-179),.35*(1-ease(Math.min(u,1-u)*30)))+')'
  p.fillRect(0,0,W,H)
  return image()
 }
 return {render,open:buffer=>{custom=true;return deck.open(buffer)}}
}
