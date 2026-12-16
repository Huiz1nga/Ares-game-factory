// Calibration and fresh settings are distinct. No game list or acceptance IDs.
import {forkKit} from '../../../studio/highlights/portable/choice/engine.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {tapes} from '../../../studio/highlights/portable/choice/tapes.mjs'
import {factory} from '../../phase5c/playback.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const test=forkKit(),kit=batonKit(),attempts=[]
const practice=process.argv.includes('--train')
const seeds=practice?[281,56]:[997,2034,711,1480,21,7252]
const old=process.argv.includes('--local-before')?(await import('./prior/fork19.mjs')).forkKit():null
const fmt=bag=>({total:bag.length,preview:bag.filter(x=>x.change).length,score:bag.filter(x=>x.change?.includes('进度')).length,
  contextual:bag.filter(x=>x.dynamic).length,before:old?bag.filter(x=>x.old).length:null,
  inputWin:bag.filter(x=>x.activeWin).length})
for(const engine of ['drive','traverse','logic','fly']){
  const make=await factory({engine}),from=attempts.length
  for(const pattern of ['sweep','switch','pulse'])for(const seed of seeds)for(const difficulty of ['normal','easy','hard'])for(const feel of ['flow','snap','weight']){
    const c={engine,pattern,world:'alpine',target:5,seed,difficulty,feel}
    const data={table:tapes[engine]},before=old?.pick(make,c,kit,data)
    const r=test.pick(make,c,kit,data)
    const activeWin=!!r&&r.pair.some((s,i)=>s.score>r.initial.score&&s.status!=='lost'&&r.tape[i+1].some(([m])=>m))
    if(r){
      assert(test.difference(r.tape[1],r.tape[2]))
      assert(r.impact.changed.length)
      for(const i of [0,1])assert.deepEqual(test.roll(r.at(),r.tape[1+i]).snapshot(),r.pair[i])
      if(r.point)assert.deepEqual(kit.open(make,c,r.point).s,r.initial)
    }
    attempts.push({engine,pattern,seed,difficulty,feel,old:!!before,change:r?.impact.changed||null,
      dynamic:['看出口','到了灯','穿环前'].some(t=>r?.question.startsWith(t)),activeWin,impact:r?.impact.summary||null,
      tape:r?createHash('sha256').update(JSON.stringify(r.tape)).digest('hex'):null})
  }
  console.log(engine,fmt(attempts.slice(from)))
}
const result={synthetic:true,seeds,summary:fmt(attempts),attempts}
if(process.argv.includes('--record'))writeFileSync(new URL('../../../docs/pm/evidence/round20/turns.json',import.meta.url),JSON.stringify(result)+'\n',{flag:'wx'})
console.log('remaining',attempts.filter(a=>!a.change).slice(0,2))
