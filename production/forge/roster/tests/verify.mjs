// Read-only unless --record is specified. Fixed blind rotation checks are separate from the controller.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {config,run,path,tap} from './replay.mjs'
const keys={'L':'left','R':'right','A':'action'}
const decode=tape=>Array.from(tape,k=>keys[k])
const encode=({keys})=>keys.map(({key})=>key[0].toUpperCase()).join('')
const records=[]
for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7]){
  const c={...config,difficulty,target}
  const win=encode(run(c)),loss=encode(run(c,{lose:true}))
  const verify=tape=>path(c,decode(tape)).at(-1)
  const w=verify(win),l=verify(loss),only=verify(win.replace(/[LR]/g,''))
  assert.equal(w.status,'won')
  assert.equal(l.status,'lost')
  assert.ok(only.score<=1)
  let blindWins=0,firstExample=null
  const count=120
  for(let seed=1;seed<=count;seed++){
    const g=createScene({...c,seed})
    for(let i=0;i<12&&g.snapshot().status==='playing';i++){
      tap(g,'right')
      tap(g,'action')
    }
    if(g.snapshot().status==='won'){
      blindWins++
      if(!firstExample)firstExample=seed
    }
  }
  records.push({difficulty,target,win,hearts:w.hearts,loss,lossScore:l.score,onlyScore:only.score,
    clockwise:{seeds:count,blindWins,firstExample}})
}
const data={synthetic:true,humanFeedback:false,config,
  definition:'L/R select, A play. Press one tick, release one tick. Clockwise = RA repeated at most 12 times, seeds 1..120.',
  planned:path(config,decode('RALA')),recovery:path(config,decode('AARALA')),records}
const dest=new URL('./evidence.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(dest,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(data,JSON.parse(readFileSync(dest,'utf8')))
console.table(records.map(({clockwise,...r})=>({...r,fixedRA:clockwise.blindWins})))
