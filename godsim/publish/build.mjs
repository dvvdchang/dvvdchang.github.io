import fs from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const publish=dirname(fileURLToPath(import.meta.url)), game=resolve(publish,'..')
const root=resolve(game,'..')
const manifest=join(root,'.openai/hosting.json')
const conf=JSON.parse(fs.readFileSync(manifest,'utf8'))
assert.equal(conf.r2,'BUCKET')
assert.ok(!conf.static)
const files={}
for(const name of fs.readdirSync(join(game,'dist'),{recursive:true})){
 const path=join(game,'dist',name)
 if(fs.lstatSync(path).isFile())files[name]=fs.readFileSync(path).toString('base64')
}
assert.ok(files['index.html'])
const bundle={sha:'bundled',files}
const code=fs.readFileSync(join(publish,'worker.mjs'),'utf8').replace('/*BUNDLE*/null',()=>JSON.stringify(bundle))
const mod=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
assert.equal(typeof mod.default.fetch,'function')
const dist=join(root,'dist')
for(const folder of ['server','.openai'])fs.mkdirSync(join(dist,folder),{recursive:true})
fs.copyFileSync(manifest,join(dist,'.openai/hosting.json'))
fs.writeFileSync(join(dist,'server/index.js'),code)
console.log('Validated Sites worker and',Object.keys(files).length,'bundled files')
