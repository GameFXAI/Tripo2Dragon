import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'

const venv=resolve('out/python')
const py=resolve(venv,process.platform==='win32'?'Scripts/python.exe':'bin/python')
if(!process.env.PYTHON){
 if(!existsSync(py))execFileSync(process.platform==='win32'?'python':'python3',['-m','venv',venv],{stdio:'inherit'})
 process.env.PYTHON=py
}
try{
 execFileSync(process.env.PYTHON,['-c','import numpy,scipy,trimesh,manifold3d,PIL'],{stdio:'ignore'})
}catch{
 if(process.env.PYTHON!==py)throw Error('Missing build dependencies in PYTHON. Install requirements.txt in that environment.')
 execFileSync(py,['-m','pip','install','-r','requirements.txt'],{stdio:'inherit'})
}
if(!existsSync('node_modules/three/package.json'))execFileSync(process.execPath,[process.env.npm_execpath,'ci'],{stdio:'inherit'})
const {serve}=await import('./serve.mjs')
const server=serve(Number(process.env.PORT||8186))
server.on('listening',()=>console.log('Build a dragon  http://127.0.0.1:'+server.address().port+'/web/build.html'))
