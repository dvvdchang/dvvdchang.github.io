// Sites hosts this small gateway. The GitHub job can replace game assets only.
const repository = 'dvvdchang/dvvdchang.github.io'
const issuer = 'https://token.actions.githubusercontent.com'
const branch = 'refs/heads/godsim'
const endpoint = 'https://genesis-atlas-dvvd.exactradish2048.chatgpt.site/_release'
const mime = {html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',json:'application/json',webp:'image/webp',svg:'image/svg+xml',ico:'image/x-icon',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',woff2:'font/woff2',wasm:'application/wasm',ogg:'audio/ogg',mp3:'audio/mpeg',wav:'audio/wav',txt:'text/plain; charset=utf-8'}
const fallback = /*BUNDLE*/null
const bytes = s => Uint8Array.from(atob(s), a=>a.charCodeAt(0))
const read64 = s => bytes(s.replace(/-/g,'+').replace(/_/g,'/'))
const parsePart = s => JSON.parse(new TextDecoder().decode(read64(s)))
const utf8 = s => new TextEncoder().encode(s)
const fail = (code,msg) => new Response(msg,{status:code,headers:{'Cache-Control':'no-store'}})
const validPath = p => /^[\w.-]+(?:\/[\w.-]+)*$/.test(p) && !p.split('/').some(k=>k.startsWith('.')) && Object.hasOwn(mime,p.split('.').pop())
let keyCache
async function verify(token){
  if(!token||token.length>10000) return null
  const parts=token.split('.')
  if(parts.length!==3)return null
  const [h,p,sig]=parts, {kid,alg}=parsePart(h), c=parsePart(p)
  const now=Date.now()/1000
  if (alg!=='RS256'||typeof kid!=='string'||c.iss!==issuer||c.repository!==repository||
      String(c.repository_id)!=='1175859484'||String(c.repository_owner_id)!=='233379296'||
      c.event_name!=='push'||c.ref!==branch||!/^\w{40}$/.test(c.sha)||
      c.workflow_ref!==repository+'/.github/workflows/godsim.yml@'+branch||
      !(Number.isInteger(c.exp)&&c.exp>now&&c.iat>now-900&&c.iat<=now+60&&c.nbf<=now+60)||
      !Number.isSafeInteger(+c.run_number)||+c.run_number<1) return null
  if(!keyCache||now-keyCache.time>300){
    const res=await fetch(issuer+'/.well-known/jwks',{redirect:'error'})
    if(!res.ok)throw Error('issuer unavailable')
    keyCache={time:now,keys:(await res.json()).keys}
  }
  const key=keyCache.keys.find(j=>j.kid===kid&&j.kty==='RSA'&&j.use==='sig')
  if(!key)return null
  const pub=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pub,read64(sig),utf8(h+'.'+p)) ? c : null
}
async function publish(request,bucket){
  let identity
  try {identity=await verify((request.headers.get('Authorization')||'').replace(/^Bearer /,''))}
  catch {return fail(401,'Unverified identity')}
  if(!identity)return fail(403,'Unexpected identity')
  if(!(Number(request.headers.get('content-length'))>0&&Number(request.headers.get('content-length'))<=8e6))return fail(413,'Invalid size')
  const raw=await request.arrayBuffer()
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('')
  if(identity.aud!==endpoint+'/'+digest)return fail(403,'Invalid audience')
  const {sha,files}=JSON.parse(new TextDecoder().decode(raw))
  if(sha!==identity.sha||!files?.['index.html']||Object.keys(files).length>250 ||
      !Object.entries(files).every(([p,v])=>validPath(p)&&typeof v==='string'&&v.length%4===0&&/^[0-9A-Za-z+/]*={0,2}$/.test(v)))return fail(400,'Invalid game bundle')
  const key='godsim/current.json',previous=await bucket.get(key)
  const before=previous?await previous.json():null
  if(before&&before.run>=Number(identity.run_number)){
    if(before.sha===sha)return Response.json(before)
    return fail(409,'Newer version already published')
  }
  // Store immutable versions before updating the pointer. Concurrent jobs cannot overwrite a newer version.
  await bucket.put('godsim/'+sha,raw,{onlyIf:{etagDoesNotMatch:'*'}})
  const current={sha,run:Number(identity.run_number),time:new Date().toISOString()}
  const saved=await bucket.put(key,JSON.stringify(current),{onlyIf:previous?{etagMatches:previous.etag}:{etagDoesNotMatch:'*'}})
  if(!saved)return fail(409,'Another release finished first')
  return Response.json(current)
}
let cached
async function snapshot(bucket,sha){
  if(cached?.sha===sha)return cached
  if(sha===fallback.sha)return fallback
  const bundle=await bucket.get('godsim/'+sha)
  if(!bundle)return null
  cached=await bundle.json()
  return cached
}
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname
  if(path==='/_release')return request.method==='POST'?publish(request,env.BUCKET):fail(405,'POST only')
  if(!['GET','HEAD'].includes(request.method))return fail(405,'Read only')
  const match=path.match(/^\/_v\/([a-f0-9]{40}|bundled)\/(.+)$/)
  let meta={sha:fallback.sha,run:0},bundle=fallback
  const file=match?match[2]:path==='/'?'index.html':path.slice(1)
  if(!validPath(file))return fail(404,'Not found')
  try {
    if(!match){
      const head=await env.BUCKET.get('godsim/current.json')
      if(head)meta=await head.json()
      if(path==='/version.json')return Response.json(meta,{headers:{'Cache-Control':'no-store'}})
    }
    bundle=await snapshot(env.BUCKET,match?match[1]:meta.sha)
  } catch {if(match&&match[1]!==fallback.sha||path==='/version.json')return fail(503,'Storage unavailable')}
  if(!bundle||!Object.hasOwn(bundle.files,file))return fail(404,'Unknown game asset')
  let body=bytes(bundle.files[file])
  if(file==='index.html'&&!match){
    body=new TextDecoder().decode(body).replace(/<head(\s[^>]*)?>/i,m=>m+'<base href="/_v/'+bundle.sha+'/">')
  }
  const headers={'Content-Type':mime[file.split('.').pop()],'Cache-Control':match?'public, max-age=31536000, immutable':'no-store','X-Content-Type-Options':'nosniff','X-Game-Revision':bundle.sha}
  return new Response(request.method==='HEAD'?null:body,{headers})
 }
}
