import assert from 'node:assert/strict'

// Dimensions in the fully extended bind pose, from Pixomondo's Sven Martin:
// https://www.artofvfx.com/house-of-the-dragon-sven-martin-vfx-supervisor-pixomondo/
export function sizeDragon(g){
 const bounds=g.meshes.map(m=>g.accessors[m.primitives[0].attributes.POSITION])
 const extent=i=>Math.max(...bounds.map(a=>a.max[i]))-Math.min(...bounds.map(a=>a.min[i]))
 const s=90/extent(2)
 const scale=[150/extent(0),s,s]
 assert(scale.every(v=>Number.isFinite(v)&&v>0))
 const children=g.scenes[0].nodes
 g.scenes[0].nodes=[g.nodes.push({name:'DragonMetres',scale,children})-1]
 console.log('Bind dimensions (metres)',scale.map((v,i)=>v*extent(i)))
}
