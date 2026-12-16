// Internal R16 exercise. No write to any profile, rating, player choice or host.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../../../library/live-catalog.mjs'
import {byId,plan,question,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {clockRate,advanceClock} from '../../../studio/forge/runtime.mjs'
import {isRelayPlan,loadRelay} from '../../../production/forge/relay/bridge/index.mjs'
import {createScene as quest} from '../../../production/forge/quest/index.mjs'
import {makeDriver as travel} from '../../../production/forge/quest/tests/replay.mjs'
import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as collect} from '../../../production/forge/collect/index.mjs'
import {makeDriver as placement} from '../../../production/forge/collect/tests/replay.mjs'
import {createScene as jump} from '../../../production/forge/jump/index.mjs'

const hash=x=>createHash('sha256').update(x).digest('hex')
const bytes=readFileSync(new URL('../../../docs/pm/evidence/round15/as-chosen.jsonl',import.meta.url))
const all=bytes.toString().trim().split(/\r?\n/).map(JSON.parse)
const unique=rows=>new Set(rows).size
const total=items=>Object.fromEntries([...new Set(items)].sort().map(k=>[k,items.filter(x=>x===k).length]))
const slot=i=>'ABC'[i]
const table=new Map(records.map(r=>[r.id,r]))
const excluded=new Set(all.flatMap(r=>r.ids))
const outside=records.filter(r=>!excluded.has(r.id)&&byId.has(r.id))
assert.equal(all.length,100)
assert.equal(unique(all.map(q=>q.n)),all.length)
assert.ok(all.every(q=>q.ids.length===3&&unique(q.ids)===3&&q.ids.every(id=>table.has(id))))
const blocked=all.filter(x=>x.status==='blocked')
const weak=all.filter(x=>x.status==='ready'&&x.primary===false)
assert.deepEqual([blocked.length,weak.length],[13,38])
// Deliberately narrow prompts only. No matching on titles, ids, test numbers or generated suggestions.
// Only an explicit operation is enough even to ask about direct switching. The plate puzzle is our design.
function switchPrompt(r){
  const summary=r.summary||''
  const tags=r.play||[]
  const source=[summary,...tags].join('，')
  if(/(?:无需|无须|禁止|不(?:能|可|用|必|支持)|无法|并非|自动|强制|剧情安排|轮流扮演|交替扮演)[^。！？；]{0,16}(?:换人|切换|轮换)|(?:换人|切换)[^。！？；]{0,10}(?:自动|强制|剧情安排|无法控制)/.test(source))return null
  const explicit=/(?:随时|实时|手动|主动|自由|玩家可以|由你)[^，。；！？]{0,8}切换(?:到|控制)?[^，。；！？]{0,10}(?:队员|同伴|角色|主角)/.exec(summary)
  const index=tags.findIndex(x=>/^(?:切换(?:队员|同伴|角色)|双主角切换)$/.test(x))
  if(!explicit&&index<0)return null
  const witness=explicit?{field:'summary',at:explicit.index,length:explicit[0].length}:
    {field:'play',index,at:0,length:tags[index].length}
  return {witness,ask:explicit?'有主动切换线索，想让一人留在原地帮另一人通过吗？':
    '想在途中主动换人，还是只在出发前配队？',manualOnly:true}
}
const anchors=[
  {play:['切换队员']},{summary:'玩家可以在队员间自由切换到另一位同伴。'},
  {summary:'只能等到下一章，自动切换角色。',play:['切换角色']},
  {play:['角色轮换','合作过关']},{summary:'轮流扮演两名主角，章节间切换。'},
  {summary:'不能自由切换角色。',play:['切换角色']},
  {summary:'随时在两张地图间切换。'},{summary:'多人协作，分享补给。'},
  {summary:'队员可在两套装备之间切换。'},{summary:'自动切换队员，玩家无法控制。'}
]
const guards=anchors.map((input,j)=>{
  const offered=Boolean(switchPrompt(input))
  assert.equal(offered,j<2)
  return {input,offered}
})
function notes(q){
  const issues=q.roles.flatMap((r,i)=>{
    if(r?.proof==='pass')return []
    assert.ok((r?q.tentative:q.missing).includes(i))
    const id=q.ids[i],row=byId.get(id),raw=table.get(id)
    const available=row.available[i]
    const exact=r?available.find(v=>v.key===r.key):null
    const prompt=question(row,i)
    const same=available.find(v=>v.proof?.decision==='pass')
    return [{
      slot:slot(i),problem:r?.issue||'missing',selected:r?.key||null,
      currentSameSlot:available.map(v=>v.key),existingPass:same?.key||null,
      currentConsistent:r?exact?.proof?.decision===r.proof&&exact?.proof?.issue===r.issue:!available.length,
      choices:prompt?.choices.map(v=>v.value)||[],
      ...(i===0?{scope:exact?decisionScope(row,exact).kind:null,switchPrompt:switchPrompt(raw)}:{}),
      ...(i===1?{measured:available.some(v=>v.grade&&v.measurement)}:{}),
      ...(i===2?{tempo:exact?.tempo||null}:{}),
      anchoredActions:available.filter(v=>v.confidence==='strong'&&i===0&&(v.archive||v.store?.evidence?.length))
        .map(v=>({key:v.key,rule:v.rule,cues:v.cues,locator:v.archive||v.store.evidence}))
    }]
  })
  assert.equal(issues.length,q.missing.length+q.tentative.length)
  return {n:q.n,issues}
}
function analyze(rows){
  const detail=rows.map(notes),bad=detail.flatMap(q=>q.issues),miss=bad.filter(v=>v.problem==='missing')
  const yes=fn=>detail.filter(q=>q.issues.some(fn)).map(q=>q.n)
  const selected=bad.filter(x=>x.problem!=='missing')
  return {
    rows:rows.length,slots:bad.length,missing:total(miss.map(x=>x.slot)),confirm:total(selected.map(x=>x.slot)),
    affected:total(detail.map(q=>q.issues.map(x=>x.slot).join(''))),
    issues:total(bad.map(x=>x.slot+'.'+x.problem)),
    strictCurrentScope:total(selected.filter(x=>x.slot==='A').map(x=>x.scope)),
    drift:yes(x=>!x.currentConsistent),passInSameSlot:yes(x=>x.existingPass),
    recordedStrongActions:yes(x=>x.anchoredActions.length>0),
    askSwitch:yes(x=>x.switchPrompt),relayAlreadyAsked:yes(x=>x.choices.some(v=>v.includes('relay.'))),
    noQuestion:yes(x=>x.choices.length===0),measuredArt:yes(x=>x.measured),detail
  }
}
const history={sha256:hash(bytes),excludedTitles:excluded.size,blocked:analyze(blocked),weak:analyze(weak)}
// The following small controls are all outside every one of the original 300 source positions.
// Select by semantic conditions and public profile order, without goal-seeking or retrying.
const choose=predicate=>{
  const record=outside.find(r=>predicate(r,byId.get(r.id).available))
  assert.ok(record,'Missing out-of-sample comparison')
  return record
}
const art=choose((r,a)=>a[1][0]?.mode==='dossier')
const touch=choose((r,a)=>r!==art&&a[2][0]?.mode==='dossier'&&a[2][0]?.feel==='flow')
const options={seed:43,difficulty:'normal',target:3}
function assemble(a,key,b=art,c=touch){
  const ids=[a.id,b.id,c.id]
  assert.equal(unique(ids),3)
  assert.ok(ids.every(id=>!excluded.has(id)))
  const p=plan(ids,{...options,picks:[key,null,null]})
  assert.equal(p.status,'ready')
  assert.deepEqual(p.ids,ids)
  assert.equal(p.selections[0].key,key)
  const restored=readRecipe(compact(p))
  assert.deepEqual(restored.ids,ids)
  assert.deepEqual(restored.config,p.config)
  assert.deepEqual(restored.selections.map(v=>v.key),p.selections.map(v=>v.key))
  return p
}
const report=p=>({ids:p.ids,titles:p.rows.map(r=>r.title),picks:p.selections.map(v=>v.key),
  originalState:p.selections.map(v=>v.proof?.decision||v.mode)})
