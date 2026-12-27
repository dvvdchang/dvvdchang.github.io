/* Only clone active rows. Keep light slot captions in a separate store. */
const Saves=(()=>{
 const captions=new Map()
 let db=null,ready=false,broken=false
 function open(){
  return new Promise((resolve,reject)=>{
   const r=indexedDB.open('genesis-residents',1)
   r.onupgradeneeded=()=>{
    r.result.createObjectStore('worlds')
    r.result.createObjectStore('labels')
   }
   r.onsuccess=()=>resolve(r.result)
   r.onerror=r.onblocked=()=>reject(r.error||Error('无法打开存档'))
  })
 }
 function get(store,key){
  return new Promise((resolve,reject)=>{
   const req=db.transaction(store).objectStore(store).get(key)
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
  })
 }
 const caption=world=>world.name+' · '+Sim.date(world)+' · '+fmt(metrics(world).total)+' 人'
 async function load(key){
  if(db&&captions.has(key))return Sim.decode(await get('worlds',key))
  const raw=read(key)
  return raw?Sim.decode(raw):null
 }
 async function init(){
  try{db=await open()}catch{}
  try{
   if(db)await Promise.all(['auto','backup','1','2','3'].map(async k=>{
    const label=await get('labels',k)
    if(label)captions.set(k,label)
   }))
   const world=await load('auto')
   if(world){w=world;play(false);redraw()}
   if(!db&&read('database'))throw Error('浏览器数据库不可用')
  }catch{
   broken=true;auto=false;message('自动存档未能载入，已暂停自动保存')
  }finally{ready=true}
 }
 function label(k){
  if(captions.has(k))return esc(captions.get(k))
  const raw=read(k)
  if(!raw)return ''
  try{return esc(caption(JSON.parse(raw)))}catch{return '无法读取'}
 }
 async function save(key){
  if(!ready||broken&&!db)return false
  try{
   if(!db)return write(key,Sim.encode(w))
   const snap=Sim.snapshot(w),label=caption(w)
   await new Promise((resolve,reject)=>{
    const txn=db.transaction(['worlds','labels'],'readwrite')
    txn.oncomplete=()=>resolve()
    txn.onabort=()=>reject(txn.error)
    txn.objectStore('worlds').put(snap,key)
    txn.objectStore('labels').put(label,key)
   })
   captions.set(key,label)
   write('database','1')
   return true
  }catch{return false}
 }
 return {init,label,load,save,get ready(){return ready}}
})()
