/* Small hand-drawn sprites. One letter is one pixel. */
const Ink=(()=>{
const colors={K:'#151f36',k:'#2e394d',w:'#fffce6',s:'#dcecf6',g:'#9ab1c9',j:'#586984',a:'#754536',b:'#a25b32',c:'#da8733',d:'#ffbc37',e:'#ffe46b',f:'#fff6a1',r:'#bb333d',R:'#ff5b45',p:'#ff9870',v:'#6639b3',V:'#a766fa',l:'#dbabff',u:'#2456a2',B:'#318bd9',C:'#61d6ff',t:'#93f5ff',m:'#166d59',n:'#339346',G:'#79c941',L:'#c3ea57',o:'#2a4c6a'}
const sprites={
crown:`
        f
       efe
 e      d      e
efe    ded    efe
 de   deeed   ed
 ded defefed ded
 deeeedCdeeeeeed
 cdeedCBCdeeeedc
  deedCBCdeeedc
  cdeedCdeeeedc
  cdddddddddddc
  ccccccccccccc
  eeedeeeedeeee
  dRrddCBdddRrd
  bcccccccccccb
`,
sword:`
            ww
           wsg
          wsg
         wsg
        wsg
       wsg
  e   wsg
   d wsg
   cdsg
    ed
   ae c
  aa   e
 de
`,
globe:`
             d
            de
         d  ddd
      eeeeeee
    eeCCCCCBdee
   eeBCCCCCGBBde
   eBCGGCCGGGgBe
  eBCGLGGGGGGBBge d
  eCGLGnGGnBBBBueed
  eBGGnnGBBBBddee d
  eBBnnBBddeefju  e
 eeddddeeeeguuud d
deeeeedgBBnGgue d
ed  deuuugnuued
d   deeeuuued
     d deeee
     e
`,
sun:`
       e
  d    e    d
   d  ddd  d
     deeed
   deefffee d
   defeefeed
d deffeefeed dd
   deeeeedcd
   deeeeddcd
    dddddcd
   d  dcd  d
  d    d    d
       d
`,
moon:`
     ee
   defe
  defd
 deeed
 deeed
 eeed      e
 eeedd    efe
 deeed     e
 deeeed     d
  deeeeddddd
   deeeeeec
    ddccc
`,
eye:`
     dddddd
   ddeeffeedc
  deeoouuuuedc
  deoCttCCBuec
 deoCwwtCBBuuec
 deoCwtCBBuouec
 deoCCCCBuoojec
 ceoBBBuuuoogdc
  cdouuuooojdc
  cddeojjjjdc
   ccdeeeedcc
     ccccccdde
           adcc
            abrra
             abppa
              abbba
               aded
                ac
`,
land:`
           w
          wws
         wwswg
     s  wwwssg
    wws wwsssgg
   wwwswwwgsjgg
   wssgsggjgjjjg
  gsggggjggjjjjj
  gggjgjjjgjjkjjg
 ggGjngjjjgjGjjnj
 gGLGGjnjGLLLGnng
 GLGLGGLGLGGGGGLGn
LLGGnGGGLGGGnGGGnn
 nnnnbnnGnnbnnnnb
  abbcbbnbbcbcba
    abbccbbbba
       aaaa
`,
race:`
       RRRRRR
      RppRRrrR
      RRRr  rr
      rr     r
     dddddd
   sswwsssgg
  sswwsssgggg
  swssssgggggj
  swsgggggjjjj
 sswsssdggggggj
 gggjjjdjjjjggg
  gKCCKdKCCKgj
  ggKKKdjKKggj
  sggKgggKgggj
  sggKgggKgggj
  jgsggggggjj
    jggsgjj
      jgj
`,
city:`
        rRRR
        aRRpR
        a
       Rpr
      RpRrr
     RpRRrrr
  R   swsgg   R
 Rpr  sgKgg  Rpr
RpRrr swwgg RpRrr
RRrrrswwssggrRrrr
 swggswsKsggjwsg
 sKggswwssggjKsg
 swgswsswsgggwsg
 swgggdcccdgjwsg
 vvvggbababgjvvv
 sjsgjbababjgjsg
 gggjjbaaaajjjgg
`,
book:`
           e
       dd eeede
      dllV e  d
    dllVVVlee dc
  dllVVVVVVVlddc
 dlVVVVVeVVVvVda
 dlVVVVeweVvvVda
 dvVVVeeteevvvd
 dvvVVVewevvvdja
 advvVVVevvvdjwa
  advvVVvvvdjwga
   advvvvvdjwgga
    advvvdjwggva
     adddjwggva
      avawggva
       avggva
        avva
         aa
`,
risk:`
     jg  gj
   ggssggjjjg
  jgggjggggjjj
    jjkkRjjj
  R   prr   R
     RderR
   jRdeedRj
   gRdeddRkj
  gjRddrddRj
  gjRdrkRdrjj
 gjRdrgjRdrkkj
 ggRdrgjjRdrjkj
gjRdrjjkjRdrkkj
gjrrgjjkjjRrjjkk
jjjjjkkkjjjjkkkk
`,
magic:`
       f
       f
  C   de    C
  t  dfed  t
    defted
 dddefwtfeddd
  deffwtffed
    defted    e
  t  dedc    efe
 C   dec      e
     djv
    djv
   djv  t
  djv  CtC
 djv    t
 de
`,
people:`
      eee
     effed
  gg effed gg
 gssgdeed gssg
 gssg    gssg
  gg deed gg
 gsgdeeeedgsg
jggdeeeeedgggj
jggdeddcddgggj
   ddddddc
`,
flag:`
  e
  bRRRR   p
  bRpRRRRRR
  bRRRRRRrr
  bRRRRrrrr
  brrr Rrrr
  b      rr
  b
  b
  b
 ggg
`,
hut:`
      R
     RpR
    RpRRr   j
   RpRRrrr gg
  RpRRRrrrrgj
 RpRRRrrrrrrr
RRRRrrrrrrrrrr
 aswwssgggsga
 asuuscbbbsga
 asuuscbbbsga
 aggggbbabgga
`,
tree:`
    L
   LLG
  LGGGn
  GGnnn
 LGGGnnn
LGGGnnnnm
  Gnnmm
 Gnnnnmm
Gnnnnmmmm
   aba
   aba
`,
scroll:`
    deeeeeeec
   ewfffffwdd
  dwffffwfebb
  dffccccfe
  dfffffffe
  dffcccffe
  dfffffffe
  dffccccfe
  dfffffffe
 deeeeeeeed
ewfffffffcd
 dbbbbbbba
`
}
function canvas(rows,pal={},stroke=true){
 if(typeof rows==='string')rows=rows.trimEnd().replace(/^\n/,'').split('\n')
 const can=document.createElement('canvas');can.width=Math.max(...rows.map(s=>s.length))+2;can.height=rows.length+2
 const ct=can.getContext('2d')
 for(let pass=stroke?0:1;pass<=1;pass++)rows.forEach((line,y)=>[...line].forEach((ch,x)=>{
  if(ch===' '||ch==='.')return
  ct.fillStyle=pass?(pal[ch]||colors[ch]):'#172235'
  ct.fillRect(x+pass,y+pass,pass?1:3,pass?1:3)
 }))
 return can
}
const art=Object.fromEntries(Object.entries(sprites).map(([k,v])=>[k,canvas(v)]))
const urls=Object.fromEntries(Object.entries(art).map(([k,v])=>[k,v.toDataURL()]))
function icon(k,size=22){return '<img alt="" class="pixel" draggable="false" width="'+size+'" height="'+size+'" src="'+urls[k]+'">'}
return {canvas,art,icon}
})()
