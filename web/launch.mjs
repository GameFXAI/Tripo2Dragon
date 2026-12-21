import * as T from 'three'

// Times in seconds, each line has its own edit points.
export function launch({p,plate,frame,deck,shot,asset,dragon,parts,objects,refs,studies,wire,world,rig,camera,fly,image,light,panel,wash,rule,dot,text,ease,clamp}){
 const pale='#fff9ed',accent='#ffca47',ink='#101519',red='#ff553c'
 const timing=window.edit
 const starts=timing.map((_,i)=>timing.slice(0,i).reduce((a,b)=>a+b,0))
 const width=1600,height=900
 function title(str,t,y=795,size=100,color=pale,x=800){
  const pop=1+.1*Math.exp(-t*12)*Math.sin(t*35)
  p.save();p.translate(x,y);p.scale(pop,pop);p.rotate(-.021)
  p.font=size+'px Impact, "Arial Black", sans-serif';p.textAlign='center'
  p.lineJoin='round';p.strokeStyle='#101419';p.lineWidth=size*.085
  p.shadowColor='#0009';p.shadowOffsetY=6;p.shadowBlur=15
  p.strokeText(str,0,0,1440);p.shadowColor='transparent';p.fillStyle=color;p.fillText(str,0,0,1440);p.restore()
 }
 function tag(str,x=62,y=62,bg=accent){
  p.save();p.translate(x,y);p.rotate(-.024)
  p.font='23px Arial Black';p.letterSpacing='1px'
  p.fillStyle=bg;p.fillRect(0,-2,p.measureText(str).width+44,46)
  p.fillStyle=ink;p.textAlign='left';p.fillText(str,22,30);p.restore()
 }
 function circle(x,y,r,t){
  p.save();p.lineWidth=10;p.strokeStyle=red;p.shadowColor='#000a';p.shadowBlur=6
  p.beginPath();p.ellipse(x,y,r,r*.79,-.48,-1.7,-1.7+6.6*ease(t*5));p.stroke();p.restore()
 }
 function crop(img,x,y,w,h,zoom=1,cx=.5,cy=.5){
  const k=Math.max(w/img.width,h/img.height)*zoom
  const dx=Math.min(img.width-w/k,Math.max(0,img.width*cx-w/k/2))
  const dy=Math.min(img.height-h/k,Math.max(0,img.height*cy-h/k/2))
  p.drawImage(img,dx,dy,w/k,h/k,x,y,w,h)
 }
 function model(i,u,zoom=1){
  parts.visible=true;asset.visible=false;parts.rotation.set(0,0,0)
  objects.forEach((m,j)=>{m.visible=i===j;m.position.set(0,0,0)})
  parts.updateMatrixWorld(true)
  const b=new T.Box3().setFromObject(objects[i]),c=b.getCenter(new T.Vector3())
  const az=i===2?-.72+1.35*u:1.04+u*1.04
  const r=b.getSize(new T.Vector3()).length()*(i===0?1.07:i===1?1.34:1.03)/zoom
  const h=i===2?2.45:.04+.23*u
  shot(c.toArray(),c.clone().add(new T.Vector3(Math.sin(az),h,Math.cos(az)).normalize().multiplyScalar(r)).toArray(),35)
  plate(u*6);frame(true)
 }
 function assemble(u,mirror=false){
  parts.visible=true;asset.visible=false;parts.rotation.set(0,Math.PI+.18-.36*u,0)
  const d=1-ease((u-.17)*1.5)
  objects.forEach((m,i)=>{
   m.visible=i!==3||!mirror||u>.23
   m.position.set(i===2?.35*d:i===3?-.35*d:0,0,i===1?.22*d:0)
  })
  shot([0,.09,0],[0,2.38-.6*u,1.05-.33*u],39);plate(u*6);frame(true)
 }
 function workshop(i,u){
  plate(u*10)
  const pic=studies[51+i*8]
  panel(studies[10+i],102,115,300,676)
  panel(pic,476,97,996,689)
  tag('TRIPO STUDIO',98,49);tag('GENERATION PREVIEW',511,49,'#fff6df')
  rule(440,100,440,800,'#fff4',2)
 }
 function take(start,dur,u,az,el,r,z=1,fov=43){
  fly(start,dur,u,az,el,r,z,fov);frame()
 }
 function shoulder(t){
  deck.seek(2.4+t*.6);dragon.quaternion.identity()
  shot([0,-3,-1],[6*Math.sin(t*.8),13,18+t],46);frame()
 }
 function render(t){
  const n=starts.findLastIndex(x=>x<=t),s=t-starts[n],u=s/timing[n]
  deck.end();dragon.quaternion.identity();light(0);camera.clearViewOffset()
  parts.visible=false;asset.visible=true
  p.fillStyle=ink;p.fillRect(0,0,width,height)
  if(n===0){
   if(s<1.38){
    take(44.9,1.7,s/1.38,1.13+.28*s,.23,133)
    title('I MADE A TOOL',s,791,111,accent)
   }else if(s<2.57){
    assemble((s-1.38)/1.19);title('BUILD A DRAGON',s-1.38)
   }else if(s<3.92){
    take(48,1.65,(s-2.57)/1.35,null);title('AND FLY IT',s-2.57,787,125,accent)
   }else{
    take(18,1.08,s-3.92,2.33,-.24,102,-7)
    title('VHAGAR',s-3.92,809,151)
   }
  }else if(n===1){
   if(s<2.1){
    take(51,1.85,s/2.1,.38+.13*s,.34,123)
    title('TRIPO2DRAGON',s,788,129,accent)
   }else if(s<4.48)take(19,2.38,(s-2.1)/2.38,2.38-.15*s,-.23,110,-6)
   else{
    crop(studies[68],0,0,1600,900,1+.28*ease(s-4.48),.41,.56)
    circle(553,432,151,s-4.84)
   }
  }else if(n===2){
   if(s<3.3){
    crop(studies[68],0,0,1600,900,1.65+.07*s,.374,.53)
    circle(790,463,212,s)
    title('THAT SEAM.',s,795,106,accent)
   }else if(s<5.4)take(100,2.1,(s-3.3)/2.1,null)
   else{
    crop(studies[68],0,0,1600,900,1.14,.5,.5)
    tag('EARLY BUILD');circle(546,414,130,s-5.4);circle(1040,414,130,s-5.64)
   }
  }else if(n===3){
   if(s<3.25){
    const i=Math.min(2,Math.floor(s/1.09))
    model(i,(s-i*1.09)/1.09)
    title(['01   BODY','02   HEAD','03   WING'][i],s-i*1.09,794,105,accent)
   }else if(s<5.03){
    assemble((s-3.25)/1.78);title('ONE DRAGON?',s-3.25)
   }else take(44.35,2.3,(s-5.03)/1.97,-.78,.41,154)
  }else if(n===4){
   if(s<1.46)model(0,s/1.46)
   else if(s<4.67){
    const k=s-1.46
    for(let i=0;i<6;i++){
     const x=i%3*536,y=Math.floor(i/3)*453
     if(k<i*.13)continue
     crop(studies[i],x,y,529,446,1+.06*k,.49,i===3?.28:.5)
    }
    title('6 REFERENCES',k,819,100)
   }else if(s<6.45){
    plate(t);panel(refs[0],89,100,1422,668)
    title('1 CLEAN PROFILE',s-4.67,823,95,accent)
   }else workshop(0,u)
  }else if(n===5){
   if(s<2.72){
    const i=Math.min(2,Math.floor(s/.72))
    plate(t);p.drawImage(studies[6+i],0,studies[6+i].height*.15,studies[6+i].width,studies[6+i].height*.7,50,175,1500,523)
    tag(['BODY 01','BODY 02','BODY 03   /   KEEP'][i])
   }else if(s<4.42)model(0,.3+.11*(s-2.72))
   else{
    crop(studies[8],0,0,1600,900,2+1.8*ease(s-4.42),.143,.51)
    title('WHERE ARE THE TEETH?',s-4.42,783,100,accent)
   }
  }else if(n===6){
   if(s<1.32){plate(t);panel(refs[1],120,76,1360,748);tag('HEAD ONLY')}
   else if(s<2.94)workshop(1,u)
   else{
    model(1,(s-2.94)/4.06,s<5.05?1:1.27)
    tag('TRIPO   /   HEAD')
   }
  }else if(n===7){
   if(s<1.85)workshop(2,u)
   else if(s<3.59){model(2,(s-1.85)/1.74);title('JUST ONE.',s-1.85)}
   else{
    assemble((s-3.59)/3.41,true);tag('MIRROR   /   FIT')
   }
  }else if(n===8){
   assemble(.31+.69*u,true)
   title('REPLACE JUST THE WING',s,807,88,accent)
  }else if(n===9){
   if(s<1.29){crop(studies[68],0,0,1600,900,1.46,.38,.55);tag('BEFORE',60,65,red)}
   else if(s<3.7){assemble((s-1.29)/2.41);tag('FIT THE ROOTS')}
   else if(s<5.55){shoulder(s-3.7);tag('AFTER',60,65,'#8de6bd')}
   else{
    deck.seek(3.21+.53*(s-5.55));dragon.quaternion.identity()
    orbitRig(u);plate(t)
    if(s<6.29)world.overrideMaterial=wire
    frame(true);world.overrideMaterial=null
    if(s>=6.29)bones(s-6.29)
    title('28 BONES',s-5.55,812,101,accent)
   }
  }else if(n===10){
   if(s<2)shoulder(s*.43)
   else{
    deck.seek(5.96+(s-2)*.24);dragon.quaternion.identity()
    orbitRig(u);frame();bones(s-2)
    tag('SLOW MOTION    /    0.24×')
    if(s<7.6)title(s<3.48?'SHOULDER':s<4.95?'WRIST':'WINGTIPS',s-2,821,87)
   }
  }else if(n===11){
   if(s<2.4)take(42.15,2.2,s/2.4,.42,.29,131)
   else{
    take(44.35,6,(s-2.4)/7.6,null)
    tag('PILOT CAM    +'+((s-2.4)*6/7.6).toFixed(2)+' s')
   }
  }else if(n===12){
   if(s<1.4){
    take(50.35,-6,s/1.4,null);title('REWIND',s,797,108,accent)
   }else{
    take(44.35,6,(s-1.4)/7.6,1.12+.03*s,.2,161,1,44)
    tag('SIDE CAM    +'+((s-1.4)*6/7.6).toFixed(2)+' s')
   }
  }else if(n===13){
   const f=s/8
   if(s<2.8)take(98.1,8,f,null)
   else if(s<5.25)take(98.1,8,f,-.36,.74,148)
   else take(98.1,8,f,2.78,-.16,132)
   tag('●   REC    /    60 Hz',62,61,'#ff8366')
   title(['PILOT','OVERHEAD','FRONT'][s<2.8?0:s<5.25?1:2],s,810,81)
  }else if(n===14){
   if(s<3)take(17.5,3,s/3,2.43-.13*s,-.23,126,-6)
   else if(s<6.15){
    deck.seek(20.5+(s-3)*.65)
    const v=rig.mountPoint().clone(),d=34-24*ease((s-3)/2.4)
    const off=new T.Vector3(.5,.46,.85).multiplyScalar(d).applyQuaternion(dragon.quaternion)
    shot(v.toArray(),v.clone().add(off).toArray(),40);frame()
    if(s>4.9){circle(800,411,126,s-4.9);title('ME',s-4.9,756,106,accent)}
   }else if(s<10)take(37.8,4,(s-6.15)/3.85,-1.14+.09*(s-6.15),.17,169,4)
   else take(41.8,4,(s-10)/4,.42-.09*(s-10),.28,156+7*(s-10),4)
  }else{
   if(s<2.4){take(51,2.4,s/2.4,.8,.24,134);title('GET IT ON GITHUB',s,799,115,accent)}
   else if(s<4.44){model(2,(s-2.4)/2.04);title('TRY A WING IN TRIPO',s-2.4,797,94)}
   else{
    take(17,3.55,(s-4.44)/3.56,.63-.08*(s-4.44),.27,153)
    wash(0,440,0,900,'#10131800','#0a0e14e8')
    title('WHICH DRAGON NEXT?',s-4.44,709,98,accent)
    text('github.com/GameFXAI/Tripo2Dragon',800,812,41,pale,'Arial Black',0,'center')
   }
  }
  if(t>121.6){p.fillStyle='rgba(0,0,0,'+ease((t-121.6)/.4)+')';p.fillRect(0,0,width,height)}
  return image()
 }
 function orbitRig(u){shot([0,-4,4],[22-44*u,102,109],43)}
 function bones(t){
  const v=new T.Vector3()
  function screen(b){b.getWorldPosition(v).project(camera);return [(v.x+1)*800,(1-v.y)*450]}
  rig.bones.forEach((b,i)=>{
   if(!b.parent.isBone||i>t*54)return
   const x=screen(b),y=screen(b.parent)
   rule(...x,...y,accent,3);dot(...x,5);dot(...x,2,ink)
  })
 }
 function cut(t){
  const n=starts.findLastIndex(x=>x<=t),s=t-starts[n],u=s/timing[n]
  deck.end();dragon.quaternion.identity();light(0);camera.clearViewOffset()
  parts.visible=false;asset.visible=true
  p.fillStyle=ink;p.fillRect(0,0,width,height)
  const ui=(i,z=1,x=.5,y=.5)=>crop(studies[69+i],0,0,width,height,z,x,y)
  function chip(str,x=76,y=80){
   p.save();p.font='bold 22px Segoe UI';p.letterSpacing='2px'
   p.fillStyle='#0a1719de';p.beginPath();p.roundRect(x,y,p.measureText(str).width+61,53,28);p.fill()
   dot(x+22,y+27,5,accent);p.fillStyle=pale;p.textAlign='left';p.fillText(str,x+38,y+34);p.restore()
  }
  function click(x,y,d){
   if(d<0||d>.4)return
   p.save();p.globalAlpha=1-ease(d/.4);p.beginPath();p.arc(x,y,8+d*162,0,Math.PI*2);p.strokeStyle='#fff';p.lineWidth=7;p.stroke();p.restore()
  }
  function pointer(x,y){
   p.save();p.translate(x,y);p.rotate(-.29);p.fillStyle='white';p.strokeStyle='#171c20';p.lineWidth=3
   const cursor=new Path2D('M0 0 L0 38 L10 29 L16 44 L23 41 L17 26 L30 26 Z')
   p.fill(cursor);p.stroke(cursor);p.restore()
  }
  function marker(label,x,y,t){
   const f=ease(t*4)
   p.save();p.globalAlpha=f
   const dx=x>800?-1:1
   rule(x,y,x+dx*120*f,y-98*f,'#fff6df',2);dot(x,y,7,accent)
   if(f>.9)chip(label,x+dx*120-(dx<0?166:6),y-149)
   p.restore()
  }
  if(n===0){
   // A low fly-by keeps the neck in profile before the overflight.
   deck.seek(87.18+s*1.04-.5*ease((s-2)/2))
   // Reach into the climb. Keep the muzzle and shoulders at their natural size.
   for(const joint of rig.bones){
    if(/^V_Neck[123]$/.test(joint.name))joint.position.z*=1.22
    if(joint.name==='V_Neck0')joint.rotateX(-.08+.16*ease((s-.55)/.76)-.27*ease((s-1.32)/.72))
    if(joint.name==='V_Jaw')joint.rotateX(.4*ease((s-1.36)/.5))
    if(joint.name==='V_Neck2')joint.rotateX(.055)
   }
   const local=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(dragon.quaternion).add(dragon.position).toArray()
   const along=-127+39*s
   shot(local(6,-8+38*(1-ease(s/.37))+6*ease((s-1.52)/.75),-23+48*ease((s-1.9)/2.5)),local(-19,-29,along),47)
   frame()
  }else if(n===1){
   take(146.35,5.92,s/5.92,null)
   chip('PLAYER FLIGHT')
  }else if(n===2){
   if(s<1.92){
    take(146.35,5.92,(4+s)/5.92,null)
    wash(0,450,0,900,'#08101400','#081014bb')
    title('TRIPO2DRAGON',s,777,133,accent)
   }else if(s<4.2){
    const i=Math.floor((s-1.92)/.76)
    model(Math.min(2,i),((s-1.92)%.76)/.76)
    chip(['BODY','HEAD','WING'][Math.min(i,2)]+'    /    TRIPO')
   }else{
    ui(0)
    const f=ease((s-4.32)/1.05)
    pointer(655+701*f,330+330*f)
    click(1356,660,s-5.62)
   }
  }else if(n===3){
   if(s<2.62){
    ui(1+Math.min(5,Math.floor(s/.436)),1.08,.5,.75)
    chip(window.buildSeconds+' SEC   /   SAVED TRIPO MODELS    ·    TIME-LAPSE',72,32)
   }else if(s<4.42){
    deck.seek(4.2+(s-2.62)*.56);dragon.quaternion.identity();orbitRig(u)
    plate(t);world.overrideMaterial=s<3.32?wire:null;frame(true);world.overrideMaterial=null;bones((s-2.62)*.74)
   }else{
    ui(7);pointer(1172+170*ease(s-4.42),611+49*ease(s-4.42));click(1342,660,s-5.72)
   }
  }else if(n===4){
   const f=s/6
   take(98.4,6,f,null)
   const bank=new T.Euler().setFromQuaternion(dragon.quaternion,'YXZ').z
   p.save();p.translate(196,731)
   p.fillStyle='#061315bf';p.beginPath();p.roundRect(-123,-111,246,214,24);p.fill()
   for(let j=-4;j<=4;j++){
    const angle=j*Math.PI/12
    rule(Math.sin(angle)*84,20-Math.cos(angle)*84,Math.sin(angle)*96,20-Math.cos(angle)*96,pale,2)
   }
   p.save();p.translate(0,20);p.rotate(-bank)
   rule(-94,0,-12,0,accent,5);rule(12,0,94,0,accent,5);dot(0,0,7,accent)
   p.restore()
   text('BANK  '+Math.round(Math.abs(bank)*180/Math.PI)+'°',0,83,27,pale,'Consolas',2,'center')
   p.restore()
   chip('PLAYER FLIGHT')
  }else if(n===5){
   if(s<1.12){
    for(let i=0;i<6;i++)crop(studies[i],i%3*536,Math.floor(i/3)*453,530,447,1+.055*u,.49,i===3?.28:.5)
    chip('01   /   SIX REFERENCE VIEWS')
   }else if(s<3.12){
    // Lead with the first generated design, then reveal the full set.
    const f=ease((s-1.12)/1.52)
    p.fillStyle='#d5d4d2';p.fillRect(0,0,width,height)
    const image=studies[77],w=1590+1600*(1-f),h=w*image.height/image.width
    p.drawImage(image,5+16*(1-f),434-h*.5,w,h)
    chip('CHATGPT   /   BODY 01',72,52)
    wash(0,666,0,900,'#10131800','#101318bc')
   }else{
    plate(t)
    chip('CHATGPT   /   FIVE GENERATED IMAGES',88,32)
    const panelIn=(img,x,y,w,h,delay)=>{
     const f=ease((s-3.12-delay*.4)*6)
     p.save();p.globalAlpha=f;panel(img,x,y+18*(1-f),w,h);p.restore()
    }
    for(let i=0;i<3;i++){
     const y=110+219*i,selected=i===0
     if(selected){p.strokeStyle=accent;p.lineWidth=5;p.strokeRect(184,y-5,628,216)}
     panelIn([studies[77],studies[78],refs[0]][i],189,y,618,206,.13*i)
     text('0'+(i+1),136,y+114,32,selected?accent:pale,'Consolas',2,'center')
    }
    if(s>3.65)text('RIGGED',136,705,19,pale,'Consolas',2,'center')
    panelIn(refs[1],880,110,600,350,.43)
    panelIn(refs[2],880,502,600,252,.58)
    text('HEAD',1180,491,24,pale,'Consolas',3,'center')
    text('WING',1180,785,24,pale,'Consolas',3,'center')
   }
  }else if(n===6){
   if(s<1.9)model(1,.37+.17*s,1.34)
   else if(s<3.27){plate(t);panel(refs[1],0,55,1600,790);chip('HEAD   /   SOURCE')}
   else if(s<4.95)workshop(1,u)
   else {model(1,.94-.23*(s-4.95),1.1);chip('TRIPO   /   3D RESULT')}
  }else if(n===7){
   if(s<1.93)workshop(2,u)
   else if(s<3.75)model(2,(s-1.93)/1.82)
   else if(s<6.7){assemble((s-3.75)/2.95,true);chip('AUTO MIRROR')}
   else take(28.55,3.7,(s-6.7)/3.7,null)
  }else if(n===8){
   if(s<2.4)take(28.55,3.7,(s+1.3)/3.7,null)
   else{
    crop(studies[68],0,0,1600,900,1.15+.52*ease((s-2.4)/2.8),.381,.54)
    chip('FIRST BUILD')
    if(s>4.5)marker('THE SEAM',773,438,s-4.5)
   }
  }else if(n===9){
   if(s<1.9){assemble(s/1.9);chip('SOCKET FIT')}
   else if(s<4.28){
    crop(studies[68],0,0,1600,900,1.12)
    const w=1600*ease((s-2.2)/1.58)
    p.save();p.beginPath();p.rect(0,0,w,900);p.clip();shoulder(1);p.restore()
    rule(w,0,w,900,accent,5);chip(w<800?'BEFORE':'AFTER')
   }else {shoulder(1+(s-4.28)*.78);chip('AFTER')}
  }else if(n===10){
   if(s<3.65){
    deck.seek(5.96+s*.28);dragon.quaternion.identity()
    shot([0,-4,2],[16-7*s,85-10*s,91-11*s],43);frame()
    bones(s);chip('28 BONES    /    SLOW MOTION')
   }else take(3.2,3.35,(s-3.65)/3.35,null)
  }else if(n===11){
   if(s<3.4)take(40.95,3.4,s/3.4,null)
   else{take(44.35,6,(s-3.4)/7.6,null);chip('PILOT   /   +'+((s-3.4)*6/7.6).toFixed(2)+' s')}
  }else if(n===12){
   if(s<1.4)take(50.35,1.4,s/1.4,null)
   else if(s<2.4){take(50.35,-6,s-1.4,null);chip('REWIND')}
   else{take(44.35,6,(s-2.4)/7.6,1.21+.023*s,.14,102+13*ease((s-2.4)/7.6),7,44);chip('PROFILE   /   +'+((s-2.4)*6/7.6).toFixed(2)+' s')}
  }
  return image()
 }

 return {render:window.cut?cut:render,open:buf=>deck.open(buf)}
}
