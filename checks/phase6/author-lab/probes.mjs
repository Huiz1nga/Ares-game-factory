import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {frozen} from './lock.mjs'
const tag=process.argv[2]||'third'
assert.match(tag,/^[a-z0-9-]+$/)
const file=f=>new URL(f,import.meta.url)
const read=f=>JSON.parse(readFileSync(file(f)))
const run=read('run-'+tag+'.json')
assert.deepEqual(run.frozen,frozen)
const root=new URL('../../../',import.meta.url)
const proofs=[]
function check(path){
  assert.ok(/^(studio|production)\//.test(path)&&/^[a-z0-9.\/-]+$/.test(path)&&!path.includes('..'))
  assert.equal(run.modules[path],createHash('sha256').update(readFileSync(new URL(path,root))).digest('hex'),'探测组件已变化')
}
check('studio/forge/finish.mjs')
check('production/goals/index.mjs')
const {decorate}=await import('../../../studio/forge/finish.mjs')
const {wrapGoal}=await import('../../../production/goals/index.mjs')
const step=(s,key,n=1,r=0)=>{
 for(let j=0;j<n+r;j++)s.step(1/60,key&&j<n?{[key]:true}:{})
 return s.snapshot()
}
for(const row of run.rows){
 const x=row.clicked
 if(!x?.config)continue
 const {engine,pattern}=x.config
 if(!['circuit','deduce'].includes(engine)&&x.check!=='踩排除项')continue
 const path='production/forge/'+engine+'/index.mjs'
 check(path)
 const factory=decorate(wrapGoal((await import('../../../'+path)).createScene))
 const play=()=>factory(x.config)
 const s=play()
 const a=s.snapshot()
 const info={n:row.n,rule:engine+'.'+pattern}
 if(x.check==='踩排除项'){
   if(engine==='fly'||engine==='drive'){
     const b=step(s,engine==='drive'?'right':'up',20)
     const fields=engine==='drive'?['offset','distance']:['y','z']
     info.readings=fields.map(key=>[key,a[key],b[key]])
   }else if(engine==='pulse'&&pattern==='switch'){
     info.readings=['action',a.next.key,a.next.key==='left'?'right':'left'].map(k=>{
       const scene=play()
       step(scene,null,a.next.ticksUntil-1)
       const b=step(scene,k,1,8)
       return [k,b.last,b.hits,b.misses]
     })
   }else if(engine==='merge'&&pattern==='sweep'){
     const pick=step(s,'action',1,7)
     step(s,a.y+1<a.rows?'down':'up',1,7)
     const b=step(s,'action',1,7)
     info.readings=[pick.hint,b.lastPick,b.event,b.cleared]
   }
 }else if(engine==='circuit'&&pattern==='switch'){
   const b=step(s,'action',1,12)
   info.readings=[a.cursor,a.tiles[a.cursor].partner].filter(i=>i>=0).map(i=>[i,a.tiles[i].ports,b.tiles[i].ports])
 }else if(engine==='deduce'&&pattern==='sweep'){
   const b=step(s,'right',1,12)
   info.readings=[a.prompt,a.notes,a.selected,b.selected]
 }
 if(info.readings)proofs.push(info)
}
const data={versionId:run.versionId,proofs}
const name='probes-'+tag+'.json'
if(process.argv.includes('--new'))writeFileSync(file(name),JSON.stringify(data,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(data,read(name))
console.log(proofs)

