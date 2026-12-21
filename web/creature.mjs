import {makeRider} from './rider.mjs'
import {skin} from './skin.mjs'
import {MathUtils as M,Vector3,Quaternion} from 'three'
export function createDragon(scene){
 // Elder preset in metres.
 const metric=scene.getObjectByName('DragonMetres')
 if(!metric)throw Error('Rebuild rig.glb with rig.mjs')
 // Move the shared export scale up one level so the camera and fire use it too.
 scene.scale.copy(metric.scale)
 metric.scale.setScalar(1)
 const length=scene.scale.z
 scene.rotation.y=Math.PI
 scene.position.y=-.106*length
 const bones=[]
 scene.traverse(m=>{
  if(m.isSkinnedMesh){skin(m);m.frustumCulled=false;m.castShadow=m.receiveShadow=true}
  if(m.isBone)bones.push(m)
 })
 const bone=name=>scene.getObjectByName('V_'+name)
 const jaw=bone('Jaw'),chain=(name,n)=>Array.from({length:n},(_,i)=>bone(name+i))
 const neck=chain('Neck',4),tail=chain('Tail',9)
 const sides=['L','R'].map(name=>({wing:chain('Wing'+name,5),leg:bone('Leg'+name)}))
 const stroke=new Float64Array(5)
 const chest=bone('Root'),hips=bone('Hips')
 // Fill out the pelvis below the saddle. The first tail joint limits
 // longitudinal scaling so the long chain retains its taper and flex.
 hips.scale.set(1.26,1.30,1.34)
 tail[0].scale.set(1.08,1.05,1.15/1.34)
 for(const {leg} of sides)leg.scale.set(1.07,1.12,1.04)
 const pilot=makeRider(chest,scene.scale,scene.getObjectByName("Body03"))
 let beat=0,effort=0

 const drag=new Float64Array(9),rise=drag.slice()
 const pivot=new Vector3(0,.106,.183),offset=new Vector3()
 const delayed=new Float64Array(4)
 let surge=0,heave=0,sway=0,tilt=0,load=0,lean=0
 let fold=0,sweep=0,bend=0
 function step(dt,s,x,y,mouth,steer){
  const {time:t,bank,power}=s
  const filter=(a,b,k)=>M.damp(a,b,k,dt)
  fold=filter(fold,s.tuck,10)

  effort=filter(effort,power,fold>.1?7:3)
  if(effort<.005)beat=0
  else beat+=dt*.42
  const phase=2*Math.PI*beat
  sweep=filter(sweep,.36*(1-Math.cos(phase))*effort,7)
  bend=filter(bend,.38*Math.sin(phase-.85)*effort,8)
  const target=(.72*Math.sin(phase)+.09*Math.sin(phase*2))*effort*(1-fold)
  for(let i=0;i<5;i++)stroke[i]=filter(stroke[i],i?stroke[i-1]:target,i?10:7)
  // The downstroke lifts the rib cage first. Filter the recorded
  // stroke and load separately so clip boundaries cannot kick the seat.
  const air=(1-fold)*(.64*Math.sin(1.04*t)+.36*Math.sin(1.71*t+.6))
  load=filter(load,M.clamp(s.normalLoad/35,-1,1),4)
  surge=filter(surge,stroke[2],8)
  heave=filter(heave,-.034*surge+.004*air-.004*load,7)
  tilt=filter(tilt,.112*surge-.034*air+.04*load+.06*fold,6)
  sway=filter(sway,.11*steer+.06*bank+.018*Math.sin(1.38*t),5)
  lean=filter(lean,bank,3)
  chest.rotation.set(tilt,-.08*(bank-lean),sway)
  chest.position.copy(pivot).sub(offset.copy(pivot).applyQuaternion(chest.quaternion))
  chest.position.y+=heave
  chest.position.z+=.006*(surge-stroke[0])
  riderPose(t,lean,heave,fold)
  hips.rotation.set(-tilt*.92+.053*stroke[4],.15*(bank-lean)+.025*Math.sin(t*1.6),-.77*sway)
  sides.forEach(({wing:w,leg},i)=>{
   const sign=i?1:-1
   const set=(j,p,a,r)=>w[j].rotation.set(p,sign*a,sign*r,'YZX')
   // Keep the scapula anchored to this chest. Pass the stroke down the
   // membrane with a delay instead of transplanting a different wingspan.
   w[0].position.set(sign*(.058-.008*stroke[0]),.136+.011*stroke[1],.217-.012*sweep)
   set(0,-.32*y,.24*sweep+1.24*fold,stroke[0]-.14*fold-.065*(1-power)+.062*air+.02*Math.sin(t*1.24+i*.48)-sign*.2*steer)
   set(1,0,-.58*sweep-1.23*fold,.85*(stroke[1]-stroke[0])+.34*bend+.41*fold)
   set(2,-.25*y,.82*sweep+1.81*fold,.92*(stroke[2]-stroke[0])+.45*bend-.49*fold)
   set(3,0,.19*sweep+.218*fold,.67*(stroke[3]-stroke[2])-.09*fold)
   set(4,0,.08*fold,.57*(stroke[4]-stroke[3])+.036*Math.sin(t*2.7-1))
   leg.rotation.set(.115+.16*fold-.14*stroke[3],0,-sign*(.09+.035*lean))
  })
  neck.forEach((b,i)=>{
   const a=i/3
   delayed[i]=filter(delayed[i],i?delayed[i-1]:surge,9)
   const nod=.032*Math.sin(1.59*t-a*1.9)+.016*Math.sin(.93*t-a)-.10*delayed[i]
   // A shallow S curve carries the skull above the hanging throat.
   b.rotation.set([-.147,-.046,.128,.145][i]+nod-(s.neckPitch??0)/4-.055*fold-.21*tilt,
    (s.neckYaw??0)/4-.048*bank+.018*Math.sin(t*1.22-a*1.7),-.083*bank-.2*sway)
  })
  jaw.rotation.x=-.65+.73*(s.jawOpen??mouth)+.014*Math.sin(t*2)
  tail.forEach((b,i)=>{
   drag[i]=filter(drag[i],i?drag[i-1]:-.115*bank,8)
   rise[i]=filter(rise[i],i?rise[i-1]:-.12*y-.095*stroke[0],9)
   b.rotation.set(rise[i]+.016*Math.sin(2*t-i*.51),drag[i]+.023*Math.sin(1.6*t-i*.48),0)
  })
 }
 const axis=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-Math.PI/2)
 function fire(group){
  jaw.getWorldPosition(group.position)
  neck[3].getWorldQuaternion(group.quaternion).multiply(axis)
  group.translateX(.1)
 }
 // Put the saddle at the flight origin. Camera distances stay in
 // flight metres regardless of the character's wingspan.
 scene.position.set(0,-.182*length,.189*length)
 const modelOffset=scene.position.clone().add(new Vector3(0,.106*length,0))
 const eye=new Vector3()
 const riderState=[0,0,0]
 function riderPose(t,b,h,f){
  riderState[0]=b;riderState[1]=h;riderState[2]=f
  pilot.step(t,b,h,f)
 }
 function showRider(visible){pilot.rider.visible=visible}
 function cockpit(camera,dragon,pan,tilt){
  eye.set(-.001*lean,.1956,.1915).applyQuaternion(chest.quaternion).add(chest.position)
  eye.multiply(scene.scale).applyQuaternion(scene.quaternion).add(scene.position)
  camera.position.copy(eye).applyQuaternion(dragon.quaternion).add(dragon.position)
  camera.quaternion.copy(dragon.quaternion)
  camera.rotateY(pan);camera.rotateX(tilt-.116)
 }
 const saddlePoint=new Vector3()
 function mountPoint(){return chest.localToWorld(saddlePoint.set(0,.182,.189))}
 const skull=new Vector3()
 function neckPoint(){return neck[3].getWorldPosition(skull)}
 return {bones,step,fire,riderPose,riderState,showRider,cockpit,modelOffset,mountPoint,neckPoint,scale:scene.scale}
}


