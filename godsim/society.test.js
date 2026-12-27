'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const Sim=require('./dist/engine.js'),{R,C,Soc:S}=Sim
const create=()=>Sim.create({law:{expansion:false}})
const person=(w,id)=>S.info(w,R.locate(w,id))
function roundTrip(w){
 const restored=Sim.decode(Sim.encode(w))
 assert.equal(Sim.encode(w)===Sim.encode(restored),true)
 return restored
}
test('each kind of relationship is reciprocal, including replacements and deaths',()=>{
 const w=create()
 assert(!S.intervene(w,13,'friend',13))
 assert(S.intervene(w,13,'friend',15))
 assert(S.intervene(w,13,'friend',17))
 assert.equal(person(w,15).friend,0)
 assert.equal(person(w,17).friend,13)
 assert(S.intervene(w,17,'enemy',13))
 assert.equal(person(w,13).friend,0)
 assert.equal(person(w,13).rival,17)
 assert(S.intervene(w,13,'reconcile'))
 assert.equal(person(w,17).rival,0)
 assert(!S.intervene(w,13,'master',995))
 assert(S.intervene(w,995,'master',13))
 assert.equal(person(w,13).pupil,995)
 assert(!S.intervene(w,13,'enemy',995))
 assert(S.intervene(w,13,'friend',15))
 R.leave(w,{id:13},'寿终')
 assert.equal(person(w,995).master,0)
 assert.equal(person(w,15).friend,0)
 assert(R.describe(w,995).events.some(e=>e[1]===61))
 roundTrip(w)
})
test('marriage connects houses, improves stability and leaves assets to a surviving partner',()=>{
 const w=create(),n=w.civ.states[0],start=n.soc.stability
 assert(!S.intervene(w,44,'wedding',995))
 assert(S.intervene(w,44,'noble'))
 assert(S.intervene(w,44,'wedding',45))
 assert(!S.intervene(w,44,'wedding',116))
 assert.equal(R.describe(w,45).partner,44)
 assert(n.soc.stability>start)
 const survey=S.survey(w,n)
 assert(survey.alliances.get(44).has(45)&&survey.alliances.get(45).has(44))
 S.intervene(w,44,'fund')
 const prev=person(w,45).wealth,amount=person(w,44).wealth
 R.leave(w,{id:44},'寿终')
 assert.equal(R.describe(w,45).partner,0)
 assert.equal(person(w,45).wealth,prev+Math.floor(.7*amount))
 roundTrip(w)
})
test('children inherit a parent house, surname and a mix of both gifts and personal variation',()=>{
 const w=create(),serial=w.life.serial
 Sim.advance(w,24*3)
 let births=0
 for(let id=serial+1;id<=w.life.serial;id++){
  const p=R.describe(w,id)
  if(!p||p.parents.length!==2)continue
  const parents=p.parents.map(k=>R.describe(w,k))
  if(!parents.every(Boolean))continue
  const v=person(w,id)
  assert(parents.some(q=>person(w,q.id).house===v.house&&q.name[0]===p.name[0]))
  const mix=.28*(parents[0].talent+parents[1].talent)+.44*R.talent(w,id)
  assert(Math.abs(p.talent-mix)<=9.51)
  assert(p.talent>=1&&p.talent<=100)
  births++
 }
 assert(births>10)
})
test('assets change social standing and taxes enter the treasury, honors apply to a whole house',()=>{
 const w=create(),n=w.civ.states[0],gold=n.gold
 const cls=id=>S.classes[person(w,id).classId]
 assert.equal(cls(13),'平民')
 assert.equal(cls(2),'军人')
 S.intervene(w,13,'fund')
 assert.equal(cls(13),'富商')
 S.intervene(w,13,'fund')
 assert.equal(cls(13),'资本家')
 S.year(w,n)
 assert(n.soc.tax>=4)
 assert.equal(n.gold,gold+n.soc.tax)
 assert(S.intervene(w,992,'noble'))
 assert.equal(cls(995),'贵族')
 assert(S.intervene(w,995,'noble'))
 assert(!person(w,992).noble)
 const v=S.survey(w,n)
 for(const a of [v.counts,v.parties,v.members])assert.equal(a.reduce((s,x)=>s+x),C.population(w,n))
})
test('an adult child can inherit without holding office, and succession survives a save',()=>{
 let w=create(),n=w.civ.states[0]
 assert(R.appoint(w,n,1,992,C.roles[1]))
 C.crown(w,n,1)
 n.soc.policy=1
 assert(!S.intervene(w,995,'heir'))
 Sim.advance(w,6*384)
 assert(!S.intervene(w,13,'heir'))
 assert(S.intervene(w,995,'heir'))
 w=roundTrip(w);n=w.civ.states[0]
 assert.equal(S.heir(w,n),995)
 assert.equal(R.describe(w,995).office,-1)
 n.court[0].life=n.court[0].age
 Sim.advance(w,24)
 assert.equal(n.court[0].id,995)
 assert.equal(n.soc.heir,0)
 assert.deepEqual(n.soc.line.slice(0,2).map(e=>e.id),[995,992])
 assert.equal(R.describe(w,995).office,0)
 roundTrip(w)
})
test('a court heir succeeds exactly once, with a replacement filling the vacancy',()=>{
 const w=create(),n=w.civ.states[0]
 Sim.advance(w,6*384)
 assert(R.appoint(w,n,1,992,C.roles[1]))
 C.crown(w,n,1)
 assert(R.appoint(w,n,2,995,C.roles[2]))
 n.soc.policy=1
 n.court[0].life=n.court[0].age
 Sim.advance(w,24)
 assert.equal(n.court[0].id,995)
 assert.equal(new Set(n.court.map(p=>p.id)).size,3)
 roundTrip(w)
})
test('loyalty, rivalry and secret societies change coup pressure, cooldown blocks replay',()=>{
 const w=create(),n=w.civ.states[0]
 S.intervene(w,3,'oath')
 assert(!S.coup(w,n,2))
 const base=S.plot(w,n,2).pressure
 S.intervene(w,3,'anger')
 assert(S.plot(w,n,2).pressure>base)
 S.intervene(w,3,'join',3)
 const later=S.plot(w,n,2).pressure
 assert(S.intervene(w,3,'enemy',1))
 assert(S.plot(w,n,2).pressure>later)
 assert(S.coup(w,n,2))
 assert.equal(n.soc.plots.length,1)
 assert(!S.coup(w,n,2,true))
 assert.equal(n.soc.next,w.day+80)
 roundTrip(w)
})
test('both victory and defeat are possible and a successful coup changes dynasty',()=>{
 const results=new Set()
 for(let j=0;j<60&&results.size<2;j++){
  const w=create(),n=w.civ.states[0]
  w.day+=j
  assert(S.coup(w,n,1,true))
  const win=n.court[0].id===2
  results.add(win)
  if(win)assert.deepEqual(n.soc.line.map(p=>p.house),[2,1])
  else assert.equal(n.court[0].id,1)
  roundTrip(w)
 }
 assert.equal(results.size,2)
})
test('patronage, teaching, sanctions and the supernatural switch change outcomes',()=>{
 const w=create(),n=w.civ.states[0],c=w.cities[0]
 const training=id=>{const {d,i}=R.locate(w,id);return S.training(w,n,d,i)}
 assert(S.intervene(w,995,'master',13))
 if(person(w,995).guild!==1)assert(S.intervene(w,995,'join',1))
 assert(Math.abs(training(995)-1.55)<1e-8)
 assert(S.support(w,n,1))
 assert(Math.abs(training(995)-1.7)<1e-8)
 w.civ.ceiling=0
 assert.equal(training(995),1)
 assert(!S.intervene(w,13,'join',2))
 w.civ.ceiling=5
 assert(S.ban(w,n,1))
 assert.equal(n.soc.order,0)
 assert.equal(S.survey(w,n).members[1],0)
 assert(!S.intervene(w,995,'join',1))
 assert(!S.support(w,n,1))
 assert(S.ban(w,n,1))
 const base=C.modifiers(w,c)
 S.support(w,n,2);assert(C.modifiers(w,c).guard>base.guard)
 S.support(w,n,4);assert(C.modifiers(w,c).research>base.research)
 roundTrip(w)
})
test('older 15-word rows gain social fields without losing ids, names, jobs or spouses',()=>{
 const w=create(),v3=JSON.parse(Sim.encode(w))
 v3.version=3
 for(const n of v3.civ.states)delete n.soc
 v3.rows=v3.rows.map(row=>row.map(src=>{
  if(!src)return null
  const bytes=Buffer.from(src,'base64'),stride=4*S.LEN,out=Buffer.alloc(bytes.length/stride*60)
  for(let i=0,j=0;i<bytes.length;i+=stride,j+=60){
   bytes.copy(out,j,i,i+60);out[j+23]=0
  }
  return out.toString('base64')
 }))
 const next=Sim.decode(JSON.stringify(v3))
 assert.equal(next.version,4)
 for(const id of [1,13,992,995])assert.deepEqual(R.describe(next,id),R.describe(w,id))
 assert.equal(person(next,995).house,person(w,995).house)
 assert.equal(next.civ.states[0].soc.line[0].id,1)
 roundTrip(next)
})
test('corrupt relationship pointers, ranks and social records fail import',()=>{
 const w=create(),{d,i}=R.locate(w,13)
 const word=d[i+16]
 d[i+17]=44
 assert.throws(()=>Sim.decode(Sim.snapshot(w)))
 d[i+17]=0;d[i+16]=127<<16
 assert.throws(()=>Sim.decode(Sim.encode(w)))
 d[i+16]=word;w.civ.states[0].soc.bans=1
 assert.throws(()=>Sim.decode(Sim.snapshot(w)))
})
test('social outcomes remain deterministic after binary and JSON saves',()=>{
 const w=create()
 Sim.advance(w,384*5)
 const snapshot=Sim.decode(Sim.snapshot(w)),json=roundTrip(w)
 for(const v of [w,snapshot,json])Sim.advance(v,384*4)
 assert(Sim.encode(w)===Sim.encode(snapshot))
 assert(Sim.encode(w)===Sim.encode(json))
 const v=S.survey(w,w.civ.states[0])
 assert(v.leaders.slice(1).every(Boolean))
})

