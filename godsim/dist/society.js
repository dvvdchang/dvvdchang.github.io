/* Social data live in the same dense rows as the household register.
   Each link has a reciprocal slot. A change costs a few lookups, never an all-pairs scan. */
function Society({hash,log,clamp}){
 let R,C
 const LEN=21,BORN=1,A=2,B=3,SPOUSE=4,WORK=5,XP=6,FAME=7,HOUSE=15,STATUS=16
 const FRIEND=17,RIVAL=18,MASTER=19,PUPIL=20,opposite=[17,18,20,19]
 const orders=['无门派','观澜宗','晨光教会','灰幕密社','星塔学院']
 const creeds=['','传授功法，修行速度提高 35%','救助居民，赞助后加强城市防护','拉拢野心家，增加政变支持','培养学者，赞助后加快研究']
 const blocs=['保守派','改革派','军功派','商会派']
 const classes=['平民','军人','官僚','富商','资本家','贵族']
 const events={38:'加入观澜宗',39:'加入晨光教会',40:'加入灰幕密社',41:'加入星塔学院',42:'退出超凡组织',43:'结为挚友',44:'与人结怨',45:'拜师求学',46:'收下一名弟子',47:'与仇敌和解',48:'向仇敌复仇，挫败对手',49:'在争斗中失势',50:'家族获封贵族',51:'因家族联姻获得声望',52:'得到导师指点',53:'财产增长，成为富商',54:'投资工坊，成为资本家',55:'继承亲属遗产',56:'对当局心生不满',57:'宣誓效忠',58:'组建派系，图谋夺权',59:'家族爵位被撤销',60:'失去挚友',61:'导师离世',62:'获得资助',63:'出任组织领袖'}
 const rankWord=(d,i)=>d[i+WORK]>>>24
 const age=(w,d,i)=>Math.floor((w.day-(d[i+BORN]|0))/16)
 const desire=(w,id)=>Math.floor(hash(w.seed,id,818)*101)
 const cash=word=>word&65535,loyal=word=>(word>>>16)&127,order=word=>(word>>>23)&7,bloc=word=>(word>>>26)&3
 const setCash=(d,i,v)=>{d[i+STATUS]=(d[i+STATUS]&~65535)|clamp(v,0,65535)}
 const setLoyal=(d,i,v)=>{d[i+STATUS]=(d[i+STATUS]&~(127<<16))|(clamp(v,0,100)<<16)}
 const setOrder=(d,i,v)=>{d[i+STATUS]=(d[i+STATUS]&~(7<<23))|(v<<23)}
 const label=(w,e)=>R.surname(w,e.d[e.i],e.d[e.i+WORK])+'氏'
 const active=w=>w.law.magic!=='无超凡力量'&&w.civ.ceiling>0
 const court=(w,n,id)=>n?.court.find(p=>p.id===id)
 function setup(w,n){
  if(!n.soc)n.soc={titles:[],line:[],policy:0,heir:0,order:0,stability:76,plots:[],next:0,bans:0}
  return n.soc
 }
 function reign(w,n,why='建国'){
  const p=n.court[0],s=setup(w,n)
  if(!w.life||!p||p.regent||p.id===s.line[0]?.id&&why!=='改制')return
  const e=R.locate(w,p.id)
  if(!e)return
  const h=e.d[e.i+HOUSE]
  if(n.form===0&&!s.titles.includes(h))s.titles.unshift(h)
  if(s.titles.length>64)s.titles.pop()
  s.line.unshift({id:p.id,name:p.name,house:h,label:label(w,e),day:w.day,why})
  s.line.length=Math.min(24,s.line.length)
  s.heir=0
 }
 function seed(w,d,i,skill,house=0){
  const id=d[i],job=d[i+WORK]&255
  d[i+HOUSE]=house||id
  const wealth=age(w,d,i)<16?0:Math.floor(hash(w.seed,id,819)*(job===4?620:145))
  const faction=job===6?2:job===4?3:Math.floor(hash(w.seed,id,820)*4)
  const loyalty=35+Math.floor(hash(w.seed,id,821)*61)
  let guild=0
  if(active(w)&&age(w,d,i)>=16&&hash(w.seed,id,822)<.085)guild=1+Math.floor(hash(w.seed,id,823)*4)
  d[i+STATUS]=wealth|(loyalty<<16)|(guild<<23)|(faction<<26)
  d[i+WORK]=(d[i+WORK]&0xffffff)|(skill<<24)
 }
 function child(w,d,k,i,j,parent,years,base){
  // Founding children have existing talents. Subsequent births mix both parents and individual variation.
  const gift=years?base:clamp(Math.round(.28*(rankWord(d,i)+rankWord(d,j))+.44*base+(hash(w.seed,d[k],975)-.5)*18),1,100)
  seed(w,d,k,gift,d[parent+HOUSE])
  d[k+STATUS]=(d[k+STATUS]&~(3<<26))|(bloc(d[parent+STATUS])<<26)
 }
 function migrate(w){
  const officers=new Map(C.allPeople(w).map(p=>[p.id,p.talent]))
  for(const c of w.cities)for(const g of c.register||[])if(g){
   const d=g.d
   for(let i=0;i<g.pos.size*LEN;i+=LEN)seed(w,d,i,officers.get(d[i])??R.talent(w,d[i]))
  }
  // Old households can have moved or lost a parent. Resolve surviving ancestry in id order.
  const children=[]
  for(const c of w.cities)for(const g of c.register||[])if(g)
   for(let i=0;i<g.pos.size*LEN;i+=LEN)if(g.d[i+A])children.push(g.d[i])
  for(const id of children.sort((a,b)=>a-b)){
   const {d,i}=R.locate(w,id)
   const key=d[i+(hash(w.seed,id,336)<.5?A:B)],parent=R.locate(w,key)
   d[i+HOUSE]=parent?parent.d[parent.i+HOUSE]:key||id
  }
  w.version=4
  for(const n of w.civ.states){delete n.soc;reign(w,n,'延续旧制')}
 }
 function classOf(word,job,noble,office=-1){
  if(noble)return 5
  if(office>=0)return office===1?1:2
  if(job===11)return 2
  if(job===6||job===10)return 1
  if(cash(word)>=900)return 4
  if(cash(word)>=350)return 3
  return 0
 }
 function info(w,e){
  const {d,i,c}=e,code=d[i+STATUS],n=C.nation(w,c.country),house=d[i+HOUSE],noble=!!n?.soc?.titles.includes(house)
  return {house,label:label(w,e),noble,wealth:cash(code),loyalty:loyal(code),ambition:desire(w,d[i]),guild:order(code),party:bloc(code),
   classId:classOf(code,d[i+WORK]&255,noble,court(w,n,d[i])?.job),friend:d[i+FRIEND],rival:d[i+RIVAL],master:d[i+MASTER],pupil:d[i+PUPIL]}
 }
 function lookup(w,g,id){
  const i=g.pos.get(id)
  return i===undefined?R.locate(w,id):{g,d:g.d,i,c:g.c,r:g.r}
 }
 function removeLink(w,g,i,key){
  const d=g.d,other=d[i+key]
  if(!other)return
  const e=lookup(w,g,other),reverse=opposite[key-FRIEND]
  if(e&&e.d[e.i+reverse]===d[i])e.d[e.i+reverse]=0
  d[i+key]=0
  return e
 }
 function bond(w,a,b,key,replace=false){
  if(!a||!b||a.d[a.i]===b.d[b.i]||key<FRIEND||key>MASTER)return false
  const x=a.d[a.i],y=b.d[b.i],back=opposite[key-FRIEND]
  if(a.d[a.i+key]===y||!replace&&(a.d[a.i+key]||b.d[b.i+back]))return false
  if(key===MASTER&&(age(w,b.d,b.i)<18||age(w,b.d,b.i)<age(w,a.d,a.i)+5||a.d[a.i+RIVAL]===y))return false
  if(key===RIVAL&&(a.d[a.i+SPOUSE]===y||a.d[a.i+MASTER]===y||a.d[a.i+PUPIL]===y))return false
  if(key!==MASTER){
   const oppositeKey=key===FRIEND?RIVAL:FRIEND
   if(a.d[a.i+oppositeKey]===y){
    if(!replace)return false
    removeLink(w,a.g,a.i,oppositeKey)
   }
  }
  if(replace){removeLink(w,a.g,a.i,key);removeLink(w,b.g,b.i,back)}
  a.d[a.i+key]=y;b.d[b.i+back]=x
  R.mark(w,a.d,a.i,key===FRIEND?43:key===RIVAL?44:45)
  R.mark(w,b.d,b.i,key===FRIEND?43:key===RIVAL?44:46)
  return true
 }
 function canMarry(w,a,b){
  if(!a||!b||a.g!==b.g||a.i===b.i)return false
  const {d,i}=a,j=b.i
  return age(w,d,i)>=18&&age(w,d,j)>=18&&!d[i+SPOUSE]&&!d[j+SPOUSE]&&d[i+HOUSE]!==d[j+HOUSE]&&d[i+RIVAL]!==d[j]&&
   ![d[i+A],d[i+B]].some(x=>x&&(x===d[j]||x===d[j+A]||x===d[j+B]))&&d[j+A]!==d[i]&&d[j+B]!==d[i]
 }
 function marry(w,a,b){
  if(!canMarry(w,a,b))return false
  const {d,i}=a,j=b.i
  R.marry(w,a.g,i,j)
  const n=C.nation(w,a.c.country)
  if(n){
   const bonus=n.soc.titles.includes(d[i+HOUSE])||n.soc.titles.includes(d[j+HOUSE])?12:4
   for(const k of [i,j]){d[k+FAME]+=bonus;R.mark(w,d,k,51)}
   n.soc.stability=clamp(n.soc.stability+Math.floor(bonus/3),0,100)
   log(w,n.name+'的'+label(w,a)+'与'+label(w,b)+'联姻','crown',a.c.id)
  }
  return true
 }
 function death(w,g,i){
  const d=g.d
  for(let key=FRIEND;key<=PUPIL;key++){
   const e=removeLink(w,g,i,key)
   if(e&&(key===FRIEND||key===PUPIL))R.mark(w,e.d,e.i,key===FRIEND?60:61)
  }
  if(d[i+SPOUSE]){
   const e=lookup(w,g,d[i+SPOUSE])
   if(e&&cash(d[i+STATUS])>=20){
    setCash(e.d,e.i,cash(e.d[e.i+STATUS])+Math.floor(cash(d[i+STATUS])*.7))
    R.mark(w,e.d,e.i,55)
   }
  }
 }
 function join(w,e,k){
  const n=C.nation(w,e.c.country),{d,i}=e
  if(!Number.isInteger(k)||k<0||k>4||order(d[i+STATUS])===k)return false
  if(k&&(!active(w)||!n||n.soc.bans&(1<<k)||age(w,d,i)<10))return false
  setOrder(d,i,k)
  R.mark(w,d,i,k?37+k:42)
  return true
 }
 function annual(w,g,i,years,n,fighting){
  const d=g.d,id=d[i],job=d[i+WORK]&255,word=d[i+STATUS],money=cash(word),own=order(word)
  const ambition=desire(w,id),danger=fighting||g.c.z||g.c.effects.length
  if(years>=16){
   const net=years>=67?-4:([0,0,3,7,25,11,6,7,19,12,12,17][job]||3)+(money>=900?18:0)+(w.law.trade&&job===4?8:0)+(d[i+FRIEND]?2:0)
   const balance=money+net-(danger?21:0)
   setCash(d,i,balance)
   if(money<350&&balance>=350)R.mark(w,d,i,53)
   if(money<900&&balance>=900)R.mark(w,d,i,54)
   setLoyal(d,i,loyal(word)+(danger?-7:own===3&&active(w)?-3:money>=350?1:0))
  }
  if(years<10)return 1
  const chance=hash(w.seed+17,id,w.day)
  if(!own&&active(w)&&n&&chance<.038){
   const k=job===5?2:job===7||job===9?4:ambition>=82?3:1
   if(!(n.soc.bans&(1<<k))){setOrder(d,i,k);R.mark(w,d,i,37+k)}
  }
  if(chance>.89&&g.pos.size>1){
   const key=chance>.975?RIVAL:chance>.94?MASTER:FRIEND
   if(!d[i+key])for(let k=0;k<4;k++){
    const j=Math.floor(hash(w.seed+60+k,id,w.day)*g.pos.size)*LEN
    if(j===i||age(w,d,j)<10||d[j+opposite[key-FRIEND]])continue
    if(key===MASTER&&(rankWord(d,j)<70||own&&order(d[j+STATUS])!==own))continue
    if(key===RIVAL&&d[i+HOUSE]===d[j+HOUSE])continue
    if(bond(w,{g,d,i},{g,d,i:j},key))break
   }
  }
  if(d[i+RIVAL]&&chance>.75&&chance<.8&&years>=18){
   const e=lookup(w,g,d[i+RIVAL])
   if(e&&age(w,e.d,e.i)>=18&&d[i+FAME]+ambition>e.d[e.i+FAME]+55){
    d[i+FAME]+=3;e.d[e.i+FAME]=Math.max(0,e.d[e.i+FAME]-5)
    R.mark(w,d,i,48);R.mark(w,e.d,e.i,49)
    removeLink(w,g,i,RIVAL)
   }
  }
  return training(w,n,d,i)
 }
 function training(w,n,d,i){
  if(!active(w))return 1
  const guild=order(d[i+STATUS])
  return 1+(d[i+MASTER]?.2:0)+(guild===1?.35:guild===4?.12:0)+(n&&guild&&n.soc.order===guild?.15:0)
 }
 function visit(w,n,fn){
  for(const c of w.cities)if(c.country===n.id)for(const g of c.register||[])if(g)
   for(let i=0;i<g.pos.size*LEN;i+=LEN)fn(g.d,i,g)
 }
 function survey(w,n){
  const counts=classes.map(()=>0),parties=blocs.map(()=>0),members=orders.map(()=>0),leaders=orders.map(()=>0)
  const scores=orders.map(()=>-1),houses=new Map(),alliances=new Map(),examples=classes.map(()=>[])
  const staff=new Map(n.court.map(p=>[p.id,p])),titles=new Set(n.soc.titles)
  let total=0,money=0,support=0
  visit(w,n,(d,i,g)=>{
   const h=d[i+HOUSE],word=d[i+STATUS],id=d[i],k=order(word),job=d[i+WORK]&255
   const cls=classOf(word,job,titles.has(h),staff.get(id)?.job)
   total++;money+=cash(word);support+=loyal(word)
   counts[cls]++;parties[bloc(word)]++;members[k]++
   if(examples[cls].length<6)examples[cls].push(id)
   const rating=d[i+FAME]+rankWord(d,i)+Math.floor((staff.get(id)?.xp??d[i+XP]/100)/3)
   if(k&&rating>scores[k]&&age(w,d,i)>=18){scores[k]=rating;leaders[k]=id}
   let house=houses.get(h)
   if(!house){
    house={id:h,name:label(w,{d,i}),fame:0,wealth:0,size:0,head:0,score:-1,ids:[],noble:titles.has(h)}
    houses.set(h,house)
   }
   house.wealth+=cash(word);house.fame+=d[i+FAME];house.size++
   if(house.ids.length<12)house.ids.push(id)
   if(house.score<rating){house.score=rating;house.head=id}
   const mate=d[i+SPOUSE]
   if(mate>id){
    const j=g.pos.get(mate)
    if(j!==undefined){
     const other=d[j+HOUSE]
     if(h!==other)for(const [a,b] of [[h,other],[other,h]]){
      if(!alliances.has(a))alliances.set(a,new Set())
      alliances.get(a).add(b)
     }
    }
   }
  })
  return {total,money,support:Math.round(support/(total||1)),counts,parties,members,leaders,houses,alliances,examples}
 }
 function eligible(w,n,id){
  if(n.form!==0||n.soc.policy!==1||id===n.court[0].id)return false
  const row=R.locate(w,n.court[0].id),e=R.locate(w,id)
  if(!row||!e||e.c.country!==n.id||age(w,e.d,e.i)<18)return false
  const {d,i}=e
  return d[i+A]===n.court[0].id||d[i+B]===n.court[0].id||d[i+HOUSE]===row.d[row.i+HOUSE]
 }
 function heir(w,n){
  if(n.form!==0||n.soc.policy!==1)return 0
  const ruler=n.court[0],row=R.locate(w,ruler.id)
  if(!row)return 0
  const h=row.d[row.i+HOUSE]
  let best=-1,candidate=0
  visit(w,n,(d,i)=>{
   if(d[i]===ruler.id||age(w,d,i)<18)return
   const child=d[i+A]===ruler.id||d[i+B]===ruler.id
   if(!child&&d[i+HOUSE]!==h)return
   const score=(n.soc.heir===d[i]?10000:0)+(child?1000:0)+age(w,d,i)+rankWord(d,i)*.1
   if(score>best){best=score;candidate=d[i]}
  })
  return candidate
 }
 function inherit(w,n,id){
  const current=n.court.findIndex(p=>p.id===id)
  if(current>0){
   // The dead ruler has already been replaced by a temporary appointee.
   C.crown(w,n,current,'承袭王位，继任')
  }else if(R.appoint(w,n,0,id,'君主')){
   C.record(w,n.court[0],'按世袭法继承王位');n.term=w.day
   reign(w,n,'世袭')
  }
 }
 function noble(w,n,id){
  const e=R.locate(w,id)
  if(!e||e.c.country!==n.id)return false
  const h=e.d[e.i+HOUSE],s=n.soc,k=s.titles.indexOf(h)
  if(k<0){
   if(s.titles.length>=64)return false
   s.titles.push(h)
  }else s.titles.splice(k,1)
  R.mark(w,e.d,e.i,k<0?50:59)
  log(w,n.name+(k<0?'册封':'撤销')+label(w,e)+'的爵位','crown',n.capital)
  return true
 }
 function plot(w,n,job){
  const p=n.court[job],head=n.court[0],e=R.locate(w,p?.id),q=R.locate(w,head.id)
  if(!e||!q||!job)return null
  const v=info(w,e),s=n.soc
  const party=bloc(q.d[q.i+STATUS])
  const bonus=(v.guild===3&&active(w)?14:0)+(v.rival===head.id?25:0)+(v.friend===head.id?-30:0)+(v.party===party?-5:6)+(v.noble?5:0)+(job===1?4:0)
  const pressure=Math.round(.44*v.ambition+.46*(100-v.loyalty)+.36*(100-s.stability)+bonus)
  return {pressure,chance:clamp(pressure-31+C.rank(w,p)*4-C.rank(w,head)*3,5,95),...v}
 }
 function coup(w,n,job,incited=false){
  const action=plot(w,n,job),s=n.soc
  if(!action||w.day<s.next||!incited&&(action.pressure<83||s.stability>=70&&action.rival!==n.court[0].id))return false
  const p=n.court[job],head=n.court[0],e=R.locate(w,p.id)
  const win=hash(w.seed+777,p.id,w.day)*100<action.chance
  R.mark(w,e.d,e.i,58)
  s.next=w.day+80
  if(win){
   C.crown(w,n,job,'发动政变，继任')
   setLoyal(e.d,e.i,90);s.stability=38
   C.record(w,head,'遭到背叛，失去政权')
  }else{
   s.stability=Math.min(100,s.stability+9);setLoyal(e.d,e.i,68)
   C.record(w,p,'夺权失败，失去支持')
   e.d[e.i+FAME]=Math.floor(e.d[e.i+FAME]/2)
   const replacement=R.candidate(w,n,job)
   if(replacement)R.appoint(w,n,job,replacement,C.roles[job])
  }
  const other=R.locate(w,head.id)
  if(other)bond(w,e,other,RIVAL,true)
  const text=p.name+(win?'推翻了':'密谋夺权，败给了')+head.name
  s.plots.unshift([w.day,text]);s.plots.length=Math.min(s.plots.length,12)
  log(w,n.name+' · '+text,'risk',n.capital)
  return true
 }
 function year(w,n){
  const s=setup(w,n),cities=C.members(w,n)
  const war=Object.values(w.civ.pairs).some(v=>v.status==='交战'&&(v.a===n.id||v.b===n.id))
  const distress=cities.some(c=>c.effects.length||c.z||c.food<75)
  const patron=active(w)?s.order:0
  let income=0
  visit(w,n,(d,i)=>{
   const word=d[i+STATUS]
   if(cash(word)>=350&&age(w,d,i)>=18){
    const tax=cash(word)>=900?4:1
    setCash(d,i,cash(word)-tax);income+=tax
   }
  })
  n.gold=Math.min(99999,n.gold+income)
  s.tax=income
  s.stability=clamp(s.stability+(war?-8:2)+(distress?-9:0)+(patron===2?4:patron===3?-4:0),0,100)
  for(const job of [1,2]){
   const p=n.court[job],e=R.locate(w,p.id)
   if(!e)continue
   const word=e.d[e.i+STATUS]
   const change=(war||distress?-10:2)-(order(word)===3&&active(w)?7:0)
   setLoyal(e.d,e.i,loyal(word)+change)
   if(coup(w,n,job))break
  }
 }
 function support(w,n,k){
  if(!Number.isInteger(k)||k<0||k>4||k&&(!active(w)||n.soc.bans&(1<<k)))return false
  n.soc.order=k
  log(w,n.name+(k?'开始扶持'+orders[k]:'停止扶持超凡组织'),'magic',n.capital)
  return true
 }
 function enforce(w,n,c){
  if(!n.soc.bans)return
  for(const g of c.register||[])if(g){
   const d=g.d
   for(let i=0;i<g.pos.size*LEN;i+=LEN)if(n.soc.bans&(1<<order(d[i+STATUS]))){
    setOrder(d,i,0);setLoyal(d,i,loyal(d[i+STATUS])-12);R.mark(w,d,i,42)
   }
  }
 }
 function ban(w,n,k){
  if(!Number.isInteger(k)||k<1||k>4)return false
  n.soc.bans^=1<<k
  const banned=!!(n.soc.bans&(1<<k))
  if(banned){
   if(n.soc.order===k)n.soc.order=0
   for(const c of C.members(w,n))enforce(w,n,c)
  }
  log(w,n.name+(banned?'取缔':'解禁')+orders[k],'magic',n.capital)
  return true
 }
 function intervene(w,id,op,value){
  const e=R.locate(w,id)
  if(!e)return false
  const {g,d,i,c}=e,n=C.nation(w,c.country)
  if(!n)return false
  if(op==='heir'){
   if(!eligible(w,n,id))return false
   n.soc.heir=n.soc.heir===id?0:id
   log(w,n.name+(n.soc.heir?'指定继承人':'取消指定继承人')+' · '+R.describe(w,id).name,'crown',n.capital)
   return true
  }
  if(op==='noble')return noble(w,n,id)
  if(op==='join')return join(w,e,value)
  if(op==='fund'){setCash(d,i,cash(d[i+STATUS])+400);R.mark(w,d,i,62);return true}
  if(op==='oath'||op==='anger'){
   const loyalist=op==='oath'
   setLoyal(d,i,loyalist?100:0);R.mark(w,d,i,loyalist?57:56);return true
  }
  if(op==='reconcile'){
   const other=removeLink(w,g,i,RIVAL)
   if(!other)return false
   for(const entry of [e,other])R.mark(w,entry.d,entry.i,47)
   return true
  }
  const target=R.locate(w,value)
  if(op==='wedding')return marry(w,e,target)
  return bond(w,e,target,({friend:FRIEND,enemy:RIVAL,master:MASTER})[op]||0,true)
 }
 function validate(w,ok,int,str){
  const limit=w.life.serial
  for(const n of w.civ.states){
   const s=n.soc
   ok(s&&Array.isArray(s.titles)&&s.titles.length<=64&&s.titles.every(k=>int(k,limit))&&int(s.heir,limit)&&int(s.policy,1)&&int(s.stability,100)&&int(s.order,4)&&int(s.next)&&int(s.bans,30)&&!(s.bans&1)&&!(s.bans&(1<<s.order))&&int(s.tax??0))
   ok(Array.isArray(s.plots)&&s.plots.length<=12&&s.plots.every(v=>Array.isArray(v)&&int(v[0])&&str(v[1],100)))
   ok(Array.isArray(s.line)&&s.line.length<=24&&s.line.every(v=>int(v.house,limit)&&int(v.id,limit)&&str(v.name,20)&&str(v.label,8)&&str(v.why,64)&&int(v.day)))
  }
  for(const c of w.cities)for(const g of c.register||[])if(g){
   const d=g.d
   for(let i=0;i<g.pos.size*LEN;i+=LEN){
    const word=d[i+STATUS]
    ok(d[i+HOUSE]>0&&d[i+HOUSE]<=limit&&rankWord(d,i)<=100&&loyal(word)<=100&&order(word)<=4&&word>>>28===0)
    for(let key=FRIEND;key<=PUPIL;key++)if(d[i+key]){
     const e=lookup(w,g,d[i+key])
     ok(e&&e.d[e.i]!==d[i]&&e.d[e.i+opposite[key-FRIEND]]===d[i])
    }
   }
  }
 }
 return {bind:(r,c)=>{R=r;C=c},LEN,seed,child,migrate,setup,reign,events,orders,creeds,classes,blocs,info,annual,death,canMarry,intervene,survey,eligible,training,enforce,heir,inherit,plot,coup,year,support,ban,validate,active}
}
if(typeof module!=='undefined')module.exports=Society
