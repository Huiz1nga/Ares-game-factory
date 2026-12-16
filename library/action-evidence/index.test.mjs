import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {recommend} from './index.mjs'
import {describeMechanism} from '../decision-contracts/index.mjs'
import {createScene} from '../../production/forge/deck/index.mjs'
const offer=(key,more={})=>{
 const [engine,pattern]=key.split('.')
 return {key,engine,pattern,confidence:'partial',mode:'rule',proof:{decision:'pass',issue:''},...more}
}
const record=(summary='',play=[],genre='')=>({summary,play,genre})
const lead='sport.sweep', second='deck.pulse'
const plan=()=>[offer(lead),offer(second)]
const sample=record('按顺序出牌触发连锁')
const cases=[
 ['deck.pulse','按顺序出牌触发连锁'],['deck.sweep','耗尽能量出牌返还能量'],['story.sweep','选择对话影响同伴关系'],
 ['jump.switch','在平台边起跳落在高处'],['logic.switch','踩下踏板打开通路'],['merge.sweep','交换相邻果子消除三枚'],
 ['tactics.pulse','沿路布置防御塔挡住来敌'],['workshop.switch','根据预算报价成交'],['dispatch.switch','给各工位调配人手完成装箱'],
 ['sport.pulse','看准力度推杆入洞'],['construct.sweep','用有限材料搭桥让两端连通'],['expedition.switch','在氧气限制下采集物资带回船上']
]
test('独立 ES 模块，不读取外部数据',t=>{
 const src=readFileSync(new URL('./index.mjs',import.meta.url))
 assert.doesNotMatch(src.toString(),/\b(?:import|require|fetch|XMLHttpRequest|eval)\b/)
 assert.ok(src.length<16*1024)
 t.diagnostic('源码 '+src.length+' 字节，gzip '+gzipSync(src).length+' 字节')
})
test('原有 23 类和两个独立组件的分支只有传入后才可排序',()=>{
 const names='drive jump fly traverse survive aim duel pulse stealth story workshop quest tactics idle logic circuit deck sport collect merge settle dispatch deduce construct expedition'.split(' ')
 const xs=names.flatMap(e=>['sweep','switch','pulse'].map(p=>offer(e+'.'+p)))
 assert.equal(xs.length,75)
 assert.equal(xs.slice(0,69).filter(v=>describeMechanism(v)).length,69)
 const a=recommend(record(),xs)
 assert.equal(a.suggested,null)
 assert.deepEqual(a.ranking.filter(x=>x.covered).map(x=>x.key),xs.map(x=>x.key))
 assert.equal(recommend(sample,xs.filter(v=>v.engine!=='deck')).suggested,null)
})
test('直接证据分别定位动作、相关条件、结果，结果必须同句在后',()=>{
 for(const [key,s] of cases){
  const r=record('🍃《题名》'+s)
  const a=recommend(r,[offer(lead),offer(key)])
  assert.equal(a.code,'chain',key)
  assert.equal(a.suggested,key)
  assert.equal(a.before,lead)
  const {level,action,constraint,result}=a.ranking[0]
  assert.equal(level,3)
  assert.ok(action.at+action.size<=constraint.at||constraint.at+constraint.size<=action.at)
  for(const p of [action,constraint,result]){
   assert.equal(p.field,'summary')
   assert.equal(r.summary.slice(p.at,p.at+p.size).length,p.size)
   assert.ok(p.at>='🍃《题名》'.length)
  }
  assert.ok(result.at>=Math.max(action.at+action.size,constraint.at+constraint.size))
 }
})
test('仅有动词或泛类别不建议，标签不合成结果，同句异事不抬高结果',()=>{
 for(const summary of ['出牌','游戏中存在连锁','按顺序。出牌触发连锁','《按顺序出牌触发连锁》','随后过关。按顺序出牌触发连锁']){
  assert.equal(recommend(record(summary),plan()).suggested,null,summary)
 }
 for(const r of [record('', ['出牌','顺序','触发连锁']),record('按顺序出牌。触发连锁'),record('按顺序出牌，另外触发连锁')]){
  const a=recommend(r,plan())
  assert.equal(a.code,'partial')
  assert.equal(a.ranking[0].result,null)
  assert.match(a.why,/尚待核对/)
 }
})
test('否定、代操作、非玩家、支线或其他版本线索不足',()=>{
 for(const who of ['不支持','禁止','无需','对手','NPC','敌人','队友会','由系统','扩展包','上一作','支线','也可以','宣传','预计','旁观']){
  assert.equal(recommend(record(who+sample.summary),plan()).suggested,null,who)
 }
})
test('同级并列或未通过候选有同等的证据时均不建议',()=>{
 const offers=[...plan(),offer('logic.switch')]
 const r=record('按顺序出牌触发连锁。踩踏板开门')
 assert.equal(recommend(r,offers).code,'mixed')
 offers[2].proof.decision='ask'
 const result=recommend(r,offers)
 assert.equal(result.suggested,null)
 assert.equal(result.ranking.at(-1).eligible,false)
})
test('已选、编辑、强首项和首项直接线索保留，原数组不变',()=>{
 const list=plan()
 const row={available:[list]}
 assert.deepEqual(recommend(sample,list),recommend(sample,row))
 assert.equal(recommend(sample,list,second).decision,'keep')
 for(const change of [{editorial:true},{answer:'yes'},{recipe:{}},{selectedKey:lead}]){
  assert.equal(recommend(sample,{...row,...change}).code,'protected')
 }
 for(const more of [{mode:'manual'},{selected:true},{confidence:'editorial'},{locked:true},{rule:'custom'}]){
  assert.equal(recommend(sample,[offer(lead,more),offer(second)]).decision,'keep')
 }
 for(const extra of [{confidence:'strong'},{archive:true},{witness:{}},{store:{evidence:[{at:1,size:9}]}}]){
  assert.equal(recommend(sample,[offer(lead,extra),offer(second)]).suggested,null)
 }
 assert.equal(recommend(sample,[offer(second),offer(lead)]).code,'backed')
 assert.deepEqual(list,plan())
})
test('删减和异常输入不会打开新选项，拒绝原型属性键',()=>{
 for(const invalid of [null,{},[],[offer(lead)],[offer(lead),offer(lead)],[null,...plan()],
    [offer('constructor.sweep'),offer(second)],[offer(lead),offer(second,{pattern:'bad'})],
    [offer(lead),offer(second,{proof:{decision:'confirm'}})],[offer(lead),offer(second,{proof:{decision:'pass',issue:'x'}})]]){
   assert.equal(recommend(sample,invalid).suggested,null)
 }
 for(const r of [null,{},record({}),record('',[{}])])assert.equal(recommend(r,plan()).suggested,null)
})
test('不取作品标识、标题、别名，冻结输入可重复调用',()=>{
 const r={...sample}, xs=plan()
 for(const key of ['title','id','name','aliases','en','group'])Object.defineProperty(r,key,{get(){throw Error(key)}})
 Object.freeze(r.play);Object.freeze(r)
 for(const x of xs){Object.freeze(x.proof);Object.freeze(x)}
 Object.freeze(xs)
 const a=recommend(r,xs)
 assert.deepEqual(a,recommend(r,xs))
 a.ranking[0].action.at=-1
 assert.deepEqual(recommend(r,xs),recommend(sample,plan()))
})
test('全公开库真实候选按原门槛比较，不扩大、不改序、不改输入',async t=>{
 const {pool}=await import('./panel.mjs')
 let choices=0,advice=0,chains=0
 for(const {r,profile,xs} of pool){
  const prior=JSON.stringify([r,xs])
  const out=recommend(r,profile)
  assert.equal(out.before,xs[0]?.key??null)
  if(out.ranking.length){
   choices++
   assert.deepEqual(out.ranking.map(k=>k.key).sort(),xs.map(k=>k.key).sort())
   for(const s of out.ranking)for(const p of [s.action,s.constraint,s.result].filter(Boolean)){
    const txt=p.field==='play'?r.play[p.index]:r[p.field]
    assert.ok(p.at>=0&&p.size>0&&p.at+p.size<=txt.length)
   }
  }
  if(out.suggested){
   advice++
   if(out.code==='chain')chains++
   assert.ok(!profile.editorial&&xs.every(x=>x.mode==='rule'))
   assert.equal(out.suggested,out.ranking[0].key)
   assert.notEqual(out.before,out.suggested)
   assert.ok(out.ranking[0].level>=2)
   assert.ok(xs.some(x=>x.key===out.suggested&&x.proof.decision==='pass'&&!x.proof.issue))
   assert.equal(recommend(r,xs,out.before).suggested,null)
  }
  assert.equal(JSON.stringify([r,xs]),prior)
 }
 t.diagnostic(JSON.stringify({records:pool.length,choices,advice,chains}))
})
// The offered branch really changes the result of these inputs in the current scene.
test('牌序的可见差异来自实际出牌。起手相同，只交换蓝红两张',t=>{
 const offerKey=recommend(sample,plan()).suggested
 const [engine,pattern]=offerKey.split('.')
 const run=(cfg,kinds)=>{
  const scene=createScene(cfg)
  const frames=(input={},n=1)=>{for(let i=0;i<n;i++)scene.step(1/60,input)}
  const initial=scene.snapshot().hand
  for(const kind of kinds){
   const {hand,selected}=scene.snapshot()
   const slot=hand.findIndex(c=>c.kind===kind)
   assert.ok(slot>=0)
   const diff=(slot-selected+3)%3
   frames({right:diff===1,left:diff===2})
   frames({},17)
   frames({action:true});frames()
   assert.equal(scene.snapshot().last.kind,kind)
  }
  return {initial,end:scene.snapshot()}
 }
 let pairs=0
 for(const difficulty of ['easy','normal','hard'])for(const feel of ['snap','weight','flow'])for(const seed of [1,219,2740,9999]){
  const cfg={engine,pattern,world:'ink',feel,difficulty,seed,target:5}
  const a=run(cfg,[0,2,4]),b=run(cfg,[0,4,2])
  assert.deepEqual(a.initial,b.initial)
  assert.equal(a.end.time,b.end.time)
  assert.equal(a.end.energy,b.end.energy)
  assert.equal(a.end.plays,3);assert.equal(b.end.plays,3)
  assert.deepEqual([a.end.bonus,b.end.bonus],[4,0])
  assert.equal(a.end.generated-b.end.generated,4)
  pairs++
 }
 t.diagnostic(pairs+' 对，顺序加成 4 / 0，三次出牌用时、耗能一致')
})
