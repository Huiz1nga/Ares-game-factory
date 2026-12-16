// Independent input recording and replay checks on the frozen menu, separate from acceptance.
import assert from 'node:assert/strict'
import {read,save} from './draw.mjs'
import {kit,takes,run as follow} from '../cut21/cases.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const exportsAt=process.env.ZC_CUT_FIXTURES
if(exportsAt)mkdirSync(exportsAt,{recursive:true})
import {trace,factory,buttons} from '../../phase5c/playback.mjs'
import {plan,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {rehearsal} from '../../../studio/forge/decision-lab/session.mjs'
import {makePortable,reopenPortable} from '../../../studio/highlights/portable/index.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {opts,digest} from '../../phase5/common.mjs'
const list=process.argv.includes('--baseline')?read('before.json').fixed:read('matrices.json').matrices.fixed,checks=[]
const cohort=row=>!row.ready?'answer':row.supported?'direct':'tentative'
for(const [i,row] of list.rows.entries()){
  row.n=i+1
  let p=plan(row.ids,opts)
  if(!row.ready){
    const ask=rehearsal(p),keys=ask.questions.map(q=>q.choices[0].key)
    let selected
    for(const k of keys){ask.choose(k);selected=ask.finish()}
    assert(selected)
    p=selected.next
  }
  assert.deepEqual(p.ids,row.ids)
  const recipe=compact(p),c=readRecipe(recipe).config
  if(row.ready)assert.equal(digest(c),row.config)
  const create=await factory(c),run=await trace(c)
  assert.equal(run.status,'won')
  const n=Math.min(3600,run.frame),sender=kit.track(create(c))
  let t=0
  loop:for(const [mask,count] of run.runs)for(let i=0;i<count;i++){
    if(t===n)break loop
    sender.scene.step(1/60,buttons(mask));t++
  }
  const recorded=sender.capture(),book=takes.prepare(create,c,kit,recorded)
  assert(book,'Missing recording '+row.n+' '+c.engine+' '+sender.takeReason())
  const selection=book.select()||book.select(book.latest)
  assert(selection,'No active segment '+row.n)
  const file=selection.file,tag=digest(file)
  const old=kit.hash(sender.scene.snapshot())
  const alt=await makePortable(recipe,undefined,{take:file}),opened=decodeReturn(alt.html)
  assert(!opened.point&&!opened.ticket&&!opened.discarded)
  assert.deepEqual(opened.take,file)
  const fresh=await reopenPortable(alt.html)
  assert(fresh.hasTake&&!fresh.hasPoint&&!fresh.hasTicket&&!fresh.discarded)
  const clip=takes.read(create,opened.config,kit,decodeReturn(fresh.html).take)
  assert(clip&&clip.count<=360&&clip.count>0)
  const cursor=clip.cursor(),a=cursor.seek(0).snapshot()
  assert.deepEqual(a,selection.before)
  const local=clip.start()
  const mid=Math.floor(clip.count/2)
  let halfway=mid===0?local.s:null
  for(let i=0;i<clip.count;i++){
    local.scene.step(1/60,kit.frame(clip.mask(i)))
    if(i+1===mid)halfway=local.scene.snapshot()
  }
  const end=cursor.seek(clip.count).snapshot()
  assert.deepEqual(end,selection.after);assert.deepEqual(local.scene.snapshot(),end)
  assert.deepEqual(cursor.seek(mid).snapshot(),halfway)
  assert.deepEqual(cursor.seek(clip.count).snapshot(),end)
  assert.equal(old,kit.hash(sender.scene.snapshot()))
  // Test the frame before and after each recorded input change as
  // well as the latest live step, midpoint, all shortcuts and invalid offsets.
  for(const delta of [null,'1',true,NaN,-1,.5,clip.last+1,clip.count+1])assert.equal(clip.branch(delta),null)
  const chosen=Math.min(clip.last,clip.actions[0]?.at||Math.floor(clip.count/2))
  const offsets=new Set([0,chosen,clip.last,Math.floor(clip.last/2)])
  for(let i=1;i<=clip.last;i++)if(clip.mask(i)!==clip.mask(i-1))
    for(const tick of [i-1,i,i+1])if(tick<=clip.last)offsets.add(tick)
  for(const v of clip.actions){
    assert(clip.mask(v.at)&~clip.mask(v.at-1))
    assert.equal(v.mask,clip.mask(v.at)&~clip.mask(v.at-1))
    offsets.add(v.at)
  }
  const seek=clip.cursor()
  for(const offset of Array.from(offsets).sort((a,b)=>a-b)){
    const q=clip.branch(offset)
    assert.equal(q.remaining,clip.count-offset)
    assert.equal(q.count,file.at+offset)
    assert.deepEqual(q.s,seek.seek(offset).snapshot())
    assert.deepEqual(q.point.runs,kit.pack(Uint8Array.from(file.runs.flatMap(([m,n])=>Array(n).fill(m))),file.at+offset))
    for(let j=offset;j<clip.count;j++)q.scene.step(1/60,kit.frame(clip.mask(j)))
    assert.deepEqual(q.scene.snapshot(),end)
  }
  const clean=decodeReturn((await makePortable(recipe)).html)
  assert(!clean.take&&!clean.ticket&&!clean.point)
  const incoming=kit.track(clip.start().scene,{inherited:true,temporary:clip.start().point.runs})
  incoming.scene.step(1/60,kit.frame(16));assert(!incoming.capture())
  incoming.scene.reset();incoming.scene.step(1/60,kit.frame(16))
  assert.deepEqual(incoming.capture().runs,[[16,1]])
  const n2=kit.valid(file.runs)
  const bad=[null,{...file,v:0},{...file,extra:'test'},{...file,at:-1},{...file,at:0.5},
    {...file,at:n2},{...file,end:'xxxxxxxx'},{...file,end:file.end==='ffffffff'?'0fffffff':'ffffffff'},
    {...file,code:file.code+'x'},{...file,runs:[[3,3601]]},{...file,runs:[[0,42]],at:0},
    {...file,runs:[[1,7],[1,10]],at:0},{...file,runs:[[1,1],[0,1]],at:1},
    {...file,runs:[[32,7]],at:0},{...file,runs:[[1,361]],at:0},{...file,runs:[[0,-2]],at:0},
    {...file,runs:[[16,1.1]],at:0}]
  for(const malformed of bad)assert.equal(takes.read(create,c,kit,malformed),null)
  assert.equal(takes.read(create,{...c,target:c.target+1},kit,file),null)
  assert.equal(digest(file),tag)
  const facts={n:row.n,cohort:cohort(row),rule:c.engine+'.'+c.pattern,engine:c.engine,
    frame:run.frame,total:t,cutStart:file.at,duration:clip.count,first:a.score,last:end.score,status:end.status,
    plainBytes:Buffer.byteLength(JSON.stringify(file)),fileBytes:Buffer.byteLength(alt.html),malformed:bad.length+1,
    offset:chosen,spots:clip.actions.length,offsets:offsets.size,firstAt:clip.branch(chosen).s.score,latest:clip.last,
    fingerprint:tag,originalUntouched:true,importEquivalent:true,unshared:true}
  if(exportsAt){
    const bits=Uint8Array.from({length:clip.count},(_,k)=>clip.mask(k))
    const {schedule,s}=follow(c,clip.start().scene,kit.pack(bits,bits.length))
    assert.deepEqual(s,clip.after)
    writeFileSync(join(exportsAt,row.n+'.html'),alt.html)
    const branch=follow(c,clip.branch(chosen).scene,kit.pack(bits.slice(chosen),bits.length-chosen))
    assert.deepEqual(branch.s,clip.after)
    writeFileSync(join(exportsAt,row.n+'.json'),JSON.stringify({schedule,branch:branch.schedule,tag}))
  }
  checks.push(facts)
}
const score={cases:checks.length,engines:new Set(checks.map(x=>x.engine)).size,
  rules:new Set(checks.map(x=>x.rule)).size,malformed:checks.reduce((s,x)=>s+x.malformed,0),
  min:Math.min(...checks.map(x=>x.duration)),max:Math.max(...checks.map(x=>x.duration)),
  endWon:checks.filter(x=>x.status==='won').length,maxBytes:Math.max(...checks.map(x=>x.fileBytes))}
assert.equal(checks.length,100)
const report={score,checks,humans:0,scope:'Internal deterministic command playback. First response simulated only for the 12 blocked rows. No uplift in evidence or product fit.'}
console.log(score,'verified offsets',checks.reduce((n,x)=>n+x.offsets,0))
if(exportsAt)writeFileSync(join(exportsAt,'receipts.json'),JSON.stringify(report))
if(process.argv.includes('--record'))save('codec.json',report)
if(process.argv.includes('--verify'))assert.deepEqual(read('codec.json'),report)
if(process.argv.includes('--compare')){
  const baseline=read('../round21/codec-final.json').checks
  const gameplay=({fileBytes,offset,offsets,firstAt,latest,spots,...x})=>x
  assert.deepEqual(checks.map(gameplay),baseline.map(gameplay))
}
