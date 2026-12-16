// 可选兼容性检查。仅读取同项目四个离散原型和它们的公开按键驱动，不依赖已录制的片段。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {replayTrace,selectHighlight} from './index.mjs'

const report=[]
for(const engine of ['story','workshop','circuit','tactics']){
  const {createScene}=await import('../../../production/forge/'+engine+'/index.mjs')
  const {makeDriver}=await import('../../../production/forge/'+engine+'/tests/replay.mjs')
  for(const pattern of ['sweep','switch','pulse']){
    const config={engine,pattern,world:'neon',feel:'flow',seed:42,target:5,difficulty:'normal'}
    const game=createScene(config),driver=makeDriver(config),runs=[]
    let t=0
    while(t<3600&&game.snapshot().status==='playing'){
      const input=driver(game.snapshot(),t)
      const mask=['left','right','up','down','action'].reduce((m,k,j)=>m|(input[k]?1<<j:0),0)
      if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
      else runs.push([mask,1])
      game.step(1/60,input)
      t++
    }
    const trace=replayTrace({config,runs,createScene})
    assert.deepEqual(trace.states.at(-1),game.snapshot())
    const result=selectHighlight(trace)
    const row={engine,pattern,ticks:t,status:game.snapshot().status,ok:result.ok}
    if(result.ok){
      const {cut,takeover,peak}=result
      const s=trace.states[takeover.tick]
      assert.equal(trace.masks[takeover.tick-1],0)
      assert.equal(s.status,'playing')
      assert.equal(trace.states[cut.lastTick].status,'playing')
      assert.ok(s.score>0)
      assert.ok(cut.seconds>=3&&cut.seconds<=8)
      const move=trace.masks.findIndex((m,i)=>i>=takeover.tick&&m!==0)
      assert.equal(takeover.nextInputTick,move+1)
      assert.ok(!s.held&&!s.pending&&!s.move&&!s.animating&&!s.settling)
      if(engine==='story')assert.equal(s.phase,'choice')
      if(engine==='tactics')assert.ok(s.legal.length>0)
      if(engine==='workshop')assert.ok(s.available.some(Boolean))
      if(engine==='circuit')assert.ok(s.remaining>0)
      Object.assign(row,{cut,takeover,peak})
    }else{
      row.issues=result.issues
      assert.ok(row.issues.length>0)
    }
    report.push(row)
    console.log(engine,pattern,t,row.status,result.ok?'T'+row.takeover.tick+' '+row.peak.label:row.issues.join('，'))
  }
}
if(process.argv.includes('--save'))writeFileSync(new URL('./discrete.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
