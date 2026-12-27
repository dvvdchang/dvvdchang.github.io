/* 国家和人物共用日历。人口统计包含代表人物，不额外增加居民。 */
function Civilization({total,dominant,log,remove,dist,hash,clamp,R,Soc}){
 const forms=[
  {name:'君主制',title:'君主',benefit:'军备恢复 +25%，终身执政',army:1.25},
  {name:'议会制',title:'首相',benefit:'科技 +25%，每 4 年选举',research:1.25,term:64},
  {name:'氏族联盟',title:'大酋长',benefit:'人口增长 +20%，终身执政',birth:1.2},
  {name:'联邦制',title:'总统',benefit:'财政收入 +30%，每 5 年选举',tax:1.3,term:80}
 ]
 const ranks=['凡人','觉醒','超凡','领主','传奇','神话']
 const limits=R.limits
 const roles=['统治者','统帅','学者']
 const traits=['勇毅','博学','仁慈','长寿','灵敏','坚韧']
 const hues=['#64b6ff','#9fe06f','#ffc25a','#cf9bff','#ff8c85','#4adbd0','#eea7c9','#bfc7e2']
 const names=['晨辉','青林','霜岚','星海','赤砂','云泽','白川','银湾','山岳','暮光','千湖','月河']
 const surnames='秦沈林陆叶楚江周顾程夏洛云苏黎慕燕白萧陈宁许杜姜杨李赵凌贺柳温韩'
 const given='闻溪 照野 景明 星澜 知秋 怀瑾 天衡 明月 栖风 昭远 长川 霁雪 若水 望舒 书言 澄海 飞羽 凝霜 行舟 云岫 清晖 南星 念安 承影'.split(' ')
 const nation=(w,id)=>w.civ.states.find(n=>n.id===id)
 const members=(w,n)=>w.cities.filter(c=>c.country===n.id&&total(c)>0)
 const population=(w,n)=>members(w,n).reduce((s,c)=>s+total(c),0)
 const cap=(w,n)=>w.cities.find(c=>c.id===n.capital)
 const rank=(w,p)=>w.law.magic==='无超凡力量'?0:Math.min(w.civ.ceiling,limits.filter(x=>p.xp>=x).length-1)
 const allPeople=w=>w.civ.states.flatMap(n=>n.court)
 const person=(w,id)=>allPeople(w).find(p=>p.id===id)||w.civ.past.find(p=>p.id===id)
 const pairId=(a,b)=>Math.min(a,b)+'_'+Math.max(a,b)
 const roll=(w,id,offset=0)=>hash(w.seed+offset,id,w.day)
 function record(w,p,msg){
  p.story.unshift([w.day,msg]);p.story.length=Math.min(p.story.length,10)
 }
 function human(w,n,c,job){
  if(w.life){
   const id=R.candidate(w,n,job)
   if(id)return R.appoint(w,n,job,id,job?roles[job]:forms[n.form].title)
   w.civ.nextPerson=w.life.serial
  }
  const id=++w.civ.nextPerson,rng=k=>roll(w,id,k+825)
  const p={id,name:surnames[Math.floor(rng(0)*surnames.length)]+given[Math.floor(rng(1)*given.length)],
   realm:n.id,home:c.id,race:dominant(c),job,trait:Math.floor(rng(7)*traits.length),age:18+Math.floor(rng(2)*26),
   xp:Math.floor(rng(3)*38),talent:50+Math.floor(rng(4)*51),life:63+Math.floor(rng(5)*26),story:[],dead:false}
  if(w.life){w.life.serial=id;p.regent=true;p.name='临时代理'}
  if(p.trait===3)p.life+=20
  record(w,p,'在'+c.name+'出任'+(job?roles[job]:forms[n.form].title))
  return p
 }
 function retire(w,n,p,why){
  p.dead=true;p.ending=why;p.lastRealm=n.name
  if(w.life)R.civilian(w,p)
  record(w,p,why)
  w.civ.past.unshift(p)
  if(w.civ.past.length>48){
    let i=w.civ.past.length-1
    if(w.civ.past[i].id===w.civ.watch)i--
    w.civ.past.splice(i,1)
  }
  if(!p.job||p.id===w.civ.watch)log(w,n.name+'的'+p.name+' · '+why,'crown',n.capital)
 }
 function establish(w,c,silent=false){
  const id=++w.civ.nextState
  const form=c.level===5?3:c.level<=1?2:[0,1,0,2][(id-1)%4]
  const n={id,name:names[id-1]||c.name.slice(0,8)+'国',color:hues[(id-1)%hues.length],capital:c.id,
   form,since:w.day,term:w.day,gold:60,army:Math.max(1,Math.floor(total(c)*.075)),court:[],wins:0}
  c.country=id;w.civ.states.push(n)
  for(let j=0;j<3;j++)n.court[j]=human(w,n,c,j)
  Soc.reign(w,n)
  if(!silent)log(w,n.name+'建国，定都'+c.name,'crown',c.id)
  return n
 }
 function sync(w,silent=false){
  if(!w.civ)w.civ={states:[],past:[],pairs:{},nextState:0,nextPerson:0,tiers:[...ranks],ceiling:5,watch:0}
  for(const c of w.cities){
   if(!total(c))c.country=0
   else if(!nation(w,c.country))establish(w,c,silent)
  }
  for(const n of [...w.civ.states]){
   const cities=members(w,n)
   if(!cities.length){
    for(const p of n.court)retire(w,n,p,'故国覆灭，离任')
    log(w,n.name+'失去了最后一座城市','risk')
    w.civ.states.splice(w.civ.states.indexOf(n),1)
    for(const [key,r] of Object.entries(w.civ.pairs))if(r.a===n.id||r.b===n.id)delete w.civ.pairs[key]
    continue
   }
   if(!cities.some(c=>c.id===n.capital)){
    n.capital=cities.sort((a,b)=>total(b)-total(a))[0].id
    log(w,n.name+'迁都至'+cap(w,n).name,'crown',n.capital)
   }
   for(const p of n.court)if(w.life&&!p.regent&&(!R.locate(w,p.id)||!cities.some(c=>c.id===p.home))){
    retire(w,n,p,'因故离任')
    n.court[p.job]=human(w,n,cap(w,n),p.job)
   }else if(!cities.some(c=>c.id===p.home)){
    p.home=n.capital;record(w,p,'迁居'+cap(w,n).name)
   }
   if(w.life)Soc.reign(w,n,'继任')
  }
 }
 function bond(w,a,b){
  return w.civ.pairs[pairId(a,b)]||{a:Math.min(a,b),b:Math.max(a,b),status:'中立',score:0,until:0,since:w.day,front:0,lossA:0,lossB:0}
 }
 function atWar(w,a,b){return !!a&&!!b&&a!==b&&w.civ.pairs[pairId(a,b)]?.status==='交战'}
 function sign(w,a,b,status){
  if(!a||!b||a===b)return false
  const r=bond(w,a.id,b.id),prior=r.status
  if(prior===status||!['同盟','交战','中立','通商','停战'].includes(status))return false
  if(status==='交战'&&(prior==='同盟'||r.until>w.day))return false
  if(prior==='交战'&&status!=='停战')return false
  if(status==='停战'&&prior!=='交战'||prior==='停战'&&w.day<r.until)return false
  r.status=status;r.since=w.day;r.until=status==='停战'?w.day+12:0
  r.score=({同盟:85,交战:-100,中立:0,通商:40,停战:-25})[status]
  if(status==='交战'){r.front=0;r.lossA=0;r.lossB=0;r.initiator=a.id}
  w.civ.pairs[pairId(a.id,b.id)]=r
  const verb=({同盟:'结成同盟',交战:'爆发战争',中立:'恢复中立',通商:'签订商约',停战:'签订停战协定'})[status]
  log(w,a.name+'与'+b.name+verb,status==='交战'?'risk':'crown',a.capital)
  for(const [n,t] of [[a,b],[b,a]])record(w,n.court[0],'与'+t.name+verb)
  return true
 }
 function crown(w,n,index,why='被拥立'){
  if(index<1||index>2)return
  const prev=n.court[0],p=n.court[index]
  prev.job=index;p.job=0;n.court[0]=p;n.court[index]=prev;n.term=w.day
  Soc.reign(w,n,why)
  record(w,prev,'卸任，转任'+roles[index])
  record(w,p,why+'为'+forms[n.form].title)
  log(w,p.name+'出任'+n.name+forms[n.form].title,'crown',n.capital)
 }
 function learn(w,p,amount){
  if(w.law.magic==='无超凡力量')return
  const before=rank(w,p)
  p.xp=Math.min(1000,p.xp+amount)
  const after=rank(w,p)
  if(after>before){
   const t='晋升至'+w.civ.tiers[after]
   record(w,p,t)
   if(after>=3||p.id===w.civ.watch)log(w,p.name+t,'magic',p.home)
  }
 }
 function succession(w,n){
  const term=forms[n.form].term
  if(w.day%32===0){
   const slot=1+((w.day/32+n.id)%2)
   const id=R.candidate(w,n,slot,52)
   if(id)R.appoint(w,n,slot,id,roles[slot])
  }
  if(term&&w.day-n.term>=term)crown(w,n,n.court[1].talent>n.court[2].talent?1:2,'当选')
  for(let i=0;i<3;i++){
   const p=n.court[i],home=w.cities.find(c=>c.id===p.home)||cap(w,n)
   if(p.regent&&w.day%16===0){
    const id=R.candidate(w,n,i)
    if(id){R.appoint(w,n,i,id,i?roles[i]:forms[n.form].title);continue}
   }
   const row=R.locate(w,p.id)
   if(row)p.age=Math.floor((w.day-(row.d[row.i+1]|0))/16)
   else if(w.day%16===0)p.age++
   let danger=(home.z?.025:0)+(home.effects.length?.012:0)
   if(p.trait===5)danger*=.4
   if(p.age>=p.life||roll(w,p.id,892)<danger){
    const heir=i===0?Soc.heir(w,n):0
    R.leave(w,p,p.age>=p.life?'寿终':'殒于灾变')
    retire(w,n,p,p.age>=p.life?'寿终，享年 '+p.age+' 岁':'殒于'+home.name+'的灾变')
    if(heir&&!n.court.some(q=>q.id===heir)){
     Soc.inherit(w,n,heir)
     continue
    }
    n.court[i]=human(w,n,cap(w,n),i)
    if(heir){Soc.inherit(w,n,heir);continue}
    if(!i){
     const j=n.court[1].talent>n.court[2].talent?1:2
     if(!n.court[j].regent)crown(w,n,j,'继任')
     n.term=w.day
    }
   }else{
    const gain=(home.power/100)*(p.talent/65)*(p.trait===4?1.6:1)*w.races[p.race].power/100
    learn(w,p,gain*(row?Soc.training(w,n,row.d,row.i):1))
   }
  }
 }
 function modifiers(w,c){
  const n=nation(w,c.country)
  if(!n)return {research:1,birth:1,guard:0}
  const [head,,scholar]=n.court,g=forms[n.form]
  const patron=Soc.active(w)?n.soc?.order:0
  return {research:(g.research||1)*(patron===4?1.16:1)*(1+rank(w,scholar)*.06+(scholar.trait===1?.12:0)),
   birth:(g.birth||1)*(head.trait===2?1.12:1),guard:rank(w,head)*.02+(patron===2?.08:0)}
 }
 function strength(w,n){
  let general=n.court[1],support=0
  for(const r of Object.values(w.civ.pairs))if(r.status==='同盟'&&(r.a===n.id||r.b===n.id)){
   support+=nation(w,r.a===n.id?r.b:r.a).army*.14
  }
  return Math.round((n.army+Math.min(n.army*.7,support))*(.7+general.talent/200+rank(w,general)*.14+(general.trait===0?.15:0)))
 }
 function battle(w,r,a,b){
  const A=strength(w,a)*(.72+roll(w,a.id,176)*.56),B=strength(w,b)*(.72+roll(w,b.id,176)*.56)
  r.front=clamp(r.front+Math.round((A-B)/(A+B+1)*38)+(A>B?6:-6),-100,100)
  for(const [n,enemy,key] of [[a,B,'lossA'],[b,A,'lossB']]){
   const c=members(w,n).sort((x,y)=>total(y)-total(x))[0]
   if(!c)continue
   const losses=Math.min(n.army,Math.max(0,total(c)-1),Math.ceil(enemy*.06))
   n.army-=losses;remove(c,losses);if(losses)R.losses(w,c,'在战争中阵亡');r[key]+=losses
   n.gold=Math.max(0,n.gold-6)
   const commander=n.court[1]
   learn(w,commander,4)
   if(losses&&roll(w,commander.id,932)<.017){
    R.leave(w,commander,'在战争中阵亡');retire(w,n,commander,'战死于'+c.name)
    n.court[1]=human(w,n,cap(w,n),1)
   }
  }
  if((w.day-r.since)%6===0)log(w,a.name+'与'+b.name+'交战，双方累计损失 '+(r.lossA+r.lossB)+' 人','risk',a.capital)
  if(Math.abs(r.front)<95&&w.day-r.since<24&&a.army&&b.army)return
  if(Math.abs(r.front)>=24||!!a.army!==!!b.army){
   const winner=!b.army&&a.army?a:!a.army&&b.army?b:r.front>0?a:b,loser=winner===a?b:a
   const city=members(w,loser).sort((x,y)=>Number(x.id===loser.capital)-Number(y.id===loser.capital)||dist(x,cap(w,winner))-dist(y,cap(w,winner)))[0]
   winner.wins++
   if(city){
    record(w,winner.court[1],'率军占领'+city.name)
    city.country=winner.id
    Soc.enforce(w,winner,city)
    log(w,winner.name+'占领了'+city.name,'crown',city.id)
   }
  }
  sign(w,a,b,'停战');sync(w)
 }
 function tick(w){
  sync(w)
  const states=w.civ.states
  for(const n of states){
   const pop=population(w,n),gov=forms[n.form]
   if(w.day%16===0)Soc.year(w,n)
   succession(w,n)
   const partners=Object.values(w.civ.pairs).filter(r=>[r.a,r.b].includes(n.id)&&['通商','同盟'].includes(r.status)).length
   const bonus=w.law.trade&&!w.law.quarantine?8*partners:0
   n.gold=clamp(n.gold+Math.round((pop/180+bonus+2)*(gov.tax||1)),0,99999)
   const goal=Math.ceil(pop*.105),gain=Math.max(0,Math.min(goal-n.army,Math.floor(n.gold/2),Math.ceil(goal*.055*(gov.army||1))))
   n.army=Math.min(n.army+gain,goal);n.gold-=gain*2
   if(w.day%4===0&&states.length>1){
    const neighbor=states.filter(m=>m!==n).sort((x,y)=>dist(cap(w,x),cap(w,n))-dist(cap(w,y),cap(w,n)))[0]
    const r=bond(w,n.id,neighbor.id)
    if(r.status==='中立'){
     const f=roll(w,n.id,539)
     r.score=clamp(r.score+(f<.38?-12:9)+(w.law.trade&&!w.law.quarantine?3:-1),-100,100)
     w.civ.pairs[pairId(n.id,neighbor.id)]=r
     if(w.law.conflict&&(r.score<=-28||f<.075))sign(w,n,neighbor,'交战')
     else if(w.law.trade&&!w.law.quarantine&&r.score>=35)sign(w,n,neighbor,'通商')
    }else if(r.status==='通商'&&w.law.trade&&w.day-r.since>16&&roll(w,n.id,824)<.2)sign(w,n,neighbor,'同盟')
    else if(['同盟','通商'].includes(r.status)&&w.law.conflict&&w.day-r.since>=20&&roll(w,n.id,321)<.12)sign(w,n,neighbor,'中立')
   }
  }
  for(const r of Object.values(w.civ.pairs)){
   const a=nation(w,r.a),b=nation(w,r.b)
   if(!a||!b)continue
   if(r.status==='停战'&&r.until<=w.day)sign(w,a,b,'中立')
   if(r.status==='交战'&&w.day>r.since)battle(w,r,a,b)
  }
  sync(w)
 }
 function validate(w,ok,str,int){
  const s=w.civ,arr=(x,n)=>Array.isArray(x)&&x.length<=n
  ok(s&&arr(s.states,100)&&arr(s.past,48)&&int(s.nextState)&&int(s.nextPerson)&&int(s.watch)&&int(s.ceiling,5)&&arr(s.tiers,6)&&s.tiers.length===6&&s.tiers.every(t=>str(t,12)))
  const ids=new Set(),people=new Set()
  function checkPerson(p){
   ok(int(p.id)&&p.id>0&&p.id<=s.nextPerson&&!people.has(p.id)&&str(p.name,20)&&int(p.age,200)&&int(p.life,160)&&int(p.trait,5)&&int(p.job,2)&&int(p.race,w.races.length-1)&&int(p.talent,100)&&Number.isFinite(p.xp)&&p.xp>=0&&p.xp<=1000&&arr(p.story,10))
   people.add(p.id)
   for(const e of p.story)ok(arr(e,2)&&int(e[0])&&str(e[1],160))
  }
  for(const n of s.states){
   ok(int(n.id)&&n.id>0&&n.id<=s.nextState&&!ids.has(n.id)&&str(n.name,20)&&typeof n.color==='string'&&/^#[a-f0-9]{6}$/i.test(n.color)&&int(n.form,3)&&int(n.gold)&&int(n.army)&&int(n.wins)&&int(n.term)&&int(n.since)&&arr(n.court,3)&&n.court.length===3&&cap(w,n)?.country===n.id)
   ids.add(n.id)
   n.court.forEach((p,j)=>{checkPerson(p);ok(!p.dead&&p.realm===n.id&&p.job===j&&int(p.home))})
  }
  for(const p of s.past){checkPerson(p);ok(p.dead===true&&str(p.ending,120)&&str(p.lastRealm))}
  for(const c of w.cities)ok(c.country===0||ids.has(c.country))
  ok(s.pairs&&typeof s.pairs==='object'&&!Array.isArray(s.pairs))
  for(const [k,r] of Object.entries(s.pairs)){
   ok(ids.has(r.a)&&ids.has(r.b)&&r.a<r.b&&k===pairId(r.a,r.b)&&['中立','通商','同盟','交战','停战'].includes(r.status)&&int(r.until)&&int(r.since)&&int(r.lossA)&&int(r.lossB)&&int(Math.abs(r.front),100)&&int(Math.abs(r.score),100)&&Number.isInteger(r.front)&&Number.isInteger(r.score))
  }
 }
 return {forms,roles,ranks,limits,traits,hues,rank,cap,nation,members,population,allPeople,person,bond,atWar,sign,strength,establish,sync,tick,crown,record,learn,modifiers,validate}
}
if(typeof module!=='undefined')module.exports=Civilization
