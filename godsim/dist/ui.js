'use strict'
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s))
const {W,H,clamp,inside,id,dry,tiles,zones,near,dominant,total,metrics,eras,resources,log}=Sim
const {root,cam,view}=Atlas,{icon}=Ink
const svg={
 chevron:'m6 9 6 6 6-6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 center:'M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m8 0h4a1 1 0 0 0 1-1v-4M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 pause:'M6 4h4v16H6zM14 4h4v16h-4z',play:'M6 4l13 8-13 8z',
 save:'M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7 3v6h9V3M7 21v-8h10v8',
 layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 settings:'m10 2-.6 2.2-2 .9L5.3 4 2.8 8.2l1.8 1.6v4.4l-1.8 1.6L5.3 20l2.1-1.1 2 .9L10 22h4l.6-2.2 2-.9 2.1 1.1 2.5-4.2-1.8-1.6V9.8l1.8-1.6L18.7 4l-2.1 1.1-2-.9L14 2zM8.5 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0',
 close:'m6 6 12 12M6 18 18 6',expand:'m8 4 4 4 4-4M8 20l4-4 4 4M4 12h16',
 undo:'m9 4-6 6 6 6M3 10h11a6 6 0 0 1 0 12',next:'M9 5l7 7-7 7',more:'M5 7h14M5 12h14M5 17h14',
 help:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0m7-3a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3v.1',
 dice:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2zM7 7h.1m9.9 0h.1M12 12h.1M7 17h.1M17 17h.1',
 download:'M12 2v13m-5-5 5 5 5-5M4 16v4h16v-4',
 upload:'M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4',
}
function glyph(key){return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(['pause','play'].includes(key)?1:2)+'" stroke-linecap="round" stroke-linejoin="round" fill="'+(['pause','play'].includes(key)?'currentColor':'none')+'"><path d="'+svg[key]+'"/></svg>'}
function esc(s){return String(s).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[a])}
function btn(act,text,css='',title=''){return '<button type="button" class="'+css+'" data-act="'+act+'" '+(title?'title="'+title+'" aria-label="'+title+'"':'')+'>'+text+'</button>'}
function heading(title,im,act='dismiss'){return '<div class="title"><h2>'+(im?icon(im,27):'')+esc(title)+'</h2>'+btn(act,glyph(act==='fold'?'minus':'close'),'close',act==='fold'?'收起工具':'关闭')+'</div>'}
function toggle(key,title,v){return '<label class="between">'+esc(title)+'<input type="checkbox" name="'+key+'" '+(v?'checked':'')+'></label>'}
function slider(key,title,v,min=0,max=200,unit='%',step=1){return '<label class="between">'+title+'<input name="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" data-unit="'+unit+'"><output>'+v+unit+'</output></label>'}
function field(key,title,v,max=16){return '<label>'+title+'<input name="'+key+'" value="'+esc(v)+'" maxlength="'+max+'" required></label>'}
function select(key,title,values,choice){return '<label>'+title+'<select name="'+key+'">'+values.map(a=>{let [v,t]=Array.isArray(a)?a:[a,a];return '<option value="'+esc(v)+'" '+(String(choice)===String(v)?'selected':'')+'>'+esc(t)+'</option>'}).join('')+'</select></label>'}
function grid(n,items){return '<div class="grid" style="--cols:'+n+'">'+items.join('')+'</div>'}
function hint(t){return '<p class="hint">'+t+'</p>'}
function swatch(c){return '<span class="swatch" style="--c:'+c+'"></span>'}
function fmt(n){return n.toLocaleString('en-US')}
function submit(label){return '<div class="actions">'+btn('dismiss','取消','soft')+'<button class="gold" type="submit">'+label+'</button></div>'}
const modal=$('#modal'),panel=$('#panel'),popover=$('#popover')
let w=Sim.create(),playing=true,speed=1,active='eye',selected=null,anim=0,ambient=0,lastEvent=null,notifier,lastHour='',undo=[],dailyStamp='',dirty=false
let auto=true,mutedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
const storage='genesis.sim.v1.'
function read(key){try{return localStorage.getItem(storage+key)}catch{return null}}
function write(key,val){try{localStorage.setItem(storage+key,val);return true}catch{return false}}
document.body.inert=true
let tool={land:3,radius:3,race:0,amount:200,city:'new',build:2,risk:'zombie',damage:25,length:5,spread:18,cat:'虚空侵蚀',magic:'bless'}
const categories={eye:'观察',land:'地形',race:'种族',city:'城市',crown:'国家',book:'法则',risk:'灾变',magic:'神力'}
$('#brand').innerHTML=icon('globe',39)+'造物主'
$('#actions').innerHTML=btn('layers',glyph('layers'),'','地图图层')+btn('save',glyph('save'),'','世界存档')+btn('settings',glyph('settings'),'','设置与帮助')
$('#new').innerHTML=glyph('plus')+'<span>新世界</span>';$('#new').title='创建新世界'
$('#center').innerHTML=glyph('center');$('#center').title='回到全图'
$('#zoom').innerHTML=btn('in',glyph('plus'),'','放大')+'<output id="percent">100%</output>'+btn('out',glyph('minus'),'','缩小')
$('#tools').innerHTML=Object.entries(categories).map(([k,t],i)=>btn('cat-'+k,icon(k,42)+'<span>'+t+'</span>',i?'':'chosen',t+' · '+(i+1))).join('')
$('#historytitle').innerHTML=icon('scroll',22)+'<span>世界纪事</span>'+glyph('next');$('#historytitle').title='世界纪事'
$('#stats').title='查看各族人口、文明与城市'
function message(t){let el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(notifier);notifier=setTimeout(()=>el.classList.remove('show'),2400)}
function play(yes){
 playing=yes;let b=$('#play');b.title=yes?'暂停 · 空格':'继续演化 · 空格';b.setAttribute('aria-label',b.title);b.innerHTML=glyph(yes?'pause':'play')
}
function refresh(force=false){
 let date=Sim.date(w),h=Math.floor(w.hour),clock=date+h+Sim.visible(w,'sun')+Sim.visible(w,'moon')
 if(force||lastHour!==clock){
  const previous=$('#time')
  if(previous&&!force&&dailyStamp===w.day&&lastHour.endsWith(String(Sim.visible(w,'sun'))+Sim.visible(w,'moon')))previous.textContent=String(h).padStart(2,'0')+':00'
  else $('#calendar').innerHTML=icon(Sim.visible(w,'sun')?'sun':'moon',30)+'<span>'+date+'</span><span id="time">'+String(h).padStart(2,'0')+':00</span>'
  $('#calendar').title='天体与历法';lastHour=clock
 }
 if(force){
  $('#worldname').innerHTML='<span>'+esc(w.name)+'</span>'+glyph('chevron')
  play(playing);$$('[data-speed]').forEach(b=>b.classList.toggle('chosen',Number(b.dataset.speed)===speed))
 }
 if(force||dailyStamp!==w.day){
  let m=metrics(w)
  $('#stats').innerHTML='<span title="总人口">'+icon('people',23)+fmt(m.total)+'</span><i></i><span title="活跃种族">'+icon('flag',21)+m.races+'</span><i></i><span title="城市">'+icon('hut',21)+m.cities+'</span>'+(m.z?'<span class="danger">☣ '+m.z+'</span>':'')
  if(typeof councilReady!=='undefined')Council.tracker()
  dailyStamp=w.day
 }
 if(force||w.events[0]!==lastEvent){
  lastEvent=w.events[0]
  $('#recent').innerHTML=w.events.slice(0,3).map((e,i)=>btn('entry-'+i,icon(eventIcon(e),18)+'<span>'+esc(e.msg)+'</span>')).join('')
 }
}
function eventIcon(e){return ({world:'globe',town:'hut',people:'people',race:'flag',risk:'risk',crown:'crown',magic:'magic'})[e.kind]||'scroll'}
function redraw(full=true){if(full)Atlas.bake(w);else Atlas.structures(w);refresh(true)}
function setZoom(){ $('#percent').textContent=Math.round(cam.z*100)+'%' }
function popup(html,left=false){popover.innerHTML=html;popover.classList.toggle('left',left);popover.hidden=false}
function dialog(html){popover.hidden=true;$('#dialogbody').innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}
function closeAll(){if(modal.open)modal.close();popover.hidden=true}
function resetWorld(next){
 w=next;tool.race=0;undo=[];speed=1;play(false);closeAll();choose('eye');Atlas.center();setZoom();redraw()
 if(auto)autosave()
}
let pendingSave
function queueSave(){clearTimeout(pendingSave);pendingSave=setTimeout(autosave,750)}
function checkpoint(){
 queueSave()
 undo.push(Sim.snapshot(w))
 let bytes=undo.reduce((s,e)=>s+e.bytes,0)
 while(undo.length>1&&(undo.length>15||bytes>28*1024*1024))bytes-=undo.shift().bytes
}
function undoAction(){
 if(!undo.length){message('还没有可撤销的操作');return}
 queueSave();w=Sim.decode(undo.pop());tool.race=Math.min(tool.race,w.races.length-1);play(false);redraw();choose('eye');message('已回到上一次操作前的世界')
}
function cityById(k){return w.cities.find(c=>c.id===Number(k))}
function choose(key){
 if(key==='crown'){choose('eye');Council.open();return}
 closeAll();Atlas.pointer(null);active=key;selected=null;root.classList.toggle('paint',!['eye','book'].includes(key))
 $$('#tools button').forEach(b=>b.classList.toggle('chosen',b.dataset.act==='cat-'+key))
 panel.hidden=true
 if(key==='book'){rules();return}
 if(key!=='eye')tools()
}
const terrainColors=['#1b80bb','#53d9d4','#ffe188','#9ad047','#258350','#87888b','#dceef2','#e9b253','#47bee4','#976d53']
const zoneColors=['#778696','#92b7db','#60d3f5','#d48062','#f0e8d9','#ecbd49','#8e8d99','#71c954']
const disasters={zombie:'丧尸危机',meteor:'陨石坠落',famine:'大饥荒',frost:'永冬降临',custom:'自定义危机'}
const gifts={bless:'繁荣祝福',cure:'净化危机',reclaim:'绿化荒土',advance:'启迪文明'}
function option(group,k,label,style='soft'){return btn('pick-'+group+'-'+k,label,style+(String(tool[group])===String(k)?' selected':''))}
function tools(){
 const k=active
 let body='',head=categories[k]||'',note=''
 if(k==='land'){
  body=grid(5,tiles.map((a,i)=>option('land',i,swatch(terrainColors[i])+a,'tile')))+'<hr>'+slider('radius','笔刷半径',tool.radius,0,16,' 格')
  note='拖动画笔修改地形。城市中心受保护，按住空格拖动平移。'
 }
 if(k==='race'){
  body=grid(3,w.races.map((r,i)=>option('race',i,swatch(r.color)+esc(r.name))).concat(btn('raceAdd',glyph('plus')+'创建','soft')))+'<hr>'+slider('amount','投放人口',tool.amount,10,2000,' 人',10)+btn('raceEdit','编辑「'+esc(w.races[tool.race]?.name)+'」特性','block')
  note='点击陆地建立聚落，或点击已有城市，加入本地人口。'
 }
 if(k==='city'){
  body=grid(3,[option('city','new','规划都市'),option('city','town','建立村落'),option('city','remove','移除城市')])+'<hr>'+grid(4,zones.map((a,i)=>option('city',i,swatch(zoneColors[i])+(i?a:'擦除'),'tile')))
  if(Number.isInteger(+tool.city))body+=slider('build','笔刷半径',tool.build,0,7,' 格')
  note=tool.city==='new'?'点击陆地生成有路网和分区的空城，再用「种族」投放居民。':tool.city==='remove'?'点击城市移除其建筑和人口，可撤销。':tool.city==='town'?'点击陆地建立空村落，等待你投放居民。':'在城市周边 13 格内绘制分区，可提高容量、粮产、科技或医疗。'
 }
 if(k==='risk'){
  body=grid(3,Object.entries(disasters).map(([i,t])=>option('risk',i,t)))+'<hr>'
  if(tool.risk==='custom')body+=field('cat','危机名称',tool.cat)
  body+=slider('damage',tool.risk==='zombie'?'初始感染率':tool.risk==='meteor'?'冲击强度':'每日损失',tool.damage,1,90)
  if(!['zombie','meteor'].includes(tool.risk))body+=slider('length','持续时间',tool.length,1,30,' 天')+slider('spread','传播概率',tool.spread,0,100)
  note=tool.risk==='meteor'?'点击地图撞击地表，留下深坑并摧毁附近建筑。':'点击城市发动危机。可通过「法则」隔离，或用「神力」净化。'
 }
 if(k==='magic'){
  body=grid(2,Object.entries(gifts).map(([i,t])=>option('magic',i,t)))
  note=({cure:'点击城市清除丧尸与持续中的危机。',bless:'点击城市，使人口增长 28%，并恢复力量。',advance:'点击城市，直接推动一次时代跃迁。',reclaim:'点击地图，把周围的荒地、沙地与雪原变成草地。'})[tool.magic]
 }
 panel.innerHTML=heading(head,k,'fold')+body+hint(note)+'<div class="between" style="margin-top:8px">'+btn('undo',glyph('undo')+'撤销','', '撤销上次干预 · Ctrl+Z')+btn('observe','完成','soft')+'</div>'
 panel.hidden=false
}
function inspect(x,y,c){
 let z=w.zones[id(x,y)],a=w.t[id(x,y)],s
 if(c){
  let n=total(c),{cap,zone,market}=resources(w,c)
  s=heading(c.name,'city','observe')+'<div class="between"><span class="chip">'+eras[c.level]+'时代</span><small>'+tiles[w.t[id(c.x,c.y)]]+' · '+c.x+', '+c.y+'</small></div>'
  s+='<div class="between item"><b>'+fmt(n)+' 人</b><span>供养上限 '+fmt(cap)+'</span></div>'
  s+=c.people.map((p,j)=>p?'<div class="between item"><span class="line">'+swatch(w.races[j].color)+esc(w.races[j].name)+'</span>'+fmt(p)+'</div>':'').join('')||'<p>空城，选择「种族」投放居民。</p>'
  if(c.country)s+=Council.badge(c)+btn('life:open:'+c.id,icon('people',20)+'本城居民簿'+glyph('next'),'block')
  if(c.z)s+='<p class="danger">丧尸 '+c.z+' 名</p>'
  for(let e of c.effects)s+='<p class="danger">'+esc(e.name)+' · 还剩 '+e.days+' 天</p>'
  if(c.level<5)s+='<p>下一时代 · '+eras[c.level+1]+'　'+Math.floor(c.tech/(14+c.level*10)*100)+'%</p><div class="meter"><span style="background:#97d4ef;width:'+clamp(c.tech/(14+c.level*10)*100,0,100)+'%"></span></div>'
  s+=hint(esc(w.law.magic)+' · 力量 '+Math.floor(c.power)+'　通商城市 '+market)
  if(zone[0]<529)s+=hint(zone.slice(1).map((v,i)=>v?zones[i+1]+' '+v:'').filter(Boolean).join(' · '))
  s+='<div class="between">'+btn('rename-'+c.id,'更名')+btn('focus-'+c.id,'定位')+btn('cat-race','投放种族','soft')+'</div>'
 }else{
  s=heading(tiles[a],'land','observe')+'<div class="between"><span class="line">'+swatch(terrainColors[a])+(z?zones[z]+'区':dry(a)?'可建立聚落':'水域')+'</span><small>坐标 '+x+', '+y+'</small></div>'+hint((['深水海域','近岸水域','沿海沙地，粮食有限','适合耕种，粮产充足','林木繁茂，森精灵的宜居地','山高地险，矮人擅长在此生活','常年积雪，产粮较少','干燥炎热，兽人适应良好','淡水河流，增加周边粮产','土壤贫瘠，可用神力绿化'])[a])
 }
 panel.innerHTML=s;panel.hidden=false;selected=c?.id||null
}
function focusCity(c){if(!c)return;choose('eye');Atlas.center(c.x,clamp(c.y+13,0,H),2);setZoom();inspect(c.x,c.y,c)}

