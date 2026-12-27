'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const S=require('./dist/engine.js'),{R,C}=S
const days=(w,n)=>S.advance(w,24*n)
function verify(w){
 assert.equal(R.list(w).count,S.metrics(w).total)
 for(const c of w.cities)c.people.forEach((n,r)=>assert.equal(c.register?.[r]?.pos.size||0,n))
 const loaded=S.decode(S.snapshot(w))
 assert.equal(S.encode(loaded),S.encode(w))
}
test('v2 households keep all existing cities, people and ministers',()=>{
 const v2=JSON.parse(S.encode(S.create()))
 delete v2.rows;delete v2.life;v2.version=2
 const w=S.decode(JSON.stringify(v2))
 assert.equal(R.list(w).count,3668)
 for(const n of v2.civ.states)for(const p of n.court){
  const r=R.describe(w,p.id)
  assert.equal(r.name,p.name)
  assert.equal(r.office,p.job)
  assert.equal(r.age,p.age)
 }
 verify(w)
})
test('parents, spouses and their children share stable links across a move',()=>{
 const w=S.create(),before=w.life.serial
 days(w,46)
 assert.ok(w.cities.length>4)
 const newcomer=R.describe(w,before+1)
 assert.equal(newcomer.parents.length,2)
 const [a,b]=newcomer.parents.map(id=>R.describe(w,id))
 assert.equal(a.partner,b.id)
 assert.equal(b.partner,a.id)
 assert.ok(R.relatives(w,a.id).includes(newcomer.id))
 assert.ok([a.name[0],b.name[0]].includes(newcomer.name[0]))
 const moved=R.list(w,w.cities.at(-1).id,'adult').ids.map(id=>R.describe(w,id))
 assert.ok(moved.some(p=>p.events.some(e=>e[1]===5)))
 for(const p of moved)if(p.partner)assert.equal(R.describe(w,p.partner).city,p.city)
 verify(w)
})
test('an ordinary student can naturally become a commander, monarch and mythic practitioner',()=>{
 const w=S.create({law:{expansion:false}}),id=995
 const resident=()=>R.describe(w,id),child=resident()
 assert.equal(child.age,13);assert.equal(child.job,1);assert.equal(child.office,-1)
 w.life.watch=id
 days(w,200)
 assert.ok(resident().fame>=52)
 assert.ok(C.rank(w,resident())>=2)
 days(w,520)
 assert.equal(R.describe(w,594).office,2)
 days(w,32)
 assert.equal(resident().office,1)
 const saved=S.decode(S.encode(w))
 days(w,48);days(saved,48)
 assert.equal(S.encode(saved),S.encode(w))
 assert.equal(w.civ.states[0].court[0].id,id)
 assert.equal(resident().name,child.name)
 assert.equal(C.rank(w,resident()),5)
 assert.deepEqual(resident().parents,child.parents)
 const births=resident().events.filter(e=>e[1]===2)
 assert.ok(births.length>=1&&births.length<=6)
 for(let i=1;i<births.length;i++)assert.ok(births[i-1][0]-births[i][0]>=32)
 assert.ok(resident().events.length>5)
 verify(w)
})
test('appointed citizens preserve family, name and cultivation without duplicating population',()=>{
 const w=S.create(),n=w.civ.states[0],old=n.court[1]
 const id=R.list(w,n.capital,'adult').ids[0],before=R.describe(w,id),pop=S.metrics(w).total
 R.gift(w,id);R.appoint(w,n,1,id,C.roles[1]);C.crown(w,n,1)
 const after=R.describe(w,id)
 assert.equal(after.office,0);assert.equal(after.xp,60)
 assert.equal(after.name,before.name);assert.equal(after.partner,before.partner)
 assert.equal(R.describe(w,old.id).office,-1)
 assert.equal(S.metrics(w).total,pop)
 verify(w)
})
test('tracking a resident preserves the last profile through a disaster and reload',()=>{
 const w=S.create(),c=w.cities[0],id=R.list(w,c.id,'adult').ids[0]
 w.life.watch=id
 S.event(w,c,'zombie','危机',100,1)
 assert.equal(S.total(c),0)
 const memorial=R.describe(S.decode(S.encode(w)),id)
 assert.ok(memorial.dead);assert.match(memorial.why,/丧尸/)
 assert.ok(!R.locate(w,id))
 verify(w)
})
test('disabling powers stops practice and gifts, even after undo and reload',()=>{
 const w=S.create({law:{magic:'无超凡力量',expansion:false}})
 const id=594,snap=S.snapshot(w)
 R.gift(w,id);days(w,160)
 assert.equal(R.describe(w,id).xp,0)
 const back=S.decode(snap)
 assert.equal(R.describe(back,id).age,11)
 assert.equal(back.day,176)
 verify(w)
})
test('forged, incomplete and duplicate resident records cannot be imported',()=>{
 const w=S.create()
 let t=S.snapshot(w)
 t.rows[0][0][S.Soc.LEN]=t.rows[0][0][0]
 assert.throws(()=>S.decode(t))
 t=S.snapshot(w);t.rows[0][0][4]=9999999
 assert.throws(()=>S.decode(t))
 const x=JSON.parse(S.encode(w))
 x.rows[0][0]=null
 assert.throws(()=>S.decode(JSON.stringify(x)))
})
test('one-person settlements, late settlers, conflict and extinction remain saveable',()=>{
 const w=S.create({mode:'modern'})
 const c=w.cities[0]
 S.spawn(w,c.x,c.y,1,1)
 verify(w)
 S.spawn(w,c.x,c.y,1,100)
 days(w,18)
 assert.equal(w.civ.states[0].court.filter(p=>p.regent).length,0)
 verify(w)
 S.event(w,c,'zombie','危机',100,1)
 days(w,5)
 verify(w)
})
