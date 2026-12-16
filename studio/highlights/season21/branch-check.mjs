// 从下游实际消费的 tapes、branch 和接手片段重放，两路独立打开同一份 baton。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {batonKit} from '../portable/baton.mjs'
import {decodeStep} from '../portable/transfer.mjs'
import {decorate} from '../../forge/finish.mjs'
import {read,base,decode,digest,expand,pack} from './choreography.mjs'
import {clips} from './manifest.mjs'
import {posts} from './catalog.mjs'
import {moments} from './moments.mjs'
import {tapes} from './takes.mjs'
import {goals,visible as facts} from './goals.mjs'
import {choicesFor} from '../portable/choice/index.mjs'
import {forkKit} from '../portable/choice/engine.mjs'
import {challengeKit} from '../portable/choice/challenge.mjs'
const fork=forkKit(),challenge=challengeKit()
const additions={},registered=process.argv.includes('--registered')

const kit=batonKit(),branches=read('branch.json'),proofs=read('choices.json'),links=read('links.json')
const samplesOnly=process.argv.includes('--examples-only')
const hands=samplesOnly?[]:read('hands.json').rows,editors=samplesOnly?clips:read('editor.json')
const timeline=read('timeline.json'),rows=[]
const tickOf=s=>s.tick??Math.round(s.time*60)
const keys=(x,fields)=>assert.deepEqual(Object.keys(x).sort(),fields.split(' ').sort())
const short=(s,n)=>assert.ok(typeof s==='string'&&s.trim()===s&&s.length&&[...s].length<=n&&!/[\r\n]/.test(s))
function copy(b){
  keys(b,'title question choices')
  short(b.title,8)
  short(b.question,26)
  assert.equal(b.choices.length,2)
  for(const c of b.choices){keys(c,'label result');short(c.label,7);short(c.result,33)}
  assert.notEqual(b.choices[0].label,b.choices[1].label)
  assert.notEqual(b.choices[0].result,b.choices[1].result)
}
function change(t){
  keys(t,'lead main other cut')
  const [first,h,hero,end]=t.cut
  assert.ok(first<h&&h<hero&&hero<=end)
  assert.equal(kit.valid(t.lead),h)
  assert.ok(expand(t.lead).slice(first).some(Boolean))
  assert.ok(end-h>=60&&end-h<=240)
  for(const path of [t.main,t.other])assert.equal(kit.valid(path),end-h)
  const a=expand(t.main),b=expand(t.other)
  const x=a.findIndex((m,i)=>m!==b[i]),y=a.findLastIndex((m,i)=>m!==b[i])
  assert.ok(x>=0&&x>=a.findIndex(Boolean)&&x>=b.findIndex(Boolean))
  const primary=pack(a.slice(x,y+1)),secondary=pack(b.slice(x,y+1))
  assert.equal(primary.length,1)
  assert.equal(secondary.length,1)
  assert.ok(y-x+1<=60)
  assert.deepEqual(fork.difference(t.main,t.other),{from:x,end:y+1,masks:[a[x],b[x]],length:end-h})
  return {from:h+x+1,through:h+y+1,primary,secondary}
}
assert.equal(clips.length,3)
assert.equal(new Set(clips.map(c=>c.engine)).size,3)
for(const list of [posts,goals,branches,proofs,tapes,links,editors,[...moments]])assert.equal(list.length,clips.length)
for(const [i,c] of clips.entries()){
  const {id,config,handoff}=c,b=branches[i],q=proofs[i],t=tapes[i],m=moments.get(id),e=editors[i]
  for(const r of [q,posts[i],links[i],e])assert.equal(r.id,id)
  const goal=goals[i]
  assert.equal(goal.id,id)
  copy(b)
  assert.deepEqual(b,{title:c.name,question:m.tease,choices:[
    {label:c.main,result:c.result},{label:c.other,result:c.alternative}]})
  assert.deepEqual([m.tick,m.frame,m.lead],[handoff.tick,handoff.frame,handoff.prompt])
  const decision=change(t)
  assert.deepEqual(decision,q.decision)
  assert.deepEqual(t.cut,[c.firstTick,m.tick,c.hero.tick,c.lastTick])
  assert.deepEqual([t.lead,t.main,t.other],[q.beforeRuns,q.afterRuns,q.alternateRuns])
  assert.deepEqual(expand(timeline[id].runs),expand([...t.lead,...t.main]))
  const {createScene}=await import('../../../production/forge/'+config.engine+'/index.mjs')
  const make=decorate(createScene,true)
  const point=kit.seal(make,config,t.lead,54)
  assert.ok(point)
  assert.deepEqual(point,decodeStep(links[i].fragment,config))
  const check=fork.check(make,config,[t.lead,t.main,t.other],kit,b)
  assert.ok(check&&check.impact.changed.length>0)
  assert.deepEqual(check.point,point)
  assert.equal(digest(check.initial),q.startHash)
  assert.deepEqual(check.labels,[c.main,c.other])
  assert.deepEqual(check.pair.map(digest),[q.endHash,q.altHash])
  assert.ok(!goal.test(check.initial,check.initial))
  const sample={id,tag:kit.tag(config),end:point.end,tape:check.tape,copy:b,expected:check.impact.summary}
  additions[config.engine]=[sample]
  const {data}=choicesFor(config)
  const examples=registered?data.examples:[...(data.examples||[]).filter(row=>row.id!==id),sample]
  const turn=fork.pick(make,config,kit,{...data,examples},point)
  assert.ok(turn?.here&&turn.kind==='example'&&turn.id===id)
  assert.deepEqual(turn.tape,check.tape)
  assert.deepEqual(turn.extra,b)
  if(samplesOnly)continue
  const task={key:goal.key,title:goal.title,met:s=>goal.test(s,check.initial),miss:s=>goal.miss(s,check.initial)}
  assert.equal(e.invite,null)
  if(registered){
    const official=challenge.list({create:make,c:config,kit,fork,turn,point,extra:data.extra}).find(g=>g.key===goal.key)
    assert.ok(official,'待登记本季挑战 '+id)
    assert.equal(official.title,goal.title)
    assert.deepEqual(challenge.clean(official.ticket,kit,config,point),official.ticket)
    Object.assign(task,official)
  }
  const ui=hands.filter(h=>h.id===id)
  assert.deepEqual(ui.map(r=>r.input),['touch','keyboard'])
  const results=['main','other'].map((path,k)=>{
    const {s,scene,count}=kit.open(make,config,point)
    assert.deepEqual([tickOf(s),count,digest(s)],[m.tick,m.tick,q.startHash])
    const judge=challenge.judge(task)
    let firstHit=null,missAt=null
    for(const mask of expand(t[path])){
      scene.step(1/60,decode(mask))
      const live=scene.snapshot()
      judge.step(live,decode(mask))
      assert.equal(goal.test(live,s),task.met(live))
      assert.equal(goal.miss(live,s),task.miss(live))
      if(firstHit===null&&missAt===null){
        if(goal.test(live,s))firstHit=tickOf(live)
        else if(goal.miss(live,s))missAt=tickOf(live)
      }
    }
    if(k)assert.equal(firstHit,null)
    else assert.ok(firstHit>=decision.from&&firstHit<=c.lastTick)
    const final=scene.snapshot(),hash=digest(final)
    assert.equal(judge.read().result,k?'miss':'won')
    assert.equal(judge.read().tick,(firstHit??missAt)-count)
    assert.deepEqual([tickOf(final),final.status,hash],[c.lastTick,'playing',k?q.altHash:q.endHash])
    const visible=facts[config.engine](final)
    assert.deepEqual(visible,facts[config.engine](k?q.alternate:q.after))
    for(const row of ui){
      assert.deepEqual([row.start.nodeHash,row.start.hash,row.start.frame,row.retrySame],[q.startHash,e.browserHashes[0],e.native,true])
      const result=row.outputs[k]
      assert.deepEqual([result.cut,result.tick,result.nodeHash,result.hash,result.frame,result.goal],
        [path,c.lastTick,hash,e.browserHashes[k+1],e.endPixels[k],k?'miss':'done'])
    }
    scene.step(1/60,decode(0))
    assert.deepEqual([tickOf(scene.snapshot()),scene.snapshot().status],[c.lastTick+1,'playing'])
    return {path,label:b.choices[k].label,firstHit,missAt,achieved:firstHit!==null,visible,hash,rgba:e.endPixels[k]}
  })
  assert.notDeepEqual(results[0].visible,results[1].visible)
  assert.notEqual(results[0].rgba,results[1].rgba)
  const invalid=structuredClone(b)
  invalid.choices[0].label='字'.repeat(8)
  assert.throws(()=>copy(invalid),assert.AssertionError)
  assert.equal(kit.seal(make,config,[[0,m.tick]]),null)
  const extra=expand(t.other)
  extra[extra.length-1]^=16
  assert.throws(()=>change({...t,other:pack(extra)}),assert.AssertionError)
  assert.equal(fork.check(make,config,[t.lead,t.main,pack(extra)],kit,b),null)
  assert.equal(fork.check(make,config,[t.lead,t.main,t.main],kit,b),null)
  rows.push({id,goal:goal.title,predicate:goal.test.toString(),miss:goal.miss.toString(),key:goal.key,impact:check.impact.summary,frame:m.frame,leadTicks:m.tick,branchTicks:c.lastTick-m.tick,decision,results,continued:true})
  console.log(id,'接手',m.tick,'仅改',decision.from+'–'+decision.through,'终点',c.lastTick,results.map(r=>r.visible))
}
const exact='// 造场出品 · 按引擎追加，保留各自原有入口。\nexport const additions='+JSON.stringify(additions,null,2)+'\n'
if(process.argv.includes('--record'))writeFileSync(base('examples.mjs'),exact)
else assert.deepEqual((await import('./examples.mjs')).additions,additions)
const report={secondsPerTick:1/60,invalidRejected:['label-too-long','empty-input','second-change','identical'],rows}
if(!samplesOnly){
  if(process.argv.includes('--record'))writeFileSync(base('branch-proof.json'),JSON.stringify(report,null,2)+'\n')
  else assert.deepEqual(report,read('branch-proof.json'))
}
