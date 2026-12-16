// Public catalogue replay. Annotations are joined after extraction for reporting only.
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {profiles} from '../../fusion/weave/catalog.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {createScene} from '../../production/forge/quest/index.mjs'
import {teamworkFor} from './teamwork.mjs'
import {teamworkFor as baseline} from './index.mjs'
import {read,key,sha,load,clean,save} from './panel.mjs'
import {reserve} from './remaining.mjs'
import {names,sort,labels,checkLocks,versions} from './measure.mjs'

function probeQuest(second){
  const scene=createScene({engine:'quest',world:'dusk',feel:'snap',difficulty:'normal',seed:4994,target:5,pattern:'switch'})
  const take=()=>{
    const {phase,selected,active,skills,hint,x,jumps}=scene.snapshot()
    return {phase,selected,active:active.map(a=>a.id),skills,hint,x,jumps}
  }
  const frames=[]
  for(let tick=0;tick<105;tick++){
    if([0,24,55,104].includes(tick))frames.push(take())
    scene.step(1/60,{right:(tick===15&&second)||tick>=60,left:false,up:false,down:tick===68,action:tick===25||tick===75})
  }
  assert.equal(frames[2].phase,'run')
  assert.deepEqual(frames[2].active,frames[3].active)
  scene.reset()
  assert.deepEqual(take(),frames[0])
  return frames
}
const blank=()=>({tp:0,fp:0,fn:0,tn:0})
const metrics=()=>({rows:blank(),actions:blank(),...Object.fromEntries(Object.values(names).map(n=>[n,blank()]))})
function update(counts,target,found){
  const add=(p,a,b)=>{counts[p][a?b?'tp':'fn':b?'fp':'tn']++}
  add('rows',target.length,found.length)
  for(const n of Object.values(names)){
    add('actions',target.includes(n),found.includes(n))
    add(n,target.includes(n),found.includes(n))
  }
}
function rates(counts){
  for(const v of Object.values(counts)){
    v.precision=v.tp+v.fp?+(v.tp/(v.tp+v.fp)).toFixed(4):null
    v.recall=v.tp+v.fn?+(v.tp/(v.tp+v.fn)).toFixed(4):null
  }
  return counts
}
const signalCode=signals=>sort(signals.map(s=>names[s.kind]))
const group=(o,k)=>{o[k]=(o[k]||0)+1}
const annotate=()=>{
  const refs=new Map()
  for(const part of ['dev','check','remaining']){
    const panel=part==='remaining'?reserve():load(part)
    const table=part==='remaining'?new Map(read('remaining.txt').trim().split(/\r?\n/).filter(s=>s&&!s.startsWith('#')).map(line=>{
      const [n,c]=line.split(' ')
      assert.ok(+n>0&&+n<=panel.length&&/^[SDCTP]+$|^U$/.test(c))
      return [+n,c]
    })):labels(part)
    for(const r of panel){
      if(!r.summary)continue
      assert.ok(!refs.has(r.key))
      const mark=table.get(r.n)||''
      refs.set(r.key,{part,n:r.n,target:mark==='U'?'':sort(mark),ambiguous:mark==='U'})
    }
  }
  assert.equal(refs.size,records.filter(r=>r.summary).length)
  return refs
}
function checkTrace(record,x){
  assert.deepEqual(teamworkFor({...clean(record),title:'忽略',id:'ignored',available:[]}),x)
  assert.ok(x.questions.length<=1)
  for(const entry of [...x.signals,...x.questions]){
    if(x.signals.includes(entry)){
      assert.ok(entry.evidence.length&&entry.operation&&entry.suggestion.cost&&entry.limit)
      assert.ok(entry.evidence.every(e=>e.field==='summary'))
    }
    for(const e of entry.evidence||[]){
      const str=Number.isInteger(e.index)?record[e.field][e.index]:record[e.field]
      assert.equal(str.slice(e.at,e.at+e.size),e.text)
      assert.ok(e.text.length)
    }
  }
  for(const q of x.questions){
    assert.equal(q.choices.at(-1).value,'skip')
    assert.equal(q.kind,x.signals.length?'borrow':'preference')
  }
}
function suite(){
  checkLocks(['dev.lock.json','source.lock.json','check.lock.json','teamwork.lock.json','remaining.lock.json'])
  const raw=records.map(r=>teamworkFor(r))
  const annotations=annotate()
  const current=new Map(profiles.map(p=>[p.id,p]))
  const result={coverage:{total:records.length,summary:annotations.size,old:{},suggested:{},supported:{},missing:{},questionOnly:{},tagOnly:{},mechanisms:{},confirmed:{},genres:{},questions:0,quiet:0,related:{},examples:[]},quality:{},hits:[],exceptions:[]}
  const c=result.coverage, quality=result.quality
  const {positive,negative}=JSON.parse(read('adversarial.json'))
  for(const [summary,expected] of [...positive,...negative.map(s=>[s,''])])assert.equal(signalCode(teamworkFor({summary}).signals),sort(expected),summary)
  result.challenges={positive:positive.length,negative:negative.length}
  for(const [i,r] of records.entries()){
    const x=raw[i],p=current.get(r.id)
    assert.ok(p)
    checkTrace(r,x)
    const offers=p.available[0],status=offers[0]?.proof?.decision||'none'
    group(c.old,status)
    if(!x.signals.length&&x.questions.length){
      group(c.questionOnly,x.questions[0].topic)
      if(!r.summary)group(c.tagOnly,x.questions[0].topic)
      c.questions++
    }
    if(!x.questions.length)c.quiet++
    if(!r.summary){assert.equal(x.signals.length,0);continue}
    const {part,n,target,ambiguous}=annotations.get(key(r))
    const found=signalCode(x.signals)
    const confirmed=[...found].filter(v=>target.includes(v)).join('')
    for(const k of [part,'all'])update(quality[k]??=metrics(),target,found)
    if(part==='remaining')update(quality.initialOnRemaining??=metrics(),target,signalCode(baseline(r).signals))
    const variants=offers.map(a=>a.engine+'.'+a.pattern)
    if(found){
      group(c.suggested,status)
      for(const a of found)group(c.mechanisms,a)
      result.hits.push({key:key(r),part,n,genre:r.genre,found,confirmed,status,variants,signals:x.signals.map(({kind,rule,evidence,operation})=>({kind,rule,operation,evidence}))})
    }
    if(confirmed){
      group(c.supported,status)
      for(const code of confirmed)group(c.confirmed,code)
      group(c.genres,r.genre)
      for(const k of ['quest.switch','story.sweep'])if(variants.includes(k))group(c.related,k)
    }
    if(target&&!confirmed)group(c.missing,status)
    if(target!==found)result.exceptions.push({part,n,key:key(r),target,found,ambiguous,status})
  }
  for(const s of Object.values(quality))rates(s)
  const verbs=Object.entries(games).flatMap(([e,g])=>Object.entries(g.variants).map(([p,v])=>[e+'.'+p,v]))
  result.current={engines:Object.keys(games).length,verbs:verbs.length,
    roleWords:verbs.filter(([k,v])=>/队|伴|配合|接力|共用|换人|切换角色|传递/.test(v)),
    probe:[probeQuest(false),probeQuest(true)]}
  assert.notDeepEqual(result.current.probe[0][2].skills,result.current.probe[1][2].skills)
  result.hashes=versions(['teamwork.mjs','index.mjs','../../fusion/weave/catalog.mjs','../../fusion/weave/components.mjs','../../production/forge/quest/index.mjs'])
  result.snapshot=sha(records.map(r=>[key(r),current.get(r.id).available[0].map(x=>[x.engine,x.pattern,x.proof?.decision])]))
  return result
}
const r=suite()
const {genres,examples,...summary}=r.coverage
console.log({...summary,genres:Object.keys(genres).length,reportedRows:r.hits.length})
console.table(r.quality.remaining)
console.table(r.quality.all)
console.log('original on remaining',r.quality.initialOnRemaining.rows)
console.log('selected pairs',r.current.probe.map(p=>p[2]),'reference',r.snapshot.slice(0,12))
if(process.argv.includes('--save'))save('coverage.json',{time:new Date().toISOString(),...r})
else {
 const {time,...saved}=JSON.parse(read('coverage.json'))
 if(sha(saved)===sha(r))console.log('Reproduced',time)
 else{
   console.log('Snapshot differs. No file was overwritten.')
   if(process.argv.includes('--strict'))process.exitCode=1
 }
}
