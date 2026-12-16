// Recheck the registered menu, original spans, optional rehearsal and the resulting author recipe.
import assert from 'node:assert/strict'
import {records} from '../../../library/live-catalog.mjs'
import {candidates as move} from '../../../library/consequence20/index.mjs'
import {candidates as control,witnessFor,comparisonFor} from '../../../library/handling20/index.mjs'
import {contract} from '../../../library/handling20/contract.mjs'
import {localizedWitness} from '../../../library/store-zh/index.mjs'
import {shortlist} from '../../../fusion/weave/evidence.mjs'
import {byId,profiles,plan,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {guidedTouch} from '../../../studio/forge/reference-inspector/handling.mjs'
import {measureInput} from '../../../studio/forge/reference-inspector/index.mjs'
import {factory,trace} from '../../phase5c/playback.mjs'
import {read,save} from './draw.mjs'
const prior=read('menu-before.json'),changes=[],added=[],trials=[],tests=[]
const baseline=new Map(prior.map(p=>[p[0],p]))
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
function other(engine,avoid){
  return profiles.find(p=>![avoid,'SKY'].includes(p.id)&&good(p.available[0][0])&&p.available[0][0].key===engine)||
    profiles.find(p=>![avoid,'SKY'].includes(p.id)&&p.available[0].some(t=>good(t)&&t.key===engine))
}
for(const r of records){
  const p=byId.get(r.id),list=p.available[0],first=list[0]
  const [,key,rule,proof,scope,menu,touches]=baseline.get(r.id)
  for(const k of menu)assert(list.some(x=>x.key===k),r.title+' dropped '+k)
  assert.deepEqual(p.available[2].map(x=>x.key),touches)
  if((first?.rule??null)!==rule)changes.push({id:r.id,before:[key,rule,proof,scope],after:[first.key,first.rule,first.proof.decision,decisionScope(p,first).kind]})
  for(const x of move(r)){
    assert(localizedWitness(r,0,x).length);corrupt(r,x,0,localizedWitness)
    const action=x.engine+'.'+x.pattern
    assert(!menu.includes(action))
    const v=shortlist(r,0,[{...x,key:action,mode:'rule'}])[0]
    const index=list.findIndex(y=>y.rule===x.rule&&y.key===action)
    const pick=list[index],part=pick&&decisionScope(p,pick)
    if(pick)assert(localizedWitness(r,0,pick).length)
    const b=profiles.find(q=>q.id!==r.id&&good(q.available[1][0]))
    const c=profiles.find(q=>q.id!==r.id&&q.id!==b.id&&good(q.available[2][0]))
    const trial=plan([p.id,b.id,c.id],{picks:[action,null,null]})
    const run=trial.config&&trial.config.engine===x.engine&&trial.config.pattern===x.pattern?await trace(trial.config):null
    added.push({id:p.id,title:p.title,rule:x.rule,action,source:x.source,limit:x.limit,rank:index,gate:v?.proof.decision||'blocked',scope:part?.kind||null,
      scene:trial.status,logicReplay:run?.status||null,default:first?.key,approval:null})
  }
  for(const v of control(r)){
    const scene=contract(v.witness.relation).scene
    const [engine,pattern]=scene.split('.'),mock={engine,pattern}
    const check=(r,i,x)=>witnessFor(r,i,x,mock)
    assert(check(r,2,v).length);corrupt(r,v,2,check)
    assert.deepEqual(localizedWitness(r,2,v),[])
    assert(!comparisonFor(r,{...mock,pattern:'unknown'}))
    assert(!comparisonFor(r,{...mock,challenge:'decision'}))
    assert(!p.available[2].some(t=>t.rule===v.rule))
    const alt=other(scene,p.id),project=alt&&plan([alt.id,'SKY',p.id],{picks:[scene,null,null]})
    const t={id:p.id,title:p.title,scene,source:v.source,available:false,applied:false,locked:true}
    if(project?.status==='ready'){
      const create=await factory(project.config),before=compact(project)
      const guide=guidedTouch(project,create)
      t.available=guide?.rule===v.rule&&guide.found
      if(t.available){
        const edition=readRecipe(guide.recipe)
        assert.deepEqual(edition.ids,project.ids)
        assert.deepEqual(edition.config,guide.config)
        assert.equal(edition.selections[2].mode,'custom')
        assert.deepEqual(before,compact(project))
        const input=measureInput(create,project.config,guide.config)
        Object.assign(t,{recipe:before,applied:false,choice:guide.recipe.options.picks[2],reason:guide.why,difference:input.first?.tick||null})
      }
    }
    trials.push(t)
  }
}
const score={library:records.length,formerKeysRetained:true,changes:changes.length,newOptions:added.filter(x=>x.rank>=0).length,
  independentProofs:added.filter(x=>x.gate==='pass').length,confirm:added.filter(x=>x.gate==='confirm').length,partial:added.filter(x=>x.scope==='part').length,
  cores:added.filter(x=>x.scope==='core').length,logic:added.filter(x=>x.logicReplay==='won').length,
  third:trials.length,madeAvailable:trials.filter(t=>t.available).length,measured:trials.filter(t=>t.difference).length,thirdAuto:0,rejected:tests.reduce((a,b)=>a+b,0)}
const report={synthetic:true,humanEvidence:false,score,changes,added,trials}
console.log(score,changes)
if(process.argv.includes('--record'))save('references.json',report)
if(process.argv.includes('--verify'))assert.deepEqual(read('references.json'),report)
