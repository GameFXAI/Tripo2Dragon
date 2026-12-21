import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from '../scripts/serve.mjs'
import {cacheKey} from '../scripts/generate.mjs'
import {once} from 'node:events'
test('reuse is scoped to the part and the exact source image',()=>{
 const bytes=Buffer.from('first')
 assert.equal(cacheKey('wing',bytes),cacheKey('wing',Buffer.from(bytes)))
 assert.notEqual(cacheKey('head',bytes),cacheKey('wing',bytes))
 assert.notEqual(cacheKey('head',bytes),cacheKey('head',Buffer.from('changed')))
})
test('browser jobs refuse foreign requests, invalid images and missing consent',async t=>{
 const server=serve(0)
 t.after(()=>server.close())
 await once(server,'listening')
 const root='http://127.0.0.1:'+server.address().port
 const post=(body,origin=root)=>fetch(root+'/build',{method:'POST',headers:{origin,'X-Dragon':'build','X-Source':'images'},body})
 assert.equal((await post(new FormData(),'https://example.com')).status,403)
 assert.equal((await post(new FormData())).status,400)
 const f=new FormData()
 for(const n of ['body','head','wing'])f.append(n,new Blob([Buffer.from('89504e470d0a1a0a','hex')]),n+'.png')
 assert.match((await (await post(f)).json()).error,/Approve/)
 assert.equal((await (await fetch(root+'/build')).json()).stage,'idle')
 assert.equal((await fetch(root+'/out/models/secret.glb')).status,404)
 assert.equal((await fetch(root+'/web/build.html')).status,200)
})
