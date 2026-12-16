import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {clockRate,advanceClock,edgeBuffer} from '../../runtime.mjs'
import {desk,scenes,config,patterns,engines,worlds,feels,levels,targets} from './harness.mjs'
import {makeDemo} from '../lens.mjs'
import {explainFeel,firstStep,controlScheme} from '../guidance.mjs'
import {decisionFor} from '../tips.mjs'

const seeds=[1,5000,9999],tempos=['standard','steady','quick','relaxed','watch','think','strike']
const evidence={synthetic:true,worlds,feels,levels,targets,seeds,tempos,rows:{}}
function observe(c){
  const demo=makeDemo(c),scene=scenes[c.engine](c),buf=edgeBuffer()
  const trace=[],keys=['left','right','up','down','action']
  let debt=0
  const start=scene.snapshot()
  assert.doesNotMatch(demo.metric(start),/NaN|undefined/)
  assert.ok(!explainFeel(c).label.includes('暂无'))
  for(let t=0;t<demo.frames;t++){
    const k=demo.keys(t)
    const bits=keys.reduce((n,key,i)=>n|(k[key]?1<<i:0),0)
    buf.push(bits)
    debt=advanceClock(debt,clockRate(c,!!bits,0)/60,dt=>{
      const v=buf.take()
      scene.step(dt,Object.fromEntries(keys.map((key,i)=>[key,!!(v&(1<<i))])))
    })
    const s=scene.snapshot()
    assert.equal(s.status,'playing')
    assert.equal(s.score,0)
    if(c.engine==='deduce'){assert.equal(s.errors,0);assert.deepEqual(s.proof,[-1,-1])}
    trace.push(demo.metric(s))
  }
  if(c.engine==='dispatch')assert.equal(scene.snapshot().dispatches,1)
  return trace
}
for(const engine of engines)for(const pattern of patterns){
  const row=evidence.rows[engine+'.'+pattern]={wins:0,taps:0,keys:0,replays:0,maxTick:0,clips:0,worldChecks:0,differentEnds:0}
  for(const difficulty of levels)for(const target of targets)for(const seed of seeds)for(const feel of feels){
    let input=null
    for(const world of worlds){
      const c=config(engine,pattern,{world,difficulty,feel,seed,target})
      assert.ok(firstStep(c)&&controlScheme(c)[2]&&decisionFor(c)?.alternative)
      const d=desk(c),s=d.finish()
      assert.equal(s.score,target)
      assert.equal(s.misses??s.errors,0)
      assert.equal(d.a.pending(),false)
      if(engine==='deduce')assert.equal(d.taps.length,3*target)
      if(input)assert.deepEqual(d.keys,input)
      input=d.keys
      d.replay()
      row.wins++;row.replays++;row.keys+=d.keys.length;row.taps+=d.taps.length
      row.maxTick=Math.max(row.maxTick,s.tick)
    }
  }
  for(const difficulty of levels)for(const tempo of tempos){
    const ends=[]
    for(const feel of feels){
      let ref
      for(const world of worlds){
        const c=config(engine,pattern,{world,difficulty,feel,tempo})
        const trace=observe(c)
        if(ref){assert.deepEqual(trace,ref);row.worldChecks++}
        ref=trace;row.clips++
      }
      ends.push(ref.at(-1))
    }
    assert.equal(new Set(ends).size,3,JSON.stringify({engine,pattern,difficulty,tempo,ends}))
    row.differentEnds++
    if(difficulty==='normal'&&tempo==='steady')row.sampleEnds=ends
  }
  console.log(engine,pattern,row.wins,row.replays,row.clips,row.sampleEnds.join(' / '))
}
const file=new URL('../evidence/matrix.json',import.meta.url)
if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(evidence,null,2)+'\n')
else assert.deepEqual(evidence,JSON.parse(await readFile(file,'utf8')))
