// Run with node benchmark.js or call measure(Sim) after loading the game engines.
function measure(S){
 const results=[]
 for(const population of [1000,10000,100000,200000]){
  const w=S.create({mode:'modern',count:0,type:'ocean',law:{birth:0,expansion:false,harvest:200}})
  w.t.fill(3)
  const start=performance.now()
  for(let k=0;k<40;k++){
   const x=23+(k%8)*44,y=22+Math.floor(k/8)*42
   S.found(w,x,y,k%4,population/40,true)
  }
  const created=performance.now()-start
  const times=[]
  for(let i=0;i<72;i++){
   const t=performance.now()
   S.advance(w,24)
   if(i>=8)times.push(performance.now()-t)
  }
  times.sort((a,b)=>a-b)
  const a=performance.now(),snap=S.snapshot(w),b=performance.now(),json=S.encode(w),c=performance.now()
  const restored=S.decode(snap),d=performance.now()
  if(S.metrics(restored).total!==S.metrics(w).total)throw Error('snapshot failed')
  const v=x=>Math.round(x*100)/100
  results.push({population,remaining:S.metrics(w).total,setupMs:v(created),p50Ms:v(times[31]),p95Ms:v(times[60]),maxMs:v(times[63]),
    snapshotMs:v(b-a),restoreMs:v(d-c),jsonMs:v(c-b),snapshotMB:v(snap.bytes/1e6),jsonMB:v(new TextEncoder().encode(json).length/1e6)})
 }
 return results
}
if(typeof module!=='undefined')console.table(measure(require('./dist/engine.js')))
