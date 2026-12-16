// The expected challenge and the evidence gates must fail independently.
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {cases} from './examples.mjs'
import {forkKit} from '../../../studio/highlights/portable/choice/engine.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {goalsFor} from '../../../production/goals/index.mjs'
import {factory} from '../../phase5c/playback.mjs'
import {records} from '../../../library/live-catalog.mjs'
import {candidates as compare} from '../../../library/evidence-turn19/index.mjs'
import {candidates as reserve} from '../../../library/reserve-turn19/index.mjs'
import {candidates as move} from '../../../library/route-bilingual19/index.mjs'
import {candidates as beat} from '../../../library/tempo-bilingual19/index.mjs'
import {describe} from '../../../library/tempo-bilingual19/contract.mjs'
import {localizedWitness} from '../../../library/store-zh/index.mjs'
import {shortlist} from '../../../fusion/weave/evidence.mjs'
import {profiles,byId,plan,readRecipe} from '../../../studio/forge/all.mjs'
import {guidedTouch} from '../../../studio/forge/reference-inspector/handling.mjs'
import {measureInput} from '../../../studio/forge/reference-inspector/index.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
const report=new URL('../../../docs/pm/evidence/round19/',import.meta.url)
const kit=batonKit(),fork=forkKit(),entries=[]
assert.equal(fork.difference([[1,4]],[[1,4]]),null)
assert.equal(fork.difference([[1,4]],[[2,5]]),null)
assert.equal(fork.difference([[1,4]],[[2,1],[1,2],[2,1]]),null)
assert.equal(fork.difference([[1,541]],[[2,541]]),null)
assert.equal(fork.difference([[1,24]],[[3,24]]),null)
assert.deepEqual(fork.difference([[1,4]],[[1,1],[0,3]]),{from:1,end:4,masks:[1,0],length:4})
const v={status:'playing',score:1,target:3,hearts:2,focus:1,phase:'move'}
assert.equal(fork.contrast({engine:'aim'},v,{...v,x:2,focus:3,y:10,tick:300}),null)
for(const row of cases){
  const {id,config:c,point,tape,copy}=row,make=await factory(c)
  const plain=kit.open(make,c,point)
  assert(plain)
  const wrong={...point,end:'ffffffff'}
  assert.equal(fork.pick(make,c,kit,{},wrong),null)
  assert.equal(kit.open(make,{...c,seed:c.seed+1},point),null)
  const keep=JSON.stringify(point)
  assert.equal(fork.check(make,c,[tape[0],tape[1],tape[1]],kit),null)
  assert.equal(fork.check(make,c,[[[0,3601]],tape[1],tape[2]],kit),null)
  const result=fork.check(make,c,tape,kit,copy)
  assert(result.point&&result.impact.changed.length)
  for(let arm=0;arm<2;arm++){
    const fresh=kit.open(make,c,point)
    const live=fork.marks(c,fork.roll(fresh.scene,tape[arm+1]).snapshot())
    for(const key of result.impact.changed)assert.equal(live[key]??(key==='结果'?'进行中':null),result.impact.values[arm][key])
  }
  assert.equal(JSON.stringify(point),keep)
  assert.deepEqual(kit.open(make,c,point).s,plain.s)
  let ticks=0
  if(goalsFor(c)){
    const next={...c,challenge:'decision'},from={config:c,point}
    const repro=fork.retrace(make,kit,from,next)
    assert(repro.ok)
    assert.deepEqual(fork.retrace(make,kit,{config:next,point:repro.point},c).point,point)
    assert(!fork.retrace(make,kit,{config:c,point:wrong},next).ok)
    assert(!fork.retrace(make,kit,from,{...next,seed:c.seed+1}).ok)
    assert(!fork.retrace(make,kit,from,{...next,target:c.target===5?3:5}).ok)
    // Same first and last snapshot, but one transient difference. A score-only
    // or end-only comparison would silently accept this unsafe handoff.
    const noisy=input=>{
      const scene=make(input)
      if(!input.challenge)return scene
      let t=0
      return {...scene,step(...params){t++;return scene.step(...params)},snapshot(){
        const s=scene.snapshot()
        return t===2?{...s,unexpectedLead:1}:s
      }}
    }
    const fault=fork.retrace(noisy,kit,from,next)
    assert.equal(fault.ok,false);assert.equal(fault.tick,2)
    ticks=repro.tick
  }
  entries.push({id,ticks,delta:result.impact.changed,firstChangedInput:result.d.from,span:result.d.end-result.d.from,turns:result.d.length})
}
const archived=readFileSync(new URL('ranking-before.json',report))
const baseline=JSON.parse(archived),effects=[],edits=[]
assert.equal(baseline.length,records.length)
for(const [id,key,rule,decision,scope,keys]of baseline){
  const row=byId.get(id),now=row.available[0],choice=now[0]
  for(const old of keys)assert(now.some(x=>x.key===old),id+' lost '+old)
  if((choice?.rule??null)!==rule){
    edits.push({id,old:[key,rule,decision,scope],now:choice?[choice.key,choice.rule,choice.proof.decision,decisionScope(row,choice).kind]:null})
  }
}
const main=Object.fromEntries(profiles.flatMap(r=>r.available[0].filter(t=>t.proof.decision==='pass').map(t=>[t.key,r.id])))
const summaries={},taps=[]
let tamper=0
for(const [key,make] of Object.entries({compare,reserve,move,beat})){
  const idx=key==='beat'?2:0
  const summary=summaries[key]={count:0,pass:0,confirm:0,blocked:0,first:0,secondary:0,notListed:0,zh:0,en:0}
  for(const record of records){
    const row=byId.get(record.id)
    for(const x of make(record)){
      summary.count++;summary[x.store.locale==='schinese'?'zh':'en']++
      assert(localizedWitness(record,idx,x).length>0,record.id)
      const other=x.store.locale==='schinese'?'english':'schinese'
      for(const bad of [
        {...x,store:{...x.store,digest:'bad'}},{...x,store:{...x.store,lang:other}},
        {...x,store:{...x.store,locale:other}},{...x,source:x.source+'x'},
        {...x,store:{...x.store,evidence:x.store.evidence.map(e=>({...e,at:e.at+1}))}},
        {...x,witness:{...x.witness,words:['unverified']}},
        {...x,witness:{...x.witness,relation:'other'}},{...x,rule:x.rule+'-missing'}
      ]){assert.equal(localizedWitness(record,idx,bad).length,0);tamper++}
      assert.equal(localizedWitness(record,idx===2?0:2,x).length,0);tamper++
      const action=idx===0?x.engine+'.'+x.pattern:x.feel+'.'+x.tempo
      const pick=shortlist(record,idx,[{...x,mode:'rule',key:action}])[0]
      const gate=pick?.proof.decision||'blocked'
      if(!['pass','confirm'].includes(gate))summary.blocked++
      else summary[gate]++
      const i=row.available[idx].findIndex(t=>x.rule===t.rule&&t.key===action)
      summary[i<0?'notListed':i===0?'first':'secondary']++
      effects.push({group:key,id:record.id,role:idx,rule:x.rule,gate,action,position:i})
      if(idx===0)continue
      assert.equal(i,-1,'C suggestions are never automatic evidence')
      const scene=describe(x.witness.relation).scene
      const a=profiles.find(p=>p.id!==record.id&&p.id!=='SKY'&&p.available[0][0]?.key===scene&&p.available[0][0]?.proof.decision==='pass')
      const id=a?.id||main[scene],p=id&&plan([id,'SKY',record.id],{picks:[scene,null,null]})
      const guided=p?.config?guidedTouch(p):null
      const trial={source:record.id,scene,a:id,available:!!guided,comparable:!!guided?.found,firstTick:null}
      if(guided?.found){
        const draft=readRecipe(guided.recipe)
        assert.deepEqual(draft.ids,p.ids)
        assert.equal(draft.selections[2].mode,'custom')
        assert.deepEqual(draft.config,guided.config)
        const response=measureInput(await factory(p.config),p.config,guided.config)
        trial.firstTick=response.first?.tick??null
        trial.outcome=response.text
      }
      taps.push(trial)
    }
  }
}
const touch={runs:taps.length,withPrompt:taps.filter(t=>t.available).length,differentSetting:taps.filter(t=>t.comparable).length,
  firstVisible:taps.filter(t=>t.firstTick!==null).length}
const counts={library:records.length,newA:effects.filter(x=>!x.role).length,distinctA:new Set(effects.filter(x=>!x.role).map(x=>x.id)).size,
  newC:taps.length,tamper,oldMenuLost:0,primaryRuleChanges:edits.length,dual:entries.length,transientCases:entries.filter(x=>x.ticks).length}
const data=JSON.stringify({internal:true,authorStudy:false,baseline:'after combining menus, before tie break',oldSha:createHash('sha256').update(archived).digest('hex'),
  counts,summaries,touch,entries,effects,edits,taps},null,2)+'\n'
console.log(counts,summaries,touch)
const file=new URL('gates.json',report)
if(process.argv.includes('--record'))writeFileSync(file,data,{flag:'wx'})
else if(process.argv.includes('--verify'))assert.equal(data===readFileSync(file,'utf8').replaceAll('\r\n','\n'),true)
