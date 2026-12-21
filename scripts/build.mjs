import {fileURLToPath} from 'node:url'
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
mkdirSync('out',{recursive:true})
const run=(script,...args)=>{
 process.send?.({stage:script})
 execFileSync(script.endsWith('.py')?(process.env.PYTHON||'python'):process.execPath,[fileURLToPath(new URL(script,import.meta.url)),...args],{stdio:'inherit'})
}
run('unpack.mjs','body','head','wing')
run('refine.py',...process.argv.slice(2))
run('assemble.py')
if(!process.argv.includes('--preview')){
 run('join.py')
 run('material.mjs')
 run('rig.mjs')
}
