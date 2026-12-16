// Local-only verification. This module never ships through index.mjs.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {games} from '../../fusion/weave/components.mjs'
import {paired} from '../../studio/forge/compare.mjs'
import {decorate} from '../../studio/forge/finish.mjs'
import {makeDemo} from '../../studio/forge/lens/index.mjs'
import {wrapGoal,goalsFor} from '../../production/goals/index.mjs'
import {describeChoice} from './index.mjs'
import {choicesFor} from './using.mjs'
import {reading} from './phrases.mjs'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')
const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const add=(o,k)=>{o[k]=(o[k]||0)+1}
const saved=process.argv.includes('--record'),check=process.argv.includes('--check')
assert.ok(!(saved&&check))
const feels=['flow','snap','weight']
const runs=[
 {seed:1,target:3,difficulty:'easy',world:'ink'},
 {seed:42,target:5,difficulty:'normal',world:'alpine'},
 {seed:815,target:7,difficulty:'hard',world:'neon'}
]
const counts={categories:Object.keys(games).length,conditions:0,cards:0,missing:0,byEngine:{},type:{},byTempo:{},challenge:0,
  currentReference:0,changedBeforeFinish:0,unchangedBoard:0,slowAfterAward:0}
const shaTraces=createHash('sha256'),examples=[]
const paths=['./index.mjs','./using.mjs','./phrases.mjs','./playback.mjs',
 '../../studio/forge/compare.mjs','../../studio/forge/lens/index.mjs','../../studio/forge/extra-controls/lens.mjs',
 '../../studio/forge/controls.mjs','../../studio/forge/runtime.mjs','../../studio/forge/gestures/index.mjs',
 '../../studio/forge/extra-controls/index.mjs','../../production/goals/index.mjs','../../studio/forge/finish.mjs']
function verify(c,factory,record=false){
 const menu=choicesFor(factory,c)
 const demo=makeDemo(c)
 counts.conditions++
 if(c.challenge)counts.challenge++
 assert.ok(menu)
 for(const feel of feels){
    const row=menu[feel]
    const b={...c,feel}
    if(record){
       assert.deepEqual(describeChoice(c,feel),row)
       examples.push(row)
    }
    if(!row){counts.missing++;continue}
    for(const text of [row.action,row.result,row.cost])assert.ok(text?.length&&!/undefined|NaN|Infinity/.test(text))
    const m=row.measurement
    const a={...c,feel:m.reference}
    assert.notEqual(feel,a.feel)
    assert.equal(m.feel,feel)
    assert.equal(m.comparedToCurrent,m.reference===c.feel)
    const take=paired(factory,a,b,2)
    assert.equal(take.demo.frames,demo.frames)
    for(let tick=0;tick<demo.frames;tick++){
      const input=Object.fromEntries(m.intervals.filter(([start,end])=>start<=tick&&tick<end).map(t=>[t[2],true]))
      assert.deepEqual(input,take.demo.keys(tick))
      take.step()
      if(take.tick===m.at&&m.type!=='tap'&&m.type!=='attempts'){
        assert.equal(m.picked.at,reading(b,take.sides[1].s,take.demo))
        assert.equal(m.against.at,reading(a,take.sides[0].s,take.demo))
      }
    }
    assert.equal(take.tick,m.frames)
    assert.equal(m.picked.metric,take.sides[1].metric)
    assert.equal(m.against.metric,take.sides[0].metric)
    assert.equal(take.sides[1].s.status,m.picked.status)
    assert.equal(take.sides[0].s.status,m.against.status)
    if(m.type==='during'){
      assert.equal(m.sameEnd,true)
      assert.notEqual(m.picked.at,m.against.at)
      assert.ok(m.at<m.frames)
      counts.changedBeforeFinish++
    }
    if(m.type==='window'){
      assert.equal(c.engine,'pulse')
      assert.equal(take.first,null)
    }
    if(m.type==='attempts'){
      assert.equal(c.engine,'logic')
      assert.ok(take.timingOnly&&take.sameEnd)
      assert.equal(m.picked.attempts,take.sides[1].s.presses)
      assert.equal(m.against.attempts,take.sides[0].s.presses)
      counts.unchangedBoard++
    }
    if(m.type==='end')assert.notEqual(m.picked.end,m.against.end)
    if(m.comparedToCurrent)counts.currentReference++
    if(m.picked.slow&&c.tempo==='strike')counts.slowAfterAward++
    counts.cards++
    add(counts.byEngine,c.engine)
    add(counts.type,m.type)
    add(counts.byTempo,c.tempo)
    shaTraces.update(JSON.stringify(row)+'\n')
 }
}
for(const [engine,game] of Object.entries(games)){
 const file='../../production/forge/'+engine+'/index.mjs'
 paths.push(file)
 const module=await import(file)
 const factory=decorate(wrapGoal(module.createScene))
 for(const pattern of Object.keys(game.variants)){
  for(const extra of runs)for(const tempo of ['standard','quick','relaxed','think','watch','strike','steady']){
    const c={engine,pattern,...extra,tempo,feel:'flow'}
    verify(c,factory,pattern==='sweep'&&tempo==='standard'&&c.difficulty==='normal')
  }
  const c={engine,pattern,seed:9999,target:3,difficulty:'normal',world:'dusk',tempo:'strike',feel:'weight',challenge:'decision'}
  if(goalsFor(c))verify(c,factory)
  // Force an early-input comparison where a different window need not
  // change the recorded judgement. Use the identical official key tape.
  if(engine==='pulse')for(const feel of ['snap','weight']){
    verify({...runs[2],pattern,engine,tempo:'quick',feel},factory)
  }
 }
}
assert.equal(counts.categories,23)
const output={...counts,trace:shaTraces.digest('hex'),example:sha(examples),
 modules:Object.fromEntries(paths.map(path=>[path,sha(read(path))]))}
for(const [name,data] of [['examples.json',examples],['verification.json',output]]){
 if(saved)writeFileSync(new URL(name,import.meta.url),JSON.stringify(data,null,2)+'\n',{flag:'wx'})
 if(check)assert.equal(sha(JSON.parse(read(name))),sha(data),name+' drift; run verify.mjs for current results')
}
console.log(counts)
