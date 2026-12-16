// 编辑初筛，可对后续接入 sourceCatalog 的原片复用。只修改一个按键步，观察真实状态差异。
// 这里只生成内部勘景记录。最终双片可有多次决策，由 takes.mjs 明确记录并另行核验。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {openSource,sourceCatalog,decode,hash,root,hz} from './source.mjs'
import {stories} from './manifest.mjs'

const indicators=['score','hp','lives','misses','retries','repairs','clues','revisions','earned','combo',
  'coins','money','level','stars','fruits','stamina','shield','wind','gold','visited','fuel','cut','faded',
  'population','homes','crystals','double','event','verdict','reason','phase','aligned','gateIndex']
function observed(s){
  const out={}
  for(const k of indicators)if(['number','string','boolean'].includes(typeof s[k])){
    out[k]=typeof s[k]==='number'?Math.round(s[k]*10)/10:s[k]
  }
  if(s.land)out.landCount=s.land.length
  if(s.shadow)out.shadowCount=s.shadow.length
  return out
}
function alternatives(mask){
  const axis=mask&15
  const inverse=((mask&1)<<1)|((mask&2)>>1)|((mask&4)<<1)|((mask&8)>>1)|(mask&16)
  return [...new Set([inverse,mask^16,axis?16:1,axis?0:2])].filter(x=>x!==mask)
}
export async function screen(id){
  const {source,t,at,masks}=await openSource(id)
  const frames=[],edges=[],direct=at(0).scene
  for(let f=0;f<t.frames;f++){
    const tick=t.firstTick+2*f
    const s=direct.snapshot()
    const valid=s.status==='playing'&&s.score>0
    if(valid){
      frames.push(f)
      for(const k of [tick,tick+1]){
        if(masks[k]!==undefined&&masks[k]!==masks[k-1]&&k+1<=t.lastTick)edges.push({frame:f,index:k})
      }
    }
    if(f+1<t.frames){
      direct.step(1/hz,decode(masks[tick]))
      direct.step(1/hz,decode(masks[tick+1]))
    }
  }
  let suggestion=null,quality=-1,trials=0
  const count=Math.min(8,edges.length)
  for(let j=0;j<count;j++){
    const {frame,index}=edges[Math.floor((j+.5)*edges.length/count)]
    const start=Math.max(frames[0],frame-9)
    const {tick,scene}=at(start)
    const sample=scene.snapshot()
    assert.ok(sample.status==='playing'&&sample.score>0)
    const end=Math.min(index+60,masks.length)
    const run=key=>{
      const lane=at(start).scene
      assert.deepEqual(lane.snapshot(),sample)
      for(let i=tick;i<end;i++){
        lane.step(1/hz,decode(i===index?key:masks[i]))
        if(lane.snapshot().status!=='playing')return null
      }
      return observed(lane.snapshot())
    }
    const a=run(masks[index])
    if(!a)continue
    for(const key of alternatives(masks[index])){
      const b=run(key)
      trials++
      if(!b)continue
      const changed=Object.keys(a).filter(k=>k in b&&a[k]!==b[k])
      if(!changed.length)continue
      const priority=changed.reduce((sum,k)=>sum+(['score','lives','hp','clues','landCount','population'].includes(k)?3:1),0)
      if(priority<=quality)continue
      quality=priority
      suggestion={frame:start,tick,inputStep:index+1-tick,original:masks[index],alternative:key,
        durationTicks:end-tick,changes:Object.fromEntries(changed.map(k=>[k,[a[k],b[k]]]))}
    }
  }
  return {id,engine:source.config.engine,frames:t.frames,playableScoredFrames:frames.length,
    inputEdges:edges.length,trials,suggestion,selected:stories.some(s=>s.id===id),timelineHash:source.timelineHash}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
const rows=[]
for(const id of sourceCatalog.keys())rows.push(await screen(id))
const report={kind:'internal-screen',inputHz:hz,total:rows.length,shotsWithSignal:rows.filter(r=>r.suggestion).length,
  selected:rows.filter(r=>r.selected).length,comparisons:rows.reduce((n,r)=>n+r.trials,0),rows}
assert.ok(rows.every(r=>r.playableScoredFrames>0))
if(process.argv.includes('--save'))writeFileSync(root('./screen.json'),JSON.stringify(report,null,2)+'\n')
console.log('PASS',report.total,'sources',report.comparisons,'single-step changes',report.shotsWithSignal,'with signals',report.selected,'edited pairs',hash(rows).slice(0,12))
}
