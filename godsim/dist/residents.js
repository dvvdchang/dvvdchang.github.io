/* One dense register per city and species. Stable ids survive swaps and moves.
   Age and names are derived on demand. Only active slots go into snapshots. */
function Households({hash,log,Soc}){
 const BORN=1,A=2,B=3,SPOUSE=4,WORK=5,XP=6,FAME=7,BABY=8,START=9,LAST=10,LEN=Soc.LEN
 const jobs=['幼儿','学生','农夫','工匠','商人','医师','卫兵','教师','工程师','研究员','巡官','议事员','退隐']
 const temper=['果敢','好奇','温和','沉静','机敏','执着','谨慎','外向']
 const family='秦沈林陆叶楚江周顾程夏洛云苏黎慕燕白萧陈宁许杜姜杨李赵凌贺柳温韩徐方陶谢唐魏齐熊钟安段卫金盛邵宋丁何许罗冯郑'
 const given='闻溪照野景明星澜知秋怀瑾天衡月栖风昭远长川霁雪若水望舒书言澄海飞羽凝霜行舟云岫清晖南念安承影遥山青禾见尘岚晓平一笙渡宁以之寒阳白'
 const pick=(w,id,k)=>hash(w.seed,id,k+323)
 const age=(w,d,i)=>Math.floor((w.day-(d[i+BORN]|0))/16)
 const nature=(w,id)=>Math.floor(pick(w,id,1)*temper.length)
 const talent=(w,id)=>25+Math.floor(pick(w,id,2)*76)
 // The low byte of WORK is the job, the high bytes retain a family name across generations.
 const surname=(w,id,word)=>w.life.names[id]?.[0]||((word>>>8)&65535?String.fromCharCode((word>>>8)&65535):family[Math.floor(pick(w,id,3)*family.length)])
 const name=(w,id,word)=>w.life.names[id]||surname(w,id,word)+given[Math.floor(pick(w,id,4)*given.length)]+given[Math.floor(pick(w,id,5)*given.length)]
 const groups=c=>c.register||[]
 function bucket(c,r){
  if(!c.register)Object.defineProperty(c,'register',{value:[]})
  return c.register[r]||(c.register[r]={c,r,d:new Uint32Array(0),pos:new Map()})
 }
 function reserve(g,n){
  if(g.d.length>=n*LEN)return
  const d=new Uint32Array(Math.max(n*LEN,g.d.length*2,LEN*16))
  d.set(g.d);g.d=d
 }
 function locate(w,id){
  if(id)for(const c of w.cities)for(const g of groups(c)){
   const i=g?.pos.get(id)
   if(i!==undefined)return {g,i,d:g.d,c,r:g.r}
  }
 }
 function court(w,id){
  for(const n of w.civ.states)for(const p of n.court)if(p.id===id)return p
 }
 function mark(w,d,i,code){
  if(d[i]===w.life.watch){
   const list=w.life.journal||(w.life.journal=[])
   list.unshift([w.day,code]);if(list.length>48)list.pop()
  }
  d.copyWithin(i+LAST+1,i+LAST,i+14)
  d[i+LAST]=w.day*64+code
 }
 function profession(w,c,id,years){
  if(years<6)return 0
  if(years<16)return 1
  if(years>=67)return 12
  return 2+Math.floor(pick(w,id,7)*(c.level>=4?8:6))
 }
 function add(g,id){
  const i=g.pos.size*LEN
  reserve(g,g.pos.size+1);g.pos.set(id,i)
  g.d.fill(0,i,i+LEN);g.d[i]=id
  return i
 }
 function unlink(g,i){
  const d=g.d,last=(g.pos.size-1)*LEN
  g.pos.delete(d[i])
  if(i!==last){
   d.copyWithin(i,last,last+LEN)
   g.pos.set(d[i],i)
  }
 }
 function marry(w,g,i,j){
  const d=g.d
  d[i+SPOUSE]=d[j];d[j+SPOUSE]=d[i]
  mark(w,d,i,1);mark(w,d,j,1)
 }
 function newborn(w,g,i,j,years=0){
  const id=++w.life.serial,k=add(g,id),d=g.d
  d[k+BORN]=w.day-years*16
  d[k+A]=d[i];d[k+B]=d[j];d[k+START]=g.c.id
  const parent=pick(w,id,13)<.5?i:j
  d[k+WORK]=(surname(w,d[parent],d[parent+WORK]).charCodeAt(0)<<8)|profession(w,g.c,id,years)
  Soc.child(w,d,k,i,j,parent,years,talent(w,id))
  // Upper four bits count children. The other bits store the next eligible day.
  const next=years?0:w.day+32+Math.floor(pick(w,id,181)*33)
  for(const offset of [i,j])d[offset+BABY]=(((d[offset+BABY]>>>28)+1)<<28)|next
  if(!years){
   mark(w,d,i,2);mark(w,d,j,2)
   w.life.births++
  }
 }
 // Initial households and divine arrivals. A founder may live alone.
 function settlers(w,g,count,officials=[]){
  reserve(g,g.pos.size+count)
  function adult(){
   const p=officials.shift(),id=p?.id||++w.life.serial,i=add(g,id),d=g.d
   const years=p?.age??(20+Math.floor(pick(w,id,8)*41))
   d[i+BORN]=w.day-years*16;d[i+START]=g.c.id
   d[i+WORK]=profession(w,g.c,id,years)
   d[i+XP]=Math.floor((p?.xp||0)*100)
   d[i+FAME]=Math.floor(pick(w,id,9)*25)
   if(p)w.life.names[id]=p.name
   Soc.seed(w,d,i,p?.talent??talent(w,id))
   mark(w,d,i,3);count--
   return i
  }
  while(count>0){
   const i=adult()
   if(!count||pick(w,g.d[i],10)<.12)continue
   const j=adult()
   marry(w,g,i,j)
   let kids=Math.floor(pick(w,g.d[i],11)*3)
   const max=Math.min(15,age(w,g.d,i)-18,age(w,g.d,j)-18)
   while(count>officials.length&&kids-->0&&max>0){
    newborn(w,g,i,j,1+Math.floor(pick(w,w.life.serial,12)*max));count--
   }
  }
 }
 function init(w){
  w.version=4
  w.life={serial:w.civ.nextPerson,names:{},alumni:{},births:0,deaths:0,appointments:0,watch:0,memorial:null}
  const all=w.civ.states.flatMap(n=>n.court)
  for(const c of w.cities)c.people.forEach((n,r)=>{
   if(n)settlers(w,bucket(c,r),n,all.filter(p=>p.home===c.id&&p.race===r))
  })
  for(const p of all)if(!locate(w,p.id))p.regent=true
  for(const n of w.civ.states){delete n.soc;Soc.reign(w,n)}
 }
 function arrive(w,c){
  c.people.forEach((n,r)=>{
   const g=bucket(c,r)
   if(n>g.pos.size)settlers(w,g,n-g.pos.size)
  })
  const state=w.civ.states.find(n=>n.id===c.country)
  if(state?.soc?.bans)Soc.enforce(w,state,c)
 }
 function describe(w,id){
  const entry=locate(w,id)
  if(!entry)return w.life.memorial?.id===id?w.life.memorial:null
  const {g,i,d,c,r}=entry,p=court(w,id),n=w.civ.states.find(n=>n.id===c.country)
  const person={id,name:p?.name||name(w,id,d[i+WORK]),age:age(w,d,i),city:c.id,race:r,
   parents:[d[i+A],d[i+B]].filter(Boolean),partner:d[i+SPOUSE],born:d[i+BORN]|0,origin:d[i+START],
   job:d[i+WORK]&255,office:p?.job??-1,temper:temper[nature(w,id)],talent:p?.talent??(d[i+WORK]>>>24),
   fame:d[i+FAME],xp:p?.xp??d[i+XP]/100,nation:n?.id||0,events:[],story:p?.story||w.life.alumni[id]?.story||[]}
  for(let m=i+LAST;m<i+15;m++)if(d[m])person.events.push([Math.floor(d[m]/64),d[m]%64])
  if(w.life.watch===id&&w.life.journal?.length>person.events.length)person.events=w.life.journal.slice()
  return person
 }
 function relatives(w,id){
  const kids=[]
  for(const c of w.cities)for(const g of groups(c))if(g){
   const d=g.d
   for(let i=0;i<g.pos.size*LEN;i+=LEN)if(d[i+A]===id||d[i+B]===id)kids.push(d[i])
  }
  return kids
 }
 function death(w,g,i,why,reduce=true){
  const d=g.d,id=d[i],spouse=d[i+SPOUSE]
  if(id===w.life.watch){
   const p=describe(w,id)
   w.life.memorial={...p,dead:true,why,day:w.day}
   log(w,p.name+' · '+why,'people',g.c.id)
  }
  Soc.death(w,g,i)
  if(spouse){
   const other=g.pos.has(spouse)?{d,i:g.pos.get(spouse)}:locate(w,spouse)
   if(other){other.d[other.i+SPOUSE]=0;mark(w,other.d,other.i,4)}
  }
  if(reduce)g.c.people[g.r]--
  delete w.life.alumni[id];delete w.life.names[id]
  unlink(g,i);w.life.deaths++
 }
 function leave(w,p,why){
  const item=locate(w,p.id)
  if(item)death(w,item.g,item.i,why)
 }
 function losses(w,c,why){
  const protectedIds=new Set(w.civ.states.flatMap(n=>n.court.map(p=>p.id)))
  for(const g of groups(c))if(g){
   const target=c.people[g.r]
   while(g.pos.size>target){
    let j=Math.floor(hash(w.seed,w.day+g.r,g.pos.size)*g.pos.size)
    for(let tries=0;tries<g.pos.size&&protectedIds.has(g.d[j*LEN]);tries++)j=(j+1)%g.pos.size
    death(w,g,j*LEN,why,false)
   }
  }
 }
 function grow(w,c,r,count){
  if(count<=0)return
  const g=bucket(c,r),size=g.pos.size
  reserve(g,size+count)
  const d=g.d,offset=Math.floor(hash(w.seed,c.id+r,w.day)*size)
  let made=0
  const extra=w.law.policy==='鼓励生育'?1:0
  function eligible(i){
   const word=d[i+BABY]
   return (word&0xfffffff)<=w.day&&(word>>>28)<3+extra+Math.floor(pick(w,d[i],182)*4)&&age(w,d,i)<=49
  }
  for(let k=0;k<size&&made<count;k++){
   const i=((k+offset)%size)*LEN,s=d[i+SPOUSE]
   if(!s||s<d[i]||!eligible(i))continue
   const j=g.pos.get(s)
   if(j===undefined||!eligible(j))continue
   newborn(w,g,i,j);made++
  }
  c.people[r]+=made
 }
 // One slice per day. A full round takes one calendar year.
 function tick(w,c,officers){
  const n=w.civ.states.find(x=>x.id===c.country)
  const fighting=Object.values(w.civ.pairs).some(v=>v.status==='交战'&&(v.a===c.country||v.b===c.country))

  for(const g of groups(c))if(g){
   const d=g.d,magic=w.law.magic==='无超凡力量'?0:c.power*w.races[g.r].power/10000
   for(let i=(w.day%16)*LEN;i<g.pos.size*LEN;i+=16*LEN){
    const id=d[i]
    if(officers.has(id))continue
    const years=age(w,d,i),trait=nature(w,id),gift=d[i+WORK]>>>24
    if(years>=63+Math.floor(pick(w,id,14)*28)+(trait===3?12:0)){
     death(w,g,i,'寿终');continue
    }
    const job=d[i+WORK]&255
    if(job<2||years>=67){
     const change=profession(w,c,id,years)
     if(job!==change){d[i+WORK]=(d[i+WORK]&~255)|change;mark(w,d,i,16+change)}
    }
    if(years>=16&&years<67){
     d[i+FAME]+=1+Math.floor(gift/30)+(trait===0||trait===7?2:0)+(job===6&&c.z?4:0)
     const chance=hash(w.seed,id,w.day)
     if(fighting&&job===6){mark(w,d,i,6);d[i+FAME]+=9}
     else if((c.z||c.effects.length)&&[0,2,5].includes(trait)&&chance<.5){mark(w,d,i,7);d[i+FAME]+=7}
     else if(chance<.065){
      const event=job===4&&w.law.trade?8:job===5?9:job===2?10:job===3||job===8?11:trait===1||job===9?12:trait===7?13:14
      mark(w,d,i,event);d[i+FAME]+=4
     }
     if(d[i+FAME]>=52&&job>=2&&job<10){
      d[i+WORK]=(d[i+WORK]&~255)|(job===6||trait===0?10:11)
      mark(w,d,i,16+(d[i+WORK]&255))
     }
    }
    if(years>=18&&years<=50&&!d[i+SPOUSE]){
     for(let k=0;k<12;k++){
      const j=Math.floor(hash(w.seed+k,id,w.day)*g.pos.size)*LEN
      if(i===j||d[j+SPOUSE]||age(w,d,j)>52||Math.abs(years-age(w,d,j))>13)continue
      if(!Soc.canMarry(w,{g,d,i},{g,d,i:j}))continue
      marry(w,g,i,j);break
     }
    }
    const training=Soc.annual(w,g,i,years,n,fighting)
    if(years>=10&&magic&&d[i+XP]<100000){
     const amount=magic*(gift/100)**3*(trait===4?1.6:1)*(job===9?1.4:1)
     train(w,d,i,Math.round(amount*1520*training))
    }
   }
  }
 }
 function train(w,d,i,delta){
  if(w.law.magic==='无超凡力量')return
  const prev=d[i+XP]
  d[i+XP]=Math.min(100000,prev+delta)
  for(let k=1;k<=w.civ.ceiling;k++){
   const x=limits[k]*100
   if(prev<x&&d[i+XP]>=x){
    mark(w,d,i,32+k)
    if(d[i]===w.life.watch)log(w,name(w,d[i],d[i+WORK])+' 晋升至'+w.civ.tiers[k],'magic')
   }
  }
 }
 const limits=[0,30,95,210,390,650]
 function gift(w,id){
  const slot=locate(w,id)
  if(slot&&!court(w,id))train(w,slot.d,slot.i,6000)
 }
 function move(w,c,b){
  const officials=new Set(w.civ.states.flatMap(n=>n.court.map(p=>p.id)))
  for(const g of groups(c))if(g){
   const h=bucket(b,g.r),want=Math.floor(g.pos.size*.16)
   reserve(h,want+2)
   function transfer(i){
    const k=add(h,g.d[i])
    h.d.set(g.d.subarray(i,i+LEN),k);mark(w,h.d,k,5)
    unlink(g,i);c.people[g.r]--;b.people[g.r]++
   }
   for(let k=g.pos.size-1;k>=0&&h.pos.size<want;k--){
    if(k>=g.pos.size)continue
    const i=k*LEN,id=g.d[i],s=g.d[i+SPOUSE]
    if(officials.has(id)||officials.has(s)||age(w,g.d,i)<18)continue
    transfer(i)
    if(s&&g.pos.has(s))transfer(g.pos.get(s))
   }
   for(let k=g.pos.size-1;k>=0;k--){
    const i=k*LEN
    if(age(w,g.d,i)<18&&h.pos.has(g.d[i+A]))transfer(i)
   }
  }
 }
 // Pick from living residents. Selection is reproducible regardless of Map order.
 function candidate(w,n,job,threshold=0){
  let best=0,score=-1
  const occupied=new Set(w.civ.states.flatMap(t=>t.court.map(p=>p.id)))
  for(const c of w.cities)if(c.country===n.id)for(const g of groups(c))if(g){
   const d=g.d
   for(let i=0;i<g.pos.size*LEN;i+=LEN){
    const id=d[i],years=age(w,d,i)
    if(years<18||years>=67||d[i+FAME]<threshold||occupied.has(id))continue
    const fit=job===1?[6,10].includes(d[i+WORK]&255):[7,9,11].includes(d[i+WORK]&255)
    const value=d[i+FAME]*.3+(d[i+WORK]>>>24)+(fit?20:0)+hash(w.seed,id,w.day)*40
    if(value>score){score=value;best=id}
   }
  }
  return best
 }
 function civilian(w,p){
  const slot=locate(w,p.id)
  if(!slot)return
  slot.d[slot.i+XP]=Math.round(p.xp*100)
  w.life.names[p.id]=p.name
  w.life.alumni[p.id]={story:[[w.day,'卸任，回到民间'],...p.story].slice(0,10)}
  if(w.civ.watch===p.id){w.civ.watch=0;w.life.watch=p.id;w.life.memorial=null;w.life.journal=[]}
 }
 function appoint(w,n,job,id,title){
  const v=describe(w,id)
  if(!v||v.dead||v.office!==-1||v.age<18||n.id!==v.nation)return
  const old=n.court[job]
  if(old&&!old.dead)civilian(w,old)
  const story=[[w.day,'由'+jobs[v.job]+'出任'+title],...v.story].slice(0,10)
  const p={id,name:v.name,realm:n.id,home:v.city,race:v.race,job,trait:nature(w,id)%6,age:v.age,
   xp:v.xp,talent:v.talent,life:Math.max(v.age+2,66+Math.floor(pick(w,id,14)*26)),story,dead:false}
  delete w.life.alumni[id]
  w.civ.past=w.civ.past.filter(x=>x.id!==id)
  w.civ.nextPerson=Math.max(w.civ.nextPerson,id)
  n.court[job]=p
  w.life.appointments++
  log(w,v.name+'由'+jobs[v.job]+'出任'+n.name+title,'crown',v.city)
  return p
 }
 function list(w,city=0,filter='',search='',page=0,size=8){
  const ids=[],s=search.trim().replace(/^#/,'')
  const occupied=new Set(w.civ.states.flatMap(n=>n.court.map(p=>p.id)))
  let count=0
  for(const c of w.cities)if(!city||city===c.id)for(const g of groups(c))if(g){
   const d=g.d
   for(let i=0;i<g.pos.size*LEN;i+=LEN){
    const id=d[i]
    if(filter==='adult'&&(age(w,d,i)<18||occupied.has(id)))continue
    if(filter==='child'&&age(w,d,i)>=18)continue
    if(filter==='talent'&&(d[i+WORK]>>>24)<95)continue
    if(filter==='power'&&(w.law.magic==='无超凡力量'||!w.civ.ceiling||(courtXP(occupied,w,id,d[i+XP])<3000)))continue
    if(filter==='fame'&&d[i+FAME]<52)continue
    if(s&&String(id)!==s&&!((occupied.has(id)&&court(w,id)?.name)||name(w,id,d[i+WORK])).includes(s)&&!jobs[d[i+WORK]&255].includes(s))continue
    if(count>=page*size&&ids.length<size)ids.push(id)
    count++
   }
  }
  return {count,ids}
 }
 function courtXP(set,w,id,xp){return set.has(id)?court(w,id).xp*100:xp}
 function pack(w,binary){
  return w.cities.map(c=>c.people.map((n,r)=>{
   if(!n)return null
   const g=bucket(c,r),data=g.d.subarray(0,n*LEN)
   if(n!==g.pos.size)throw Error('人口与名册不符')
   if(binary)return data.slice()
   const bytes=new Uint8Array(data.buffer,0,data.byteLength)
   if(typeof Buffer!=='undefined')return Buffer.from(bytes).toString('base64')
   let value=''
   for(let i=0;i<bytes.length;i+=24576)value+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)))
   return value
  }))
 }
 function unpack(w,rows,ok,int,str){
  const l=w.life,seen=new Set(),isDict=v=>v&&typeof v==='object'&&!Array.isArray(v)
  ok(l&&int(l.serial)&&int(l.watch,l.serial)&&int(l.births)&&int(l.deaths)&&int(l.appointments)&&isDict(l.names)&&isDict(l.alumni))
  for(const [id,s] of Object.entries(l.names))ok(int(+id,l.serial)&&str(s,20))
  const stories=a=>Array.isArray(a)&&a.length<=10&&a.every(e=>Array.isArray(e)&&int(e[0])&&str(e[1],160))
  for(const [id,p] of Object.entries(l.alumni))ok(int(+id,l.serial)&&stories(p.story))
  if(l.journal)ok(Array.isArray(l.journal)&&l.journal.length<=48&&l.journal.every(e=>Array.isArray(e)&&int(e[0])&&int(e[1],63)))
  const m=l.memorial
  if(m)ok(m.id===l.watch&&m.dead===true&&str(m.why,64)&&str(m.name,20)&&int(m.age,200)&&int(m.race,w.races.length-1)&&int(m.job,12)&&int(m.day)&&Array.isArray(m.events)&&m.events.length<=48&&m.events.every(e=>Array.isArray(e)&&int(e[0])&&int(e[1],63))&&stories(m.story)&&Array.isArray(m.parents)&&m.parents.length<=2&&m.parents.every(v=>int(v,l.serial))&&int(m.partner,l.serial)&&Number.isFinite(m.xp)&&int(m.talent,100)&&int(m.fame)&&int(m.city)&&int(m.origin)&&Number.isInteger(m.born)&&str(m.temper,12))
  ok(Array.isArray(rows)&&rows.length===w.cities.length)
  w.cities.forEach((c,k)=>{
   ok(Array.isArray(rows[k])&&rows[k].length===c.people.length)
   c.people.forEach((n,r)=>{
    const src=rows[k][r]
    if(!n){ok(src===null);return}
    const g=bucket(c,r)
    const stride=w.version===3?15:LEN
    if(typeof src==='string'){
     ok(src.length===n*stride*4/3*4)
     const raw=atob(src)
     const bytes=new Uint8Array(raw.length)
     for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
     g.d=new Uint32Array(bytes.buffer)
    }else{ok(src instanceof Uint32Array);g.d=src}
    ok(g.d.length===n*stride)
    if(stride!==LEN){
     const old=g.d;g.d=new Uint32Array(n*LEN)
     for(let i=0;i<n;i++)g.d.set(old.subarray(i*stride,(i+1)*stride),i*LEN)
    }
    const d=g.d
    for(let i=0;i<d.length;i+=LEN){
     const id=d[i]
     ok(id&&id<=l.serial&&!seen.has(id)&&age(w,d,i)>=0&&age(w,d,i)<=200&&d[i+A]<id&&d[i+B]<id&&d[i+SPOUSE]!==id&&(d[i+WORK]&255)<jobs.length&&d[i+XP]<=100000)
     seen.add(id);g.pos.set(id,i)
    }
    for(let i=0;i<d.length;i+=LEN)if(d[i+SPOUSE])ok(d[g.pos.get(d[i+SPOUSE])+SPOUSE]===d[i])
   })
  })
  for(const n of w.civ.states)for(const p of n.court){
   const e=locate(w,p.id)
   ok(p.regent===true&&!e||e&&p.home===e.c.id&&p.race===e.r&&e.c.country===n.id)
  }
 }
 return {mark,marry,talent,surname,init,arrive,grow,move,civilian,tick,losses,leave,describe,relatives,locate,candidate,appoint,list,gift,jobs,pack,unpack,limits}
}
if(typeof module!=='undefined')module.exports=Households
