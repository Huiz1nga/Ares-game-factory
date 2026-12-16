// Read-only cross-check of public names, current runtime variants, and scope handoff.
// No presets, saved sessions or historical draws. Only --save creates the first report.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {scopeIntent} from '../intent-scope/index.mjs'
import {games,available} from '../../fusion/weave/components.mjs'
import {requestLimits} from './index.mjs'
const url=f=>new URL(f,import.meta.url)
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const hash=f=>sha(readFileSync(url(f)))
const read=f=>JSON.parse(readFileSync(url(f),'utf8'))
const result={sources:Object.fromEntries(['index.mjs','examples.json','criteria.md','challenge.json','boundaries.json','../intent-scope/index.mjs','../../fusion/weave/components.mjs','../../studio/forge/runtime.mjs','../../studio/forge/export.mjs'].map(f=>[f,hash(f)]))}
const ids=(s,c)=>requestLimits(s,c).map(x=>x.id).sort()
function score(rows){
  const pass=rows.filter(c=>JSON.stringify(c.ids)===JSON.stringify(ids(c.text)))
  return {total:rows.length,explicit:rows.filter(x=>x.ids.length).length,negative:rows.filter(x=>!x.ids.length).length,exact:pass.length}
}
result.initial=score(read('examples.json'))
result.extended=score(read('challenge.json'))
result.boundaries=score(read('boundaries.json'))
const hist={}
for(const {group,text,ids:expected} of read('examples.json')){
  const h=hist[group]??={count:0,miss:0,extra:0}
  h.count++
  const actual=ids(text)
  h.miss+=expected.filter(k=>!actual.includes(k)).length
  h.extra+=actual.filter(k=>!expected.includes(k)).length
}
result.groups=hist
const checks={names:records.length,checksum:sha(JSON.stringify(records.map(x=>x.title))),runs:0,failures:[]}
for(const {title} of records){
  const base='想借《'+title+'》的色调，'
  for(const [tail,want] of [['一个人安排三位伙伴组队',[]],['想双人同屏，导出 Unity 工程',['local','native']]]){
    const actual=ids(base+tail,null)
    if(String(actual)!==String(want))checks.failures.push({index:checks.runs,actual,want})
    checks.runs++
  }
}
result.quoted=checks
const scenes=[]
for(const engine of available){
  assert.match(engine,/^[a-z]+$/)
  const modulePath='../../production/forge/'+engine+'/index.mjs'
  const {createScene}=await import(modulePath)
  const variants=[]
  for(const [pattern,action] of Object.entries(games[engine].variants)){
    const cfg=Object.freeze({engine,world:'ink',feel:'flow',pattern,difficulty:'normal',seed:41,target:5})
    const scene=createScene(cfg)
    const start=scene.snapshot()
    assert.equal(start.status,'playing')
    const hits=requestLimits(action+'，'+start.hint,cfg)
    const extra=requestLimits('希望能联网对战，上传自制音乐，跨天存档',cfg)
    assert.deepEqual(extra.map(x=>x.id).sort(),['media','online','resume'])
    for(let frame=0;frame<12;frame++)scene.step(1/60,{left:false,right:frame>1,up:false,down:false,action:frame===2})
    const after=scene.snapshot()
    const more=requestLimits(after.hint,cfg)
    scene.reset()
    assert.equal(scene.snapshot().status,'playing')
    variants.push({pattern,action,first:start.hint,after:after.hint,unexpected:[...hits,...more]})
  }
  scenes.push({engine,source:hash(modulePath),variants})
}
result.scenes=scenes
const pairs=[
  ['只想选角色组队，不要联机',[]],
  ['想保留同屏双人，别用联网匹配',['local']],
  ['想做节奏游戏，不想导入自己的歌',[]],
  ['想开店，不要自动存档',[]],
  ['只想修改手感，不要原生安装包',[]],
  ['希望云存档，不想要每日签到',['resume']],
  ['保留上传自己的照片，但不要语音控制',['media']],
  ['想保留搭桥，不需要关卡编辑器',[]],
  ['开车时想听语音报弯，不需要同屏比赛',['voice']],
  ['我想要地图编辑器，但不用开麦',['editor']]
]
result.handoff=pairs.map(([raw,want])=>{
  const s=scopeIntent(raw)
  return {raw,want,candidate:s.candidateText,restrictions:s.avoid,held:!!s.question,actual:s.candidateText?ids(s.candidateText,null):null}
})
const variants=scenes.flatMap(s=>s.variants)
const handoff=result.handoff.filter(x=>!x.held&&String(x.want)===String(x.actual))
const wrong=variants.filter(x=>x.unexpected.length)
console.log(result.initial,result.extended,result.boundaries)
console.log('Quoted',checks.names,checks.runs,'failed',checks.failures.length)
console.log('Engines',scenes.length,'variants',variants.length,'flags on own actions or hints',wrong.length)
console.log('Scope contrast',handoff.length,'/',pairs.length)
if(wrong.length)console.log(wrong)
if(handoff.length!==pairs.length)console.log(result.handoff.filter(r=>!handoff.includes(r)))
if(process.argv.includes('--save'))writeFileSync(url('integration.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
else if(!process.argv.includes('--dry')){
  const previous=read('integration.json')
  console.log('Sources changed',Object.keys(result.sources).filter(k=>result.sources[k]!==previous.sources[k]))
  console.log('Identical snapshot',JSON.stringify(previous)===JSON.stringify(result))
}
assert.equal(result.initial.exact,result.initial.total)
assert.equal(result.extended.exact,result.extended.total)
assert.equal(result.boundaries.exact,result.boundaries.total)
assert.equal(wrong.length,0)
assert.equal(checks.failures.length,0)
assert.equal(handoff.length,pairs.length)
