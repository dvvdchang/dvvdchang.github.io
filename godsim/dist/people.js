/* 众生纪 · render just one page of residents or one household. */
const Residents=(()=>{
 const {C,R}=Sim,perPage=6
 let city=0,filter='',q='',page=0,subject=0,trail=[]
 const link=(op,label,cls='soft')=>btn('life:'+op,label,cls)
 const watch=id=>w.life.watch===id||w.civ.watch===id
 const realm=r=>C.nation(w,r.nation)
 const title=r=>r.office>=0&&realm(r)?(r.office?C.roles[r.office]:C.forms[realm(r).form].title):R.jobs[r.job]
 const tier=r=>esc(w.civ.tiers[C.rank(w,r)])
 const place=id=>esc(cityById(id)?.name||'旧城')
 function portrait(r){
  const roll=k=>Sim.hash(w.seed,r.id,k)
  const hair=r.age>60?'#c2cdd5':['#342638','#794b3c','#d59b58','#35455a','#984e53','#42746c'][Math.floor(roll(1)*6)]
  const skin=['#ffdcab','#f1b384','#d18c66','#aa7059'][Math.floor(roll(2)*4)]
  const coat=w.races[r.race].color
  const hat=r.office===0?'M3 1h2v1h2V0h2v2h2V1h2v3H3z':''
  const side=roll(3)<.5?'M3 5h1v6H3zM12 4h1v7h-1z':'M4 4h4v2H4z'
  return '<svg aria-hidden="true" class="face" viewBox="0 0 16 16" shape-rendering="crispEdges">'+
   '<path fill="'+coat+'" d="M4 12h8v1h2v3H2v-3h2z"/><path fill="#fcf1ca" d="M6 12h4v2H9v1H7v-1H6z"/>'+
   '<path fill="'+skin+'" d="M4 4h8v3h1v2h-1v2h-2v1H6v-1H4V9H3V7h1z"/>'+
   '<path fill="'+hair+'" d="M3 7V4h1V3h1V2h6v1h1v1h1v3h-2V5H5v2z'+side+'"/>'+
   '<path fill="#282039" d="M5 7h1v2H5zM10 7h1v2h-1z"/><path fill="#a85e4b" d="M7 10h2v1H7z"/><path fill="#ffd158" d="'+hat+'"/></svg>'
 }
 function row(r){
  return link('view:'+r.id,portrait(r)+'<div><b>'+esc(r.name)+(watch(r.id)?' ★':'')+'</b><small>'+r.age+' 岁 · '+esc(r.temper)+' · '+place(r.city)+'</small></div><div class="occupation">'+esc(title(r))+'</div><span class="chip">'+tier(r)+'</span>'+glyph('next'),'citizen')
 }
 function list(){
  subject=0;trail=[]
  if(!cityById(city))city=0
  let found=R.list(w,city,filter,q,page,perPage)
  if(!found.ids.length&&page){page=0;found=R.list(w,city,filter,q,page,perPage)}
  const pages=Math.max(1,Math.ceil(found.count/perPage))
  dialog(heading('居民簿','people')+
   '<form id="findPeople">'+grid(2,[select('townFilter','居住地',[[0,'全部城市'],...w.cities.map(c=>[c.id,c.name+' · '+fmt(total(c))])],city),select('personFilter','筛选',[['','所有居民'],['adult','成年平民'],['child','未成年'],['talent','天赋 ≥ 95'],['fame','声望 ≥ 52'],['power','已觉醒']],filter)])+
   '<div class="row"><input type="search" autocomplete="off" name="keyword" aria-label="姓名、职业或编号" placeholder="姓名、职业或编号" maxlength="24" value="'+esc(q)+'"><button class="soft">查找</button>'+link('random','随机一人')+'</div></form>'+
   '<div class="between ledgerCounts"><small>共 '+fmt(found.count)+' 人</small><small>出生 '+fmt(w.life.births)+'　离世 '+fmt(w.life.deaths)+'</small></div>'+
   (found.ids.map(id=>row(R.describe(w,id))).join('')||hint(metrics(w).total?'没有符合条件的居民。试试放宽筛选。':'向城市或陆地投放种族后，第一批家庭就会出现在这里。'))+
   '<div class="time-step between">'+(page?link('prev','上一页'):'<button disabled>上一页</button>')+'<small>第 '+fmt(page+1)+' / '+fmt(pages)+' 页</small>'+(page+1<pages?link('next','下一页'):'<button disabled>下一页</button>')+'</div>')
 }
 function relative(id){
  const r=R.describe(w,id)
  return r?link('view:'+id,esc(r.name)+' · '+r.age+' 岁'+(r.dead?' †':''),'kin'):'<small>已故 #'+id+'</small>'
 }
 function family(r){
  const kids=R.relatives(w,r.id)
  const line=(t,v)=>'<div class="house"><small>'+t+'</small><div>'+v+'</div></div>'
  return '<h3>家人</h3>'+line('双亲',r.parents.map(relative).join('')||'<small>初代居民，双亲未登记</small>')+
   line('伴侣',r.partner?relative(r.partner):'<small>暂无伴侣</small>')+line('在世子女',kids.map(relative).join('')||'<small>暂无</small>')
 }
 function history(r){
  const words={1:'与伴侣成家',2:'迎来孩子',3:'在'+(cityById(r.origin)?.name||'旧城')+'定居',4:'伴侣离世',5:'迁往新城',6:'加入守军，因战功获赏',7:'在灾变中救助邻里',8:'随商队远行，开拓商路',9:'救治一位重症病人',10:'改进耕种方法，获得丰收',11:'建成新的工坊',12:'撰写学术手稿',13:'为邻里调解争端',14:'指导年轻学徒'}
  const events=r.events.map(([d,k])=>[d,k>=38?Sim.Soc.events[k]:k>=33?w.civ.tiers[k-32]+' · 境界突破':k>=16?'成为'+R.jobs[k-16]:words[k]])
  events.push(...r.story)
  if(r.parents.length)events.push([r.born,'出生于'+(cityById(r.origin)?.name||'旧城')])
  if(r.dead)events.unshift([r.day,r.why])
  return '<h3>人生经历</h3><div class="timeline">'+events.sort((a,b)=>b[0]-a[0]).map(([d,s])=>'<div><small>'+(d<0?'开局前':'第 '+(1+Math.floor(d/16))+' 年'+Sim.seasons[Math.floor(d/4)%4])+'</small>'+esc(s)+'</div>').join('')+'</div>'
 }
 function profile(){
  const r=R.describe(w,subject)
  if(!r)return list()
  const n=realm(r),rank=C.rank(w,r),job=r.office,limit=C.limits[rank+1]
  const canRule=job>0&&n,adult=r.age>=18,tracked=watch(r.id),enabled=w.law.magic!=='无超凡力量'
  const help=job===0?'执政期间，境界越高，城市的防护能力越强。':job>0?'元首离世或选举到期时，统帅与学者有机会接任。':!adult?'16 岁开始工作，18 岁后有机会组建家庭、出任公职。':'工作积累声望。达到 52 后有机会在两年一次的选拔中入阁，进而接任元首。'
  const social=r.dead?null:Sim.Soc.info(w,R.locate(w,r.id))
  const buttons=[]
  if(!r.dead){
   if(enabled)buttons.push(link('gift','赐予修为'))
   if(job<0&&adult&&n)buttons.push(link('army','提拔为统帅'),link('school','提拔为学者'))
   if(canRule)buttons.push(link('rule','拥立为'+C.forms[n.form].title,'gold'))
   if(job>=0)buttons.push(btn('gov:person:'+r.id,'执政履历','soft'))
  }
  dialog(heading('居民档案','people')+'<div class="between paths">'+link('back',trail.length?'‹ 上一位':'‹ 居民簿','')+'<small>编号 #'+r.id+'</small>'+link('list','全部居民','')+'</div>'+
   '<div class="realm-head profile">'+portrait(r)+'<div><b>'+esc(r.name)+'　'+esc(title(r))+'</b><small>'+esc(w.races[r.race].name)+' · '+r.age+' 岁 · '+esc(r.temper)+' · '+place(r.city)+'</small></div>'+
   (r.dead&&!tracked?'':link('watch',tracked?'取消追踪':'★ 追踪',tracked?'soft':'gold'))+'</div>'+
   grid(3,[['天赋',r.talent],['声望',r.fame],['境界',tier(r)]].map(([k,v])=>'<div class="tile"><small>'+k+'</small><b>'+v+'</b></div>'))+
   '<div class="between merit"><small>'+esc(w.law.magic)+'</small><small>修为 '+Math.floor(r.xp)+(enabled&&rank<w.civ.ceiling?' / '+limit:'')+'</small></div>'+
   '<div class="meter"><span style="background:var(--gold);width:'+(enabled?(rank===w.civ.ceiling?100:clamp(100*(r.xp-C.limits[rank])/(limit-C.limits[rank]),0,100)):0)+'%"></span></div>'+
   (r.dead?'<p class="danger">'+esc(r.why)+'</p>':hint(help))+
   (buttons.length?grid(buttons.length,buttons):'')+
   (social?btn('soc:person:'+r.id,icon('flag',22)+'身份与关系<small>'+esc(social.label)+' · '+Sim.Soc.classes[social.classId]+' · '+Sim.Soc.orders[social.guild]+'</small>'+glyph('next'),'block toSocial'):'')+family(r)+history(r)+
   '<div class="time-step between lifeTime"><small>'+Sim.date(w)+'</small><div class="row">'+link('day','推进 1 天')+link('year','推进 1 年')+link('five','推进 5 年')+'</div></div>')
 }
 async function forward(){
  const start=w
  checkpoint();play(false)
  dialog(heading('演化中','people')+'<p id="fastTime"></p>'+btn('dismiss','停止','soft'))
  for(let day=0;day<80;){
   if(!modal.open||!$('#fastTime')||w!==start)return
   const now=performance.now()
   do{
    Sim.advance(w,24);day++
   }while(day<80&&performance.now()-now<18)
   $('#fastTime').textContent=Sim.date(w)+'　'+day+' / 80 天'
   if(day<80)await new Promise(done=>setTimeout(done,0))
  }
  profile()
 }
 function handle(action){
  const [,op,x]=action.split(':'),r=R.describe(w,subject)
  if(op==='five')return forward().finally(()=>{queueSave();redraw(false)})
  if(op==='open'){city=+x||0;page=0;q=filter='';return list()}
  if(op==='list')return list()
  if(op==='prev'||op==='next'){page+=op==='prev'?-1:1;return list()}
  if(op==='random'){
   const count=R.list(w,city,filter,q).count
   const id=R.list(w,city,filter,q,Math.floor(Math.random()*count),1).ids[0]
   if(!id)return
   subject=id
  }else if(op==='view'){
   if(subject&&modal.open&&$('#dialogbody .profile'))trail.push(subject)
   else trail=[]
   subject=+x
  }else if(op==='back'){
   if(!trail.length)return list()
   subject=trail.pop()
  }else if(r){
   if(op==='watch'){
    const tracked=watch(r.id)
    w.civ.watch=0;w.life.watch=tracked?0:r.id;w.life.memorial=null;w.life.journal=tracked?[]:r.events.slice()
   }else{
    checkpoint()
    if(op==='day'||op==='year'){Sim.advance(w,24*(op==='day'?1:16));play(false)}
    if(op==='gift'){
     if(r.office<0)R.gift(w,r.id)
     else C.learn(w,C.person(w,r.id),60)
    }
    if(op==='army'||op==='school'){
     const job=op==='army'?1:2
     R.appoint(w,realm(r),job,r.id,C.roles[job])
    }
    if(op==='rule')C.crown(w,realm(r),r.office)
   }
   queueSave();redraw(false)
  }
  profile()
 }
 modal.addEventListener('submit',e=>{
  if(e.target.id!=='findPeople')return
  e.preventDefault();e.stopPropagation();q=e.target.elements.keyword.value.trim();page=0;list()
 })
 modal.addEventListener('change',e=>{
  if(!['personFilter','townFilter'].includes(e.target.name))return
  const f=e.target.form.elements
  city=+f.townFilter.value;filter=f.personFilter.value;q=f.keyword.value.trim();page=0;list()
 })
 $('#registry').innerHTML=icon('race',22)+'居民簿'
 return {handle}
})()
