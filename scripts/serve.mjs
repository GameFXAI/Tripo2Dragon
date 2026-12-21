import {jobs} from './jobs.mjs'
import {saveFrame} from './save-frame.mjs'
import {saveTake} from './save-take.mjs'
import {createServer} from 'node:http'
import {createReadStream,existsSync} from 'node:fs'
import {extname} from 'node:path'
import {pathToFileURL} from 'node:url'
export function serve(port=8186){
 const build=jobs()
 const server=createServer((req,res)=>{
  res.setHeader('X-Frame-Options','DENY')
  const host='127.0.0.1:'+server.address().port
  if(req.headers.host!==host){res.writeHead(403);res.end();return}
  if(req.url==='/build')return build(req,res,host)
  if(req.url==='/frame')return saveFrame(req,res,host)
  if(req.url==='/takes')return saveTake(req,res,'out/takes',server.address().port)
  if(!req.url.startsWith('/')||req.url.startsWith('//')){res.writeHead(400);res.end();return}
  const url=new URL(req.url,'http://localhost')
  const path=url.pathname.slice(1)||'web/index.html'
  const allowed=/^(web\/[\w-]+\.(?:mjs|html|css|glsl|dat)|out\/(?:builds\/[a-f0-9]{24}\/out\/)?(?:rig|parts)\.glb|input\/(?:head|wing|body)\.png|docs\/(?:cover.jpg|showcase.mp4|launch.jpg|launch.mp4)|node_modules\/three\/(?:build|examples\/jsm)\/[\w./-]+\.js)$/
  if(!allowed.test(path)||path.includes('..')||!existsSync(path)){res.writeHead(404);res.end();return}
  const type={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.mp4':'video/mp4','.jpg':'image/jpeg'}
  res.writeHead(200,{'Content-Type':type[extname(path)]||'application/octet-stream','Cache-Control':'no-store'})
  if(req.method==='HEAD'){res.end();return}
  createReadStream(path).on('error',()=>res.destroy()).pipe(res)
 })
 return server.listen(port,'127.0.0.1')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const server=serve(Number(process.env.PORT||8186))
 server.on('listening',()=>console.log('Tripo2Dragon   http://127.0.0.1:'+server.address().port))
}
