/* 世家与社会. The national census is built only while the player inspects it. */
const Community=(()=>{
 const {Soc:S,C,R}=Sim
 let realm=0,tab='houses',subject=0,house=0,notice='',mode='friend'
 const link=(op,txt,style='soft')=>btn('soc:'+op,txt,style)
 const menu=(key,title,values,value)=>select(key,'',values,value).replace('<select ','<select aria-label="'+title+'" ')
 const current=()=>C.nation(w,realm)
 const person=id=>R.describe(w,id)
 const chip=text=>'<span class="chip">'+esc(text)+'</span>'
 const bio=id=>{const p=person(id);return !p||p.dead?'<small>已故 #'+id+'</small>':link('person:'+id,esc(p.name)+' · '+p.age+' 岁','kin')}
 const metric=(title,val)=>'<div class="tile"><small>'+title+'</small><b>'+val+'</b></div>'
 const item=(label,action)=>'<div class="between item"><span>'+label+'</span>'+action+'</div>'
 const colors=['#6fc7fc','#ff928b','#bea4ff','#86d891','#ffd472','#ef9fcc']
 const year=d=>'第 '+(Math.floor(d/16)+1)+' 年'+Sim.seasons[Math.floor(d/4)%4]
 const office=(p,n)=>p.office<0?R.jobs[p.job]:p.office?C.roles[p.office]:C.forms[n.form].title
 function crest(id){
  const color=colors[id%6],ink='#142137'
  const pattern=['M4 5h16v4H4zM10 2h4v21h-4z','M4 3l16 10v5L4 8z','M4 13l8-9 8 9v6l-8-8-8 8z','M5 3h6v16H5zM11 10h9v9h-9z','M4 5l8 6 8-6v6l-8 6-8-6z','M12 3l6 8-6 8-6-8z'][Math.floor(id/6)%6]
  return '<svg class="herald" aria-hidden="true" viewBox="0 0 24 26"><path fill="'+ink+'" d="M1 1h22v16l-11 9-11-9Z"/><path fill="'+color+'" d="M3 3h18v13l-9 7-9-7Z"/><path fill="'+ink+'" d="'+pattern+'"/></svg>'
 }
 function sections(){
  return '<div class="tabs civicTabs">'+[['houses','世家'],['class','阶层'],['plots','权争'],['guilds','超凡组织']].map(([key,title])=>link(key,title,key===tab?'selected':'')).join('')+'</div>'
 }
 function banner(n){
  return '<div class="between civicHead">'+crest(n.id)+menu('socRealm','国家',w.civ.states.map(x=>[x.id,x.name+' · '+C.forms[x.form].name]),n.id)+btn('gov:nation:'+n.id,'国家面板','soft')+'</div>'
 }
 function houseCard(h,royal){
  return link('house:'+h.id,crest(h.id)+'<div><b>'+esc(h.name)+' <small>#'+h.id+'</small></b><small>'+h.size+' 人 · 声望 '+fmt(h.fame)+'</small></div><span class="end">'+(h.id===royal?chip('王室'):h.noble?chip('贵族'):'')+'<small>家产 '+fmt(h.wealth)+'</small></span>'+glyph('next'),'block countryCard')
 }
 function dynasties(n,v){
  const s=n.soc,royal=n.form===0?s.line[0]?.house:0,chosen=v.houses.get(house)
  if(chosen){
   const allies=[...(v.alliances.get(house)||[])].map(k=>v.houses.get(k)).filter(Boolean)
   return link('houses','‹ 返回世家名录','')+houseCard(chosen,royal)+
    item('代表人物',bio(chosen.head))+item('爵位',link('title:'+chosen.head,chosen.noble?'撤销爵位':'册封贵族'))+
    '<h3>在世族人</h3><div class="peopleLinks">'+chosen.ids.map(bio).join('')+'</div>'+
    (chosen.size>chosen.ids.length?hint('展示前 12 位族人。'):'')+
    '<h3>联姻家族</h3>'+(allies.map(h=>link('house:'+h.id,esc(h.name)+' #'+h.id,'kin')).join('')||hint('暂无在世姻亲。进入人物关系页可以安排婚姻。'))+
    hint('同姓家族以编号区分。新生儿继承一方家系，天赋由双亲和个人差异共同决定。')
  }
  const sorted=[...v.houses.values()].sort((a,b)=>Number(b.id===royal)-Number(a.id===royal)||Number(b.noble)-Number(a.noble)||b.fame-a.fame||b.size-a.size)
  const successor=S.heir(w,n)
  return grid(3,[metric('家族',fmt(v.houses.size)),metric('贵族之家',sorted.filter(h=>h.noble).length),metric('联姻',Array.from(v.alliances.values()).reduce((t,g)=>t+g.size,0)/2)])+
   (n.form===0?'<h3>王位继承</h3>'+grid(2,[link('policy:0','择贤继位',s.policy?'soft':'gold'),link('policy:1','家族世袭',s.policy?'gold':'soft')])+
   (s.policy?item(successor&&successor===s.heir?'指定继承人':'预计继承人',successor?bio(successor):'<small>暂无合适人选</small>')+hint('优先成年子女，其次同家族成年人。可在候选人的身份页指定继承人。无人合适时由执政班底接任。'):hint('元首离世时，优先由统帅与学者中天赋较高者接任。')):hint('君主制可选择世袭继承。其他政体沿用各自的元首交接规则。'))+
   '<h3>历任元首</h3>'+s.line.slice(0,6).map(p=>item(esc(p.name)+' · '+esc(p.label)+' <small>#'+p.house+'</small>','<small>'+year(p.day)+' · '+esc(p.why)+'</small>')).join('')+
   '<h3>本国世家 · 前 8 家</h3>'+sorted.slice(0,8).map(h=>houseCard(h,royal)).join('')+hint('先列王室与贵族，再按家族声望排序。可从任意居民的关系页进入其家族。')
 }
 function bars(labels,counts,total){
  return '<div class="splitBar">'+counts.map((k,i)=>'<i style="width:'+k*100/Math.max(1,total)+'%;background:'+colors[i]+'"></i>').join('')+'</div>'+
   labels.map((label,i)=>'<div class="band">'+swatch(colors[i])+label+'<small>'+fmt(counts[i])+' 人</small><b>'+(counts[i]*100/Math.max(1,total)).toFixed(1)+'%</b></div>').join('')
 }
 function classes(n,v){
  return grid(3,[metric('人均资产',fmt(Math.round(v.money/Math.max(1,v.total)))),metric('上年财产税',fmt(n.soc.tax||0)),metric('平均忠诚',v.support)])+
   '<h3>阶层分布</h3>'+bars(S.classes,v.counts,v.total)+hint('财产达到 350 可成为富商，900 可成为资本家。军职、官职与爵位优先显示。财产税进入国库，每年按富裕程度征收 1 或 4。')+
   '<h3>代表居民</h3>'+v.examples.map((ids,i)=>ids.length?item(S.classes[i],'<div class="peopleLinks">'+ids.slice(0,2).map(bio).join('')+'</div>'):'').join('')
 }
 function conspiracies(n,v){
  const s=n.soc,wait=Math.max(0,s.next-w.day)
  return '<div class="note">'+item('政局稳定度',chip(s.stability+' / 100'))+'<div class="meter"><span style="background:#80deb7;width:'+s.stability+'%"></span></div>'+
    '战争、灾荒和密社活动会动摇政局。'+(wait?'下次可行动还需 '+wait+' 天。':'每年检验一次夺权倾向。')+'</div>'+
    '<h3>执政班底</h3>'+n.court.map((p,i)=>{
     const q=S.plot(w,n,i),e=R.locate(w,p.id)
     if(!e)return item(C.roles[i],chip('临时代理'))
     const b=S.info(w,e)
     return '<div class="plotLine">'+item(bio(p.id),chip((i?C.roles[i]:C.forms[n.form].title)+' · '+S.blocs[b.party]))+
      '<small>野心 '+b.ambition+'　忠诚 '+b.loyalty+(q?'　夺权倾向 '+q.pressure:'')+'</small>'+
      (q?'<div class="between item"><small>成功率 '+q.chance+'%</small>'+(!wait?link('propose:'+i,'煽动政变','soft danger'):chip('休整中'))+'</div>':'')+'</div>'
    }).join('')+hint('倾向至少 83 且稳定度低于 70，或在同样倾向下与元首结仇，才会自动密谋。密社、贵族、朋友、派系和超凡阶位会影响结果。')+
    '<h3>派系分布</h3>'+bars(S.blocs,v.parties,v.total)+
    '<h3>政变记录</h3>'+(s.plots.map(([d,text])=>item(esc(text),'<small>'+year(d)+'</small>')).join('')||hint('尚未发生政变。'))
 }
 function guilds(n,v){
  if(!S.active(w))return '<div class="note">超凡力量已关闭，组织活动和加成暂停。成员身份会保留。</div>'+btn('gov:tiers','查看阶位','block')
  return S.orders.slice(1).map((title,j)=>{
   const k=j+1,banned=n.soc.bans&(1<<k),patron=n.soc.order===k
   return '<div class="guild">'+item('<b class="line">'+icon(['magic','sun','moon','book'][j],24)+title+'</b>',chip(banned?'已取缔':fmt(v.members[k])+' 人'))+
    '<p>'+S.creeds[k]+'</p>'+(v.leaders[k]?item('领袖',bio(v.leaders[k])):'')+
    grid(banned?1:2,[banned?'':link('support:'+(patron?0:k),patron?'撤回扶持':'国家扶持',patron?'gold':'soft'),link('ban:'+k,banned?'允许重建':'取缔组织',banned?'soft':'soft danger')].filter(Boolean))+'</div>'
  }).join('')+hint('领袖按成年成员的声望、天赋和修为选出。每国可扶持一个组织，其成员修行速度额外提高 15%。取缔会解散本国成员并降低其忠诚。')
 }
 function personal(n,p,e){
  const v=S.info(w,e)
  const links=[['挚友',v.friend],['仇敌',v.rival],['导师',v.master],['弟子',v.pupil]]
  const guildChoices=S.orders.map((t,k)=>[k,t]).filter(([k])=>!(n.soc.bans&(1<<k)))
  return '<div class="between">'+btn('life:view:'+p.id,'‹ 居民档案','')+link('open:'+n.id,'查看社会')+'</div>'+
   '<div class="realm-head">'+crest(v.house)+'<div><b>'+esc(p.name)+' · '+esc(office(p,n))+'</b><small>#'+p.id+' · '+p.age+' 岁</small><small>'+S.classes[v.classId]+' · '+S.blocs[v.party]+' · '+esc(n.name)+'</small></div>'+link('house:'+v.house,esc(v.label)+' #'+v.house)+'</div>'+
   grid(3,[metric('资产',fmt(v.wealth)),metric('野心',v.ambition),metric('忠诚',v.loyalty)])+
   (S.eligible(w,n,p.id)?link('heir',n.soc.heir===p.id?'取消指定继承人':'指定为王位继承人','block'):'')+
   '<h3>造物干预</h3>'+grid(4,[link('fund','资助 400'),link('oath','效忠'),link('anger','离间'),link('title:'+p.id,v.noble?'褫夺爵位':'封爵')])+
   '<h3>超凡组织</h3>'+(S.active(w)?'<div class="row joinRow">'+menu('orderPick','加入组织',guildChoices,v.guild)+link('join','更改归属')+'</div>'+hint(S.creeds[v.guild]||'年满 10 岁可以加入组织。'):hint('超凡力量已关闭。'))+
   '<h3>人际关系</h3>'+grid(2,links.map(([title,id])=>'<div class="socialEdge"><small>'+title+'</small>'+(id?bio(id):'暂无')+'</div>'))+
   (v.rival?link('reconcile','化解仇怨','block'):'')+
   '<h3>牵线</h3><div class="row joinRow">'+menu('tieKind','关系类别',[['friend','结为挚友'],['enemy','结下仇怨'],['master','拜对方为师'],['wedding','安排联姻']],mode)+
   '<input id="tieID" aria-label="另一人的编号" type="number" min="1" placeholder="居民编号">'+link('tie','确定','gold')+'</div>'+
   '<div class="peopleLinks" id="possibles"></div>'+hint('点击候选人填入编号，也可自己输入。每种关系保留一位核心人物。替换会同步解除旧关系。师父需成年且年长至少 5 岁。联姻要求同城、同族、不同家系、已成年且没有伴侣。')
 }
 function suggest(){
  const e=R.locate(w,subject)
  if(!e||!$('#possibles'))return
  const list=[],{g,d,i}=e,size=g.pos.size
  for(let k=1;k<size&&list.length<4;k++){
   const j=((i/S.LEN+k)%size)*S.LEN
   if(mode==='wedding'&&!S.canMarry(w,e,{g,d,i:j}))continue
   if(mode==='master'&&(d[j+1]|0)>Math.min(w.day-18*16,(d[i+1]|0)-80))continue
   if(mode==='enemy'&&[d[i+4],d[i+18],d[i+19],d[i+20]].includes(d[j]))continue
   if(mode==='master'&&[d[i+18],d[i+19]].includes(d[j]))continue
   if(mode==='friend'&&d[i+17]===d[j])continue
   const p=person(d[j])
   list.push(link('pick:'+p.id,esc(p.name)+' · '+p.age+' 岁','kin'))
  }
  $('#possibles').innerHTML=list.join('')||'<small>本地暂无合适人选</small>'
 }
 function show(){
  let n=current()||w.civ.states[0]
  if(!n)return dialog(heading('社会与世家','flag')+hint('先向聚落投放居民，建国后可以观察家族与社会。')+btn('cat-race','投放种族','gold'))
  realm=n.id
  const e=R.locate(w,subject),p=e?person(subject):null
  const status=notice?'<div class="note feedback" role="status">'+esc(notice)+'</div>':''
  notice=''
  if(e&&p){
   realm=e.c.country;n=current()
   dialog(heading('身份与关系','race')+status+personal(n,p,e))
   suggest();return
  }
  subject=0
  const v=S.survey(w,n)
  const body=({houses:dynasties,class:classes,plots:conspiracies,guilds})[tab](n,v)
  dialog(heading('社会与世家','flag')+sections()+banner(n)+status+body+
   '<div class="time-step between"><small>'+Sim.date(w)+'</small>'+link('year','推进 1 年')+'</div>')
 }
 function handle(action){
  const [,op,x]=action.split(':'),n=current(),v=+x
  if(op==='open'){tab='houses';realm=v||w.civ.states[0]?.id||0;subject=house=0}
  else if(op==='person'){subject=v;mode='friend'}
  else if(op==='house'){house=v;subject=0;tab='houses'}
  else if(['houses','plots','guilds','class'].includes(op)){tab=op;subject=house=0}
  else if(op==='pick'){$('#tieID').value=v;return}
  else if(op==='propose'){
   const plot=S.plot(w,n,v)
   if(!plot)return
   dialog(heading('煽动政变','sword')+'<p>'+esc(n.court[v].name)+' 将尝试推翻 '+esc(n.court[0].name)+'。成功率 '+plot.chance+'%。成功后双方交换职务，失败者损失声望并可能被免职。五年内不能再次发动政变。</p>'+grid(2,[link('plots','取消'),link('coup:'+v,'发动政变','gold')]))
   return
  }else if(n){
   checkpoint()
   let ok=true
   if(op==='year'){play(false);Sim.advance(w,384)}
   if(op==='policy'){n.soc.policy=v;notice=v?'已施行家族世袭':'已施行择贤继位'}
   if(op==='title')ok=S.intervene(w,v,'noble')
   if(op==='support')ok=S.support(w,n,v)
   if(op==='ban')ok=S.ban(w,n,v)
   if(op==='coup'){ok=S.coup(w,n,v,true);notice=ok?n.soc.plots[0][1]:''}
   if(op==='join')ok=S.intervene(w,subject,'join',Number($('[name=orderPick]').value))
   if(op==='tie')ok=S.intervene(w,subject,mode,Number($('#tieID').value))
   if(['heir','fund','anger','oath','reconcile'].includes(op))ok=S.intervene(w,subject,op)
   if(!ok){undo.pop();notice='未更改。请检查年龄、组织、亲属关系或编号，避免重复设置。'}
   else if(!notice&&op!=='year')notice='已生效，可在设置中撤销本次干预。'
   if(op==='year')redraw(false)
   else refresh(true)
  }
  show()
 }
 modal.addEventListener('change',e=>{
  const f=e.target
  if(f.name==='socRealm'){realm=Number(f.value);house=0;show()}
  if(f.name==='tieKind'){mode=f.value;$('#tieID').value='';suggest()}
 })
 $('#society').innerHTML=icon('flag',21)+'社会'
 return {handle}
})()
