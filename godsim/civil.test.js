'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const S=require('./dist/engine.js'),C=S.C
const clone=w=>S.decode(S.encode(w))
const next=(w,days=1)=>S.advance(w,days*24)
test('legacy save migrates without changing city data or population',()=>{
 const w=S.create()
 const old=JSON.parse(S.encode(w))
 old.version=1;delete old.civ;delete old.life;delete old.rows
 for(const c of old.cities)delete c.country
 const loaded=S.decode(JSON.stringify(old))
 assert.equal(loaded.version,4)
 assert.deepEqual(S.metrics(w),S.metrics(loaded))
 assert.equal(loaded.civ.states.length,4)
 assert.deepEqual(w.t,loaded.t)
})
test('empty cities wait for settlement and mixed species share a government',()=>{
 const w=S.create({mode:'modern'})
 assert.equal(w.civ.states.length,0)
 const c=w.cities[0]
 S.spawn(w,c.x,c.y,0,300)
 S.spawn(w,c.x,c.y,1,300)
 assert.equal(w.civ.states.length,1)
 assert.equal(C.population(w,w.civ.states[0]),600)
 assert.equal(w.civ.states[0].form,3)
})
test('a new settlement inherits citizenship, then can become independent',()=>{
 const w=S.create()
 next(w,46)
 assert.ok(w.cities.length>4)
 assert.equal(w.civ.states.length,4)
 const c=w.cities.at(-1)
 assert.ok(C.nation(w,c.country))
 C.establish(w,c);C.sync(w)
 assert.equal(clone(w).civ.states.length,5)
})
test('trade, alliance, war and ceasefire have distinct effects',()=>{
 const w=S.create(),[a,b]=w.civ.states
 const baseline=clone(w)
 C.sign(w,a,b,'通商')
 next(w);next(baseline)
 assert.ok(a.gold>baseline.civ.states[0].gold)
 const power=C.strength(w,a)
 C.sign(w,a,b,'同盟')
 assert.ok(C.strength(w,a)>power)
 assert.equal(C.sign(w,a,b,'交战'),false)
 C.sign(w,a,b,'中立');C.sign(w,a,b,'交战')
 next(w)
 assert.ok(C.bond(w,a.id,b.id).lossA>0)
 assert.ok(C.atWar(w,b.id,a.id))
 C.sign(w,b,a,'停战')
 assert.equal(C.sign(w,b,a,'交战'),false)
 next(w,12)
 assert.equal(C.bond(w,a.id,b.id).status,'中立')
})
test('defeat transfers a capital and clears obsolete diplomatic links',()=>{
 const w=S.create({law:{expansion:false}}),[a,b]=w.civ.states
 C.sign(w,a,b,'交战');b.army=0;b.gold=0
 C.bond(w,a.id,b.id).front=92
 next(w,3)
 assert.equal(C.nation(w,b.id),undefined)
 assert.equal(C.members(w,a).length,2)
 assert.ok(!Object.values(w.civ.pairs).some(r=>r.a===b.id||r.b===b.id))
 assert.ok(clone(w).civ.past.length>=3)
})
test('elections, ascension, succession and rank caps persist',()=>{
 const w=S.create(),n=w.civ.states[1],leader=n.court[0]
 n.term=w.day-64
 next(w)
 assert.notEqual(n.court[0].id,leader.id)
 C.crown(w,n,1)
 const p=n.court[0]
 C.learn(w,p,700);assert.equal(C.rank(w,p),5)
 w.civ.ceiling=2;assert.equal(C.rank(w,p),2)
 w.law.magic='无超凡力量';assert.equal(C.rank(w,p),0)
 w.civ.watch=p.id;p.life=p.age
 next(w)
 assert.equal(C.person(clone(w),p.id).dead,true)
 assert.notEqual(n.court[0].id,p.id)
})
test('national simulation remains deterministic across a war save',()=>{
 const w=S.create({law:{conflict:true}})
 C.sign(w,w.civ.states[2],w.civ.states[3],'交战')
 next(w,3)
 const other=clone(w)
 next(w,220);next(other,220)
 assert.equal(S.encode(w),S.encode(other))
})
test('reject invalid officials and forged state references in imports',()=>{
 const w=S.create()
 w.civ.states[0].court[1].job=3
 assert.throws(()=>clone(w))
 w.civ.states[0].court[1].job=1
 w.cities[0].country=31337
 assert.throws(()=>clone(w))
})
