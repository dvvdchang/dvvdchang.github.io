/* Raster terrain is cached independently from people, weather and place names. */
const Atlas=(()=>{
'use strict'
const {W,H,N,id,dry,hash,noise,clamp,total,dominant}=Sim,S=4
function surface(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d',{willReadFrequently:true});return c}
const land=surface(W*S,H*S),layer=surface(W*S,H*S),night=surface(W*S,H*S)
const root=document.querySelector('#world'),ctx=root.getContext('2d')
const landscape=document.querySelector('#landscape'),background=landscape.getContext('2d',{alpha:false})
let backdropKey=''
const cam={x:W/2,y:H/2,z:1},v={width:0,height:0,scale:1,ratio:1}
let banners=[],floating=[],ships=[],cursor=null,lights=[]
const view={labels:true,clouds:true,cycle:true,roads:true,zoning:true,territory:false,light:false}
function resize(){
 v.width=innerWidth;v.height=innerHeight;v.ratio=Math.min(view.light?1:2,devicePixelRatio||1)
 root.width=Math.round(v.width*v.ratio);root.height=Math.round(v.height*v.ratio)
 landscape.width=root.width;landscape.height=root.height
 backdropKey=stampKey=''
 for(const g of [ctx,background]){
  g.setTransform(v.ratio,0,0,v.ratio,0,0);g.imageSmoothingEnabled=false
 }
 scale()
}
function scale(){v.scale=cam.z*Math.min(v.width/(v.width<700?335:355),v.height/193)}
const screen=(x,y)=>[(x-cam.x)*v.scale+v.width/2,(y-cam.y)*v.scale+v.height/2]
function world(x,y){return [(x-v.width/2)/v.scale+cam.x,(y-v.height/2)/v.scale+cam.y]}
function zoom(z,x=v.width/2,y=v.height/2){
 const p=world(x,y);cam.z=clamp(z,.65,5);scale();const q=world(x,y)
 pan(p[0]-q[0],p[1]-q[1])
}
function pan(x,y){cam.x=clamp(cam.x+x,0,W);cam.y=clamp(cam.y+y,0,H)}
function center(x=W/2,y=H/2,z=1){cam.x=x;cam.y=y;cam.z=z;scale()}
function box(g,color,x,y,a=1,b=1){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))}
function line(g,color,x,y,X,Y,width=1){
 const n=Math.ceil(Math.hypot(X-x,Y-y))
 for(let i=0;i<=n;i++)box(g,color,x+(X-x)*i/(n||1),y+(Y-y)*i/(n||1),width,width)
}
function stamp(g,img,x,y,k=1){g.drawImage(img,Math.round(x-img.width*k/2),Math.round(y-img.height*k),Math.round(img.width*k),Math.round(img.height*k))}
const pinePal=[{A:'#226443',B:'#348c43',C:'#68ae43',D:'#a0ce4c'},{A:'#165840',B:'#217447',C:'#369344',D:'#62b948'},{A:'#225349',B:'#197256',C:'#389958',D:'#68b856'},{A:'#496635',B:'#729131',C:'#abc43c',D:'#d3e757'},{A:'#385e6e',B:'#51877c',C:'#bfdeda',D:'#fbfff1'}]
const forest=pinePal.map(p=>[Ink.canvas(['    C','   DCB','  DCCBB','  CCBBBA',' DCBBBBA','   CBBA','  CCBBBA',' DCCBBBA',' CCBBBAAA','CBBBBAAAA','  AAaAA','    a'],p,false),Ink.canvas(['   DDC','  DCCCB',' DCCCCBB',' DCCBCBBB','CCCBBBBBA','CCBBBBBAA',' BBBBBAAA','  AAAAAA','    a','    a'],p,false)])
const cactus=Ink.canvas(['   Gm','   nm',' G nm G',' n nm m',' mnnnnm','   nm','   mm'],{},false)
function peak(g,x,y,r,s,ice,desert){
 const h=Math.round(r*(.82+hash(s,x,y)*.52)),flip=hash(s,x+1,y)>.5?-1:1
 const p=desert?['#824531','#ac6040','#cc7b4c','#e79d55','#ffcc79']:['#414757','#5c6170','#82848a','#a5a399','#cfbf9e']
 const snow=['#667d9b','#84a3bd','#acccdc','#d7ecf1','#fffef5']
 for(let j=0;j<=h;j++){
  const t=j/h,x0=x+flip*(1-t)*r*.23,l=Math.round(x0-r*t*(1+.09*Math.sin(j*.7))),u=Math.round(x0+r*t*(.95+.12*Math.sin(j*.4)))
  const ridge=x0+(.22*Math.sin(j*.4)+.1)*j*.48+flip*2
  for(let i=l;i<=u;i++){
   let rel=(i-x0)/(j+1),q=hash(s,i,y+j)
   let f=noise(s+9,i+y-j*.35,j,3)-.5
   let iceLine=(ice?.56:.29)+.12*Math.sin(21*rel+j*.09)+f*.19
   let index=i<ridge?(rel<-.56?3:4):(rel<.38?1:2)
   if(Math.sin(rel*22+j*.11+f)>.42)index--
   if(f>.28&&index<4)index++
   if(j>h*.8&&q>.35)index=Math.max(0,index-1)
   let col=(t<iceLine?(i===u?snow[1]:snow[index]):(i===u||i===l?p[0]:p[index]))
   if(j<h-2||q>.24)box(g,col,i,y-h+j)
  }
 }
}
function distanceField(t){
 let d=Float32Array.from(t,a=>dry(a)?0:1000)
 for(let pass=0;pass<2;pass++)for(let m=0;m<N;m++){
  const i=pass?N-m-1:m,k=pass?-1:1,x=i%W
  if(!d[i]||x===0||x===W-1||i<W||i>=N-W)continue
  d[i]=Math.min(d[i],d[i-k]+1,d[i-k*W]+1,d[i-k*(W+1)]+1.414,d[i-k*(W-1)]+1.414)
 }
 return d
}
const sea='#196fa9'
function bake(w){
 const g=land.getContext('2d'),s=w.seed,t=w.t,D=distanceField(t);g.imageSmoothingEnabled=false
 const cleared=new Uint8Array(N)
 for(const c of w.cities)Sim.circle(c.x,c.y,6,i=>cleared[i]=1)
 const obj=[]
 ships=[]
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=id(x,y),a=t[i],q=hash(s,x,y),u=x*S,b=y*S,d=D[i],dryLand=dry(a)
  let n=noise(s+4,x,y,11)*.55+noise(s-3,x,y,4)*.25+noise(s+1,x,y,24)*.2
  let hue=clamp(Math.floor((n*.86+q*.14)*8)-1,0,5)
  let color
  if(!dryLand){
   let m=d+(noise(s+15,x,y,10)-.5)*Math.min(9,d*.58)+q*.48
   color=a===8?'#42bce1':a===1?'#39caca':m<1.48?'#90efe0':m<3.1?'#46d5ce':m<5.5?'#28bfc9':m<8.4?'#1ea5c4':m<13.5?'#178cb9':m<19?'#167fb3':m<27&&x>4&&x<W-4?'#1977af':sea
   box(g,color,u,b,S,S)
   if(d<1.2&&a!==8){
    const foam=(q>.5?'#d5fff0':'#aff4e6')
    if(dry(t[i-1]))box(g,foam,u,b,2,S)
    if(dry(t[i+1]))box(g,foam,u+2,b,2,S)
    if(dry(t[i-W]))box(g,foam,u,b,S,2)
    if(dry(t[i+W]))box(g,foam,u,b+2,S,2)
   }else if(q>.96&&a!==8){
    box(g,d>10?'#ffffff29':'#ffffff63',u,b,2+Math.floor(hash(s+4,x,y)*6))
    if(q>.991)box(g,'#ffffff40',u-3,b+2,3)
   }else if(q<.038)box(g,'#0a507321',u,b,5)
   if(d>6&&d<16&&q>.9973&&x>10&&x<350&&y>30&&y<179&&ships.every(a=>Math.hypot(x-a.x,y-a.y)>64))ships.push({x,y})
   continue
  }
  if(a===2)color=q<.23?'#f4d180':q>.92?'#fff0ac':'#ffe198'
  else if(a===6)color=['#acccdb','#b7d5e3','#c8e4e9','#d9eff0','#e3f2f0','#eff8f0'][hue]
  else if(a===5)color=y<60?'#bacdd0':y>138?'#cf965a':'#829056'
  else if(a===7)color=['#ebb15e','#f0bd63','#f2c769','#f4cc71','#f7d47d','#f9db86'][hue]
  else if(a===9)color=q<.56?'#846555':'#76564c'
  else color=(a===4?['#438642','#51943d','#62a53e','#74b443','#83bf42','#99ca46']:['#70ad43','#82bf43','#92cd49','#a5d950','#b6e05b','#c6e967'])[hue]
  box(g,color,u,b,S,S)
  if(!dry(t[i+W])&&t[i+W]!==8){box(g,'#c89855',u,b+S-1,S);box(g,'#ffe4a0',u,b+S-2,S)}
  else if((a===3||a===4)&&t[i+W]===2)box(g,'#75a441',u,b+S-1,S)
  if(q<.36)box(g,q<.16?'#fffdb33f':'#43672430',u+q*7,b+1,2)
  if(a===3&&q>.958){box(g,'#609d39',u,b,1,2);box(g,'#6aa939',u+2,b-1);box(g,q>.985?'#fff592':'#d4eb79',u,b-1)}
  if(a===7&&q>.955){box(g,'#e7a852',u,b,5);box(g,'#ffea9a',u+1,b-1,4)}
  if(w.zones[i]||cleared[i])continue
  if(a===5&&(q>.934||x%6===0&&y%6===0))obj.push([b,u,0,10+Math.floor(hash(s+22,x,y)*16),y<68,y>138])
  if((a===4&&q>.723)||(a===3&&q>.974)||(a===6&&q>.942)){
   let h=hash(s+2,x,y)
   obj.push([b+2,u,1,a===6?4:h>.96?3:h>.74?0:h>.29?1:2,y<62||q<.88?0:1,.72+hash(s+13,x,y)*.51])
  }
  if(a===7&&q<.009)obj.push([b,u,2])
 }
 for(let [b,u,type,a,c,e] of obj){
  if(type===0)peak(g,u,b,a,s,c,e)
  if(type===1){box(g,'#27482b50',u-4,b-3,10,3);stamp(g,forest[a][c],u,b,e)}
  if(type===2)stamp(g,cactus,u,b)
 }
 structures(w)
}

