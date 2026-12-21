import {execFileSync} from 'node:child_process'
import {prepare} from './generate.mjs'
import {connect} from './tripo.mjs'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
execFileSync(process.env.PYTHON||'python',['-c','import numpy,scipy,trimesh,manifold3d,PIL'])
const pending=['body','head','wing'].filter(p=>!existsSync('input/'+p+'.glb'))
if(pending.length){
 if(!process.argv.includes('--paid'))throw Error('Missing Tripo approval')
 const tasks=pending.map(name=>prepare(name,false,process.env.DRAGON_CACHE))
 await connect(link=>process.send({stage:'connect',link}))
 for(const [i,task] of tasks.entries()){
  process.send({stage:'generate',part:pending[i]})
  await task()
 }
}
const hash=createHash('sha256').update(readFileSync('input/body.glb')).digest('hex')
if(hash==='ed9288e3fe6c2c06be3900119055c6fdba070002f56eff53e987a98e85e2f410')process.argv.push('--bent')
await import('./build.mjs')
const b=readFileSync('out/rig.glb')
const g=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
const joints=g.skins[0].joints.length
const faces=g.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+g.accessors[p.indices].count/3,0)
if(joints!==28||!Number.isInteger(faces)||faces<1)throw Error('Invalid rig')
process.send({stage:'verified',joints,faces})
