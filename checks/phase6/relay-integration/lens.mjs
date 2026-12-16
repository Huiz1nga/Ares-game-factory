import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {patterns,pack} from '../../../production/forge/relay/tests/replay.mjs'
import {createScene} from '../../../production/forge/relay/index.mjs'
import {makeDemo as native} from '../../../production/forge/relay/adapter.mjs'
import {demoRead} from './clock.mjs'
import {makeDemo,measureFeel} from './adapter.mjs'
const feels=['snap','flow','weight'],tempos=['standard','steady','relaxed','quick','think','watch','strike']
const report={groups:0,measured:0,legacy:{},examples:{},failures:[]}
for(const pattern of patterns)for(const tempo of tempos)for(const difficulty of ['easy','normal','hard'])
  for(const world of ['ink','dusk','alpine','neon'])for(const seed of [1,2,5000,9999]){
    const c={engine:'relay',pattern,world,seed,target:5,tempo,difficulty,feel:'flow'}
    try{
      const old=native(c),clip=makeDemo(c)
      const rows=feels.map(feel=>demoRead({...c,feel},clip))
      const before=feels.map(feel=>demoRead({...c,feel},old))
      for(let t=0;t<Math.max(clip.frames,old.frames);t++)assert.equal(pack(old.keys(t)),pack(clip.keys(t)))
      const key=pattern+'.'+tempo
      if(new Set(before.map(v=>v.metric)).size<3||before.some(v=>v.pending||v.move)){
        const v=report.legacy[key]??={n:0,conflicts:0,example:{c,before,rows}}
        v.n++
        if(new Set(before.map(r=>r.metric)).size<3)v.conflicts++
      }
      assert.equal(new Set(rows.map(x=>x.metric)).size,3)
      assert.ok(rows.every(x=>!x.pending&&!x.move))
      const m=measureFeel(c,createScene)
      const measured=m.options.map(x=>x.reading.ticks)
      assert.deepEqual(measured,pattern==='pulse'?[0,4,9]:[7,12,19])
      if(tempo==='standard')report.examples[pattern]??={c,readings:m.options.map(x=>x.caption),rows}
      report.groups++;report.measured+=3
    }catch(e){report.failures.push({c,reason:e.message.slice(0,200)})}
  }
const file=new URL('lens.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
if(!process.argv.includes('--dry'))assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),report)
console.log('groups',report.groups,'readings',report.measured,'old incomplete or tied',
  Object.entries(report.legacy).map(([k,v])=>[k,v.n,v.conflicts]),'failed',report.failures.length,report.failures.slice(0,2))
assert.equal(report.failures.length,0)
