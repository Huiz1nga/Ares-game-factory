// 用已保存的按键重新走当前版本，独立于浏览器采集。
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {samples} from '../tasting/launch.mjs'
import {tastings} from '../tasting/manifest.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../forge/runtime.mjs'

export const local=fileURLToPath(new URL('../../../.local/behind/',import.meta.url))
export const sha=d=>createHash('sha256').update(d).digest('hex')
const hash=x=>sha(JSON.stringify(x))
const recordings=JSON.parse(readFileSync(new URL('../tasting/replays.json',import.meta.url)))
const diff=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])).sort()
const expand=runs=>runs.flatMap(([mask,count])=>Array(count).fill(mask))
const decode=m=>Object.fromEntries(['left','right','up','down','action'].map((k,i)=>[k,!!(m&1<<i)]))
export async function replay(id){
  const ref=tastings.find(t=>t.id===id)
  const lanes=[],traces=[]
  const old=recordings.pairs.find(t=>t.id===id)
  for(const [i,side] of ['a','b'].entries()){
    const sample='t'+id.slice(-2)+side
    const source=samples.get(sample)
    const {ids,options}=ref[side]
    assert.deepEqual(source,{version:1,ids,options})
    assert.equal(new Set(ids).size,3)
    const p=readRecipe(source),c=p.config
    assert.equal(p.status,'ready')
    assert.deepEqual(p.missing,[])
    assert.deepEqual(p.tentative,[])
    assert.deepEqual(p.selections.map(s=>s.key),options.picks)
    assert.ok(p.selections.every(s=>s.proof.decision==='pass'&&['rule','dossier'].includes(s.mode)))
    assert.deepEqual(c,old.takes[i].recipe.applied)
    const video=old.takes[i].video
    assert.deepEqual(video.runs,old.takes[0].video.runs)
    const masks=expand(video.runs)
    assert.equal(masks.length,(ref.frames-1)*2)
    const {createScene}=await import('../../../production/forge/'+c.engine+'/index.mjs')
    const scene=createScene(c),edges=edgeBuffer()
    const trace=[scene.snapshot()],rates=[],keys=[],scores=[]
    let debt=0,award=0
    for(const m of masks){
      const prev=trace.at(-1)
      assert.equal(prev.status,'playing')
      edges.push(m)
      const rate=clockRate(c,!!m,award)
      rates.push(rate)
      award=Math.max(0,award-1000/60)
      debt=advanceClock(debt,rate/60,dt=>{
        const buttons=edges.take()
        keys.push(buttons)
        scene.step(dt,decode(buttons))
      })
      const state=scene.snapshot()
      if(state.score!==prev.score)scores.push([trace.length,state.score])
      if(state.score>prev.score)award=124
      trace.push(state)
    }
    assert.deepEqual(rates,expand(video.rates))
    assert.deepEqual(keys,expand(video.logical))
    assert.deepEqual(scores,video.scores)
    assert.equal(hash(trace),video.stateHash)
    traces.push(trace)
    lanes.push({sample,href:'/studio/forge/?sample='+sample,source,config:c,entry:{version:1,ids,options:p.options},
      name:ref[side].label,roles:p.rows.map((r,n)=>({id:r.id,title:r.title,key:p.selections[n].key,decision:p.selections[n].proof.decision})),
      rates:video.rates,ticks:keys.length,scores,stateHash:video.stateHash,
      checkpoints:[]})
  }
  const [a,b]=lanes,[x,y]=traces
  for(const path of [l=>l.source.ids,l=>l.source.options.picks])assert.deepEqual(diff(path(a),path(b)),[String(ref.index)])
  assert.deepEqual(diff(a.config,b.config),ref.index===1?['world']:a.config.tempo?['feel','tempo']:['feel'])
  let checkpoints
  if(ref.index===1){
    assert.deepEqual(x,y)
    assert.deepEqual(a.scores,[[366,1]])
    checkpoints=[0,128,330,365,366,398]
  }else if(a.config.tempo){
    assert.deepEqual([x[240].score,y[240].score,y[240].misses],[2,0,1])
    assert.deepEqual([a.ticks,b.ticks],[268,196])
    assert.equal(y[171].misses,0)
    assert.equal(y[172].misses,1)
    assert.deepEqual(a.scores,[[126,1],[222,2]])
    checkpoints=[0,126,172,222,240]
  }else{
    assert.equal(a.ticks,b.ticks)
    assert.ok(x[48].vx<0&&y[48].vx>0)
    assert.equal(y[92].cooldown.toFixed(2),'0.24')
    assert.ok(x[104].x<480&&y[104].x>600)
    assert.ok(x[93].dashes===2&&y[93].dashes===1&&y[93].cooldown>0)
    assert.deepEqual([x[240].score,y[240].score],[2,1])
    checkpoints=[0,44,48,92,93,104,179,240]
  }
  for(const [i,trace] of traces.entries())lanes[i].checkpoints=checkpoints.map(step=>({step,state:trace[step]}))
  return {id,role:ref.index,frames:ref.frames,runs:old.takes[0].video.runs,lanes}
}
