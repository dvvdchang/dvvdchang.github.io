'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {webcrypto,createHash}=require('node:crypto')
const endpoint='https://genesis-atlas-dvvd.exactradish2048.chatgpt.site/_release'
const text=readFileSync(__dirname+'/publish/worker.mjs','utf8')
const encode=s=>Buffer.from(s).toString('base64')
const files={'index.html':encode('<head></head><body>New game</body>'),'play.js':encode('let app=1')}
const bootstrap={sha:'bundled',files:{'index.html':encode('<head></head>Initial game')}}
const worker=import('data:text/javascript;base64,'+encode(text.replace('/*BUNDLE*/null',JSON.stringify(bootstrap))))
const state=new Map()
const env={BUCKET:{
 async get(k){return state.get(k)||null},
 async put(k,raw,options){
  const etag=String(state.size+1)
  const old=state.get(k)
  if(options.onlyIf.etagDoesNotMatch==='*'&&old)return null
  if(options.onlyIf.etagMatches&&old?.etag!==options.onlyIf.etagMatches)return null
  const entry={etag,json:async()=>JSON.parse(typeof raw==='string'?raw:Buffer.from(raw).toString())}
  state.set(k,entry)
  return entry
 }
}}
const call=async path=>(await worker).default.fetch(new Request(new URL(path,endpoint)),env)
test('serves a complete fallback snapshot before first release',async()=>{
 assert.match(await (await call('/')).text(),/Initial game/)
 assert.equal((await call('/_v/bundled/index.html')).status,200)
 assert.equal((await call('/bad.json')).status,404)
})
test('accept signed releases in sequence and preserve the last working bundle',async(t)=>{
 const {default:app}=await worker
 const keys=await webcrypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},false,['sign','verify'])
 const jwk=await webcrypto.subtle.exportKey('jwk',keys.publicKey)
 t.mock.method(globalThis,'fetch',async url=>{
  assert.equal(url,'https://token.actions.githubusercontent.com/.well-known/jwks')
  return Response.json({keys:[{...jwk,use:'sig',kid:'local'}]})
 })
 const post=async (run,extra={},change=false)=>{
  const sha=String(run).repeat(40)
  const data=JSON.stringify({sha,files})
  const now=Math.floor(Date.now()/1000)
  const claims={repository:'dvvdchang/dvvdchang.github.io',repository_id:'1175859484',repository_owner_id:'233379296',
    ref:'refs/heads/godsim',sha,run_number:String(run),event_name:'push',iss:'https://token.actions.githubusercontent.com',
    aud:endpoint+'/'+createHash('sha256').update(data).digest('hex'),nbf:now-5,iat:now,exp:now+120,
    workflow_ref:'dvvdchang/dvvdchang.github.io/.github/workflows/godsim.yml@refs/heads/godsim',...extra}
  const part=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
  const input=part({kid:'local',alg:'RS256'})+'.'+part(claims)
  const signed=await webcrypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,Buffer.from(input))
  const body=change?data+' ':data
  return app.fetch(new Request(endpoint,{method:'POST',headers:{'Content-Length':String(body.length),Authorization:'Bearer '+input+'.'+Buffer.from(signed).toString('base64url')},body}),env)
 }
 assert.equal((await post(1,{ref:'refs/heads/test'})).status,403)
 assert.equal((await post(1,{exp:0})).status,403)
 assert.equal((await post(1,{},true)).status,403)
 assert.equal((await post(1)).status,200)
 assert.equal((await post(2)).status,200)
 assert.equal((await post(1)).status,409)
 assert.equal((await (await call('/version.json')).json()).run,2)
 assert.match(await (await call('/')).text(),/base href="\/_v\/2{40}\//)
 assert.equal(await (await call('/_v/'+'1'.repeat(40)+'/play.js')).text(),'let app=1')
})