function press(g,key,n=36){
  for(let i=0;i<n;i++)g.step(1/60,i||!key?{}:{[key]:true})
  return g.snapshot()
}
const cue=(rule)=>choose((r,a)=>a[0].some(v=>v.rule===rule&&v.confidence==='strong'&&v.proof.decision==='confirm'))
function byCue(rule){
  const a=cue(rule)
  return assemble(a,byId.get(a.id).available[0].find(v=>v.rule===rule&&v.confidence==='strong').key)
}
const challenge=outside.filter(r=>byId.get(r.id).available[0].some(v=>v.rule==='actions.swapTeam'&&v.confidence==='strong')).slice(0,3)
assert.ok(challenge.length>0)
const switching=[]
for(const a of challenge){
  const evidence=switchPrompt(a)
  assert.ok(evidence)
  const p=assemble(a,'quest.switch'), alt=assemble(a,'~relay.sweep')
  assert.deepEqual(p.ids,alt.ids)
  assert.deepEqual(p.selections.slice(1),alt.selections.slice(1))
  assert.equal(isRelayPlan(alt),true)
  assert.equal(alt.coverage,'custom')
  const {createScene}=await loadRelay(alt)
  const original=quest(p.config)
  const before=original.snapshot(),after=press(original,'action')
  assert.equal(before.phase,'recruit')
  assert.equal(after.phase,'run')
  const left=after.active.map(x=>x.id)
  const later=press(original,'action')
  assert.deepEqual(later.active.map(x=>x.id),left)
  assert.ok(later.jumps>after.jumps)
  function attempt(swap){
    const g=createScene(alt.config),start=g.snapshot(),lead=start.leader,other=1-lead
    const go=start.direction===1?'right':'left'
    for(let i=0;i<Math.abs(start.plates[lead]-start.start);i++)press(g,go)
    const ready=g.snapshot()
    assert.equal(ready.actors[lead].col,ready.plates[lead])
    assert.equal(ready.open[other],true)
    press(g,swap?'action':null)
    for(let j=0;j<Math.abs(start.gates[other]-start.start);j++)press(g,go)
    const s=g.snapshot()
    return {swap,lead,start:start.start,plate:start.plates[lead],gate:start.gates[other],active:s.active,
      cols:s.actors.map(x=>x.col),opened:s.open[other],through:s.latched[other],energy:s.energy}
  }
  const leave=attempt(false),pass=attempt(true)
  assert.equal(leave.through,false)
  assert.equal(pass.through,true)
  assert.equal(pass.cols[pass.lead],pass.plate)
  assert.equal(pass.energy,leave.energy)
  switching.push({before:report(p),manual:report(alt),evidence,originalAction:{before:before.phase,after:after.phase,
    sameParty:left,jump:later.jumps},leave,pass})
}
const counterexamples=[
  choose(r=>r.summary?.includes('交替扮演')),
  choose(r=>/在[^，。]{1,26}与[^，。]{1,16}之间切换/.test(r.summary)&&/叙事|战役/.test(r.play?.join(''))),
  choose(r=>r.play?.includes('角色轮换')&&!r.play.includes('切换队员'))
].map(r=>{
  assert.equal(switchPrompt(r),null)
  return {id:r.id,title:r.title,offered:false}
})
assert.equal(unique(counterexamples.map(x=>x.id)),counterexamples.length)