// The simulation clock advances even if the browser supplies few animation frames.
let lastTick=performance.now(),frames=0,measuredAt=0,peakDay=0,monitor=false
function updateWorld(){
 const now=performance.now(),dt=Math.min(.3,Math.max(0,(now-lastTick)/1000))
 lastTick=now
 if(!Saves.ready||!playing||modal.open||document.hidden)return
 const prev=w.day
 anim+=dt*Math.sqrt(speed)
 Sim.advance(w,dt*speed*2)
 if(prev!==w.day){
  peakDay=Math.max(peakDay,performance.now()-now)
  Atlas.structures(w,true)
  if(selected&&cityById(selected)){const c=cityById(selected);inspect(c.x,c.y,c)}
 }
 refresh()
}
setInterval(updateWorld,50)
let callbacks=0,drawCPU=0
function frame(now){
 const dt=Math.min(1,(now-frame.last)/1000)
 if(document.hidden||modal.open){requestAnimationFrame(frame);return}
 if(monitor)callbacks++
 if(dt < (view.light ? .031 : .015)){requestAnimationFrame(frame);return}
 frame.last=now
 if(!mutedMotion)ambient+=dt
 const start=monitor?performance.now():0
 if(dirty&&!drag){dirty=false;Atlas.bake(w)}
 if(zoneDirty){zoneDirty=false;Atlas.structures(w)}
 Atlas.draw(w,anim,ambient)
 if(monitor){
  frames++;drawCPU+=performance.now()-start
  if(now-measuredAt>=2000){
   const hz=1000/(now-measuredAt)
   $('#performance').textContent=(frames*hz).toFixed(1)+' FPS · 浏览器回调 '+(callbacks*hz).toFixed(1)+' 次/秒\n绘制均值 '+(drawCPU/frames).toFixed(1)+' ms · 日结算峰值 '+(peakDay?peakDay.toFixed(1)+' ms':'—')
   frames=callbacks=drawCPU=peakDay=0;measuredAt=now
  }
 }
 requestAnimationFrame(frame)
}
window.addEventListener('resize',Atlas.resize)
Atlas.resize();if(innerHeight>innerWidth*1.5){Atlas.zoom(1.65);setZoom()}redraw();frame.last=performance.now();requestAnimationFrame(frame)
/* World setup, editable laws and civilisations */
function createDialog(){
 dialog(heading('创建新世界','globe')+'<form id="createForm">'+
 field('name','世界名称','新生大陆',14)+
 '<h3>开局方式</h3><div class="grid" style="--cols:3">'+
 [['origin','land','从零演化','无人大陆'],['modern','city','现代社会','规划空城'],['demo','race','文明世界','四族共存']].map(([k,i,t,n],j)=>btn('mode-'+k,icon(i,32)+t+'<small>'+n+'</small>','tile'+(j===0?' selected':''))).join('')+'</div><input type="hidden" name="mode" value="origin">'+
 '<div class="note" id="modeTip">先绘制地形，设定法则，再投放种族。聚落会从氏族时代开始发展。</div>'+
 '<div id="gen">'+select('terrain','地理格局',[['continents','多块大陆'],['pangea','超级大陆'],['isles','群岛'],['atlas','艾瑟兰地貌'],['ocean','空白海洋']],'continents')+
 '<label>地图种子</label><div class="row"><input required aria-label="地图种子" name="seed" type="number" min="0" max="4294967295" value="'+Math.floor(Math.random()*1e8)+'">'+btn('shuffle',glyph('dice'),'soft','随机种子')+'</div></div>'+
 '<div id="followDemo" hidden>'+select('followStudent','追踪一名学生',[[0,'不追踪，按默认法则演化'],[995,'洛青宁 · 13 岁'],[594,'江星寒 · 11 岁']],0)+hint('选择学生后会关闭新聚落扩张，两人在同一座城市长大。经历由模拟产生，你随时可以干预。')+'</div>'+
 '<div id="urban" hidden>'+slider('count','预建都市',3,0,6,' 座')+'</div>'+
 hint('当前世界会保留在「切换前备份」。新世界初始暂停。')+submit('生成世界')+'</form>')
}
function creationMode(mode){
 let f=$('#createForm');f.elements.mode.value=mode
 $$('[data-act^="mode-"]').forEach(b=>b.classList.toggle('selected',b.dataset.act==='mode-'+mode))
 $('#followDemo').hidden=mode!=='demo'
 $('#urban').hidden=mode!=='modern';$('#gen').hidden=mode==='demo'
 $('#modeTip').textContent=({origin:'先绘制地形，设定法则，再投放种族。聚落会从氏族时代开始发展。',modern:'预建带路网和功能区的空城，或将数量设为 0 后亲手规划。现代社会默认启用全民医疗。',demo:'重建初始地貌与四座城，直接观察已有文明。'})[mode]
 f.elements.terrain.querySelector('[value=ocean]').disabled=mode==='modern'
 if(mode==='modern'&&f.elements.terrain.value==='ocean')f.elements.terrain.value='continents'
 f.elements.seed.disabled=mode==='demo'
 if(['新生大陆','新都会','艾瑟兰'].includes(f.elements.name.value))f.elements.name.value=({origin:'新生大陆',modern:'新都会',demo:'艾瑟兰'})[mode]
}
function rules(tab='nature'){
 const l=w.law,magics=['无超凡力量','自然魔法','灵气修行','基因异能']
 const custom=!magics.includes(l.magic)
 dialog(heading('世界法则','book')+'<form id="rulesForm"><div class="tabs">'+[['nature','日月与自然'],['social','社会规则'],['power','力量体系']].map(([k,t])=>btn('lawtab-'+k,t)).join('')+'</div>'+
 '<section id="nature">'+slider('rise','日出时间',l.rise,0,23,':00')+slider('sun','日照时长',l.sun,0,24,' 小时')+slider('moonrise','月升时间',l.moonrise,0,23,':00')+slider('moon','月照时长',l.moon,0,24,' 小时')+
 '<div class="note">太阳决定粮食产出，月照增强力量恢复。两者可以同时出现，设为 0 或 24 小时可创造永夜或极昼。</div>'+slider('harvest','粮食产量',l.harvest,0,250)+'<hr>'+slider('hour','当前时间',Math.floor(w.hour),0,23,':00')+'</section>'+
 '<section id="social">'+select('policy','社会政策',['均衡发展','全民医疗','科技优先','鼓励生育'],l.policy)+slider('birth','自然增长',l.birth,0,250)+slider('science','科技进步',l.science,0,250)+toggle('expansion','允许建立新聚落',l.expansion)+toggle('trade','城际贸易',l.trade)+toggle('conflict','允许国家自动宣战',l.conflict)+toggle('quarantine','封城隔离',l.quarantine)+'<div class="note">贸易增加供养上限，也会扩大危机传播范围。隔离阻止跨城传播与殖民。关闭自动宣战不影响已有战争或手动宣战。</div></section>'+
 '<section id="power">'+select('magic','力量来源',magics.concat([['custom','自定义体系'] ]),custom?'custom':l.magic)+'<div id="customPower" '+(custom?'':'hidden')+'>'+field('customName','体系名称',custom?l.magic:'星辰之力')+'</div>'+grid(2,[select('source','恢复来源',['日照','月照','科技','山林'],l.source),select('bonus','额外增益',['守护','繁衍','启智'],l.bonus)])+slider('mana','力量浓度',l.mana,0,250)+slider('heal','灾害防护上限',l.heal,0,80)+'<div class="note">选择体系后可修改恢复来源。积累力量能够抵御灾害和冲突。守护增强防护，繁衍提高人口增速，启智加快技术进步。</div></section>'+submit('应用法则')+'</form>')
 lawTab(tab)
}
function lawTab(k){
 $$('#rulesForm section').forEach(s=>s.hidden=s.id!==k)
 $$('[data-act^="lawtab-"]').forEach(b=>b.classList.toggle('selected',b.dataset.act==='lawtab-'+k))
 $('#customPower input').disabled=$('#customPower').hidden
}
function raceForm(add){
 if(add&&w.races.length>=12){message('最多可设定 12 个种族');return}
 let r=add?{name:'新种族',growth:100,wisdom:100,power:100,habitat:3,color:Sim.palette[w.races.length%8]}:w.races[tool.race]
 dialog(heading(add?'创造种族':'编辑种族','race')+'<form id="raceForm" data-add="'+Number(add)+'">'+field('name','种族名称',r.name,10)+
 grid(2,[select('habitat','适居环境',[2,3,4,5,6,7,9].map(i=>[i,tiles[i]]),r.habitat),'<label>族群颜色<input type="color" style="height:40px" name="color" value="'+r.color+'"></label>'])+
 slider('growth','繁衍速度',r.growth,0,200)+slider('wisdom','学习能力',r.wisdom,0,200)+slider('power','力量天赋',r.power,0,200)+
 hint('城市的主要种族决定环境适应、技术和力量增益，各族人口独立繁衍。')+submit(add?'创造种族':'保存特性')+'</form>')
}
function stats(){
 let m=metrics(w)
 dialog(heading('世界概览','globe')+grid(3,[['总人口',m.total],['活跃种族',m.races],['城市',m.cities]].map(([a,b])=>'<div class="tile">'+a+'<b>'+fmt(b)+'</b></div>'))+
 (m.z?'<p class="danger">丧尸总数 '+fmt(m.z)+'</p>':'')+'<h3>种族分布</h3>'+m.pop.map((n,i)=>'<div class="between"><span class="line">'+swatch(w.races[i].color)+esc(w.races[i].name)+'</span><small>'+fmt(n)+' 人</small></div><div class="meter"><span style="width:'+100*n/Math.max(1,m.total)+'%;background:'+w.races[i].color+'"></span></div>').join('')+'<h3>城市名录</h3>'+
 (w.cities.length?w.cities.slice().sort((a,b)=>total(b)-total(a)).map(c=>btn('focus-'+c.id,icon(c.z||c.effects.length?'risk':'hut',20)+esc(c.name)+'<small>'+eras[c.level]+'</small><span style="margin-left:auto">'+fmt(total(c))+' 人</span>','block')).join(''):'<p>尚无城市，使用「种族」或「城市」开始建设。</p>'))
}
function journal(){
 dialog(heading('世界纪事','scroll')+'<p>'+esc(w.name)+' · '+Sim.date(w)+'</p>'+w.events.map((e,i)=>'<div class="item between"><div><div class="line">'+icon(eventIcon(e),20)+esc(e.msg)+'</div><small>'+esc(e.time)+'</small></div>'+(cityById(e.city)?btn('entry-'+i,'定位','soft'):'')+'</div>').join(''))
}
function calendar(){
 let statuses=['sun','moon'].map((k,i)=>'<div class="tile">'+icon(k,34)+'<b>'+(i?'月亮':'太阳')+' · '+(Sim.visible(w,k)?'升起':'落下')+'</b><small>'+(i?w.law.moonrise:w.law.rise)+':00 升起，持续 '+w.law[k]+' 小时</small></div>')
 dialog(heading('天体与历法','sun')+'<p>'+Sim.date(w)+'季 第 '+(w.day%4+1)+' 日　'+Math.floor(w.hour)+':00</p>'+grid(2,statuses)+'<div class="note">一天 24 小时，每季 4 天，一年 16 天。人口、科技、迁移与危机在午夜结算。1 倍速下，每 12 秒经过 1 天。</div>'+grid(2,[btn('step','推进一天','soft'),btn('rules','调整日月','gold')]))
}
function settings(){
 dialog(heading('设置与帮助','scroll')+'<p>造物主 4.0 · 世家风云</p>'+toggle('auto','自动保存到本机',auto)+toggle('monitor','显示帧率和日结算耗时',monitor)+toggle('light','轻量画面，减少远景动态和高分屏像素',view.light)+toggle('motion','减少环境动态效果',mutedMotion)+toggle('cycle','昼夜光照变化',view.cycle)+'<h3>怎么玩</h3><p>「社会」可查看世家、阶层、权争和超凡组织。「居民簿 → 身份与关系」可安排联姻、拜师、改变忠诚度或封爵。</p><p>点击地块查看环境，点击城镇查看人口及发展进度。「国家」可修改政体、干预外交、追踪人物和设定超凡阶位。人口图标打开城市名录。「居民簿」里可以查看亲属、职业、修为和经历，追踪普通居民，提拔入阁或拥立为元首。用「新世界」选择无人大陆或现代社会。</p><p>选好工具后点地图施放。按住空格或鼠标右键拖动平移，滚轮或双指缩放。空格暂停，数字 1–8 切换工具，Esc 返回观察，Ctrl + Z 回到干预前。</p><p>城市会从氏族发展到现代。注意粮食供给，在城市附近建设农田、医院和工业区。危机发生后可隔离城市或用神力净化。</p><p>世界只在页面前台运行。存档保存在本浏览器，可导出后移到其他设备。</p><p>再次点击当前工具可收起面板，继续在地图上使用。<a href="https://github.com/dvvdchang/dvvdchang.github.io/tree/godsim/godsim" target="_blank" rel="noopener noreferrer">查看项目源码</a></p><hr>'+btn('undo',glyph('undo')+' 撤销上次干预','block')+btn('layers',glyph('layers')+' 地图图层','block'))
}
function layers(){
 const keys={labels:'城市名称与人口',clouds:'云层',roads:'城际道路',zoning:'都市建筑与分区',territory:'国家势力范围',cycle:'昼夜光照'}
 popup(heading('地图图层','land')+Object.entries(keys).map(([k,t])=>toggle(k,t,view[k])).join(''))
}
function worldmenu(){
 popup(heading(w.name,'globe')+'<p>'+({demo:'文明世界',modern:'现代社会',origin:'从零演化'})[w.mode]+'　种子 '+w.seed+'</p>'+
 btn('rename-0','修改世界名称','block')+btn('stats','世界概览','block')+btn('life:open','居民簿','block')+btn('gov:list','国家与人物','block')+btn('journal','世界纪事','block')+btn('create','创建新世界','block')+btn('save','存档与导入','block'),true)
}
const slotLabel=Saves.label
function saveDialog(){
 let entries=['auto','backup','1','2','3'].map((k,i)=>{
  let t=slotLabel(k)
  return '<div class="item between"><div><b>'+(['自动存档','切换前备份'][i]||'存档 '+k)+'</b><br><small>'+(t||'空')+'</small></div><div class="row">'+(t?btn('load-'+k,'读取','soft'):'')+(i>1?btn('save-'+k,t?'覆盖':'保存','soft'):'')+'</div></div>'
 })
 dialog(heading('世界存档','globe')+'<p>存档仅保存在当前浏览器，换设备前请先导出。</p>'+entries.join('')+'<hr>'+grid(2,[btn('export',glyph('download')+'导出 JSON','soft'),btn('import',glyph('upload')+'导入存档','soft')]))
}
async function saveSlot(k){const ok=await Saves.save(k);if(ok){closeAll();message('已保存到存档 '+k)}else dialog(heading('无法写入浏览器','scroll')+'<p>请导出存档后再切换世界。</p>'+btn('export','导出存档','gold'))}
async function restore(next){
 if(!next)throw Error('存档不存在')
 if(!await Saves.save('backup')){
  pending=next
  dialog(heading('无法备份当前世界','scroll')+'<p>浏览器存储不可用，请先导出。直接切换会丢失尚未保存的进度。</p>'+grid(2,[btn('export','导出当前世界','soft'),btn('restoreForce','直接切换','gold')]))
  return
 }
 resetWorld(next);tool.race=0;message('世界已载入，点击播放开始演化')
}
let pending=null
function exportFile(){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([Sim.encode(w)],{type:'application/json'}))
 a.href=url;a.download=w.name.replace(/[^a-zA-Z0-9_\u3400-\u9fff]/g,'_')+'-Day'+w.day+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$('#import').onchange=async e=>{
 const f=e.target.files?.[0];if(!f)return
 try{if(f.size>192*1024*1024)throw Error();restore(Sim.decode(await f.text()))}
 catch{dialog(heading('无法读取存档','scroll')+'<p>请选择本游戏导出的完整 JSON 存档。</p>'+btn('save','返回存档','soft'))}
 e.target.value=''
}
function action(a){
 if(a.startsWith('life:'))return Residents.handle(a)
 if(a.startsWith('soc:'))return Community.handle(a)
 if(a.startsWith('gov:'))return Council.handle(a)
 const [k,arg,key]=a.split('-')
 if(k==='cat'){if(arg===active&&active!=='eye'&&active!=='book'){panel.hidden=!panel.hidden;return}return choose(arg)}
 if(k==='fold'){panel.hidden=true;message('已收起，再点「'+categories[active]+'」展开工具');return}
 if(k==='pick'){tool[arg]=['land','race'].includes(arg)?Number(key):key;Atlas.pointer(null);return tools()}
 if(k==='entry'){const c=cityById(w.events[+arg]?.city);if(c)focusCity(c);else journal();return}
 if(k==='focus')return focusCity(cityById(arg))
 if(k==='mode')return creationMode(arg)
 if(k==='lawtab')return lawTab(arg)
 if(k==='rename')return dialog(heading(+arg?'城市更名':'世界更名','scroll')+'<form id="renameForm" data-id="'+arg+'">'+field('name','名称',+arg?cityById(arg).name:w.name,+arg?10:14)+submit('保存')+'</form>')
 if(k==='load'){
  Saves.load(arg).then(restore).catch(()=>{closeAll();message('存档读取失败')});return
 }
 if(k==='save'&&arg){
  if(slotLabel(arg))dialog(heading('覆盖存档 '+arg,'scroll')+'<p>将替换 '+slotLabel(arg)+'</p><div class="actions">'+btn('save','取消','soft')+btn('overwrite-'+arg,'确认覆盖','gold')+'</div>')
  else saveSlot(arg)
  return
 }
 if(k==='overwrite')return saveSlot(arg)
 const actions={
  create:createDialog,worldmenu,stats,calendar,journal,layers,settings,save:saveDialog,rules:()=>rules(),
  dismiss:closeAll,play:()=>play(!playing),observe:()=>choose('eye'),undo:undoAction,
  step:()=>{play(false);Sim.advance(w,24);redraw(false);closeAll()},
  center:()=>{Atlas.center();setZoom()},in:()=>{Atlas.zoom(cam.z*1.25);setZoom()},out:()=>{Atlas.zoom(cam.z/1.25);setZoom()},
  raceAdd:()=>raceForm(true),raceEdit:()=>raceForm(false),shuffle:()=>{$('#createForm').elements.seed.value=Math.floor(Math.random()*1e8)},
  export:exportFile,import:()=>$('#import').click(),restoreForce:()=>{if(pending){resetWorld(pending);tool.race=0;pending=null}}
 }
 if(modal.open&&['layers','undo'].includes(a))closeAll()
 actions[a]?.()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.speed){speed=+b.dataset.speed;play(true);refresh(true);return}
 const a=b.dataset.act
 if(!a)return
 if(!popover.hidden&&!popover.contains(b)){
  let same=popover.classList.contains('left')?'worldmenu':'layers'
  popover.hidden=true;if(a===same)return
 }
 action(a)
})
modal.addEventListener('click',e=>{if(e.target===modal)closeAll()})
modal.addEventListener('close',()=>{measuredAt=performance.now();frames=callbacks=drawCPU=peakDay=0;if(active==='book'&&!modal.open)choose('eye')})
document.addEventListener('input',e=>{
 const t=e.target
 if(t.type==='range')t.nextElementSibling.textContent=t.value+t.dataset.unit
 if(panel.contains(t)&&Object.hasOwn(tool,t.name))tool[t.name]=t.type==='range'?+t.value:t.value
 if(t.name==='magic'){
  const presets={'自然魔法':'月照','灵气修行':'山林','基因异能':'科技','custom':'日照'}
  if(presets[t.value])t.form.elements.source.value=presets[t.value]
  $('#customPower').hidden=t.value!=='custom';$('#customPower input').disabled=t.value!=='custom'
 }
 if(t.type!=='checkbox'||t.closest('#rulesForm'))return
 if(t.name==='auto'){auto=t.checked;if(auto)queueSave()}
 else if(t.name==='monitor'){
  monitor=t.checked;$('#performance').hidden=!monitor;$('#performance').textContent='正在测量…'
  frames=callbacks=drawCPU=peakDay=0;measuredAt=performance.now()
 }
 else if(t.name==='motion')mutedMotion=t.checked
 else if(Object.hasOwn(view,t.name)){view[t.name]=t.checked;if(t.name==='light')Atlas.resize();Atlas.structures(w)}
 write('options',JSON.stringify({auto,mutedMotion,view}))
})
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,d=new FormData(f),val=k=>String(d.get(k)||'').trim(),num=k=>Number(val(k))
 if(d.has('name')&&!val('name')){f.elements.name.value='';f.elements.name.reportValidity();return}
 if(f.id==='createForm'){
  let mode=val('mode'),options={mode,name:val('name')}
  if(mode!=='demo')Object.assign(options,{seed:num('seed'),type:val('terrain'),count:num('count'),law:mode==='modern'?{policy:'全民医疗'}:{}})
  const follow=mode==='demo'&&num('followStudent')
  if(follow)options.law={expansion:false}
  const next=Sim.create(options)
  if(follow)next.life.watch=follow
  restore(next)
 }else if(f.id==='rulesForm'){
  if(val('magic')==='custom'&&!val('customName')){$('#customPower input').value='';$('#customPower input').reportValidity();return}
  checkpoint()
  for(let k in Sim.laws){
   let type=typeof Sim.laws[k]
   w.law[k]=type==='boolean'?d.has(k):type==='number'?num(k):val(k)
  }
  if(w.law.magic==='custom')w.law.magic=val('customName')
  if(w.law.magic==='无超凡力量')w.cities.forEach(c=>c.power=0)
  if(Math.floor(w.hour)!==num('hour'))w.hour=num('hour')
  log(w,'造物主修改了世界法则');closeAll();refresh(true);message('新的世界法则已生效')
 }else if(f.id==='raceForm'){
  let add=!!+f.dataset.add
  const r={name:val('name'),color:val('color'),growth:num('growth'),wisdom:num('wisdom'),power:num('power'),habitat:num('habitat')}
  checkpoint()
  if(add){w.cities.forEach(c=>c.people.push(0));tool.race=w.races.push(r)-1}
  else w.races[tool.race]=r
  log(w,r.name+(add?' 诞生了':' 的特性发生了变化'),'race')
  closeAll();tools();refresh(true)
 }else if(f.id==='renameForm'){
  let c=cityById(f.dataset.id);checkpoint();(c||w).name=val('name');closeAll();refresh(true);if(c)inspect(c.x,c.y,c)
 }
})

