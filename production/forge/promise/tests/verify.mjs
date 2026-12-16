import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {config,replay,run} from './replay.mjs'
const format=(c,keys)=>{
  const {status,score,target,bag,favor,time,phase,route,options,cause,weather,event,selected}=replay(c,keys)
  return {keys,status,score,target,bag,favor,time,phase,weather,selected,route,event,cause,options}
}
const opening=['A','RA','RALA','RAA','ARA','ARAALA'].map(k=>format(config,k))
const trade=['ARALA','AAA','ARALARA','AAARA'].map(k=>format(config,k))
assert.equal(trade[0].options[1].available,false)
assert.equal(trade[1].options[1].available,true)
const matrix=[]
for(const seed of [41,42])for(const target of [3,5,7])for(const difficulty of ['easy','normal','hard']){
  const c={...config,seed,target,difficulty}
  const win=run(c),loss=run(c,{lose:true})
  const a=replay(c,win.keys),b=replay(c,loss.keys)
  assert.equal(a.status,'won');assert.equal(b.status,'lost')
  matrix.push({seed,target,difficulty,win:win.keys,ending:a.ending,loss:loss.keys,lossScore:b.score})
}
const blind=[]
for(const k of ['A','LA','RA','LARA','RALA','LARARALA'])for(const target of [3,5,7]){
  const stats={won:0,lost:0,playing:0}
  for(let seed=1;seed<=120;seed++){
    const c={...config,target,seed}
    stats[replay(c,k.repeat(12)).status]++
  }
  if(k==='A')assert.equal(stats.won,0)
  blind.push({target,repeat:k,...stats})
}
const output={synthetic:true,humanEvidence:false,config,opening,trade,matrix,
  control:'normal, seeds 1..120, exact key motif repeated 12 times; playing = not finished',blind}
const dest=new URL('../evidence/paths.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(dest,JSON.stringify(output,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(output,JSON.parse(readFileSync(dest,'utf8')))
console.table(blind)
