import * as T from 'three'

// Tile a small irregular scale relief in bind space. Sampling all three
// planes keeps the leather grain continuous through a UV boundary.
let relief
function scales(){
 if(relief)return relief
 const n=512,data=new Uint8Array(n*n)
 const rand=(x,y)=>{const a=Math.sin((x&31)*17.31+(y&31)*43.07)*17427;return a-Math.floor(a)}
 for(let i=0;i<n*n;i++){
  const u=(i%n)/16,v=Math.floor(i/n)/16
  let a=3,b=3,h=0
  for(let x=Math.floor(u)-1;x<=Math.floor(u)+1;x++)for(let y=Math.floor(v)-1;y<=Math.floor(v)+1;y++){
   const r=(u-x-.17-.66*rand(x,y))**2+(v-y-.17-.66*rand(y+3,x))**2
   if(r<a){b=a;a=r;h=rand(x+8,y+13)}else b=Math.min(b,r)
  }
  data[i]=Math.max(0,Math.min(255,132+65*h-120*a-92*Math.exp(-20*(b-a))))
 }
 relief=new T.DataTexture(data,n,n,T.RedFormat)
 relief.wrapS=relief.wrapT=T.RepeatWrapping
 relief.magFilter=T.LinearFilter;relief.minFilter=T.LinearMipmapLinearFilter
 relief.anisotropy=8;relief.generateMipmaps=true;relief.needsUpdate=true
 return relief
}
function grain(shader){
 shader.uniforms.scaleMap={value:scales()}
 const decl='varying vec3 bindP,bindN;\n'
 shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bindP=position;bindN=normal;')
 shader.fragmentShader=decl+`
 uniform sampler2D scaleMap;
 float plate(vec3 p,vec3 w){
   return dot(w,vec3(texture2D(scaleMap,p.yz).r,texture2D(scaleMap,p.xz).r,texture2D(scaleMap,p.xy).r))-.54;
 }
 `+shader.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  vec3 plane=pow(abs(bindN),vec3(4.));
  plane/=max(.001,dot(plane,vec3(1.)));
  vec3 warp=sin(bindP.zxy*135.+sin(bindP.xyz*251.))*.00056;
  vec3 bp=bindP+warp;
  float large=plate(bp*vec3(1.05,1.32,.82),plane);
  float patches=plate(bp*vec3(.26,.45,.215),plane);
  float grain=plate(bp*vec3(13.,19.,10.),plane);
  float scute=plate(bp*vec3(4.,5.6,3.4),plane);
  float wear=smoothstep(-.19,.25,patches+.8*large);
  float seat=1.-smoothstep(.005,.025,length((bindP.xz-vec2(0.,.189))*vec2(.78,1.)));
  diffuseColor.rgb*=mix(vec3(.64,.74,.66),vec3(1.14,1.18,1.01),wear);
  diffuseColor.rgb*=max(.25,1.+grain*.51+scute*.72+large*.32);
  diffuseColor.rgb*=1.-.56*seat*smoothstep(.138,.17,bindP.y);
  // Share the same mottled hide across the chest and both scapulae.
  // Fade by anatomical position so the effect survives material splits.
  float span=abs(bp.x);
  float shoulder=smoothstep(.006,.034,span)*(1.-smoothstep(.104,.185,span))
    *smoothstep(.013,.094,bp.z)*(1.-smoothstep(.265,.33,bp.z))*smoothstep(.037,.089,bp.y);
  // Carry wrinkles and overlapping plates diagonally off the spine.
  float sweep=bp.z*1.14-span*.57+.011*sin(span*41.+bp.z*27.)+.006*large;
  float wrinkles=sin(sweep*687.+grain*1.7)*.5+.5;
  float groove=pow(wrinkles,5.);
  vec3 direction=vec3(span,bp.y*.83-bp.z*.55,sweep);
  float scales=plate(direction*vec3(10.,11.,8.),plane);
  float pores=plate(direction*vec3(22.,25.,19.),plane);
  vec3 hide=mix(vec3(.051,.058,.043),vec3(.118,.123,.082),wear);
  hide*=max(.25,1.+grain*.75+pores*.94+scales*1.35+large*.19+patches*.21-.18*groove);
  diffuseColor.rgb=mix(diffuseColor.rgb,hide,.72*shoulder);
  float ridge=(grain*.009+scute*.029+large*.043)*(1.+.42*shoulder)+shoulder*(.059*scales+.019*pores-.011*groove);
 `).replace('#include <normal_fragment_maps>',`
  vec3 baseN=normal;
  #include <normal_fragment_maps>
  normal=normalize(mix(normal,baseN,shoulder*.38));
  vec3 uGrad=cross(dFdy(-vViewPosition),normal),vGrad=cross(normal,dFdx(-vViewPosition));
  float area=dot(dFdx(-vViewPosition),uGrad);
  normal=normalize(normal-sign(area)*(dFdx(ridge)*uGrad+dFdy(ridge)*vGrad)/max(abs(area),.000001));
 `)
}

// Estimate membrane thickness in the spread pose. The spars and knuckles
// remain opaque, while direct sunlight can pass through the thin leather.
export function skin(m){
 const mat=m.material
 mat.metalness=0
 mat.roughnessMap=null
 mat.roughness=.72
 mat.map.anisotropy=8
 mat.normalMap.anisotropy=4
 mat.onBeforeCompile=grain
 if(mat.name!=='Wing_R')return
 mat.normalScale.multiplyScalar(.52)
 mat.color.multiplyScalar(1.08)
 const p=m.geometry.attributes.position
 const thin=new Float32Array(p.count),lo=new Float32Array(512*384).fill(1),hi=new Float32Array(lo.length).fill(-1)
 function cell(i){return Math.floor(Math.abs(p.getX(i))*500)*384+Math.floor(p.getZ(i)*500)+20}
 for(let i=0;i<p.count;i++){
  const k=cell(i),y=p.getY(i)
  for(const a of [-384,0,384])for(const b of [-1,0,1]){
   const j=k+a+b
   lo[j]=Math.min(lo[j],y);hi[j]=Math.max(hi[j],y)
  }
 }
 for(let i=0;i<p.count;i++){
  const k=cell(i)
  thin[i]=T.MathUtils.smoothstep(Math.abs(p.getX(i)),.12,.36)*(1-T.MathUtils.smoothstep(hi[k]-lo[k],.002,.016))
 }
 m.geometry.setAttribute('membrane',new T.BufferAttribute(thin,1))
 mat.onBeforeCompile=shader=>{
  grain(shader)
  shader.vertexShader='attribute float membrane; varying float vThin;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vThin=membrane;')
  shader.fragmentShader='varying float vThin;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   #if NUM_DIR_LIGHTS > 0
    float back = max(0.,-dot(normal,directionalLights[0].direction));
    float glow = pow(max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction)),4.);
    vec3 scatter=vec3(.195,.090,.042)*sqrt(max(vec3(.0),diffuseColor.rgb));
    outgoingLight+=scatter*vThin*directionalLights[0].color*(.023+.32*back+.23*glow);
   #endif
   #include <opaque_fragment>`)
 }
}