function brush(){return active==='land'||active==='city'&&Number.isInteger(+tool.city)}
function brushSize(){return active==='land'?tool.radius:tool.build}
function paint(x,y){
 let terrain=active==='land'
 Sim.circle(x,y,brushSize(),(k,i,j)=>{
  if(terrain){
   if(!dry(tool.land)&&near(w,i,j,0))return
   w.t[k]=tool.land;Atlas.dab(i,j,terrainColors[tool.land])
   if(!dry(tool.land))w.zones[k]=0
  }else if(dry(w.t[k]))w.zones[k]=Number(tool.city)
 })
 if(terrain)dirty=true
 else zoneDirty=true
}
function apply(x,y,hit){
 let c=hit||near(w,x,y,11)
 if(hit){x=hit.x;y=hit.y}
 if(!inside(x,y)){message('已到地图边界');return}
 if(active==='eye'){inspect(x,y,c);Atlas.flash(x,y);return}
 if(active==='race'){
  if(!c&&!dry(w.t[id(x,y)])){message('请在陆地或城市投放');return}
  if(metrics(w).total+tool.amount>Sim.maxPopulation){message('世界已达居民存档容量上限');return}
  if(!c&&w.cities.length>=100){message('已达到 100 座城市上限');return}
  checkpoint()
  let city=Sim.spawn(w,c?.x??x,c?.y??y,tool.race,tool.amount)
  if(city)message(city.name+' 增加 '+tool.amount+' 名'+w.races[tool.race].name)
 }else if(active==='city'){
  if(tool.city==='remove'){
   if(!c){message('请点击要移除的城市');return}
   checkpoint();c.people.fill(0);Sim.R.losses(w,c,'随城市消失');w.cities=w.cities.filter(b=>b!==c)
   Sim.circle(c.x,c.y,12,k=>w.zones[k]=0)
   log(w,c.name+' 已被移除','risk');Sim.C.sync(w)
  }else{
   if(!dry(w.t[id(x,y)])){message('请在陆地上建城');return}
   if(near(w,x,y,20)){message('请与其他城市保持 20 格以上距离');return}
   if(w.cities.length>=100){message('已达到 100 座城市上限');return}
   checkpoint();let a=Sim.found(w,x,y,-1,0,tool.city==='new')
   message(a.name+' 已建成，可投放种族')
  }
 }else if(active==='risk'||active==='magic'){
  let bad=active==='risk',m=bad?tool.risk:tool.magic
  if(!c&&!['meteor','reclaim'].includes(m)){message('请点击一座城市或它的名称');return}
  checkpoint()
  if(m==='bless'&&metrics(w).total+Math.ceil(total(c)*.28)+c.people.length>Sim.maxPopulation){message('居民存档容量不足，未施放祝福');return}
  if(m==='meteor'){
   let radius=3+Math.floor(tool.damage/9)
   Sim.circle(x,y,radius,(k,i,j)=>{w.zones[k]=0;w.t[k]=Math.hypot(i-x,j-y)<radius*.56&&!near(w,i,j,0)?0:9})
   for(let b of w.cities)if(Sim.dist({x,y},b)<radius+8)Sim.event(w,b,m,'陨石冲击',tool.damage,1)
   log(w,'陨石坠落，留下巨坑','risk')
  }else if(m==='reclaim'){
   Sim.circle(x,y,12,k=>{if([2,6,7,9].includes(w.t[k]))w.t[k]=3})
   log(w,'荒原重获生机')
  }else if(m==='advance'){
   c.level=Math.min(5,c.level+1);c.tech=0
   if(c.level===5&&!w.zones[id(c.x,c.y)])Sim.plan(w,c)
   log(w,c.name+' 进入'+eras[c.level]+'时代','town',c.id)
  }else{
   if(m==='frost')Sim.circle(c.x,c.y,12,k=>{if(dry(w.t[k]))w.t[k]=6})
   let name=m==='custom'?tool.cat.trim()||'未知灾变':(bad?disasters:gifts)[m]
   Sim.event(w,c,m,name,tool.damage,tool.length,tool.spread)
   message(c.name+' · '+name)
  }
 }
 Atlas.flash(x,y,active==='risk'?'#ff7659':'#ffe6a2');redraw()
}
let zoneDirty=false,drag=null,held=false,panned=false,touches=new Map(),pinch=0
function gap(){const [a,b]=[...touches.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
function gridAt(e){return Atlas.world(e.clientX,e.clientY).map(Math.floor)}
root.addEventListener('pointerdown',e=>{
 if(!popover.hidden){popover.hidden=true;return}
 root.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY])
 if(touches.size>1){drag=null;pinch=gap();return}
 let [x,y]=gridAt(e),pan=e.button!==0||held
 drag={sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,pan,moved:false,paint:brush()&&!pan,gx:x,gy:y,started:false}
 if(drag.paint&&inside(x,y)&&e.pointerType!=='touch'){checkpoint();drag.started=true;paint(x,y)}
})
root.addEventListener('pointermove',e=>{
 if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY])
 if(touches.size>1){
  let d=gap(),[a,b]=[...touches.values()]
  if(pinch>0)Atlas.zoom(cam.z*d/pinch,(a[0]+b[0])/2,(a[1]+b[1])/2)
  pinch=d;setZoom();return
 }
 let [x,y]=gridAt(e)
 Atlas.pointer(brush()&&inside(x,y)&&!held?{x,y,r:brushSize()}:null)
 if(!drag)return
 if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>4)drag.moved=true
 if(drag.paint&&inside(x,y)){
  if(!drag.started){checkpoint();drag.started=true;paint(x,y)}
  let n=Math.max(Math.abs(x-drag.gx),Math.abs(y-drag.gy))
  if(n>0&&n<100){
   for(let i=1;i<=n;i++)paint(Math.round(drag.gx+(x-drag.gx)*i/n),Math.round(drag.gy+(y-drag.gy)*i/n))
  }
  drag.gx=x;drag.gy=y
 }else if(drag.moved&&!drag.paint){
  Atlas.pan((drag.x-e.clientX)/Atlas.v.scale,(drag.y-e.clientY)/Atlas.v.scale);if(held)panned=true
 }
 drag.x=e.clientX;drag.y=e.clientY
})
root.addEventListener('pointerup',e=>{
 touches.delete(e.pointerId)
 let d=drag;drag=null
 if(!d)return
 let [x,y]=gridAt(e)
 if(d.paint){
  if(!d.started&&inside(x,y)){checkpoint();paint(x,y)}
  if(active==='land'&&dirty){Atlas.bake(w);dirty=false}
  if(active==='city')Atlas.bake(w)
  if(e.pointerType==='touch')Atlas.pointer(null)
 }else if(!d.moved&&!d.pan)apply(x,y,Atlas.banner(e.clientX,e.clientY))
})
root.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);drag=null})
root.addEventListener('pointerleave',()=>Atlas.pointer(null))
root.addEventListener('contextmenu',e=>e.preventDefault())
root.addEventListener('wheel',e=>{e.preventDefault();Atlas.zoom(cam.z*Math.exp(-e.deltaY*.0013),e.clientX,e.clientY);setZoom()},{passive:false})
document.addEventListener('keydown',e=>{
 if(modal.open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
 if(e.code==='Space'){e.preventDefault();if(!e.repeat){held=true;panned=false}return}
 if(e.repeat)return
 if(e.key==='Escape')choose('eye')
 if(e.key==='z'&&(e.ctrlKey||e.metaKey)){e.preventDefault();undoAction()}
 if(!e.ctrlKey&&!e.metaKey&&/^[1-8]$/.test(e.key))choose(Object.keys(categories)[+e.key-1])
})
document.addEventListener('keyup',e=>{
 if(e.code==='Space'&&held){e.preventDefault();if(!panned&&!modal.open)play(!playing);held=false}
})
window.addEventListener('blur',()=>{held=false;drag=null;touches.clear()})
async function autosave(){
 if(auto&&Saves.ready&&!await Saves.save('auto')){auto=false;message('自动保存不可用，请导出 JSON 存档')}
}
setInterval(()=>{if(!document.hidden&&playing&&!modal.open)autosave()},12000)
document.addEventListener('visibilitychange',()=>{lastTick=frame.last=measuredAt=performance.now();frames=callbacks=drawCPU=peakDay=0;if(document.hidden)autosave()})
window.addEventListener('pagehide',()=>{if(!document.hidden)autosave()})
try{
 let o=JSON.parse(read('options'))
 if(o){
  auto=o.auto;mutedMotion=o.mutedMotion
  for(let k in view)if(typeof o.view[k]==='boolean')view[k]=o.view[k]
  Atlas.resize();Atlas.structures(w)
 }
}catch{}


Saves.init().finally(()=>{document.body.inert=false})
