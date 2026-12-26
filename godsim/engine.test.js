'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const S = require('./dist/engine.js')
const clone = w => S.decode(S.encode(w))
const days = (w,n) => S.advance(w,24*n)

test('seeded terrain reproduces exactly and a different seed changes it', () => {
  const a = S.create({ seed:12, mode:'origin' })
  const b = S.create({ seed:12, mode:'origin' })
  assert.equal(S.encode(a), S.encode(b))
  assert.notDeepEqual(a.t, S.create({ seed:13, mode:'origin' }).t)
  assert.equal(S.metrics(a).total, 0)
})

test('empty oceans require land before settlement', () => {
  const w=S.create({type:'ocean',mode:'origin'})
  assert.equal(S.spawn(w,130,112,0,50),null)
  S.circle(130,112,16,i=>w.t[i]=3)
  const c=S.spawn(w,130,112,0,50)
  assert.equal(c.level,0)
  days(w,20)
  assert.ok(c.level>0)
  assert.ok(S.metrics(w).total>50)
})

test('modern cities stay empty, then accept multiple races', () => {
  const w=S.create({mode:'modern',type:'continents',count:4})
  days(w,16)
  assert.equal(w.cities.length,4)
  assert.equal(S.metrics(w).total,0)
  const c=w.cities[0]
  assert.ok(S.resources(w,c).zone[6]>0)
  S.spawn(w,c.x,c.y,0,125)
  S.spawn(w,c.x,c.y,1,80)
  assert.equal(c.level,5)
  assert.equal(S.total(c),205)
  assert.equal(S.metrics(w).races,2)
})

test('geographic presets place the requested cities on land', () => {
  for (const type of ['atlas','pangea','continents','isles']) {
    for (const seed of [0,1,123456]) {
      const w=S.create({mode:'modern',type,seed,count:6})
      assert.equal(w.cities.length,6,type+' '+seed)
      for (const c of w.cities) assert.ok(S.dry(w.t[S.id(c.x,c.y)]))
    }
  }
})

test('sun, moon and independent power sources affect food and power', () => {
  const a=S.create({law:{sun:0,moon:24,source:'月照'}}), b=clone(a)
  b.law.sun=24
  b.law.moon=0
  assert.equal(S.visible(a,'sun'),false)
  assert.equal(S.visible(a,'moon'),true)
  assert.ok(S.resources(a,a.cities[0]).cap<S.resources(b,b.cities[0]).cap)
  days(a,1);days(b,1)
  assert.ok(a.cities[0].power>b.cities[0].power)
  const c=clone(b)
  c.law.source='日照'
  days(b,1);days(c,1)
  assert.ok(c.cities[0].power>b.cities[0].power)
})

test('outbreak converts living population, quarantine contains it, divine cure stops it', () => {
  const w=S.create({law:{quarantine:true}})
  const c=w.cities[2]
  S.event(w,c,'zombie','丧尸危机',25,1)
  assert.equal(c.z,244)
  assert.equal(S.total(c),732)
  days(w,3)
  assert.ok(w.cities.every(b=>b===c||b.z===0))
  S.event(w,c,'cure','净化危机')
  assert.equal(S.metrics(w).z,0)
})

test('custom crises can spread, expire and affect population', () => {
  const a=S.create(), b=clone(a)
  S.event(a,a.cities[0],'custom','星火',10,4,100)
  days(a,1);days(b,1)
  assert.ok(S.metrics(a).total<S.metrics(b).total)
  assert.ok(a.cities[1].effects.length>0)
  days(a,6)
  assert.ok(a.cities.every(c=>!c.effects.length))
})

test('save and restore produces the same subsequent history', () => {
  const w=S.create({law:{conflict:true}})
  days(w,11)
  const t=clone(w)
  days(t,55);days(w,55)
  assert.equal(S.encode(t),S.encode(w))
  assert.ok(t.cities.length>4)
})

test('long simulation has finite, integral counts and bounded events', () => {
  let w=S.create({law:{conflict:true}})
  days(w,1000)
  assert.ok(w.events.length<=160)
  for(const c of w.cities) {
    assert.ok(c.people.every(n=>Number.isInteger(n)&&n>=0))
    assert.ok(c.level>=0&&c.level<=5)
  }
  assert.deepEqual(S.metrics(clone(w)),S.metrics(w))
})

test('invalid save files cannot replace live state', () => {
  const w=S.create(), original=S.encode(w)
  for (const change of [v=>v.t='1', v=>v.races[0].color='<invalid>', v=>v.cities[0].people[0]=-1, v=>v.events[0].kind='constructor']) {
    const p=JSON.parse(original)
    change(p)
    assert.throws(()=>S.decode(JSON.stringify(p)))
  }
  assert.equal(S.encode(w),original)
})