// Other nearby decisions that can be demonstrated already. Only the final decision varies.
function training(){
  const p=byCue('actions.train')
  const choosePlan=kind=>{
    const g=quest(p.config),s=g.snapshot()
    assert.equal(s.phase,'supply')
    const i=s.options.findIndex(v=>v.kind===kind)
    assert.ok(i>=0)
    press(g,i===s.selected?null:'right')
    const after=press(g,'action')
    return {experience:after.experience,charges:after.charges,stamina:after.stamina}
  }
  const train=choosePlan('train'),rest=choosePlan('rest')
  assert.ok(train.experience<rest.experience&&train.charges>rest.charges)
  return {plan:report(p),train,rest}
}
function price(){
  const p=byCue('mechanism.quote')
  const sell=key=>{
    const game=workshop(p.config)
    for(const k of ['action','right','action','right',key])press(game,k)
    const {order}=game.snapshot(),s=press(game,'action')
    return {budget:order.budget,listed:order.listed,revenue:s.revenue,rejected:s.rejected,score:s.score}
  }
  const low=sell('down'),high=sell('up')
  assert.ok(low.budget===high.budget&&low.listed<high.listed&&low.revenue!==high.revenue)
  return {plan:report(p),low,high}
}
function furnishing(){
  const p=byCue('mechanism.furnish')
  const put=wrong=>{
    const game=collect(p.config),driver=placement(p.config,wrong)
    let s=game.snapshot()
    const {request,hp}=s
    for(let i=0;i<360&&s.score===0&&hp===s.hp;i++){
      game.step(1/60,driver(s,i));s=game.snapshot()
    }
    return {at:request.at,cursor:s.cursor,hp:s.hp,score:s.score}
  }
  const adjacent=put(false),distant=put(true)
  assert.ok(adjacent.at===distant.at&&adjacent.hp>distant.hp&&adjacent.score>distant.score)
  return {plan:report(p),adjacent,distant}
}
function artAndTempo(){
  const a=choose((r,v)=>v[0][0]?.engine==='jump'&&v[0][0].proof.decision==='pass')
  const b=choose((r,v)=>r!==a&&v[1][0]?.grade&&v[1][0]?.measurement)
  const c=choose((r,v)=>r!==b&&r!==a&&v[2][0]?.proof?.issue==='unmeasured'&&v[2][0]?.tempo==='think')
  const p=assemble(a,byId.get(a.id).available[0][0].key,b,c)
  const {measurement,grade}=p.selections[1]
  assert.deepEqual(p.config.grade,grade)
  assert.ok(measurement.count>0&&measurement.digest)
  // Counterfactual clock only. It is never a saved or accepted selection.
  const simulate=tempo=>{
    const config={...p.config,tempo}
    const g=jump(config)
    let debt=0,steps=0
    for(let t=0;t<30;t++){
      const active=t<6
      debt=advanceClock(debt,clockRate(config,active,0)/60,dt=>{
        g.step(dt,active?{right:true,action:true}:{})
        steps++
      })
    }
    const {x,y}=g.snapshot()
    return {steps,x,y}
  }
  const think=simulate(p.config.tempo),standard=simulate('standard')
  assert.ok(think.steps<standard.steps&&think.y!==standard.y)
  return {plan:report(p),measuredScreens:measurement.count,sourceDigest:measurement.digest,
    confirmedPaletteParametersOnly:grade,think,standard}
}
function lineup(){
  const a=choose((r,v)=>/调整阵容/.test(r.summary)&&v[0].some(x=>x.key==='quest.switch'))
  const p=assemble(a,'quest.switch')
  assert.equal(switchPrompt(a),null)
  function select(newPair){
    const g=quest(p.config),driver=travel(p.config)
    let s=g.snapshot()
    for(let i=0;i<1200&&s.phase!=='pair';i++){
      g.step(1/60,driver(s,i));s=g.snapshot()
    }
    assert.equal(s.phase,'pair')
    // The previous recruitment action was still down. Release the button before a new choice.
    s=press(g,null,24)
    const options=s.options.map(o=>o.skills.link)
    assert.ok(options.includes(0)&&options.includes(1))
    const at=options.indexOf(newPair?0:1)
    for(let k=0;k<options.length&&s.selected!==at;k++)s=press(g,'right')
    assert.equal(s.selected,at)
    s=press(g,'action')
    assert.equal(s.phase,'run')
    const {active,skills}=s
    for(let i=0;i<240&&s.stars===0;i++){
      g.step(1/60,driver(s,i));s=g.snapshot()
    }
    return {active:active.map(v=>v.id),link:skills.link,capacity:skills.capacity,first:s.stars}
  }
  const familiar=select(false),newPair=select(true)
  assert.ok(familiar.first>newPair.first&&newPair.first>0)
  return {plan:report(p),familiar,newPair}
}
const omitted=choose(r=>r.play?.includes('换人连携')&&/轮换不同角色/.test(r.summary))
assert.equal(switchPrompt(omitted),null)
const outsideTrials={options,switching,counterexamples,narrowMiss:{id:omitted.id,title:omitted.title,offered:false},lineup:lineup(),training:training(),price:price(),furnishing:furnishing(),artAndTempo:artAndTempo()}
const result={synthetic:true,graphics:false,liveFeedback:false,storedRatingsChanged:false,
  history,guards,outsideTrials}
const output=JSON.stringify(result,null,2)+'\n'
const dest=new URL('summary.json',import.meta.url)
const mode=process.argv[2]
assert.ok([undefined,'--record','--current'].includes(mode))
if(mode==='--record')writeFileSync(dest,output,{flag:'wx'})
if(!mode)assert.equal(hash(output),hash(readFileSync(dest)),'Public inputs changed. Use --current to compare, leaving the record intact.')
for(const {detail,...stats} of [history.blocked,history.weak])console.log(JSON.stringify(stats))
console.log('Outside original source IDs:',excluded.size,'excluded /',switching.length,'switch controls /',counterexamples.length,'negative comparisons')
console.log('Synthetic only. SHA256',hash(output))
if(mode==='--current')console.log(JSON.stringify(outsideTrials))
