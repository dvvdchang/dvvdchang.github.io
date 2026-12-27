/* 造物主 — deterministic terrain and settlement simulation. No browser dependencies. */
const Sim = (()=>{
'use strict'
const W=360,H=216,N=W*H,maxPopulation=1500000
const tiles=['深海','浅海','沙滩','草原','森林','山地','雪原','沙漠','河流','荒土']
const zones=['自然','住宅','商业','工业','医院','农田','道路','公园']
const eras=['氏族','村落','城邦','王国','工业','现代']
const seasons=['春','夏','秋','冬']
const palette=['#60b6ff','#a9ed70','#ffc55f','#d39bff','#ff9294','#5ee2dd','#efad78','#f5a4dc']
const races=[
 {name:'人类',habitat:3,growth:105,wisdom:115,power:95,color:palette[0]},
 {name:'森精灵',habitat:4,growth:85,wisdom:125,power:135,color:palette[1]},
 {name:'矮人',habitat:5,growth:95,wisdom:110,power:125,color:palette[2]},
 {name:'兽人',habitat:7,growth:130,wisdom:80,power:110,color:palette[3]}]
const laws={sun:14,moon:10,rise:6,moonrise:19,birth:100,harvest:100,science:100,expansion:true,conflict:false,trade:true,magic:'自然魔法',source:'月照',bonus:'守护',mana:100,heal:25,policy:'均衡发展',quarantine:false}
const clamp=(n,l,h)=>Math.max(l,Math.min(n,h)),id=(x,y)=>y*W+x,inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H
const dry=t=>t>=2&&t!==8, dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const total=c=>c.people.reduce((a,b)=>a+b,0),dominant=c=>c.people.indexOf(Math.max(...c.people))
const date=w=>'第 '+(1+Math.floor(w.day/16))+' 年 · '+seasons[Math.floor(w.day/4)%4]
function visible(w,star){return (w.hour+24-w.law[star==='sun'?'rise':'moonrise'])%24<w.law[star]}
function hash(seed,x,y){
 let k=seed^Math.imul(x,374761393)^Math.imul(y,668265263)
 k=Math.imul(k^(k>>>13),1274126177)
 return ((k^(k>>>16))>>>0)/4294967296
}
function noise(s,x,y,f=1){
 let i=Math.floor(x/=f),j=Math.floor(y/=f),u=x-i,v=y-j
 u*=u*(3-2*u);v*=v*(3-2*v)
 return (hash(s,i,j)*(1-u)+hash(s,i+1,j)*u)*(1-v)+(hash(s,i,j+1)*(1-u)+hash(s,i+1,j+1)*u)*v
}
function dice(w){w.rng=(Math.imul(w.rng,1664525)+1013904223)>>>0;return w.rng/4294967296}
function circle(x,y,r,fn){
 for(let j=Math.max(0,y-r);j<=Math.min(y+r,H-1);j++)
  for(let i=Math.max(0,x-r);i<=Math.min(x+r,W-1);i++)
   if((i-x)**2+(j-y)**2<=r*r)fn(id(i,j),i,j)
}
function terrain(w,type){
 const s=w.seed, t=w.t
 if(type==='ocean')return
 let shapes=[],ridge=[],rivers=[]
 if(type==='atlas'){
  shapes=[[81,80,59,38],[107,65,56,42],[143,57,31,35],[162,90,38,32],[116,109,45,34],[68,117,36,26],[79,151,24,20],[175,123,24,24],[54,49,24,15],[213,47,21,17],[243,70,32,31],[277,83,47,39],[309,55,22,21],[300,119,28,26],[271,130,41,20],[235,152,41,34],[196,159,24,24],[147,164,17,14],[32,156,10,7],[330,157,12,9],[172,30,9,8],[111,168,9,6],[132,192,12,6],[258,185,8,6],[33,77,11,12],[18,94,9,6],[199,86,8,12],[345,96,7,8],[215,111,9,7]]
  ridge=[[66,63,28,10],[100,54,23,11],[121,47,19,16],[142,52,19,12],[155,69,12,16],[85,119,16,8],[136,122,16,9],[268,76,11,21],[281,63,21,9],[312,89,14,9],[264,133,12,8],[215,160,14,8]]
  rivers=[[[121,48],[114,64],[131,77],[126,90],[111,100],[116,115],[106,132],[115,145]],[[73,65],[79,81],[92,88],[99,99],[111,100]],[[145,56],[162,82],[181,84],[205,95]],[[269,80],[264,94],[271,103],[258,117],[257,138],[244,149],[249,162],[236,189]],[[315,79],[304,92],[306,110],[282,119],[258,117]]]
 }else{
  const groups=type==='isles'?24:type==='pangea'?1:5
  for(let j=0;j<groups;j++){
   let x=groups===1?180:42+dice(w)*276,y=groups===1?103:40+dice(w)*132
   if(type==='continents'){x=76+(j%3)*98+(dice(w)-.5)*47;y=65+Math.floor(j/3)*74+(dice(w)-.5)*36}
   const r=groups===1?107:groups===5?45:14+dice(w)*13
   shapes.push([x,y,r*1.15,r*.77])
   for(let k=0;k<5;k++)shapes.push([x+(dice(w)-.5)*r*1.99,y+(dice(w)-.5)*r*1.42,r*.54,r*.42])
   ridge.push([x,y-r*.19,r*.45,r*.22])
   if(groups!==24||j%4===0)rivers.push([[x,y-r*.17],[x+r*.19,y+r*.1],[x+r*.04,y+r*.43],[x+r*.2,y+r]])
  }
 }
 function field(x,y,blobs){
  let best=1e4
  for(const [a,b,c,d] of blobs){
   const dx=(x-a)/c,dy=(y-b)/d
   if(Math.abs(dx)>2||Math.abs(dy)>2)continue
   best=Math.min(best,(Math.sqrt(dx*dx+dy*dy)-1)*Math.min(c,d))
  }
  return best
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let i=id(x,y),a=noise(s,x,y,16)-.5,b=noise(s+24,x,y,6)-.5,c=noise(s+14,x,y,2)-.5
  let h=-field(x,y,shapes)+a*20+b*10+c*4+(hash(s,x,y)-.5)*1.65
  h=Math.min(h,x-5,W-6-x,y-9,H-10-y)
  let m=-field(x,y,ridge)+b*10+c*4+a*10
  let snow=y<40+a*19+b*6 || (y<73&&m>4)
  let arid=(type!=='atlas'||x>163+b*14+a*22)&&y>(type==='atlas'?137:145)+a*28+b*13+c*3
  let forest=noise(s+95,x,y,21)*.58+noise(s+73,x,y,7)*.32+noise(s+25,x,y,2)*.1>.54
  t[i]=h<0?0:h<1.45?2:m>0?5:snow?6:arid?7:forest?4:3
 }
 function flow(x,y,X,Y,k){
  if(k>0){
   const mx=(x+X)/2+(dice(w)-.5)*Math.hypot(x-X,y-Y)*.52
   const my=(y+Y)/2+(dice(w)-.5)*Math.hypot(x-X,y-Y)*.52
   flow(x,y,mx,my,k-1);flow(mx,my,X,Y,k-1);return
  }
  let n=Math.ceil(Math.hypot(X-x,Y-y)*2)||1
  for(let j=0;j<=n;j++){
   let u=Math.round(x+(X-x)*j/n),v=Math.round(y+(Y-y)*j/n)
   if(inside(u,v)&&t[id(u,v)]&&t[id(u,v)]!==2)t[id(u,v)]=8
  }
 }
 for(const line of rivers)for(let j=1;j<line.length;j++)flow(...line[j-1],...line[j],4)
}
function log(w,msg,kind='world',city=0){
 w.events.unshift({msg,kind,city,time:date(w)+' '+(w.day%4+1)+' 日',day:w.day})
 w.events.length=Math.min(160,w.events.length)
}
function near(w,x,y,r=10){let d=r,found=null;for(let c of w.cities){let n=dist({x,y},c);if(n<=d){d=n;found=c}}return found}
function nearestLand(w,x,y,spacing=0,reach=42){
 let best,score=-1e6
 for(let j=Math.max(0,y-reach);j<=Math.min(H-1,y+reach);j++)for(let i=Math.max(0,x-reach);i<=Math.min(W-1,x+reach);i++){
  let v=w.t[id(i,j)],s=-Math.hypot(i-x,j-y)
  if(!dry(v)||s<score||spacing&&near(w,i,j,spacing))continue
  s-=v===5||v===2||v===6?8:0
  if(w.mode==='modern'){
   for(const [dx,dy] of [[0,9],[0,-9],[-9,0],[9,0],[-6,-6],[6,6],[-6,6],[6,-6]])
    if(!inside(i+dx,j+dy)||!dry(w.t[id(i+dx,j+dy)]))s-=3
  }
  if(s>score){score=s;best=[i,j]}
 }
 return best
}
const names='晨曦城 青栎镇 霜石堡 星落港 望海城 松林湾 白沙城 夜风谷 月影港 灰岩堡 云梦泽 林荫镇 雾岭城 远帆港 流萤城 天青镇 石桥镇 霞光湾 西音城 金松港 灵泉谷 雪风镇 日暮城 翡翠港 风息城 静水镇 琥珀湾 观星城'.split(' ')
function found(w,x,y,race=-1,n=0,modern=false,name='',level=0){
 if(!inside(x,y)||!dry(w.t[id(x,y)])||w.cities.length>=100)return null
 let c={country:0,id:++w.serial,x,y,name:name||names[w.serial-1]||'新城 '+w.serial,people:w.races.map((_,k)=>k===race?n:0),level:modern?5:level,tech:0,z:0,effects:[],power:0,food:100,cap:0,cool:10,age:0}
 w.cities.push(c)
 if(modern)plan(w,c)
 if(n&&w.civ){R.arrive(w,c);C.sync(w)}
 log(w,c.name+(modern?' 完成城市规划':n?' 建立了新聚落':' 奠基'),'town',c.id)
 return c
}
function plan(w,c){
 circle(c.x,c.y,12,(k,x,y)=>{
  if(!dry(w.t[k]))return
  const u=x-c.x,v=y-c.y
  w.zones[k]=u%5===0||v%5===0?6:Math.abs(u)<5&&Math.abs(v)<5?2:(u>5&&v>0?3:v<-5&&u<0?7:u<-5&&v>5?4:1)
 })
 c.level=5
}
function spawn(w,x,y,r,n){
 const c=near(w,x,y,12)
 if(c){c.people[r]+=n;R.arrive(w,c);C.sync(w);log(w,n+' 名'+w.races[r].name+' 加入'+c.name,'race',c.id);return c}
 return found(w,x,y,r,n,w.mode==='modern')
}
function create({seed=4371,name='艾瑟兰',type='atlas',mode='demo',count=3,law={}}={}){
 let w={version:2,seed,rng:seed,name,type,mode,t:new Uint8Array(N),zones:new Uint8Array(N),races:races.map(r=>({...r})),law:{...laws,...law},cities:[],serial:0,events:[],day:mode==='demo'?176:0,hour:9}
 terrain(w,type)
 log(w,name+' 的世界诞生了')
 if(mode==='demo'||mode==='modern'){
  const points=mode==='demo'?[[79,94],[157,99],[295,95],[229,152]]:[[176,97],[74,78],[283,78],[109,146],[240,153],[175,49]]
  for(let i=0;i<(mode==='demo'?4:count);i++){
   const p=nearestLand(w,...points[i],29)||nearestLand(w,...points[i],29,W)
   if(!p)continue
   const c=found(w,...p,mode==='demo'?i:-1,mode==='demo'?[1258,824,976,610][i]:0,mode==='modern','',[3,2,3,2][i])
   c.cool=14+i*3
  }
  if(mode==='demo'&&w.cities.length===4){
   w.events=[];log(w,'四大文明在'+w.name+'定居','race',1);log(w,'霜石堡进入王国时代','town',3);log(w,'晨曦城人口突破千人','people',1)
  }
 }
 C.sync(w,true);R.init(w)
 return w
}
function metrics(w){
 let pop=w.races.map(()=>0),z=0
 for(let c of w.cities){c.people.forEach((p,i)=>pop[i]+=p);z+=c.z}
 return {pop,total:pop.reduce((a,b)=>a+b,0),races:pop.filter(Boolean).length,cities:w.cities.length,z}
}
function resources(w,c){
 let natural=0,zone=Array(8).fill(0),match=0,soil=0,wild=0
 const race=w.races[dominant(c)]
 circle(c.x,c.y,13,k=>{
  let v=w.t[k];zone[w.zones[k]]++
  if(dry(v))soil++
  if(v===race.habitat)match++
  if(v===4||v===5)wild++
  natural+=[0,.15,.4,1,.88,.24,.19,.22,1.15,.04][v]
 })
 let l=w.law,light=(.23+l.sun/18)*[1.12,1,1.2,.73][Math.floor(w.day/4)%4]
 let food=(natural+zone[5]*3+zone[7]*.55+match*.65)*light*l.harvest/100
 const market=l.trade&&!l.quarantine?Math.min(4,w.cities.filter(b=>b!==c&&total(b)&&!C.atWar(w,b.country,c.country)&&dist(b,c)<108).length):0
 let cap=Math.floor(Math.min(35+soil*(1+c.level*1.7)+zone[1]*20,35+food*(1.35+c.level*1.4)+zone[2]*8+market*125))
 if(c.effects.some(e=>e.kind==='famine'))cap=Math.max(1,Math.floor(cap*.3))
 return {cap,zone,market,match,food,wild}
}
function event(w,c,kind,name,damage,days,spread=0){
 if(kind==='cure'){c.z=0;c.effects=[]}
 else if(kind==='bless'){c.power=100;c.effects=c.effects.filter(e=>e.kind!=='famine');c.people=c.people.map(n=>Math.min(10000000,Math.ceil(n*1.28)))}
 else if(kind==='zombie'){let n=Math.min(total(c),Math.ceil(total(c)*damage/100));if(n)remove(c,n);c.z+=n||10}
 else{
  c.effects=c.effects.filter(e=>e.name!==name).slice(-5)
  c.effects.push({kind,name,damage,days,spread})
 }
 if(kind==='zombie'){R.losses(w,c,'在丧尸危机中失踪');C.sync(w)}
 if(kind==='bless')R.arrive(w,c)
 log(w,c.name+' · '+name,kind==='cure'||kind==='bless'?'world':'risk',c.id)
}
function remove(c,n){
 let left=total(c)
 c.people=c.people.map(p=>{const d=left?Math.min(p,Math.round(n*p/left)):0;left-=p;n-=d;return p-d})
}
function day(w){
 w.day++
 const officers=new Set(C.allPeople(w).map(p=>p.id))
 let l=w.law,space=maxPopulation-metrics(w).total
 for(const c of [...w.cities]){
  const before=total(c),r=w.races[dominant(c)],a=resources(w,c)
  c.cap=a.cap;c.age++;c.cool--;c.food=Math.round(100*a.cap/Math.max(1,before))
  const links=w.cities.filter(b=>b!==c&&total(b)&&dist(b,c)<(l.trade?112:65))
  if(!before&&!c.z){c.effects=c.effects.filter(e=>--e.days>0);continue}
  const state=C.modifiers(w,c)
  const source=l.source==='山林'?.62+a.wild/230:l.source==='科技'?.35+c.level*.24:l.source==='日照'?.35+l.sun/16:.35+l.moon/16
  const magic=l.magic==='无超凡力量'?0:l.mana/100*r.power/100*source
  c.power=clamp(c.power+magic*5-1,0,100)
  const energy=l.magic==='无超凡力量'?0:c.power/100
  const guard=clamp(energy*l.heal/100*(l.bonus==='守护'?1.5:1)+(l.policy==='全民医疗'?.18:0)+a.zone[4]*.004+state.guard,0,.85)
  if(c.z){
   let hits=Math.min(before,Math.ceil(c.z*(.52+dice(w)*.47)*(1-guard)*(l.quarantine?.44:1)))
   remove(c,hits)
   c.z=Math.max(0,Math.floor(c.z*(before?.93:.73)+hits-(2+before*(.007+c.level*.006+guard*.12))))
   if(!c.z)log(w,c.name+' 的丧尸已被肃清','town',c.id)
   else if(!l.quarantine&&c.z>15)for(let b of links)if(!b.z&&dice(w)<.24)event(w,b,'zombie','丧尸蔓延',8,1)
  }
  for(const e of c.effects){
   remove(c,Math.ceil(total(c)*e.damage/100*(1-guard)))
   if(!l.quarantine&&e.spread&&e.days>1)for(let b of links)if(!b.effects.some(f=>f.name===e.name)&&dice(w)*100<e.spread)event(w,b,e.kind,e.name,e.damage,e.days-1,e.spread)
   if(!--e.days)log(w,c.name+' 的'+e.name+'已结束','town',c.id)
  }
  c.effects=c.effects.filter(e=>e.days>0)
  if(total(c)<before)R.losses(w,c,c.z?'在丧尸危机中失踪':'殒于灾变')
  R.tick(w,c,officers)
  let now=total(c)
  if(now){
   const pressure=1-now/a.cap
   let rate=pressure>0?.014*pressure*state.birth*l.birth/100*(1+(l.bonus==='繁衍'?energy*.8:0))*(l.policy==='鼓励生育'?1.4:1)*(l.quarantine?.75:1):Math.max(-.21,pressure*.052)
   for(let i=0;i<c.people.length;i++){
    const p=c.people[i]
    if(!p)continue
    const delta=Math.max(-p,Math.floor(p*rate*(rate>0?w.races[i].growth/100:1)+dice(w)))
    if(delta>0){R.grow(w,c,i,Math.min(delta,space));space-=c.people[i]-p}
    else c.people[i]+=delta
   }
   if(total(c)<now)R.losses(w,c,'因粮食短缺离世')
   if(c.level<5){
    c.tech+=(1+Math.log2(1+now)/6+a.zone[2]*.012+a.zone[3]*.024+a.market*.2)*state.research*l.science/100*(1+(l.bonus==='启智'?energy*.8:0))*r.wisdom/100*(l.policy==='科技优先'?1.65:1)
    if(c.tech>=14+c.level*10){c.tech=0;c.level++;log(w,c.name+' 迈入'+eras[c.level]+'时代','town',c.id);if(c.level===5&&!w.zones[id(c.x,c.y)])plan(w,c)}
   }
   if(c.level>=1&&l.expansion&&!l.quarantine&&!c.z&&now>Math.max(235,a.cap*.32)&&c.cool<=0&&w.cities.length<40){
    for(let i=0;i<18;i++){
     let ang=dice(w)*Math.PI*2,d=28+dice(w)*25,x=Math.round(c.x+Math.cos(ang)*d),y=Math.round(c.y+Math.sin(ang)*d)
     if(!inside(x,y)||![3,4,7].includes(w.t[id(x,y)])||near(w,x,y,28))continue

     let b=found(w,x,y,-1,0,c.level===5,'',Math.max(0,c.level-1))
     if(b){R.move(w,c,b);b.country=c.country;c.cool=28}
     break
    }
   }
  }
  if(before&&!total(c))log(w,c.name+' 成了空城','risk',c.id)
  if(before<1000&&total(c)>=1000)log(w,c.name+' 人口突破千人','people',c.id)
 }
 C.tick(w)
}
function advance(w,hours){w.hour+=hours;while(w.hour>=24){w.hour-=24;day(w)}}
function body(w){return {...w,t:w.t.join(''),zones:w.zones.join('')}}
function encode(w){return JSON.stringify({...body(w),rows:R.pack(w,false)})}
function snapshot(w){
 const core=JSON.stringify(body(w)),rows=R.pack(w,true)
 return {core,rows,bytes:core.length*2+rows.flat().reduce((s,a)=>s+(a?.byteLength||0),0)}
}
function decode(raw){
 const binary=typeof raw!=='string',core=binary?raw?.core:raw
 if(typeof core!=='string'||core.length>192*1024*1024)throw Error('无效存档')
 const w=JSON.parse(core),ok=q=>{if(!q)throw Error('存档内容不完整或版本不符')}
 const str=(v,n=32)=>typeof v==='string'&&v.length<=n,integer=(n,m=1e8)=>Number.isInteger(n)&&n>=0&&n<=m
 ok([1,2,3,4].includes(w.version)&&str(w.name)&&integer(w.seed,4294967295)&&integer(w.rng,4294967295)&&integer(w.serial)&&integer(w.day)&&Number.isFinite(w.hour)&&w.hour>=0&&w.hour<24)
 ok(str(w.t,N)&&w.t.length===N&&/^\d+$/.test(w.t)&&str(w.zones,N)&&w.zones.length===N&&/^[0-7]+$/.test(w.zones))
 ok(['demo','modern','origin'].includes(w.mode))
 ok(Array.isArray(w.cities)&&w.cities.length<=100&&Array.isArray(w.races)&&w.races.length>0&&w.races.length<=12)
 for(let r of w.races)ok(str(r.name)&&/^#[a-f0-9]{6}$/i.test(r.color)&&integer(r.habitat,9)&&[r.growth,r.wisdom,r.power].every(n=>integer(n,250)))
 w.law={...laws,...w.law}
 for(let k in laws){let v=w.law[k];ok(typeof v===typeof laws[k]&&(typeof v==='string'?str(v):typeof v==='boolean'||integer(v,['sun','rise','moon','moonrise'].includes(k)?24:300)))}
 for(let c of w.cities){
  ok(integer(c.x,W-1)&&integer(c.y,H-1)&&str(c.name)&&integer(c.id)&&integer(c.level,5)&&Array.isArray(c.people)&&c.people.length===w.races.length&&c.people.every(v=>integer(v))&&integer(c.z))
  ok([c.tech,c.power,c.age,c.cool,c.cap,c.food].every(Number.isFinite)&&Array.isArray(c.effects)&&c.effects.length<=6)
  for(let e of c.effects)ok(str(e.name)&&str(e.kind)&&integer(e.damage,100)&&integer(e.days,100)&&integer(e.spread,100))
 }
 ok(Array.isArray(w.events)&&w.events.length<=160)
 for(let e of w.events)ok(str(e.msg,200)&&['race','world','risk','people','town','crown','magic'].includes(e.kind)&&str(e.time,64)&&integer(e.day)&&integer(e.city))
 w.t=Uint8Array.from(w.t);w.zones=Uint8Array.from(w.zones)
 ok(new Set(w.cities.map(c=>c.id)).size===w.cities.length)
 if(w.version<3)delete w.life
 if(w.version===1){delete w.civ;w.version=2;for(const c of w.cities)c.country=0;C.sync(w,true)}
 C.validate(w,ok,str,integer)
 ok(metrics(w).total<=maxPopulation)
 if(w.version>=3){
  R.unpack(w,binary?raw.rows:w.rows,ok,integer,str)
  if(w.version===3)Soc.migrate(w)
 }
 else R.init(w)
 Soc.validate(w,ok,integer,str)
 delete w.rows
 return w
}
const Soc=(typeof module!=='undefined'?require('./society.js'):Society)({hash,log,clamp})
const R=(typeof module!=='undefined'?require('./residents.js'):Households)({hash,log,Soc})
const C=(typeof module!=='undefined'?require('./civil.js'):Civilization)({total,dominant,log,remove,dist,hash,clamp,R,Soc})
Soc.bind(R,C)
return {C,R,Soc,snapshot,maxPopulation,W,H,N,tiles,zones,eras,seasons,palette,races,laws,clamp,id,inside,dry,dist,total,dominant,date,visible,hash,noise,circle,log,near,nearestLand,found,spawn,plan,create,metrics,resources,event,advance,encode,decode}
})()
if(typeof module!=='undefined')module.exports=Sim
