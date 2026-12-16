// Public authoring pipeline only. Use feature keys from the available slots;
// never select by a particular title, preset or item number.
import {profiles,plan} from '../../../all.mjs'
import {revise,entryKey} from '../../../refine.mjs'
import {launch,output} from './browser.mjs'
import {setup,meta} from './setup.mjs'
import assert from 'node:assert/strict'
const save=await output('refined')
const samples=[]
for(const world of ['ink','neon']){
  const refs=[]
  for(const [i,match] of [a=>a.engine==='quest'&&a.pattern==='switch',
    a=>a.world===world&&a.grade&&a.look!=='spectrum',a=>a.tempo&&a.feel!=='weight'].entries()){
    const p=profiles.find(p=>!refs.some(q=>p.id===q.id)&&p.available[i].some(match))
    refs.push({id:p.id,key:p.available[i].find(match).key})
  }
  const p=plan(refs.map(a=>a.id),{picks:refs.map(a=>a.key),challenge:'decision',seed:2176,target:7,difficulty:'hard'})
  assert.equal(p.status,'ready')
  const edits=new Map([[entryKey(p,2),'~weight.'+p.config.tempo]])
  const updated=revise({plan:p,lost:[],order:[0,1,2]},edits).plan
  assert.equal(updated.config.feel,'weight')
  assert.deepEqual(updated.config.grade,p.config.grade)
  assert.equal(updated.config.tempo,p.config.tempo)
  assert.equal(updated.config.challenge,p.config.challenge)
  samples.push({before:p.config,after:updated.config})
}
await launch(async({invoke,errors,outside,version})=>{
  await setup(invoke)
  const rows=await invoke(samples=>{
    return samples.map(({before,after})=>{
      const extras={localAdjustment:{a:1,b:'passthrough'}}
      const config=Object.freeze({...after,...extras})
      let seen,layered
      const calls=[]
      const mounted=ui.mountVisualChoice(el('#pick'),{
        config,create:core=>{seen=core;return create(core)},
        decorate:fn=>c=>{layered=c;return decorate(fn)(c)},
        onConfirm:value=>calls.push(value)
      })
      if(!mounted)throw Error('No preview')
      sel('.pair button:last-child').click()
      const previewOnly=!calls.length
      sel('footer button').click()
      const delta=calls[0]
      const active=decorate(serialized.withQuestArt(create))({...config,...delta})
      return {before,after,seen,layered,delta,unchanged:JSON.stringify(config)===JSON.stringify({...after,...extras}),previewOnly,
        goal:active.snapshot().goal?.summary}
    })
  },samples)
  for(const r of rows){
    const {after,seen,layered,delta}=r
    assert.deepEqual(delta,{composition:after.world==='ink'?'waterwheel':'station'})
    for(const key of Object.keys(after))assert.deepEqual(layered[key],after[key])
    assert.deepEqual(seen.localAdjustment,{a:1,b:'passthrough'})
    assert.ok(r.previewOnly&&r.goal&&r.unchanged)
    console.log(after.world,after.look,r.before.feel,'->',after.feel,after.tempo,delta)
  }
  await save('refined.json',{version,meta,rows,errors,outside})
})