const castle=Ink.canvas(`
             yFFFF
             yFFff
             y
     y      FFF     y
    FFF    FfFff   FFF
   FFfff  FFFffff FFfff
   Fffff   swssg  Fffff
   wsSgg   swKsg  wsSgg
   wsKgg   swssg  wsKgg
   wsSgg  FFFFFff wsSgg
   gssjg FFfFFFFffgssjg
 sswsSggFFfFFFFFFffssSgg
 swgggsgsssssssgggggsgsg
 ssSgggjggsaaaagjgsgggsg
 sgKKggjsgabKKbajggKKjgg
 sgggggjsgabKKbajsjjjjgg
 gggjjjjggabKKbajjjjjjjj
`,{F:'#ff7151',f:'#b43631',S:'#c3c8c4',y:'#f5c763'})
const sail=Ink.canvas(`
       aRp
       a
      waS
     wwaSs
    wwwaSsg
   wwswaSsgg
  wwswwaSsssg
 wwwsswaSssss
    g  a  g
 abbcccccccbba
  abbbbbbbbba
   aaaaaaaa
`,{S:'#f6d58d'})
const hut=Ink.art.hut
function building(g,u,b,x,y,z,s){
 const q=hash(s,x,y)
 if(z===6){box(g,'#777578',u,b,4,4);box(g,'#d1c9ae',u+1,b+1,2,1);return}
 if(z===5){box(g,'#dfae43',u,b,4,4);box(g,'#a38432',u,b,1,4);return}
 if(z===7){box(g,'#69a54e',u,b,4,4);if(q<.3)stamp(g,forest[0][1],u,b+4,.68);return}
 if(q<.15)return
 let h=3+Math.floor(q*(z===2?24:z===1?12:7))
 box(g,'#374456',u,b-h+4,5,h)
 box(g,z===3?'#a76e51':z===4?'#efd7bf':z===1?'#9eaabd':'#7398b5',u,b-h+4,3,h-1)
 box(g,z===4?'#e4494e':'#e4e8e5',u,b-h+4,4,2)
 for(let j=3;j<h-2;j+=3)box(g,q<.65?'#e6d696':'#486982',u+1,b-h+4+j,2,1)
}
// Rebuild buildings and the night overlay only when their appearance changes.
let layout=''
function structures(w,daily=false){
 stampKey=''
 const key=w.cities.map(c=>[c.id,c.level,!!c.z,!!total(c),c.age>1,c.level===5?0:Math.min(13,Math.floor(total(c)/350))].join(',')).join('|')
 if(daily&&key===layout)return
 layout=key;backdropKey=''
 const g=layer.getContext('2d');g.imageSmoothingEnabled=false
 g.clearRect(0,0,layer.width,layer.height);lights=[]
 if(view.roads){
  for(let c of w.cities){
   let b=w.cities.filter(d=>d.id<c.id&&Sim.dist(c,d)<92).sort((a,b)=>Sim.dist(a,c)-Sim.dist(b,c))[0]
   if(!b)continue
   let len=Sim.dist(b,c)*S
   for(let i=0;i<len;i++){
    let k=i/len,x=Math.round((c.x+(b.x-c.x)*k)*S),y=Math.round((c.y+(b.y-c.y)*k)*S+Math.sin(k*13)*6)
    if(dry(w.t[id(x>>2,y>>2)])&&i%5<4)box(g,'#b38345',x,y,2,2)
   }
  }
 }
 if(view.zoning)for(let k=0;k<N;k++){
  let z=w.zones[k];if(!z)continue
  let x=k%W,y=Math.floor(k/W);building(g,x*S,y*S,x,y,z,w.seed)
 }
 for(let c of w.cities){
  let x=c.x*S+2,y=c.y*S+2
  if(total(c)&&!c.z){
   if(c.level===5&&view.zoning){
    Sim.circle(c.x,c.y,12,(i,a,b)=>{if([1,2,4].includes(w.zones[i])&&hash(39,a,b)>.53)lights.push([a*S+1,b*S])})
   }else lights.push([x,y-7],[x-6,y-9],[x+7,y-9])
  }
  if(c.level===5&&view.zoning&&w.zones[id(c.x,c.y)])continue
  if(!total(c)&&c.age>1){box(g,'#62514c',x-6,y-3,12,5);continue}
  let count=Math.min(13,2+c.level*2+Math.floor(total(c)/350))
  for(let n=0;n<count;n++){
   let a=n*2.4,r=15+hash(c.id,n,3)*20,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r*.67
   if(!dry(w.t[id(Math.floor(X/S),Math.floor(Y/S))]))continue
   line(g,'#e4bc72',x,y,X,Y,2)
   if(n%3===1){box(g,'#a88234',X-5,Y-4,11,8);for(let i=0;i<4;i++)box(g,'#efc644',X-4+2*i,Y-3,1,6)}
   else stamp(g,hut,X,Y+3,.65+hash(c.id,n,5)*.37)
  }
  box(g,'#5c622e83',x-12,y-1,27,6)
  if(c.level<2)stamp(g,hut,x,y+1,1.2)
  else stamp(g,castle,x,y+1,c.level===2?1.05:1.38)
 }
 const ng=night.getContext('2d')
 ng.clearRect(0,0,night.width,night.height)
 for(const c of w.cities)if(total(c)&&!c.z){
  const glow=ng.createRadialGradient(c.x*S,c.y*S,0,c.x*S,c.y*S,c.level===5?58:39)
  glow.addColorStop(0,'#ffbe6252');glow.addColorStop(1,'#ffac4200')
  ng.fillStyle=glow;ng.fillRect(c.x*S-60,c.y*S-60,120,120)
 }
 for(const [a,b] of lights)box(ng,'#ffe98d',a,b,2,2)
}
function cloud(s){
 let can=surface(94,36),g=can.getContext('2d')
 for(let i=0;i<8;i++){
  let x=13+i*9,h=5+Math.floor(hash(s,i,4)*10)+Math.round(Math.sin(i*.46)*11)
  for(let j=0;j<h;j+=2){
   let l=Math.round(11*Math.sqrt(1-(j/h)**2))
   box(g,j<3?'#afcfe1':j<7?'#d3e9f0':'#fffef6',x-l,27-j,2*l,3)
  }
 }
 return can
}
const clouds=Array.from({length:6},(_,i)=>cloud(829+i*23))
const shadows=clouds.map(img=>{
 const shade=surface(img.width,img.height),g=shade.getContext('2d')
 g.drawImage(img,0,0);g.globalCompositeOperation='source-in'
 g.fillStyle='#151d28';g.fillRect(0,0,img.width,img.height)
 return shade
})
function drawPeople(c,color,time){
 const n=Math.min(12,Math.ceil(total(c)/108)+1)
 for(let j=0;j<n&&total(c);j++){
  let h=hash(c.id,j,14),k=time*.25+h*24
  let x=c.x*S+Math.sin(k)*28+Math.cos(9*h)*15,y=c.y*S+Math.cos(k*.76)*20+Math.sin(7*h)*13
  box(ctx,'#293136',x,y,3,4);box(ctx,color,x,y+1,2,2);box(ctx,'#ffe1aa',x,y-1,2,2)
 }
}
function label(w,c,time,ctx){
 const living=total(c),alarm=!!(c.z||c.effects.length)
 const state=Sim.C.nation(w,c.country)
 const color=alarm?'#ff8066':!living?'#d9e3ed':state?.color||w.races[dominant(c)].color
 const k=clamp(v.scale/4,.85,1.22),[sx,sy]=screen(c.x,c.y),s=clamp(Math.round(k*14),12,17)
 let x=Math.round(sx),y=Math.round(sy-(c.level===5?18:c.level>=2?11:7)*v.scale-14)
 if(y<7||y>v.height-7||x<0||x>v.width)return
 ctx.font='bold '+s+'px "Microsoft YaHei",sans-serif'
 const text=(view.territory&&state?state.name.slice(0,5)+' · ':'')+c.name.slice(0,10),u=ctx.measureText(text).width
 const pop=alarm? (c.z?'☣ '+c.z:'!') :living.toLocaleString('en-US')
 ctx.font='bold '+(s-1)+'px Arial'
 const len=ctx.measureText(pop).width,A=Math.round((len+u+44)/2),h=14
 if(banners.some(b=>Math.abs(x-b.x)<A+b.A+3&&Math.abs(y-b.y)<31))return
 banners.push({x,y,A,c})
 ctx.save();ctx.translate(x,y)
 ctx.shadowColor='#0f182887';ctx.shadowOffsetY=2;ctx.shadowBlur=3
 ctx.beginPath();ctx.roundRect(-A,-h,A*2,h*2,6);ctx.fillStyle='#162133ed';ctx.fill()
 ctx.shadowColor='transparent';ctx.lineWidth=1.5;ctx.strokeStyle=color;ctx.stroke()
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-5,h);ctx.lineTo(0,h+5);ctx.lineTo(5,h);ctx.fill()
 let left=-A+9
 if(state?.capital===c.id){ctx.drawImage(Ink.art.crown,left-3,-8,18,16)}else{box(ctx,'#f7ebba',left,-6,1.5,13);box(ctx,color,left+1,-6,10,7);box(ctx,color,left+8,-4,5,6);box(ctx,'#ffffff80',left+1,-6,7)}
 ctx.textBaseline='middle';ctx.fillStyle='#fffdf1';ctx.font='bold '+s+'px "Microsoft YaHei",sans-serif';ctx.fillText(text,left+19,1)
 ctx.fillStyle=color;ctx.font='bold '+(s-1)+'px Arial';ctx.fillText(pop,A-len-9,1);ctx.restore()
}
const captions=document.querySelector('#labels')
let stampKey=''
function drawLabels(w,time){
 // The sky tint and city lights change only at dawn, dusk or moonrise.
 let tint='',dark=false
 if(view.cycle){
  const hr=(w.hour-w.law.rise+24)%24
  dark=!Sim.visible(w,'sun')
  if(dark)tint=Sim.visible(w,'moon')?'#10194e58':'#0a123a7d'
  else if((hr<1||hr>w.law.sun-1)&&w.law.sun<24)tint='#ff944820'
 }
 const key=[v.width,v.height,v.ratio,cam.x,cam.y,cam.z,view.labels,view.territory,tint,w.day,w.cities.length].join('/')
 if(key!==stampKey){
  if(captions.width!==root.width||captions.height!==root.height){
   captions.width=root.width;captions.height=root.height
  }
  const g=captions.getContext('2d')
  g.setTransform(v.ratio,0,0,v.ratio,0,0);g.clearRect(0,0,v.width,v.height);g.imageSmoothingEnabled=false
  banners=[]
  if(tint){g.fillStyle=tint;g.fillRect(0,0,v.width,v.height)}
  if(dark&&!view.light){
   const [x,y]=screen(0,0),k=v.scale/S
   g.save();g.translate(x,y);g.scale(k,k);g.drawImage(night,0,0);g.restore()
  }
  if(view.labels)for(const c of w.cities)label(w,c,time,g)
  stampKey=key
 }
}
// Static terrain, roads and city blocks are retained between camera changes.
function paintBase(ctx){
 const [x,y]=screen(0,0),k=v.scale/S
 ctx.fillStyle=sea;ctx.fillRect(0,0,v.width,v.height)
 ctx.save();ctx.translate(x,y);ctx.scale(k,k)
 ctx.drawImage(land,0,0)
 if(x>0||y>0||x+W*v.scale<v.width||y+H*v.scale<v.height){
  for(let i=0;i<430;i++){
   let dx=(hash(15,i,2)*v.width-x)/k,dy=(hash(24,i,3)*v.height-y)/k
   if(dx<0||dx>W*S||dy<0||dy>H*S)box(ctx,'#ffffff29',dx,dy,5)
  }
 }
 ctx.drawImage(layer,0,0)
 ctx.restore()
}
function draw(w,time,ambient){
 const key=cam.x+'/'+cam.y+'/'+cam.z
 if(key!==backdropKey){paintBase(background);backdropKey=key}
 const [x,y]=screen(0,0),k=v.scale/S
 ctx.clearRect(0,0,v.width,v.height)
 ctx.save();ctx.translate(x,y);ctx.scale(k,k)
 if(!view.light)for(let i=0;i<280;i++){
  let a=Math.floor(hash(w.seed,i,4)*W),b=Math.floor(hash(w.seed,i,8)*H),p=(ambient*.38+hash(7,i,4))%1
  if(!w.t[id(a,b)]&&p<.45){box(ctx,'#c6ffff85',a*S+p*8,b*S,4);box(ctx,'#e2ffff63',a*S-2+p*8,b*S+1,2)}
 }
 if(view.territory)for(let c of w.cities){
  let a=Sim.C.nation(w,c.country)?.color||'#bfc7d4';ctx.fillStyle=a+'4a';ctx.strokeStyle=a;ctx.lineWidth=1.5
  ctx.beginPath();ctx.arc(c.x*S,c.y*S,(13+c.level*2)*S,0,Math.PI*2);ctx.fill();ctx.stroke()
 }
 for(const r of Object.values(w.civ.pairs)){
  if(r.status!=='交战'&&(!view.territory||!['同盟','通商'].includes(r.status)))continue
  const a=Sim.C.cap(w,Sim.C.nation(w,r.a)),b=Sim.C.cap(w,Sim.C.nation(w,r.b))
  if(!a||!b)continue
  const war=r.status==='交战'
  ctx.save();ctx.beginPath();ctx.moveTo(a.x*S,a.y*S);ctx.lineTo(b.x*S,b.y*S)
  ctx.lineWidth=4;ctx.strokeStyle='#15223888';ctx.stroke()
  ctx.setLineDash([7,5]);ctx.lineDashOffset=-time*4;ctx.lineWidth=2.5
  ctx.strokeStyle=war?'#ff594b':r.status==='通商'?'#ffdf79':'#68ffe0';ctx.stroke()
  if(war)stamp(ctx,Ink.art.sword,(a.x+b.x)*S/2,(a.y+b.y)*S/2+8,1.5)
  ctx.restore()
 }
 if(w.law.trade&&w.cities.some(c=>c.level>=1&&total(c)))for(const p of ships){
  let u=p.x*S+Math.sin(time*.11+p.y)*10,b=p.y*S+Math.sin(ambient*1.3+p.x)
  box(ctx,'#a3f5f2',u-10,b,16);box(ctx,'#a3f5f2',u-15,b+2,7);stamp(ctx,sail,u,b,1.1)
 }
 for(let c of w.cities){
  const px=x+c.x*v.scale,py=y+c.y*v.scale,pad=60*k
  if(px<-pad||py<-pad||px>v.width+pad||py>v.height+pad)continue
  if(v.scale>(view.light?5:2.6))drawPeople(c,w.races[dominant(c)].color,time)
  if(c.effects.length||c.z){
   const x=c.x*S,y=c.y*S
   let grad=ctx.createRadialGradient(x,y,0,x,y,55);grad.addColorStop(0,c.z?'#94ec33aa':'#fb492bbd');grad.addColorStop(1,'#cf321700')
   ctx.fillStyle=grad;ctx.fillRect(x-55,y-55,110,110)
   for(let j=0;j<13;j++)box(ctx,c.z?'#4c6613':'#ff6e33',x+Math.sin(5*j+time)*27,y+Math.cos(11*j+time)*18,3,4)
  }
 }
 if(view.clouds&&!view.light){
  const spots=[[22,42],[198,39],[331,142],[127,160],[47,182],[319,33]]
  spots.forEach(([a,b],i)=>{
   const px=((a+ambient*(.46+i*.068)+28)%(W+56)-28)*S,py=b*S
   const size=[1.25,.78,1.2,.67,1.1,1.42][i]
   ctx.globalAlpha=.16;stamp(ctx,shadows[i],px+9,py+17,size)
   ctx.globalAlpha=.89;stamp(ctx,clouds[i],px,py,size)
  })
  ctx.globalAlpha=1
 }
 ctx.restore()
 drawLabels(w,time)
 if(cursor){
  let [cx,cy]=screen(cursor.x+.5,cursor.y+.5)
  ctx.beginPath();ctx.arc(cx,cy,Math.max(5,(cursor.r+.5)*v.scale),0,Math.PI*2)
  ctx.fillStyle='#ffe9a733';ctx.fill();ctx.strokeStyle='#202a3f';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle='#fff5d3';ctx.lineWidth=1.5;ctx.stroke()
 }
 for(let a of floating){let dt=(performance.now()-a.start)/1000,[px,py]=screen(a.x,a.y);ctx.save();ctx.globalAlpha=clamp(1-dt/1.3,0,1);ctx.strokeStyle=a.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(px,py,4+dt*42,0,Math.PI*2);ctx.stroke();ctx.restore()}
 floating=floating.filter(a=>performance.now()-a.start<1300)
}
function flash(x,y,color='#fff099'){floating.push({x,y,color,start:performance.now()})}
function banner(x,y){return banners.find(a=>Math.abs(x-a.x)<a.A&&Math.abs(y-a.y)<16)?.c}
function pointer(p){cursor=p}
// Give immediate paint feedback. Rebuild the coastline and scenery when the stroke ends.
function dab(x,y,color){backdropKey='';box(land.getContext('2d'),color,x*S,y*S,S,S)}
return {root,cam,v,view,resize,pan,zoom,center,world,bake,structures,draw,banner,flash,pointer,dab}
})()
