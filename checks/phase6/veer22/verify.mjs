// Offline acceptance against the current production scene, input recorder and clip reader.
import assert from 'node:assert/strict'
import {readFile, writeFile} from 'node:fs/promises'
import {factory, buttons, apply} from '../../phase5c/playback.mjs'
import {readRecipe, compact, plan} from '../../../studio/forge/all.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {takeKit} from '../../../studio/highlights/portable/take.mjs'
import * as api from './compare.mjs'

const {compare}=api
assert.deepEqual(Object.keys(api),['compare'])
// Re-import only this local function's text, never executable text from a recipe.
const source='export '+compare.toString()
const {compare:isolated}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const kit=batonKit(), takes=takeKit()
const load=async name=>JSON.parse(await readFile(new URL(name+'.json',import.meta.url),'utf8'))
const bits=r=>r.flatMap(([m,n])=>Array(n).fill(m))
const pack=ms=>kit.pack(ms,ms.length)
const keys=['score','hp','shield','gold','wind','hits','blocks','dashes','dodges']
const totals=s=>keys.map(k=>s[k])
const round=n=>Math.round(n*100)/100
const view=s=>({hash:kit.hash(s),tick:Math.round(s.time*60),x:round(s.x),y:round(s.y),status:s.status,
  ...Object.fromEntries(keys.map(k=>[k,s[k]]))})
