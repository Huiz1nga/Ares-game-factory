import {program,browser} from './headless.mjs'
import {instrument} from './browser.mjs'
import {captureState} from './motion.mjs'
import {local,dir,bytes,sha} from './sources.mjs'
import {existsSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

// A separate, same-tape check. Every display tick is compared, including inactive ones.
// World-specific descriptions are reported, never silently discarded from the exact comparison.
function observe(env,spec,engine){
  const {run,config,fixed}=instrument(env,spec,engine)
  const tests=[]
  for(const pattern of spec.patterns)for(const world of spec.worlds){
    const c=config(pattern,world,'world')
    const tape=run(c,fixed.actual)
    const start=env.decorate(env.factory)(c).snapshot()
    const states=[start,...tape.states.map(x=>JSON.parse(x))]
    const control=Array.from({length:180},(_,i)=>[2,0,16,0,1,0,4,0,16,0,8,0,2,0,16,0,1,0][Math.floor(i/10)])
    const game=run(c,control)
    tests.push({pattern,world,ticks:tape.ticks,actual:tape.actual,states,keys:game.actual,when:game.ticks,game:game.states})
  }
  return tests
}
const hash=v=>sha(JSON.stringify(v))
const fields=v=>Object.fromEntries([...new Set(v.flatMap(Object.keys))].map(k=>[k,hash(v.map(x=>x[k]))]))
const control=r=>({
  pattern:r.pattern,world:r.world,display:hash([r.ticks,r.actual]),duration:r.ticks.length,
  gameInputs:hash([r.when,r.keys]),game:hash(r.game),exact:hash(r.states),fields:fields(r.states),
  numeric:sha(JSON.stringify(r.states,(k,v)=>typeof v==='string'&&k!=='status'?'<text>':v))
})
export async function continuity(run,refs){
  const store=dir(join(local,'continuity')),records={},faults=[]
  const code=captureState(instrument.toString()).replace('return {fixed,config,actions,create,wrap,same}','return {fixed,config,actions,create,wrap,same,run}')
  const jobs=new Map()
  for(const s of run.info.slots.filter(t=>t.key)){
    const key=sha([run.info.api,s.key,code,observe.toString(),control.toString(),fields.toString()].join('|'))
    if(!jobs.has(key))jobs.set(key,[])
    jobs.get(key).push(s)
  }
  const pending=[...jobs]
  async function worker(){
    while(pending.length){
      const [key,slots]=pending.shift()
      const {side,engine}=slots[0]
      const path=join(store,key+'.json')
      try{
        if(!existsSync(path)){
          const job=program(refs.find(x=>x.tag===side),engine)+'\n'+code+'\nreturn ('+observe.toString()+')(env,'+JSON.stringify(run.info.spec)+','+JSON.stringify(engine)+')'
          const result=(await browser(job)).map(control)
          assert.equal(result.length,12)
          writeFileSync(path,JSON.stringify({result,digest:hash(result)}),{flag:'wx'})
        }
        const data=JSON.parse(bytes(path))
        assert.equal(data.digest,hash(data.result))
        for(const slot of slots)records[slot.side+'/'+slot.engine]=data.result
      }catch(e){faults.push({side,engine,error:e.message.slice(0,100)})}
    }
  }
  await Promise.all([worker(),worker()])
  const pairs={}
  for(const [key,tests] of Object.entries(records)){
    for(const a of tests){
      const k=key+'/'+a.pattern+'/'+a.world
      const next=run.info.spec.worlds[(run.info.spec.worlds.indexOf(a.world)+1)%4]
      const b=tests.find(t=>t.pattern===a.pattern&&t.world===next)
      const display=a.display===b.display&&a.duration===60&&b.duration===60
      const changes=Object.keys({...a.fields,...b.fields}).filter(f=>a.fields[f]!==b.fields[f])
      pairs[k]={display,numeric:a.numeric===b.numeric,exact:a.exact===b.exact,changes}
    }
  }
  const comparisons={}
  for(const [from,to] of [['H','I'],['I','C'],['H','C']]){
    const list=[]
    for(const engine of run.engines){
      const a=records[from+'/'+engine],b=records[to+'/'+engine]
      if(!a||!b)continue
      for(const x of a){
        const y=b.find(t=>t.pattern===x.pattern&&t.world===x.world)
        list.push({engine,pattern:x.pattern,world:x.world,display:x.display===y.display,exact:x.exact===y.exact,
          numeric:x.numeric===y.numeric,gameInputs:x.gameInputs===y.gameInputs,game:x.game===y.game})
      }
    }
    comparisons[from+'_'+to]=list
  }
  return {pairs,comparisons,faults}
}
