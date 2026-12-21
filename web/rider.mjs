import * as T from 'three'

// All dimensions below are metres, independent of the dragon's mesh scale.
export function makeRider(root,scale,body){
 const gear=new T.Group()
 root.add(gear)
 gear.scale.set(1/scale.x,1/scale.y,1/scale.z)
 gear.position.set(0,.182,.189)
 const rider=new T.Group()
 gear.add(rider)
 const leather=new T.MeshStandardMaterial({color:0x39211a,roughness:.72})
 const hide=new T.MeshStandardMaterial({color:0x211c1a,roughness:.58})
 const steel=new T.MeshStandardMaterial({color:0x454344,roughness:.42,metalness:.43})
 const brass=new T.MeshStandardMaterial({color:0xb18448,roughness:.39,metalness:.44})
 const cloth=new T.MeshStandardMaterial({color:0x54171b,roughness:.92,side:T.DoubleSide})
 const sphere=new T.SphereGeometry(1,20,16)
 function part(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m)
  return m
 }
 function oval(parent,mat,x,y,z,w,h,d){
  const o=part(parent,sphere,mat,x,y,z)
  o.scale.set(w,h,d)
  return o
 }
 function line(parent,mat,r,...path){
  return part(parent,new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a))),Math.max(20,path.length*2),r,8),mat)
 }
 function limb(mat,r,start,end){
  const a=new T.Vector3(...start),b=new T.Vector3(...end)
  const o=part(rider,new T.CapsuleGeometry(r,Math.max(.01,a.distanceTo(b)-r),5,12),mat)
  o.position.lerpVectors(a,b,.5)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
 }
 oval(gear,hide,0,.01,0,.65,.19,.95)
 oval(gear,leather,0,.18,0,.46,.18,.66)
 oval(gear,hide,0,.35,-.32,.42,.29,.135).rotation.x=-.26
 line(gear,brass,.019,[-.39,.38,-.39],[0,.625,-.405],[.39,.38,-.39])
 line(gear,hide,.048,[-.41,.2,.4],[-.26,.63,.44],[.26,.63,.44],[.41,.2,.4])
 // Fit straps to the actual high points of the back in the bind pose.
 const ray=new T.Raycaster(),surface=new T.Mesh(body.geometry,hide)
 function back(x,z){
  ray.set(new T.Vector3(x/scale.x,.3,.189+z/scale.z),new T.Vector3(0,-1,0))
  const hit=ray.intersectObject(surface,false)[0]
  return hit?(hit.point.y-gear.position.y)*scale.y:0
 }
 for(const s of [-1,1]){
  for(const z of [-.54,.56]){
   const path=[]
   for(let i=0;i<40;i++){
    const x=s*(.22+i*.099),u=z*(1+i*.019)
    path.push([x,back(x,u)+.053-.35*Math.max(0,i-36)/3,u])
   }
   line(gear,leather,.061,...path)
   line(gear,brass,.009,...path.map(([x,y,z])=>[x,y+.048,z]))
   const [ax,ay,az]=path[34]
   oval(gear,hide,ax,ay-.055,az,.215,.106,.157)
   oval(gear,brass,ax,ay+.043,az,.082,.043,.082)
   for(let i=5;i<33;i+=3){
    const [x,y,z]=path[i]
    oval(gear,brass,x,y+.05,z,.032,.016,.032)
   }
  }
  line(gear,leather,.04,[s*.34,.21,.03],[s*.49,.14,.08],[s*.53,-.075,.04])
  part(gear,new T.TorusGeometry(.098,.014,8,24),brass,s*.519,.014,.065)
  limb(leather,.111,[s*.112,.45,0],[s*.388,.251,.302])
  limb(hide,.084,[s*.388,.251,.302],[s*.5,.037,.03])
  oval(rider,hide,s*.502,.041,.134,.084,.066,.171)
  limb(hide,.086,[s*.204,.936,.115],[s*.29,.68,.112])
  limb(steel,.063,[s*.29,.68,.112],[s*.21,.65,.408])
  oval(rider,steel,s*.215,.932,.11,.129,.107,.145)
  oval(rider,hide,s*.21,.648,.43,.062,.064,.083)
  line(gear,hide,.021,[s*.21,.65,.43],[s*.29,.34,.65],[s*.38,.17,.78],[s*.56,-.1,.69])
  for(let i=0;i<5;i++)oval(gear,brass,s*(.08+i*.063),.51-i*.021,-.45,.015,.015,.015)
 }
 oval(rider,hide,0,.719,.061,.224,.36,.158).rotation.x=.24
 oval(rider,leather,0,.599,.027,.221,.062,.174)
 oval(rider,cloth,0,.976,.125,.23,.086,.165)
 oval(rider,hide,0,1.094,.181,.113,.155,.132)
 oval(rider,steel,0,1.14,.176,.124,.144,.146)
 line(rider,brass,.011,[0,1.072,.047],[0,1.209,.057],[0,1.288,.166],[0,1.21,.294])
 part(rider,new T.TorusGeometry(.129,.01,8,32),brass,0,1.115,.18).rotation.x=Math.PI/2
 const fabric=new T.PlaneGeometry(1,1,14,24)
 const cape=part(rider,fabric,cloth)
 cape.frustumCulled=false
 const p=fabric.attributes.position
 return {rider,step(t,bank,heave,fold){
  rider.rotation.set(.08*fold-.6*heave,-.16*bank,.12*bank)
  for(let i=0;i<p.count;i++){
   const u=(i%15)/7-1,v=Math.floor(i/15)/24
   const wave=Math.sin(9*t-9*v+2*u)
   p.setXYZ(i,u*(.19+.23*v)+v*v*(.1*wave+.34*bank),
    .975-.42*v+.115*v*wave+.038*Math.cos(11*u+v*6-t*2)-.08*u*u,
    .034-1.42*v+.06*u*u+.035*v*Math.sin(16*u))
  }
  p.needsUpdate=true;fabric.computeVertexNormals()
 }}
}
