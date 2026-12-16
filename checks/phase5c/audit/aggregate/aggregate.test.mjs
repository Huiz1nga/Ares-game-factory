// Artificial only. No invocation of any live reader or collector.
import test from 'node:test'
import assert from 'node:assert/strict'
import {methods,command,checkVersion} from './run.mjs'
import {mockArchive} from './mock.mjs'
import {observe} from './observe.mjs'
import {aggregate,wilson} from './report.mjs'
import {example,examples} from './fixture.mjs'
import {markdown} from './render.mjs'
import {consume} from './reader.mjs'

const data=examples(),out=aggregate(data,true),g=out.附加观察
const {args,wrap}=mockArchive()
const observeOne=({row,affected})=>observe(row,affected)
test('公开命令不支持过滤、序号、替代输入或自动授权',()=>{
  assert.equal(command([]),'prepare')
  assert.equal(command(['demo']),'demo')
  for(const a of [['report'],['report','0'.repeat(64)],['demo','--rows'],['prepare','--open'],
    ['report','a'.repeat(64),'b'.repeat(64),'1']])assert.throws(()=>command(a))
  const {key,doc}=methods()
  checkVersion(key,doc)
  assert.throws(()=>checkVersion(key,{...doc,rows:99}))
})
test('人工加密的千行终档按原序和摘要核对，等于纯内存演示',()=>{
  assert.deepEqual(consume(args),out)
  assert.match(out.类型,/人工/)
  assert.equal(out.原登记判分.动作协议得分,null)
  assert.equal(out.原登记判分.移动协议得分,null)
})
test('授权不符、缺闭卷标志、汇总损坏，在读取模拟包之前停止',()=>{
  let calls=0
  const changed=Buffer.from(args.summaryBytes);changed[Math.floor(changed.length*.75)]^=1
  for(const patch of [{synthetic:false},{marker:{}},{expectation:'a'.repeat(64)},{summaryBytes:changed},
    {summaryBytes:wrap({received:999})}])
    assert.throws(()=>consume({...args,...patch,loadPacket:()=>{calls++;throw Error('no packet')}}))
  assert.equal(calls,0)
})
test('本机保护格式允许忽略的外层头变化只能得到完全相同的观察或被系统拒绝',()=>{
  const changed=Buffer.from(args.summaryBytes);changed[8]^=1
  let result
  try{result=consume({...args,summaryBytes:changed})}
  catch(e){assert.match(e.message,/local protection failed/);return}
  assert.deepEqual(result,out)
})
test('密文错序、缺行、被改、改写全卷摘要或计数均拒绝输出',()=>{
  for(const fault of ['swapped','missing','damage']){
    const readEntry=(run,n,k)=>{
      const b=args.readEntry(run,n===4&&fault==='swapped'?3:n,k)
      if(n===4&&k==='result'){
        if(fault==='missing')return
        if(fault==='damage')b[32]^=1
      }
      return b
    }
    assert.throws(()=>consume({...args,readEntry}))
  }
  assert.throws(()=>consume({...args,summaryBytes:wrap({archive:'0'.repeat(64)})}),/archive/)
  assert.throws(()=>consume({...args,summaryBytes:wrap({claims:749})}),/counts/)
})
test('序号不齐、重复、错位、缺身份标记均不补行',()=>{
  for(const v of [data.slice(1),data.toReversed(),data.with(1,data[0]),data.with(1,{row:data[1].row,affected:[false]})])
    assert.throws(()=>aggregate(v,true))
})
test('人工已知分层与各分母守恒，不把未知填为缺失或通过',()=>{
  const p=g.方案
  assert.equal(p.声明就绪.组数,750)
  assert.equal(p.原顺序绑定就绪.组数,600)
  assert.equal(p.绑定且全档案.组数,200)
  assert.equal(p.绑定且含局部规则.组数,400)
  assert.equal(p.绑定且三项明确通过.组数,500)
  assert.equal(p.绑定且需确认,50)
  assert.equal(p.绑定但置信待验,50)
  assert.deepEqual(p.缺失项数互斥分解,{零项:750,一项:50,两项:50,三项:50,项数待验:100})
  const total=o=>Object.values(o).reduce((a,b)=>a+b,0)
  assert.equal(total(g.首要卡点互斥分解),1000)
  assert.equal(g.三千位置.分母,3000)
  assert.equal(g.三千位置.缺选项,300)
  for(const [i,x] of Object.values(g.方向).entries()){
    assert.equal(x.已知原位缺失,150-i*50)
    assert.equal(total(x.方案互斥分解),1000)
    assert.equal(total(x.绑定后效果互斥分解),600)
    assert.equal(x.明确通过+x.需确认+x.否决+x.置信待验,1000)
  }
  assert.equal(g.交集.绑定与动作画面同时成立.组数,350)
  assert.equal(g.交集.三项明确通过且未超原帧上限.组数,200)
})
test('四条记录路径与分层支路按各自首次输入判定，不从其他轨迹补胜',()=>{
  for(const n of [1,2,3,4,5]){
    const a=example(n)
    assert(observeOne(a).m.all)
    a.row.E.first={...a.row.E.first,status:'lost',score:0}
    assert.equal(observeOne(a).m.all,false)
  }
  const a=example(3)
  delete a.row.D.resetReplay
  assert.equal(observeOne(a).m.reset,null)
  assert(!observeOne(a).m.all)
})
test('只调色、画面对照缺帧、无输入获胜及双手空置均不进入完整交集',()=>{
  for(const n of [13,14,15,16,17])assert(!observeOne(example(n)).m.all)
  assert.equal(observeOne(example(16)).m.world.geometry,false)
  assert.equal(observeOne(example(17)).m.world.geometry,null)
  const a=example(1)
  a.row.screen.actual=[[0,120]]
  assert(!observeOne(a).m.all)
  const b=example(1)
  b.row.E.art.screenWorld.structural.distance=[null,0,0]
  assert.equal(observeOne(b).m.world.geometry,null)
  const sparse=example(16)
  sparse.row.E.art.screenWorld.structural.distance=[null,null,.9]
  assert.equal(observeOne(sparse).m.world.geometry,null)
  const drift=example(1)
  drift.row.issues.push({stage:'clock',code:'wall_replay_diverged'})
  assert.equal(observeOne(drift).m.display,false)
  assert(!observeOne(drift).m.all)
})
test('换位、身份漂移、置信缺席、缺选项和需确认不能提升为原样明确通过',()=>{
  const changed=example(1)
  changed.row.issues.push({stage:'plan',code:'order_or_identity'})
  assert(!observeOne(changed).bound)
  assert(!observeOne(example(18)).bound)
  assert.equal(observeOne(example(10)).confidence,'pending')
  assert.equal(observeOne(example(12)).confidence,'confirm')
  assert.equal(observeOne(example(7)).missing,1)
})
test('输出只含固定聚合分类，拒绝将自由标签或逐题内容写到文本、结构化结果',()=>{
  const other=examples()
  for(const x of other){
    x.row.issues.push({stage:'secret-title',code:'secret-fragment'})
    x.row.binding={request:'private-tag'}
    x.row.name='secret-title'
  }
  const a=aggregate(other,true),s=JSON.stringify(a)+markdown(a)
  assert.deepEqual(a,out)
  assert.doesNotMatch(s,/secret-title|secret-fragment|private-tag|NEVER-RENDER-THIS|[0-9a-f]{64}/)
  assert.deepEqual(wilson(0).威尔逊百分之九十五区间百分比,[0,.38])
  assert.deepEqual(wilson(1000).威尔逊百分之九十五区间百分比,[99.62,100])
})
