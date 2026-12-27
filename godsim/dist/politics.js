/* 诸国纪元 · UI for national and individual stories. The modal pauses the clock. */
const Council=(()=>{
 const C=Sim.C
 let realm=0,target=0,page='list',subject=0
 const get=id=>C.nation(w,id),person=id=>C.person(w,id)
 const link=(op,label,cls='soft')=>btn('gov:'+op,label,cls)
 const year=d=>'第 '+(1+Math.floor(d/16))+' 年'+Sim.seasons[Math.floor(d/4)%4]+'季'
 const title=(p,n)=>p.job?C.roles[p.job]:C.forms[n.form].title
 const tier=p=>esc(w.civ.tiers[C.rank(w,p)])
 const group=(a,b)=>'<div class="between item"><span>'+a+'</span><b>'+b+'</b></div>'
 const pill=t=>'<span class="chip">'+esc(t)+'</span>'
 const crest=n=>'<span class="crest" style="--c:'+n.color+'">'+icon('crown',23)+'</span>'
 const optionList=states=>states.map(n=>[n.id,n.name+' · '+C.forms[n.form].name])
 const tabs=()=>'<div class="tabs">'+[['list','诸国'],['treaty','外交'],['people','人物'],['tiers','超凡']].map(([v,k])=>link(v,k,(page===v||v==='list'&&page==='nation'||v==='people'&&page==='person')?'selected':'')).join('')+'</div>'
 const head=n=>'<div class="realm-head">'+crest(n)+'<div><b>'+esc(n.name)+'</b><small>'+C.forms[n.form].name+' · 首都 '+esc(C.cap(w,n).name)+'</small></div>'+link('edit','编辑政体')+'</div>'
 const totals=n=>grid(3,[['国民',C.population(w,n)],['军队',n.army],['国库',n.gold]].map(([t,v])=>'<div class="tile"><small>'+t+'</small><b>'+fmt(v)+'</b></div>'))
 const wars=()=>Object.values(w.civ.pairs).filter(r=>r.status==='交战')
 function tracker(){
  const el=$('#tracker'),p=person(w.civ.watch),battles=wars()
  const followed=Sim.R.describe(w,w.life.watch)
  el.hidden=!p&&!followed&&!battles.length
  el.innerHTML=(followed?btn('life:view:'+followed.id,icon('race',20)+esc(followed.name)+' · '+(followed.dead?'生平':followed.age+' 岁 · '+tier(followed)),'hud'):'')+(p?link('person:'+p.id,icon('race',20)+esc(p.name)+' · '+(p.dead?'生平':p.age+' 岁 · '+tier(p)),'hud'):'')+
  (battles.length?link('war',icon('sword',19)+battles.length+' 场战争','hud danger'):'')
 }
 function badge(c){
  const n=get(c.country)
  if(!n)return ''
  return link('nation:'+n.id,swatch(n.color)+esc(n.name)+' · '+C.forms[n.form].name+(n.capital===c.id?' · 首都':'')+glyph('next'),'block')
 }
 function card(p){
  const n=get(p.realm)
  const label=p.dead?esc(p.lastRealm)+' · '+esc(p.ending):esc(n.name)+' · '+title(p,n)+' · '+p.age+' 岁'
  return link('person:'+p.id,icon(p.job===0?'crown':p.job===1?'sword':'book',28)+'<div><b>'+esc(p.name)+(w.civ.watch===p.id?' ★':'')+'</b><small>'+label+'</small></div>'+pill(w.civ.tiers[C.rank(w,p)]),'block personCard')
 }
 function overview(){
  const countries=w.civ.states
  return '<div class="between"><b>'+countries.length+' 国 · '+wars().length+' 场战争</b>'+link('map',glyph('layers')+(view.territory?'关闭势力图':'查看势力图'))+'</div>'+
   countries.map(n=>link('nation:'+n.id,crest(n)+'<div><b>'+esc(n.name)+'</b><small>'+C.forms[n.form].name+' · '+esc(n.court[0].name)+'</small></div><div class="end"><b>'+fmt(C.population(w,n))+' 人</b><small>'+C.members(w,n).length+' 座城市</small></div>'+glyph('next'),'block countryCard')).join('')+
   hint('独立聚落建国，迁出的居民保留原国籍。点击国家可改政体、迁都或让城市独立。')
 }
 function country(n){
  const g=C.forms[n.form]
  return head(n)+totals(n)+'<div class="note">'+g.benefit+(g.term?'，距下次选举 '+Math.max(0,n.term+g.term-w.day)+' 天':'')+'。累计胜利 '+n.wins+' 次。</div>'+
    grid(3,[link('treaty','处理外交'),link('people','查看人物'),btn('soc:open:'+n.id,'社会与世家','soft')])+
    '<h3>执政班底</h3>'+n.court.map(card).join('')+'<h3>城市</h3>'+
    C.members(w,n).map(c=>'<div class="between item">'+btn('focus-'+c.id,esc(c.name)+' · '+fmt(total(c))+' 人')+(n.capital===c.id?pill('首都'):'<div class="row">'+link('capital:'+c.id,'迁都')+link('secede:'+c.id,'独立')+'</div>')+'</div>').join('')
 }
 function foreign(n){
  const m=get(target)
  if(!m)return '<div class="note">当前只有一个国家。向远处的无人土地投放居民，或让非首都城市独立，即可开启外交。</div>'
  const r=C.bond(w,n.id,m.id),war=r.status==='交战',lock=r.until>w.day
  const strength=C.strength(w,n),opposing=C.strength(w,m)
  const front=r.front*(n.id===r.a?1:-1)
  const self=r.a===n.id?r.lossA:r.lossB
  const opponent=r.a===n.id?r.lossB:r.lossA
  let actions=war?[link('peace','签订停战协定','gold')]:lock?[]:[
   r.status!=='通商'?link('trade','签订商约'):null,
   r.status!=='同盟'?link('ally','结盟'):null,
   r.status!=='中立'?link('neutral','解除关系'):null,
   r.status!=='同盟'?link('declare','宣战','soft danger'):null].filter(Boolean)
  return grid(2,[select('realm','我方',optionList(w.civ.states),n.id),select('target','对方',optionList(w.civ.states.filter(b=>b!==n)),m.id)])+
   '<div class="note"><div class="between"><b>'+esc(n.name)+'</b>'+pill(r.status)+'<b>'+esc(m.name)+'</b></div>'+
   group('关系值',r.score)+group('综合战力',strength+' / '+opposing)+
   (war||lock?group('累计损失',self+' / '+opponent+' 人'):'')+
   (war?group('战争持续',(w.day-r.since)+' 天')+'<div class="meter"><span style="width:'+(50+front/2)+'%;background:'+n.color+'"></span></div><div class="between"><span>我方战线</span><b>'+(front>0?'+':'')+front+'</b></div>':lock?'停战保护还有 '+(r.until-w.day)+' 天。':'')+'</div>'+
   (actions.length?grid(Math.min(3,actions.length),actions):'')+
   hint(war?'战力受军队、统帅和盟友影响。战线达到 ±95、军队耗尽或交战满 24 天后结算。胜者可夺一城。':'商约增加财政收入，同盟额外支援战斗。盟友需先解除关系才能宣战。')+
   '<hr>'+toggle('autoWar','允许各国自动宣战',w.law.conflict)+
   '<h3>国际关系</h3>'+(Object.values(w.civ.pairs).filter(q=>q.status!=='中立').map(q=>link('pair:'+q.a+':'+q.b,esc(get(q.a).name)+' · '+q.status+' · '+esc(get(q.b).name),'block')).join('')||hint('尚无条约或战争。'))
 }
 function life(p){
  const n=get(p.realm),rank=C.rank(w,p),next=C.limits[rank+1]
  const progress=(p.xp-C.limits[rank])/((next||1001)-C.limits[rank])
  return '<div class="realm-head">'+icon('race',45)+'<div><b>'+esc(p.name)+'</b><small>'+esc(p.dead?p.lastRealm:n.name)+' · '+(p.dead?'已离场':title(p,n))+' · '+p.age+' 岁</small></div>'+link('watch',p.id===w.civ.watch?'取消追踪':'追踪人物')+'</div>'+
    (Sim.R.locate(w,p.id)?btn('life:view:'+p.id,'家庭与早年经历'+glyph('next'),'block'):'')+
    group('族群与特质',esc(w.races[p.race].name)+' · '+C.traits[p.trait])+group('天赋',p.talent+' / 100')+
    group('境界',tier(p)+' · '+Math.floor(p.xp)+(next&&rank<w.civ.ceiling?' / '+next:''))+
    '<div class="meter"><span style="background:var(--gold);width:'+(rank>=w.civ.ceiling?100:clamp(100*progress,0,100))+'%"></span></div>'+
    (p.dead?'<p>'+esc(p.ending)+'</p>':grid(3,[link('renamePerson','改名'),link('gift','赐予修为'),p.job?link('crown','拥立为元首'):link('nation:'+n.id,'所属国家')]))+
    (w.law.magic==='无超凡力量'?hint('超凡力量已关闭，境界增益暂停。'):'')+
    '<h3>个人经历</h3>'+p.story.map(([day,s])=>'<div class="item"><small>'+year(day)+'</small><div>'+esc(s)+'</div></div>').join('')+hint('记录最近 10 件大事。追踪后可从地图上的人物标签返回。')
 }
 function powers(){
  return '<form id="tiersForm">'+group('当前力量体系',esc(w.law.magic))+'<p>自定义六个阶位的名称与世界上限。人物依靠本城力量、个人天赋和种族特性积累修为。</p>'+
    grid(2,w.civ.tiers.map((name,i)=>field('rank'+i,'第 '+i+' 阶 · '+C.limits[i]+' 修为',name,8)))+
    select('ceiling','可达到的最高阶位',w.civ.tiers.map((s,i)=>[i,'第 '+i+' 阶']),w.civ.ceiling)+
    hint('每阶为元首增加 2 个百分点的防护，为统帅增加 14% 基础战力，为学者增加 6% 科研效率。降低上限会保留原有修为。')+submit('应用阶位')+'</form>'
 }
 function show(){
  const states=w.civ.states
  if(!get(realm))realm=states[0]?.id||0
  if(!get(target)||realm===target)target=states.find(n=>n.id!==realm)?.id||0
  const n=get(realm),p=person(subject)
  let content
  if(page==='tiers')content=powers()
  else if(page==='person'&&p)content=life(p)
  else if(page==='people')content=btn('life:open',icon('people',22)+'全部居民与家庭'+glyph('next'),'block')+(n?select('realm','选择国家',optionList(states),realm)+n.court.map(card).join(''):'')+
    '<h3>历史人物</h3>'+(w.civ.past.map(card).join('')||hint('暂无离场人物。历史名录保留最近 48 人，优先保留正在追踪的人物。'))
  else if(!n)content='<div class="note">世界暂无国家。向空城或陆地投放种族，第一批居民会建立国家，推举领袖、统帅和学者。</div>'+link('spawn','投放种族','gold')
  else if(page==='nation')content=country(n)
  else if(page==='treaty')content=foreign(n)
  else content=overview()
  dialog(heading('国家与人物','crown')+tabs()+content+(page==='tiers'||!n?'':'<div class="time-step between"><small>'+Sim.date(w)+' · '+(w.day%4+1)+' 日</small><div class="row">'+link('step:1','推进 1 天')+link('step:16','推进 1 年')+'</div></div>'))
 }
 function open(){page='list';realm=0;target=0;show()}
 function handle(action){
  const [,op,x,y]=action.split(':'),n=get(realm),m=get(target),p=person(subject)
  const treaty={ally:'同盟',trade:'通商',neutral:'中立',declare:'交战',peace:'停战'}
  if(['list','treaty','people','tiers'].includes(op))page=op
  else if(op==='nation'){realm=+x;page='nation'}
  else if(op==='person'){subject=+x;page='person';realm=person(subject)?.realm||realm}
  else if(op==='spawn'){choose('race');return}
  else if(op==='map'){view.territory=!view.territory;choose('eye');message(view.territory?'势力图已开启，国名显示在城市前方':'已回到地形视图');return}
  else if(op==='war'||op==='pair'){
   const r=op==='war'?wars()[0]:{a:+x,b:+y}
   if(r){realm=r.a;target=r.b;page='treaty'}
  }
  else if(op==='edit'){
   dialog(heading('国家与政体','crown')+'<form id="nationForm">'+field('name','国名',n.name,12)+
    select('form','政体',C.forms.map((v,i)=>[i,v.name]),n.form)+'<label>旗帜颜色<input type="color" name="color" value="'+n.color+'" style="height:44px"></label>'+
    C.forms.map(g=>group(g.name,'<small>'+g.benefit+'</small>')).join('')+submit('施行政令')+'</form>');return
  }else if(op==='renamePerson'){dialog(heading('人物更名','race')+'<form id="personName">'+field('name','姓名',p.name,10)+submit('保存')+'</form>');return}
  else if(op==='declare'){
   dialog(heading('向'+m.name+'宣战','sword')+'<p>'+esc(n.name)+'的综合战力为 '+C.strength(w,n)+'，对方为 '+C.strength(w,m)+'。战争从下个游戏日开始结算，落败可能丢失城市或灭国。</p><div class="actions">'+link('treaty','取消')+link('confirm','确认宣战','gold')+'</div>');return
  }else{
   checkpoint()
   if(op==='step'){Sim.advance(w,24*Number(x));play(false)}
   if(op==='watch'){w.life.watch=0;w.life.memorial=null;w.civ.watch=w.civ.watch===p.id?0:p.id}
   if(op==='gift'){
    if(w.law.magic==='无超凡力量'){dialog(heading('超凡力量已关闭','magic')+'<p>前往「法则」开启力量体系后，即可赐予修为。</p>'+link('person:'+p.id,'返回人物'));return}
    C.learn(w,p,60)
   }
   if(op==='crown')C.crown(w,n,p.job)
   if(op==='capital'){n.capital=+x;log(w,n.name+'迁都至'+cityById(+x).name,'crown',+x)}
   if(op==='secede'){const c=cityById(+x);if(c&&c.country===n.id&&n.capital!==c.id){realm=C.establish(w,c).id;C.sync(w);page='nation'}}
   if(op==='confirm'||treaty[op])C.sign(w,n,m,op==='confirm'?'交战':treaty[op])
   redraw(false)
  }
  show()
 }
 modal.addEventListener('change',e=>{
  if(e.target.name==='realm'){realm=Number(e.target.value);show()}
  if(e.target.name==='target'){target=Number(e.target.value);show()}
  if(e.target.name==='autoWar'){checkpoint();w.law.conflict=e.target.checked}
 })
 modal.addEventListener('submit',e=>{
  const f=e.target
  if(!['nationForm','tiersForm','personName'].includes(f.id))return
  e.preventDefault();e.stopPropagation()
  const d=new FormData(f),v=k=>String(d.get(k)).trim()
  for(const t of f.querySelectorAll('input[required]'))if(!t.value.trim()){t.value='';t.reportValidity();return}
  checkpoint()
  if(f.id==='tiersForm'){
   w.civ.tiers=w.civ.tiers.map((_,i)=>v('rank'+i));w.civ.ceiling=+v('ceiling')
   log(w,'世界的超凡阶位发生改变','magic');page='people'
  }else if(f.id==='nationForm'){
   const n=get(realm)
   const changed=n.form!==+v('form')
   if(changed)n.term=w.day
   Object.assign(n,{form:+v('form'),name:v('name'),color:v('color')})
   if(changed)Sim.Soc.reign(w,n,'改制')
   log(w,n.name+'施行'+C.forms[n.form].name,'crown',n.capital)
  }else person(subject).name=v('name')
  redraw(false);show()
 })
 return {open,handle,badge,tracker}
})()
const councilReady=true
Council.tracker()
