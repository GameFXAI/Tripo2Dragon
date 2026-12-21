import {chromium} from 'playwright-core'
import {serve} from './serve.mjs'
import {once} from 'node:events'
import fs from 'node:fs'
for(const part of ['body','head','wing'])if(!fs.existsSync('input/'+part+'.glb'))throw Error('Use three saved Tripo models for capture.')
fs.mkdirSync('out/cut',{recursive:true})
const server=serve(0)
await once(server,'listening')
const b=await chromium.launch({channel:'chrome'})
const base='http://127.0.0.1:'+server.address().port
try{
 const p=await b.newPage({viewport:{width:1600,height:900}})
 p.on('pageerror',console.error)
 await p.goto(base+'/web/build.html')
 await p.locator('#go:enabled').waitFor()
 const capture=async n=>p.screenshot({path:'out/cut/ui'+n+'.jpg',quality:98})
 await p.locator('#go').hover()
 await p.waitForTimeout(300)
 await capture(0)
 await p.locator('#go').click()
 const history=[]
 let previous=''
 for(let i=0;i<1000;i++){
  const title=await p.locator('h2').textContent()
  if(title!==previous){
   previous=title
   await capture(history.length+1)
   history.push({title,at:Date.now()})
   fs.writeFileSync('out/cut/history.json',JSON.stringify(history))
   console.log(title)
   if(title.includes('ready')||title.includes('Stopped'))break
  }
  await p.waitForTimeout(250)
 }
 if(history.length!==7||!previous.includes('ready'))throw Error('Review the captured stages before rendering.')
 const href=await p.locator('#flight').getAttribute('href')
 console.log(href)
 if(!href)throw Error('No flight output')
 await p.locator('#flight').click()
 await p.waitForSelector('#fly:enabled',{timeout:150000})
 await capture(12)
 console.log(await p.locator('#fly').textContent())
 await p.locator('#fly').click()
 await p.waitForTimeout(1200)
 await capture(13)
}finally{await b.close();server.close()}
