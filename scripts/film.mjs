import {chromium} from 'playwright-core'
import {serve} from './serve.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
const [take,view='recorded']=process.argv.slice(2),test=take==='--proof',showcase=test||take==='--showcase'
if(!take||!['profile','wide','recorded'].includes(view))throw Error('Use npm run film -- path.t2d [recorded|profile|wide] or --showcase')
const data=showcase?null:readFileSync(take)
const server=serve(0)
await once(server,'listening')
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let ff
try{
 const page=await b.newPage({viewport:{width:1600,height:900}})
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,320))})
 await page.goto('http://127.0.0.1:'+server.address().port+'/?film'+(showcase?'':'&replay'))
 await page.waitForFunction(()=>window.studio!=null,undefined,{timeout:60000})
 let duration=72
 if(data){
  await page.evaluate(()=>window.bytes=[])
  for(let i=0;i<data.length;i+=524288)await page.evaluate(s=>{window.bytes.push(Uint8Array.from(atob(s),x=>x.charCodeAt(0)))},data.subarray(i,i+524288).toString('base64'))
  duration=await page.evaluate(async()=>window.studio.open(await new Blob(window.bytes).arrayBuffer()))
 }
 const fps=24,total=test?12:Math.max(1,Math.floor(duration*fps))
 mkdirSync('out',{recursive:true})
 let done
 if(!test){
  ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','16','-movflags','+faststart',showcase?'out/picture.mp4':'out/'+view+'.mp4'],{stdio:['pipe','inherit','inherit']})
  done=once(ff,'exit')
 }
 for(let i=0;i<total;i++){
  const t=test?6*i+3:i/fps
  const jpg=Buffer.from(await page.evaluate(([t,v])=>window.studio.render?window.studio.render(t):window.studio.capture(t,v),[t,view]),'base64')
  if(test)writeFileSync('out/proof-'+i+'.jpg',jpg)
  else if(!ff.stdin.write(jpg))await once(ff.stdin,'drain')
  if(i%144===0)console.log(i,total)
 }
 if(ff){ff.stdin.end();if((await done)[0])throw Error('Encoding failed')}
}finally{ff?.stdin.end();await b.close();server.close()}