function freeze(x){
  if(x && typeof x==='object'){
    for(const v of Object.values(x))freeze(v)
    Object.freeze(x)
  }
  return x
}
function checked(c,a,b){
  const args=freeze(JSON.parse(JSON.stringify([c,a,b])))
  const result=compare(...args)
  assert.deepEqual(isolated(...args),result)
  if(result){
    assert.deepEqual(Object.keys(result).sort(),['detail','headline'])
    assert.ok(result.headline.length>0&&result.detail.length>0)
  }
  return result
}
async function prove(name){
  const e=await load(name), {recipe,lead,clip,alternative,fork}=e
  assert.deepEqual(recipe,compact(plan(recipe.ids,recipe.options)))
  assert.equal(new Set(recipe.ids).size,3)
  const {config:c}=readRecipe(recipe),create=await factory(c)
  assert.equal(c.engine,'survive')
  const n=kit.valid(clip), head=kit.valid(lead), orig=bits(clip), trial=bits(alternative)
  assert.ok(head>0&&n>=180&&n<=360&&head+2*n<=3600)
  assert.equal(kit.valid(alternative),n)
  const xor=orig.map((m,i)=>m^trial[i])
  assert.equal(xor.findIndex(Boolean),fork)
  assert.ok(fork>=60&&fork<=150)
  const changed=xor.filter(Boolean).length
  assert.ok(xor.slice(fork,fork+changed).every(x=>x===xor[fork]))
  assert.deepEqual([xor[fork],changed],name==='example'?[16,6]:[3,90])

  // Capture the original using the same recorder and cutter as an outgoing clip.
  const recorded=kit.track(create(c))
  apply(recorded.scene,[...lead,...clip])
  const selected=takes.prepare(create,c,kit,recorded.capture()).select(head+n,n)
  const take=takes.read(create,c,kit,JSON.parse(JSON.stringify(selected.file)))
  assert.equal(take.count,n)
  assert.equal(take.file.at,head)
  assert.deepEqual(orig,orig.map((_,i)=>take.mask(i)))
  const pivot=take.branch(fork)
  assert.equal(pivot.remaining,n-fork)
  const cursor=take.cursor()
  assert.deepEqual(cursor.seek(fork).snapshot(),pivot.s)
  assert.equal(take.branch(n),null)
  function replay(ms){
    const scene=create(c)
    apply(scene,lead)
    const snapshots=[scene.snapshot()], changes=[]
    for(const [i,mask] of ms.entries()){
      scene.step(1/60,buttons(mask))
      const s=scene.snapshot(),prev=snapshots[i]
      const fields=keys.filter(k=>s[k]!==prev[k])
      if(fields.length)changes.push({at:i+1,...Object.fromEntries(fields.map(k=>[k,s[k]]))})
      snapshots.push(s)
    }
    const end=snapshots[n]
    assert.equal(end.status,'playing')
    assert.equal(Math.round(end.time*60),head+n)
    // Every offset through the fork must permit either tail with no state injection.
    for(let cut=0;cut<=fork;cut++){
      const branch=take.branch(cut)
      assert.deepEqual(branch.s,snapshots[cut])
      apply(branch.scene,pack(ms.slice(cut)))
      assert.deepEqual(branch.scene.snapshot(),end)
    }
    const guard=[]
    for(const at of [0,fork,n]){
      const point=kit.seal(create,c,pack([...bits(lead),...ms.slice(0,at)]),54)
      assert.ok(point)
      const r=kit.open(create,c,point)
      assert.deepEqual(r.s,snapshots[at])
      apply(r.scene,[[0,54]])
      guard.push(view(r.scene.snapshot()))
    }
    return {snapshots,changes,guard,end}
  }
  const a=replay(orig), b=replay(trial)
  assert.deepEqual(a.end,take.after)
  assert.deepEqual(a.snapshots[fork],pivot.s)
  let firstReport=null, positionOnly=null
  for(let t=0;t<=n;t++){
    const x=a.snapshots[t],y=b.snapshots[t]
    assert.deepEqual(cursor.seek(t).snapshot(),x)
    const f=checked(c,x,y),r=checked(c,y,x)
    assert.equal(f===null,r===null)
    assert.equal(checked(c,x,x),null)
    if(t<=fork)assert.equal(f,null)
    if(f&&!firstReport)firstReport={at:t,...f}
    if(f&&!positionOnly&&keys.every(k=>x[k]===y[k]))positionOnly={at:t,...f}
    if(x.dodges===y.dodges)assert.doesNotMatch(JSON.stringify(f),/躲过/)
    if(x.blocks===y.blocks)assert.doesNotMatch(JSON.stringify(f),/挡了/)
  }
  const x=a.end,y=b.end, forward=checked(c,x,y), reverse=checked(c,y,x)
  if(name==='example'){
    assert.deepEqual(totals(x),[2,2,1,1,1,1,0,0,0])
    assert.deepEqual(totals(y),[1,3,0,0,1,0,0,1,1])
    assert.equal(b.snapshots[fork+1].dashes,1)
    assert.equal(checked(c,a.snapshots[fork+1],b.snapshots[fork+1]),null)
    assert.deepEqual(forward,{headline:'比原片少1枚光团，多1颗心',detail:'多躲过1次碰撞，位置偏左下。你无盾，原片有盾。'})
    assert.deepEqual(reverse,{headline:'比原片多1枚光团，少1颗心',detail:'少躲过1次碰撞，位置偏右上。你有盾，原片无盾。'})
  }else{
    assert.deepEqual(totals(x),[2,3,0,2,0,0,1,0,0])
    assert.deepEqual(totals(y),[2,3,1,1,1,0,0,0,0])
    assert.match(positionOnly.headline,/位置比原片偏右/)
    assert.deepEqual(forward,{headline:'同为2/5，你有盾，原片无盾',detail:'护盾少挡了1次，多1枚提速光团，位置偏右。'})
    assert.deepEqual(reverse,{headline:'同为2/5，你无盾，原片有盾',detail:'护盾多挡了1次，少1枚提速光团，位置偏左。'})
  }
  // Refuse clock drift, missing and malformed data. These never go into an engine.
  assert.equal(compare({...c,engine:'jump'},x,y),null)
  assert.equal(compare({...c,target:7},x,y),null)
  for(const bad of [null,{},pivot.s,b.snapshots[n-1],{...y,blocks:undefined},
      {...y,time:NaN},{...y,score:y.score+1},{...y,shield:2},{...y,hp:0},
      {...y,x:Infinity},{...y,status:'won'},{...y,hits:-1},{...y,blocks:y.gold+1}]){
    assert.equal(compare(c,x,bad),null)
    assert.equal(compare(c,bad,x),null)
  }
  // Separate extension beyond the clip. Two real states at the first loss, then
  // one frozen clock. The second pair must not be described as simultaneous.
  const still=take.branch(fork).scene, moving=take.branch(fork).scene
  let elapsed=fork
  while(elapsed<600&&still.snapshot().status==='playing'){
    still.step(1/60,buttons(0))
    moving.step(1/60,buttons(trial[elapsed]??0))
    elapsed++
  }
  const end=still.snapshot(),other=moving.snapshot()
  assert.equal(end.status,'lost')
  assert.equal(other.status,'playing')
  const loss=checked(c,other,end)
  assert.equal(loss.headline,'你心数归零，原片还在场')
  assert.equal(checked(c,end,other).headline,'你还在场，原片心数归零')
  moving.step(1/60,buttons(0))
  assert.equal(checked(c,moving.snapshot(),end),null)
  return {config:c,lead:head,clip:n,fork,changedTicks:changed,changedMask:xor[fork],
    start:view(take.before),pivot:view(pivot.s),original:view(x),trial:view(y),
    events:{original:a.changes,trial:b.changes},firstReport,positionOnly,forward,reverse,
    after54Neutral:{start:a.guard[0],pivot:a.guard[1],original:a.guard[2],trial:b.guard[2]},
    extendedControl:{at:elapsed,trialThenRelease:view(other),releaseAtFork:view(end),loss}}
}
const result={example:await prove('example'),alternate:await prove('alternate')}
assert.notEqual(result.example.config.pattern,result.alternate.config.pattern)
if(process.argv.includes('--record')){
  await writeFile(new URL('evidence.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
}
assert.deepEqual(result,await load('evidence'))
for(const [name,r] of Object.entries(result)){
  console.log(name,r.config.pattern,'fork',r.fork,'of',r.clip,'ticks;',2*(r.fork+1),'resumptions OK')
  console.log(r.forward.headline,r.forward.detail)
  console.log(r.reverse.headline,r.reverse.detail)
}
console.log('PASS: real take, paired ticks, reverse, identical, invalid, frozen clock, serialized function')
