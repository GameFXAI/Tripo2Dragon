import {chromium} from 'playwright-core'
import {serve} from './serve.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs'
const [take,view='recorded']=process.argv.slice(2),test=take==='--proof',showcase=test||take==='--showcase'
if(!take||!['profile','wide','recorded'].includes(view))throw Error('Use npm run film -- path.t2d [recorded|profile|wide] or --showcase')
const data=showcase?(process.env.FLIGHT?readFileSync(process.env.FLIGHT):null):readFileSync(take)
const server=serve(0)
await once(server,'listening')
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let ff
try{
 const page=await b.newPage({viewport:{width:1600,height:900}})
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,320))})
 if(showcase){
  const files=Array.from({length:68},(_,i)=>'input/studies/'+i+(i<6?'.png':'.jpg'))
  await page.addInitScript(list=>window.studies=list,files.map((f,i)=>(i<=12||[51,59,67].includes(i))&&existsSync(f)?'/'+f:null))
  await page.route('**/input/studies/*',r=>{
   const path=new URL(r.request().url()).pathname.slice(1)
   return files.includes(path)?r.fulfill({path}):r.abort()
  })
 }
 await page.goto('http://127.0.0.1:'+server.address().port+'/?film'+(showcase?'':'&replay'))
 await page.waitForFunction(()=>window.studio!=null,undefined,{timeout:150000})
 const start=showcase&&!test?Number(process.argv[4]||0):0,end=showcase&&!test?Number(process.argv[5]||20):Infinity
 let duration=180
 if(data){
  await page.evaluate(()=>window.bytes=[])
  for(let i=0;i<data.length;i+=524288)await page.evaluate(s=>{window.bytes.push(Uint8Array.from(atob(s),x=>x.charCodeAt(0)))},data.subarray(i,i+524288).toString('base64'))
  const seconds=await page.evaluate(async()=>window.studio.open(await new Blob(window.bytes).arrayBuffer()))
  if(!showcase)duration=seconds
 }
 const fps=30,total=test?20:Math.max(1,Math.floor(duration*fps))
 mkdirSync('out',{recursive:true})
 let done
 if(!test){
  ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-threads','4','-crf','18','-movflags','+faststart',showcase?(process.argv[4]?'out/part'+start+'.mp4':'out/picture.mp4'):'out/'+view+'.mp4'],{stdio:['pipe','inherit','inherit']})
  ff.stdin.on('error',e=>console.error(e.message))
  done=once(ff,'exit')
 }
 for(let i=start*9*fps;i<Math.min(end*9*fps,total);i++){
  const t=test?9*i+4.5:i/fps
  const jpg=Buffer.from(await page.evaluate(([t,v])=>window.studio.render?window.studio.render(t):window.studio.capture(t,v),[t,view]),'base64')
  if(test)writeFileSync('out/proof-'+i+'.jpg',jpg)
  else if(!ff.stdin.write(jpg))await once(ff.stdin,'drain')
  if(i%144===0)console.log(i,total)
 }
 if(ff){ff.stdin.end();if((await done)[0])throw Error('Encoding failed')}
}finally{ff?.stdin.end();await b.close();server.close()}
