// Semantic audit of the same public paired controller rendered by compare.mjs.
// Do not treat clock ticks, thresholds, hints, or cosmetic motion as completed actions.
import {paired,comparable} from '../../../studio/forge/compare.mjs'
import {plan,available,changeRoles} from '../../../studio/forge/all.mjs'
import {decorate} from '../../../studio/forge/finish.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
import {explainFeel} from '../../../studio/forge/guidance.mjs'
import {draw,defaults,prepare,args,provenance} from './samples.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const create={}
for(const e of available){
  const {createScene}=await import('../../../production/forge/'+e+'/index.mjs')
  create[e]=decorate(wrapGoal(createScene))
}
const fields={
  drive:'offset offRoad',jump:'x grounded lastPlatform jumps',fly:'x y',traverse:'x z',survive:'x y',aim:'x y',
  circuit:'cursor moves',merge:'cursor moves',collect:'cursor turn',tactics:'cursor turn',settle:'cursor phase placed',
  deck:'selected plays',workshop:'selected picked shipped',idle:'selected taps',logic:'player turn boxes lit',
  pulse:'last hits misses lives perfect holding',story:'selected phase confirming cancelled revisions turns',
  stealth:'x y steps lives stunned',duel:'lane jumps airborne hp',quest:'phase x grounded jumps'
}
const signature=(c,s)=>{
  const keys=c.engine==='sport'?(c.pattern==='switch'?'player shots':'aim shots'):fields[c.engine]
  return JSON.stringify(['score','status',...keys.split(' ')].map(k=>{
    if(!Object.hasOwn(s,k))throw Error(c.engine+' unknown outcome '+k)
    const v=s[k]
    return typeof v==='number'?+v.toFixed(3):v
  }))
}
const columns=(a,b)=>[a,b].map(s=>s.metric)
const diff=([x,y])=>x!==y
function analyze(c,d,slot=2){
  const take=paired(create[c.engine],c,d,slot),[a,b]=take.sides
  const initial=columns(a,b),history=createHash('sha256')
  const duration=explainFeel(c).how.match(/约 ([\d.]+) 秒/)
  assert.equal(+duration?.[1],+(take.demo.frames/60).toFixed(2))
  let firstInput=null,firstResult=null,resultFrames=0,metricFrames=0,peakGap=0,award=false
  let outcome
  while(take.step()){
    if(!firstInput&&Object.keys(take.demo.keys(take.tick-1)).length)firstInput=take.tick
    if(a.s.score||b.s.score)award=true
    outcome=[signature(c,a.s),signature(d,b.s)]
    if(diff(outcome)){
      firstResult??=take.tick
      resultFrames++
    }
    if(a.metric!==b.metric)metricFrames++
    peakGap=Math.max(peakGap,Math.abs((a.s.time??(a.s.tick/60))-(b.s.time??(b.s.tick/60))))
    history.update(JSON.stringify([columns(a,b),outcome]))
  }
  return {initial,firstInput,firstResult,resultFrames,metricFrames,frames:take.tick,firstMetric:take.first?.tick??null,
    firstValues:take.first?.metrics??null,final:columns(a,b),outcome:outcome.map(JSON.parse),differentEnd:diff(outcome),
    finalReadoutDiff:a.metric!==b.metric,peakTimeGap:Number(peakGap.toFixed(3))||0,award,trace:history.digest('hex')}
}
const {save,folder}=await prepare('mechanics')
const draws=Number(args('draws')||3)
const first=draw()
const report={draws,seed:first.seed,fields,ids:[],sources:await provenance(),real:[],isolated:[],art:[]}
function hand(c,feel,tempo){
  const matches=defaults.filter(r=>!c.recipe.ids.includes(r.id)&&r.available[2][0].feel===feel&&
    (r.available[2][0].tempo||'base')===tempo)
  const pick=matches[c.config.seed%matches.length]
  const ids=c.recipe.ids.slice()
  ids[2]=pick.id
  const b=plan(ids,changeRoles(ids,c.recipe.ids,c.recipe.options))
  assert.equal(b.config.engine,c.engine)
  assert.equal(b.config.pattern,c.pattern)
  assert.equal(b.config.feel,feel)
  assert.equal(b.config.tempo||'base',tempo)
  return b
}
for(let round=0;round<draws;round++){
  const sample=round===0?first:draw((first.seed+Math.imul(round,0x9e3779b1))>>>0)
  report.ids.push(sample.seed)
  for(const c of sample.cases){
    const {engine,pattern,i,choice,config,source}=c
    const basic={round,i,engine,pattern,source}
    for(const [index,b] of c.options[0].entries()){
      const reading=analyze(config,b.config)
      if(round===0)assert.deepEqual(reading,analyze(config,b.config))
      report.real.push({...basic,index,chosen:index===choice[0],A:c.titles[2],B:b.title,a:config.feel,b:b.config.feel,
        tempoA:config.tempo||'base',tempoB:b.config.tempo||'base',difficulty:config.difficulty,...reading})
    }
    if(round!==0)continue
    const art=c.options[1][choice[1]]
    const observation=analyze(config,art.config,1)
    assert.equal(observation.firstMetric,null)
    assert.equal(observation.firstResult,null)
    report.art.push({...basic,A:c.titles[1],B:art.title,...observation})
    // Each pair uses distinct reference works from the certified public offers.
    // Hold everything steady other than feel or tempo, as indicated.
    for(const [key,l,r] of [
      ['feel',['snap','base'],['weight','base']],
      ['watch',['flow','watch'],['flow','think']],
      ['think',['weight','think'],['weight','steady']],
      ['fast',['snap','quick'],['snap','steady']],
      ['slow',['flow','relaxed'],['flow','steady']],
      ['strike',['snap','strike'],['snap','steady']]]){
      const x=hand(c,...l),y=hand(c,...r)
      const row={...basic,key,A:x.rows[2].title,B:y.rows[2].title,ids:[x.ids,y.ids]}
      if(!comparable(x.config,y.config,2)){
        assert.equal(engine,'pulse')
        report.isolated.push({...row,excluded:true})
      }else report.isolated.push({...row,...analyze(x.config,y.config)})
    }
  }
}
await save('measure.json',report)
for(const [k,list] of [['sample',report.real.filter(r=>!r.round&&r.chosen)],['all',report.real],...['feel','watch','think','fast','slow','strike'].map(k=>[k,report.isolated.filter(r=>r.key===k&&!r.excluded)])]){
  const n=f=>list.filter(f).length
  console.log(k,{pairs:list.length,metric:n(r=>r.firstMetric),ever:n(r=>r.firstResult),end:n(r=>r.differentEnd),endReadout:n(r=>r.finalReadoutDiff),preInput:n(r=>r.firstMetric&&r.firstMetric<r.firstInput),award:n(r=>r.award)})
}
console.log(folder)
