import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'

const resource='https://msapi.tripo3d.ai/mcp',auth='https://oauth.tripo3d.ai/oauth2/',scope='asset:read asset:download asset:upload asset:create asset:edit task:read'

const rnd=()=>randomBytes(32).toString('base64url'),state=rnd(),verifier=rnd(),challenge=createHash('sha256').update(verifier).digest('base64url')
let token,url,session,seq=0

async function rpc(method,params,notify=false){
 const r=await fetch(resource,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json, text/event-stream',...(session?{'Mcp-Session-Id':session,'MCP-Protocol-Version':'2025-03-26'}:{})},body:JSON.stringify({jsonrpc:'2.0',...(!notify?{id:++seq}:{}),method,params}),signal:AbortSignal.timeout(120000)})
 if(r.headers.has('mcp-session-id'))session=r.headers.get('mcp-session-id')
 const raw=await r.text()
 if(!r.ok)throw Error('MCP '+r.status)
 if(notify)return
 const d=raw.startsWith('{')?JSON.parse(raw):raw.split('\n').filter(l=>l.startsWith('data:')).map(l=>JSON.parse(l.slice(5))).find(o=>o.id===seq)
 if(!d||d.error)throw Error('MCP request rejected')
 return d.result
}
export async function connect(){
 const server=createServer()
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 try{
const base='http://127.0.0.1:'+server.address().port,redirect_uri=base+'/callback'
const reg=await fetch(auth+'register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:'Tripo2Dragon',redirect_uris:[redirect_uri],grant_types:['authorization_code'],response_types:['code'],token_endpoint_auth_method:'none',scope})})
const {client_id,error,error_description}=await reg.json()
if(!client_id)throw Error('Unable to register Tripo client '+reg.status)
url=auth+'auth?'+new URLSearchParams({response_type:'code',client_id,redirect_uri,state,scope,resource,code_challenge:challenge,code_challenge_method:'S256'})
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Sign-in timed out')),300000)
  server.on('request',async(req,res)=>{
   res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer')
   if(req.headers.host!==new URL(base).host||req.method!=='GET'){res.writeHead(403);return res.end()}
   const a=new URL(req.url,base)
   if(a.pathname==='/connect'){res.writeHead(302,{Location:url});return res.end()}
   if(a.pathname!='/callback'||a.searchParams.get('state')!==state||!a.searchParams.has('code')){
    res.writeHead(400);return res.end('Invalid callback')
   }
   try{
    const r=await fetch(auth+'token',{method:'POST',body:new URLSearchParams({client_id,grant_type:'authorization_code',code:a.searchParams.get('code'),code_verifier:verifier,redirect_uri,resource})})
    token=(await r.json()).access_token
    if(!token)throw Error('Authentication failed')
    res.end('Connected to Tripo2Dragon. Return to your terminal.')
    resolve()
   }catch(e){res.end('Sign-in failed');reject(e)}finally{clearTimeout(timer)}
  })
  console.log('Connect Tripo in your browser',base+'/connect')
 })
 }finally{server.close()}
 await rpc('initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'Tripo2Dragon',version:'0.1'}})
 await rpc('notifications/initialized',{},true)
 const {tools}=await rpc('tools/list',{})
 for(const tool of ['image_to_model','create_image_upload_grant','get_model_task_progress','get_model_task','export_model','get_model_export']){
  if(!tools.some(t=>t.name==='tripo_'+tool))throw Error('Missing Tripo tool '+tool)
 }
}
export async function tool(name,args){
 const data=await rpc('tools/call',{name:'tripo_'+name,arguments:args})
 if(data.isError)throw Error('Tripo rejected '+name+'. Check account, credits and model availability.')
 return data.structuredContent||JSON.parse(data.content[0].text)
}
