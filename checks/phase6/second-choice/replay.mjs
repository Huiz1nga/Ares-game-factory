import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../../../library/live-catalog.mjs'
import {readRecipe,compact} from '../../../studio/forge/all.mjs'
import {arrangements} from '../../../studio/forge/arrange.mjs'
import {sideRoute,revise,entryKey} from '../../../studio/forge/refine.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {controlScheme,edgeBuffer,clockRate,advanceClock} from '../../../studio/forge/runtime.mjs'
import {makeDemo} from '../../../studio/forge/lens/index.mjs'
import {decorate} from '../../../studio/forge/finish.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'
import {previewDelta} from './preview.mjs'

const file=f=>new URL(f,import.meta.url)
const read=f=>JSON.parse(readFileSync(file(f),'utf8'))
const sample=read('sample.json')
const lib=new Map(records.map(r=>[r.id,r]))
const hash=x=>createHash('sha256').update(x).digest('hex')
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
const factories=new Map(), sources={}
async function create(c){
  if(!factories.has(c.engine)){
    assert.match(c.engine,/^[a-z]+$/)
    const path=file('../../../production/forge/'+c.engine+'/index.mjs')
    sources[c.engine]=hash(readFileSync(path))
    factories.set(c.engine,decorate(wrapGoal((await import(path)).createScene)))
  }
  return factories.get(c.engine)(c)
}
// 60 screen frames/sec. Model the public clock, buffering short button edges.
// No access to private fields. First tape probes input, not the complete game.
const buttons=['left','right','up','down','action']
const tape=t=>({right:t>=9&&t<21||t>=87&&t<105,action:t>=25&&t<40||t>=78&&t<81||t>=125&&t<128,
    left:t>=48&&t<62,up:t>=65&&t<71,down:t>=111&&t<116})
async function trace(c,keys,frames,metric){
  const scene=await create(c), buffer=edgeBuffer(),rows=[],readings=[]
  let debt=0,award=0,s=scene.snapshot()
  const first=s
  const add=()=>{
    rows.push(JSON.stringify(s))
    if(metric)readings.push(metric(s))
  }
  add()
  for(let t=0;t<frames;t++){
    const input=buttons.reduce((n,k,i)=>keys(t)[k]?n|(1<<i):n,0)
    const rate=clockRate(c,!!input,award)
    award=Math.max(0,award-1000/60)
    buffer.push(input)
    debt=advanceClock(debt,rate/60,dt=>{
      const bits=buffer.take()
      if(s.status==='playing')scene.step(dt,Object.fromEntries(buttons.map((k,i)=>[k,!!(bits&1<<i)])))
    })
    const next=scene.snapshot()
    if(next.score>s.score)award=124
    s=next
    add()
  }
  scene.reset()
  assert.equal(JSON.stringify(scene.snapshot()),rows[0],c.engine+' 重置状态不同')
  return {digest:hash(rows.join('\n')),readings,initial:first.hint,score:s.score,final:s.hint}
}
async function analyze(p){
  const c=p.config,o=p.selections[0],row=p.rows[0],d=describeMechanism(c),rec=lib.get(row.id)
  const demo=makeDemo(c)
  const a=await trace(c,tape,150)
  const clip=await trace(c,demo.keys,demo.frames,demo.metric)
  const control=await trace(c,()=>({}),demo.frames,demo.metric)
  const j=clip.readings.findIndex((v,i)=>control.readings[i]!==v)
  const k=clip.readings.findLastIndex((v,i)=>control.readings[i]!==v)
  const round=readRecipe(compact(p))
  assert.deepEqual(round.config,p.config)
  assert.deepEqual(round.ids,p.ids)
  return {ids:p.ids,config:c,owner:row.title,summary:!!rec.summary,
    evidenceHash:hash(JSON.stringify([rec.summary||null,rec.play])),origin:o.origin,cues:o.cues,
    key:o.key,scope:decisionScope(row,o).title,contract:d,control:controlScheme(c)[1],
    opening:a.initial,trace:a.digest,after:a.final,score:a.score,demo:{name:demo.name,frames:demo.frames,
      guide:demo.guide,firstDiff:j,lastDiff:k,example:j<0?null:[control.readings[k],clip.readings[k]],
      end:clip.readings.at(-1),sameAsIdle:clip.digest===control.digest}}
}
async function test(x,num){
  const versions=arrangements(x.ids),i=x.i??0,v=versions[i],r=sideRoute(versions,i)
  assert.ok(r)
  if(x.route!==undefined)assert.equal(r.index,x.route)
  const alt=versions[r.index],edits=new Map([[entryKey(alt.plan,0),r.key]])
  const z=r.changed?revise(alt,edits):alt
  assert.equal(r.changed,x.edit)
  assert.equal(sideRoute(versions,i,edits),null)
  assert.equal(z.plan.selections[0].key,x.b||x.key)
  if(x.a)assert.equal(v.plan.selections[0].key,x.a)
  assert.deepEqual([...v.plan.ids].sort(),[...z.plan.ids].sort())
  assert.equal(z.grounded,3)
  assert.ok(['part','core'].includes(z.match))
  const a=await analyze(v.plan),b=await analyze(z.plan)
  const card=previewDelta(v,z)
  const action=a.config.engine!==b.config.engine||a.config.pattern!==b.config.pattern
  const identical=same(a.config,b.config), traceEqual=a.trace===b.trace
  assert.equal(card.actionShortcut,action)
  if(identical)assert.ok(traceEqual)
  const letters=w=>w.order.map(j=>'ABC'[j]).join('')
  return {num,t:x.t,bucket:x.bucket||'firstRepeat',bag:x.ids.map(id=>lib.get(id).title),ids:x.ids,
    beforeIndex:i,afterIndex:r.index,from:letters(v),to:letters(z),viaEditor:r.changed,
    editorDefault:r.changed?alt.plan.selections[0].key:null,
    directTaps:r.changed?3:2,currentCTA:(i===r.index?'还可以试':'换成 '+'ABC'[r.order[0]]+' 的玩法')+' · '+b.contract.verb,
    action,identical,traceEqual,controlsEqual:a.control===b.control,a,b,card}
}
const rows=[],extra=[]
for(const x of sample.selected)rows.push(await test(x,rows.length+1))
for(const x of sample.repeats)if(!rows.some(y=>x.t===y.t))extra.push(await test(x,'r'+x.t))
const repeats=[...rows,...extra].filter(x=>!x.action&&x.beforeIndex===0)
assert.equal(repeats.length,sample.repeats.length)
const result={sources,rows,extra}
const report=file('evidence.json')
if(process.argv.includes('--new'))writeFileSync(report,JSON.stringify(result,null,2)+'\n',{flag:'wx'})
else assert.ok(same(result,read('evidence.json')),'公开版本或样本已变化，保留旧证据。')
console.log({sample:rows.length,extra:extra.length,repeats:repeats.length,
  countEqual:repeats.filter(x=>x.identical).length,sameTrace:repeats.filter(x=>x.traceEqual).length,
  diffControls:rows.filter(x=>!x.controlsEqual).length,
  heads:rows.filter(x=>x.beforeIndex===0).length,bothBrief:rows.filter(x=>x.a.summary&&x.b.summary).length,
  noContrast:rows.flatMap(x=>[x.a,x.b]).filter(y=>!y.demo.example).map(x=>x.key)})

