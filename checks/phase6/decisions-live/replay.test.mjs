import assert from 'node:assert/strict'
import test from 'node:test'
import {branches,buttons,decisionScript,reading,compare,describe} from './decisions.mjs'
import {readFileSync} from 'node:fs'

const factory={}
for(const id of branches){
 const [e]=id.split('.')
 factory[e]=(await import('../../../production/forge/'+e+'/index.mjs')).createScene
}
const fixture=(id,seed=262)=>{const [engine,pattern]=id.split('.');return {engine,pattern,seed,world:'ink',difficulty:'normal',target:5,feel:'flow'}}
const replay=(config,track,limit=Infinity)=>{
 const scene=factory[config.engine](config)
 for(const [n,key] of track.inputs){
  assert.ok(Number.isInteger(n)&&n>0&&Number.isInteger(key)&&key>=0&&key<32)
  const controls=buttons(key)
  for(let t=0;t<Math.min(n,limit);t++)scene.step(1/60,controls)
  limit-=n
  if(limit<=0)break
 }
 return scene.snapshot()
}
function verify(config){
 const raw=decisionScript(Object.freeze(config),factory[config.engine])
 assert.ok(raw,JSON.stringify(config))
 const plan=JSON.parse(JSON.stringify(raw))
 assert.deepEqual(plan.config,config)
 assert.equal(plan.hz,60)
 assert.ok(plan.frames>plan.split&&plan.split>0)
 const end=plan.tracks.map(t=>{
  assert.equal(t.inputs.reduce((n,[count])=>n+count,0),plan.frames)
  const actual=reading(config,replay(config,t)).values
  assert.deepEqual(actual,t.end)
  return actual
 })
 assert.notDeepEqual(end[0],end[1])
 assert.ok(compare(config,...end))
 assert.equal(compare(config,end[0],end[0]),null)
 assert.equal(compare(config,end[1],end[0]),null)
 return plan
}

test('未知分支、空配置、异常局号不预设其他动作',()=>{
 const cfg=fixture(branches[0])
 for(const v of [null,undefined,{}, {...cfg,engine:'other'},{...cfg,pattern:'other'},{...cfg,seed:0},{...cfg,seed:10000},{...cfg,target:4}]){
  assert.equal(describe(v),null)
  assert.equal(decisionScript(v,()=>{throw new Error('unexpected factory')}),null)
 }
})
test('初态及分岔前完整状态一致，按键在分岔帧首次不同',()=>{
 for(const id of branches){
  const c=fixture(id)
  const {split,tracks}=verify(c)
  const flat=tracks.map(t=>t.inputs.flatMap(([n,k])=>Array(n).fill(k)))
  assert.equal(split,flat[0].findIndex((k,i)=>k!==flat[1][i]))
  for(const t of [0,split])assert.deepEqual(replay(c,tracks[0],t),replay(c,tracks[1],t))
  assert.deepEqual(replay(c,tracks[0]),replay(c,tracks[0]))
 }
})
test('八种选择逐一保存再重放。四十个等距种子，手感和难度全交叉，轮换场景与目标',()=>{
 const results={}
 for(const id of branches){
  let count=0,frames=0,maxBytes=0
  const unique=new Set()
  for(let i=0;i<40;i++)for(const feel of ['flow','snap','weight'])for(const difficulty of ['easy','normal','hard']){
   const c={...fixture(id,Math.round(1+i*9998/39)),world:['ink','alpine','neon','dusk'][i%4],target:[3,5,7][i%3],feel,difficulty}
   const p=verify(c)
   count++;frames+=p.frames
   maxBytes=Math.max(maxBytes,Buffer.byteLength(JSON.stringify(p)))
   unique.add(JSON.stringify(p.tracks.map(t=>t.inputs)))
  }
  results[id]={count,frames,maxBytes,unique:unique.size}
  assert.equal(count,360)
 }
 console.table(results)
})
test('换手感仍要确认惯性是否滑出平台',()=>{
 const c={...fixture('jump.sweep',2),feel:'weight',difficulty:'hard'}
 const plan=verify(c)
 const s=factory.jump(c)
 const edge=s.snapshot().platforms[0].x+s.snapshot().platforms[0].width
 while(s.snapshot().x<edge-13)s.step(1/60,buttons(2))
 for(let i=0;i<60;i++)s.step(1/60,buttons(i===0||s.snapshot().vy<0?18:2))
 const x=s.snapshot()
 assert.equal(x.score,1)
 assert.equal(x.platform,-1)
 assert.equal(plan.tracks[0].end.platform,1)
})
test('反例。把一局按键直接搬去新种子会破坏部分对照',()=>{
 const result={}
 for(const id of branches){
  const script=verify(fixture(id))
  const broken=[]
  for(let seed=1;seed<=32;seed++){
   const c=fixture(id,seed)
   const ends=script.tracks.map(t=>reading(c,replay(c,t)).values)
   if(!compare(c,...ends))broken.push(seed)
   verify(c)
  }
  result[id]=broken.length
 }
 for(const id of ['story.pulse','deck.pulse','drive.sweep','pulse.switch'])assert.ok(result[id]>0,id)
 console.log('旧输入失效数，每项32局',result)
})
test('离线包只用内嵌内容，按键和选择描述不依赖测试或演练台',()=>{
 const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
 assert.doesNotMatch(read('decisions.mjs'),/^import |\bdocument\b|\bwindow\b|\beval\(/m)
 const html=read('index.html')
 assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+href=|\bfetch\s*\(|WebSocket|XMLHttpRequest/)
 assert.equal(html.split('function createScene(').length-1,8)
})
test('交接示例是八份可直接消费的纯数据，同时与当前生成器一致',()=>{
 const examples=JSON.parse(readFileSync(new URL('examples.json',import.meta.url),'utf8'))
 assert.deepEqual(Object.keys(examples),branches)
 for(const id of branches)assert.deepEqual(verify(fixture(id)),examples[id])
})
