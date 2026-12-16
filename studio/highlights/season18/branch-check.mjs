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

const kit=batonKit(),branches=read('branch.json'),proofs=read('choices.json'),links=read('links.json')
const hands=read('hands.json').rows,editors=read('editor.json'),timeline=read('timeline.json'),rows=[]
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
  assert.ok(expand(t.lead).slice(first).includes(16))
  assert.ok(end-h>=60&&end-h<=240)
  for(const path of [t.main,t.other])assert.equal(kit.valid(path),end-h)
  const a=expand(t.main),b=expand(t.other)
  const x=a.findIndex((m,i)=>m!==b[i]),y=a.findLastIndex((m,i)=>m!==b[i])
  assert.ok(x>=0&&x===a.findIndex(Boolean)&&x===b.findIndex(Boolean))
  const primary=pack(a.slice(x,y+1)),secondary=pack(b.slice(x,y+1))
  assert.equal(primary.length,1)
  assert.equal(secondary.length,1)
  assert.deepEqual([primary[0][0],secondary[0][0]].sort(),[1,2])
  assert.equal(y-x+1,4)
  return {from:h+x+1,through:h+y+1,primary,secondary}
}
const facts={
  deduce:s=>({score:s.score,town:s.lastDelivery?.town??s.options[s.selected].town,lives:s.lives,errors:s.errors}),
  quest:s=>({score:s.score,pair:s.active.map(c=>c.name),jumps:s.jumps,stars:s.stars,fruit:s.fruits,stamina:[s.stamina,s.maxStamina]}),
  deck:s=>({score:s.score,hand:s.last.name,cost:s.last.cost,refund:s.last.refund,energy:s.energy,light:[s.light,s.need],phase:s.phase})
}
assert.equal(clips.length,3)
assert.equal(new Set(clips.map(c=>c.engine)).size,3)
for(const list of [posts,branches,proofs,tapes,links,editors,[...moments]])assert.equal(list.length,clips.length)
for(const [i,c] of clips.entries()){
  const {id,config,handoff}=c,b=branches[i],q=proofs[i],t=tapes[i],m=moments.get(id),e=editors[i]
  for(const r of [q,posts[i],links[i],e])assert.equal(r.id,id)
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
  const ui=hands.filter(h=>h.id===id)
  assert.deepEqual(ui.map(r=>r.input),['touch','keyboard'])
  const results=['main','other'].map((path,k)=>{
    const {s,scene,count}=kit.open(make,config,point)
    assert.deepEqual([tickOf(s),count,digest(s)],[m.tick,m.tick,q.startHash])
    for(const mask of expand(t[path]))scene.step(1/60,decode(mask))
    const final=scene.snapshot(),hash=digest(final)
    assert.deepEqual([tickOf(final),final.status,hash],[c.lastTick,'playing',k?q.altHash:q.endHash])
    const visible=facts[config.engine](final)
    assert.deepEqual(visible,facts[config.engine](k?q.alternate:q.after))
    for(const row of ui){
      assert.deepEqual([row.start.hash,row.start.frame,row.retrySame],[q.startHash,e.native,true])
      const result=row.outputs[k]
      assert.deepEqual([result.cut,result.tick,result.hash,result.frame],[path,c.lastTick,hash,e.endPixels[k]])
    }
    scene.step(1/60,decode(0))
    assert.deepEqual([tickOf(scene.snapshot()),scene.snapshot().status],[c.lastTick+1,'playing'])
    return {path,label:b.choices[k].label,visible,hash,rgba:e.endPixels[k]}
  })
  assert.notDeepEqual(results[0].visible,results[1].visible)
  assert.notEqual(results[0].rgba,results[1].rgba)
  const invalid=structuredClone(b)
  invalid.choices[0].label='字'.repeat(8)
  assert.throws(()=>copy(invalid),assert.AssertionError)
  assert.equal(kit.seal(make,config,[[0,m.tick]]),null)
  const extra=expand(t.other)
  extra[extra.length-1]=16
  assert.throws(()=>change({...t,other:pack(extra)}),assert.AssertionError)
  rows.push({id,frame:m.frame,leadTicks:m.tick,branchTicks:c.lastTick-m.tick,decision,results,continued:true})
  console.log(id,'接手',m.tick,'仅改',decision.from+'–'+decision.through,'终点',c.lastTick,results.map(r=>r.visible))
}
const report={secondsPerTick:1/60,invalidRejected:['label-too-long','empty-input','second-change'],rows}
if(process.argv.includes('--record'))writeFileSync(base('branch-proof.json'),JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,read('branch-proof.json'))
