import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {serve} from '../scripts/serve.mjs'
import {chromium} from 'playwright-core'

test('all part presets can be inspected without signing in',()=>{
 for(const [name,n] of Object.entries({body:550000,wing:190000,head:400000})){
  const s=execFileSync(process.execPath,['scripts/generate.mjs',name,'--dry-run'],{encoding:'utf8'})
  assert.ok(s.includes(String(n)))
 }
})
test('browser recorder, replay and privacy boundary',async t=>{
 const server=serve(0)
 t.after(()=>server.close())
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port
 assert.equal((await fetch(url+'/out/takes/private.t2d')).status,404)
 assert.equal((await fetch(url+'/takes',{method:'POST',body:'invalid'})).status,403)
 const b=await chromium.launch({channel:'chrome'})
 t.after(()=>b.close())
 const p=await b.newPage()
 await p.route('**/out/rig.glb',r=>r.fulfill({status:404}))
 await p.goto(url)
 await p.waitForSelector('#watch')
 await p.click('#watch')
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>0)
 await p.keyboard.press('Escape')
 await p.waitForSelector('#watch')
 const row=await p.evaluate(async()=>{
  const {flightDeck}=await import('/web/flight-deck.mjs')
  const {PerspectiveCamera,Group,Vector3}=await import('three')
  const camera=new PerspectiveCamera(),dragon=new Group(),position=new Vector3()
  const bone=new Group();bone.name='head'
  const deck=flightDeck({camera,dragon,bones:[bone],position,read:()=>[9],write:()=>{}})
  deck.start()
  for(let i=0;i<361;i++){
   position.y=i;camera.fov=35+i/10;bone.rotation.x=i/360;deck.capture()
  }
  deck.stop()
  const [saved]=await deck.list()
  const seconds=await deck.load()
  const data=await deck.file().arrayBuffer()
  deck.open(data);deck.seek(1.025)
  const result=[seconds,position.y,camera.fov,bone.rotation.x]
  deck.end();result.push(position.y)
  await deck.remove(saved.id)
  result.push((await deck.list()).length)
  new Uint8Array(data)[0]=0
  try{deck.open(data)}catch{result.push('rejected')}
  return result
 })
 assert.equal(row[0],6)
 assert.ok(Math.abs(row[1]-61.5)<1e-8)
 assert.ok(Math.abs(row[2]-41.15)<1e-4)
 assert.ok(Math.abs(row[3]-61.5/360)<1e-4)
 assert.deepEqual(row.slice(4),[360,0,'rejected'])
})

