// Recheck the registered menu, original spans, optional rehearsal and the resulting author recipe.
import assert from 'node:assert/strict'
import {records} from '../../../library/live-catalog.mjs'
import {candidates as move} from '../../../library/consequence21/index.mjs'
import {localizedWitness} from '../../../library/store-zh/index.mjs'
import {byId,profiles,plan,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {factory,trace} from '../../phase5c/playback.mjs'
import {read,save} from './draw.mjs'
const prior=read('menu-before.json'),changes=[],added=[],tests=[]
const baseline=new Map(prior.map(p=>[p[0],p[1]]))
assert.equal(baseline.size,records.length)
const good=x=>x?.proof?.decision==='pass'&&x.mode!=='custom'
function corrupt(r,x,i,witness){
  const lang=x.store.locale==='english'?'schinese':'english'
  const store=(k,v)=>({...x,store:{...x.store,[k]:v}})
  const e=x.store.evidence[0],alter=(k,v)=>store('evidence',[{...e,[k]:v}])
  const bad=[store('digest','x'),store('locale',lang),store('lang',lang),store('appid',1),
    alter('code','changed'),alter('at',e.at+1),alter('size',e.size+1),store('evidence',[e,e]),
    {...x,source:x.source+'x'},{...x,rule:x.rule+'-missing'},{...x,witness:{...x.witness,relation:'wrong'}},
    {...x,witness:{...x.witness,words:['wrong']}},{...x,cues:['wrong']},{...x,limit:''},{...x,rank:999},
    {...x,reason:'unsupported'},i===2?{...x,feel:'wrong'}:{...x,engine:'wrong'}]
  for(const q of bad)assert.deepEqual(witness(r,i,q),[],r.title+' '+JSON.stringify(q).slice(0,60))
  assert.deepEqual(witness(r,i===0?2:0,x),[])
  assert.deepEqual(witness({...r,title:r.title+'X'},i,x),[])
  tests.push(bad.length+2)
}
let kept=0,oldWitness=0
for(const r of records){
  const p=byId.get(r.id),list=p.available[0],first=list[0]
  const menu=baseline.get(r.id)
  const key=menu[0][0]?.[0]??null
  for(const [i,items] of menu.entries()){
    for(const [k,decision,mode] of items){
      const x=p.available[i].find(x=>x.key===k)
      assert(x,r.title+' dropped '+k);kept++
      if(decision==='pass'){assert.equal(x.proof?.decision,'pass',r.id+' '+k);oldWitness++}
    }
    if(i!==0)assert.deepEqual(p.available[i].map(x=>[x.key,x.proof?.decision??null,x.mode]),items)
  }
  if((first?.key??null)!==key){
    changes.push({id:r.id,before:menu[0][0]??null,after:[first.key,first.proof?.decision,first.mode]})
    assert.notEqual(menu[0][0]?.[1],'pass')
  }
  for(const x of move(r)){
    assert(localizedWitness(r,0,x).length);corrupt(r,x,0,localizedWitness)
    const action=x.engine+'.'+x.pattern
    assert(!menu[0].some(v=>v[0]===action))
    const index=list.findIndex(y=>y.rule===x.rule&&y.key===action)
    assert(index>=0,action)
    const pick=list[index],part=decisionScope(p,pick)
    assert(localizedWitness(r,0,pick).length)
    const b=profiles.find(q=>q.id!==r.id&&good(q.available[1][0]))
    const c=profiles.find(q=>q.id!==r.id&&q.id!==b.id&&good(q.available[2][0]))
    const trial=plan([p.id,b.id,c.id],{picks:[action,null,null]})
    assert.equal(trial.status,'ready',p.id)
    const recipe=compact(trial),config=readRecipe(recipe).config
    assert.deepEqual(config,trial.config)
    assert.equal(config.engine+'.'+config.pattern,action)
    const make=await factory(config)
    const run=await trace(config)
    assert.equal(run.status,'won');assert(run.reset)
    const idle=make(config)
    for(let k=0;k<run.frame;k++)idle.step(1/60,{})
    assert.notEqual(idle.snapshot().status,'won')
    added.push({id:p.id,title:p.title,rule:x.rule,action,source:x.source,limit:x.limit,rank:index,gate:pick.proof.decision,
      scope:part.kind,scene:trial.status,logicReplay:run.status,reset:run.reset,idle:idle.snapshot().status,
      default:first?.key,approval:null,recipe})
  }
}
const score={library:records.length,kept,oldWitness,changes:changes.length,newOptions:added.length,
  proofs:added.filter(x=>x.gate==='pass').length,confirm:added.filter(x=>x.gate==='confirm').length,
  partialWithProof:added.filter(x=>x.gate==='pass'&&x.scope==='part').length,core:added.filter(x=>x.scope==='core').length,
  logic:added.filter(x=>x.logicReplay==='won').length,automaticHandlingAdded:0,tamperRejected:tests.reduce((a,b)=>a+b,0)}
const report={synthetic:true,humanEvidence:false,score,changes,added}
console.log(score,changes)
assert.equal(added.length,18);assert.equal(score.proofs,9);assert.equal(score.confirm,9)
if(process.argv.includes('--record'))save('references.json',report)
if(process.argv.includes('--verify'))assert.deepEqual(read('references.json'),report)
