// 只使用公开目录和本季已录操作。核对登记后配方、原始轨迹和两条真实路径。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {clips} from '../manifest.mjs'
import {read,digest,expand,decode,hash} from '../choreography.mjs'
import {feed,lookup,signature,href,toPath,fromParams} from '../../model.mjs'
import {clipFile,knownClip} from '../../series.mjs'
import {moments,momentTime} from '../../moments.mjs'
import {takeOver} from '../../takeover.mjs'
import {decorate} from '../../../forge/finish.mjs'
import {withQuestArt} from '../../../forge/visual-choice/live/draw.mjs'
import {moments as delivered} from '../moments.mjs'
import {readRecipe} from '../../../forge/all.mjs'

const timeline=read('timeline.json'),choices=read('choices.json'),origins=read('origins.json')
const meta=read('reels/metadata.json'),rows=[]
const registered=feed.filter(p=>p.base==='./season12/').map(p=>p.id)
assert.deepEqual(registered,clips.map(c=>c.id))
assert.deepEqual(registered,meta.clips.map(c=>c.id))
assert.deepEqual(Object.keys(timeline),registered)
assert.equal(meta.humanEvidence,false)
assert.ok([...moments.keys()].every(knownClip))
const trace=(scene,runs)=>{
  const values=[digest(scene.snapshot())]
  for(const mask of expand(runs)){
    scene.step(1/60,decode(mask))
    values.push(digest(scene.snapshot()))
  }
  return values
}
for(const [i,c] of clips.entries()){
  const {id}=c,p=lookup.get(id),q=choices[i],o=origins[i],m=moments.get(id),t=timeline[id]
  assert.deepEqual([q.id,o.id,p.author,p.caption,p.challenge,p.config],[id,id,c.author,c.caption,c.challenge,c.config])
  assert.equal(clipFile(id),p.base+'reels/'+id)
  const discover=href(id),remix=toPath(p.recipe,id)
  const route=fromParams(new URL(remix,'http://127.0.0.1').searchParams)
  assert.equal(route.postId,id)
  const plan=readRecipe(route.recipe)
  assert.deepEqual(plan.config,c.config)
  assert.deepEqual(plan.ids,c.recipe.ids)
  assert.deepEqual(plan.selections.map(x=>x.key),c.sourceKeys)
  assert.equal(signature(p.recipe),t.sig)
  assert.deepEqual([m.frame,m.tick,momentTime(m)],[c.handoff.frame,c.handoff.tick,c.handoff.seek])
  assert.equal(m.tick,meta.clips[i].handoff.tick)
  assert.deepEqual(m,delivered.get(id))
  if(p.config.composition){
    const options={...p.recipe.options}
    delete options.composition
    const old={...p.recipe,options}
    assert.notEqual(signature(old),signature(p.recipe))
    assert.throws(()=>takeOver(()=>{throw Error('构图未拦截')},{...p,recipe:old,config:readRecipe(old).config},timeline,momentTime(m)),/不对应/)
    assert.equal(hash(readFileSync(new URL('../../../../'+o.art.path,import.meta.url))),o.art.sha256)
  }
  assert.equal(m.tick,t.firstTick+m.frame*t.stride)
  assert.deepEqual(expand(t.runs),expand([...q.beforeRuns,...q.afterRuns]))
  assert.equal(o.component.path,'production/forge/'+c.engine+'/index.mjs')
  const source=new URL('../../../../'+o.component.path,import.meta.url)
  assert.equal(hash(readFileSync(source)),o.component.sha256)
  const {createScene}=await import(source)
  const original=trace(createScene(p.config),t.runs)
  assert.equal(digest(original),o.traceHash)
  assert.equal(original[m.tick],q.startHash)
  const player=decorate(withQuestArt(createScene),false),studio=decorate(withQuestArt(createScene),true)
  assert.deepEqual(trace(player(p.config),t.runs),original)
  assert.deepEqual(trace(studio(p.config),t.runs),original)
  for(let f=0;f<t.frames;f++){
    const {scene,tick,frame}=takeOver(player,p,timeline,(f+.5)/30)
    assert.equal(f,frame)
    assert.equal(tick,t.firstTick+t.stride*f)
    assert.equal(scene.snapshot().status,'playing')
    assert.equal(digest(scene.snapshot()),original[tick])
  }
  const variants=[]
  for(const [name,runs,expected,endHash] of [['main',q.afterRuns,q.after,q.endHash],['other',q.alternateRuns,q.alternate,q.altHash]]){
    const {scene,tick}=takeOver(player,p,timeline,momentTime(m))
    const path=trace(scene,runs),s=scene.snapshot()
    assert.equal(path[0],q.startHash)
    assert.equal(path.at(-1),endHash)
    assert.deepEqual([tick+path.length-1,s.status,s.score,s.energy??s.stamina,s.hint],[expected.tick,expected.status,expected.score,expected.energy??expected.stamina,expected.hint])
    if(name==='main')assert.deepEqual(path,original.slice(tick))
    else assert.equal(digest(path),q.alternateTraceHash)
    const other=takeOver(studio,p,timeline,momentTime(m)).scene
    assert.deepEqual(trace(other,runs),path)
    variants.push({name,label:c[name],outcome:name==='main'?c.result:c.alternative,tick:expected.tick,
      score:s.score,energy:s.energy??s.stamina??null,reason:s.reason,details:s.actors?{positions:s.actors.map(a=>a.col),latched:s.latched,bumps:s.bumps}:{stars:s.stars,fruits:s.fruits,partners:s.active.map(v=>v.name)},status:s.status,hint:s.hint,hash:endHash})
  }
  assert.notEqual(variants[0].hash,variants[1].hash)
  assert.ok(variants[0].score>variants[1].score)
  for(const [patch,why] of [[{sig:t.sig+'-wrong'},/不对应/],[{runs:[]},/缺少片段/],[{runs:[[32,1]]},/无效操作/],[{lastTick:m.tick-1},/切点不匹配/]]){
    assert.throws(()=>takeOver(player,p,{[id]:{...t,...patch}},momentTime(m)),why)
  }
  rows.push({id,discover,remix,position:feed.indexOf(p)+1,author:p.channel.name,caption:p.caption,
    signature:t.sig,frames:t.frames,source:o.component,registered:knownClip(id),moment:m,seek:momentTime(m),
    handoffHash:q.startHash,traceHash:o.traceHash,variants})
  console.log(id,'F'+m.frame,'T'+m.tick,t.frames,'个可接手视频帧，双路得分',variants.map(v=>v.score).join('/'))
}
const report={humanEvidence:false,negativeCases:['错误签名','缺少按键','越界掩码','过期终点','移除自选构图（仅两条远征）'],rows}
const path=new URL('./links.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(report,JSON.parse(readFileSync(path)))
console.log('OK 发现页修饰关闭 / 工作台修饰开启，与原轨迹及反例一致')
