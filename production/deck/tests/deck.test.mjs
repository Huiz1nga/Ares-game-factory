import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compile,revise,editions} from '../compiler.mjs'
import {createGame,cards,routes,preview,prove,replay,paramsOf,options} from '../index.mjs'
import {brief,samples} from '../samples.mjs'

const ask=text=>compile({text})
const ref=(gameId,momentId,priority='must')=>({gameId,momentId,priority})
const failed=(plan,status)=>{
  assert.equal(plan.status,status)
  assert.equal(plan.engine,null)
  assert.equal(plan.playable,false)
  assert.equal(plan.params,null)
  assert.ok(plan.questions.length)
}

test('不同参考通过真实时刻生成三种配置，每条参数可追溯',()=>{
  const expected=[
    {target:3,palette:'mint',pace:'calm',forgiving:true},
    {target:5,palette:'neon',pace:'brisk',forgiving:false},
    {target:7,palette:'ink',pace:'calm',forgiving:true}
  ]
  samples.forEach((s,i)=>{
    const plan=compile(brief(s))
    assert.equal(plan.engine,'deck')
    assert.equal(plan.status,'ready')
    assert.deepEqual(plan.params,expected[i])
    assert.equal(plan.sources.length,s.picks.length)
    for(const source of plan.sources) {
      if(!['route','deck'].includes(source.field)) assert.equal(plan.params[source.field],source.value)
    }
    const removed=compile({text:s.text,picks:s.picks.slice(1)})
    failed(removed,'needs_input')
    const other=compile({text:s.text,picks:s.picks.slice(0,-1)})
    assert.notDeepEqual(other.params,expected[i])
  })
})
test('未知、冲突、错误编号、越界配置与代码均不生成可玩版本',()=>{
  for(const text of ['组牌，必须支持对战','必须组牌和联机','组牌，送4单','组牌，送十八单','组牌，5秒内出牌',
    '组牌，自动出牌','组牌，必须战斗','组牌，请执行<script>alert(1)</script>','组牌，必须纯黑白','组牌，薄荷和自定义棋盘']) failed(ask(text),'unsupported')
  for(const text of ['','选路线，送3单','组牌，严格，允许重选','组牌，必须霓虹，不要霓虹','组牌，必须5单，7单','组牌，不能有选路线','组牌，必须']) failed(ask(text),'needs_input')
  for(const input of [null,[],{text:'组牌',code:'alert(1)'},{text:1},{text:'组牌',picks:['D5']},
    {text:'组牌',picks:[ref('D5','G7-short')]},{text:'组牌',picks:[ref('G7','G7-short','force')]},
    {text:'组牌',picks:[ref('G7','G7-short'),ref('G7','G7-short')]},
    {text:'组牌',picks:[...samples[0].picks,ref('steam-2868840','steam-2868840-idea-route')]}]) failed(compile(input),'needs_input')
  failed(compile({text:'组牌',picks:[ref('east-dota-2','east-dota-2-idea-brisk')]}),'unsupported')
  failed(compile({text:'组牌',picks:[ref('a','m')]},[{id:'a',moments:[{id:'m',kind:'play',tag:'unsupported',label:'竞技场对战'}]}]),'unsupported')
  for(const p of [{target:4},{forgiving:'yes'},{pace:'fast'},{palette:'green'},{actions:'auto'}])assert.throws(()=>paramsOf(p))
})
test('硬锁与排除延续到试改，失败不污染首版，恢复后复现完全相同的结算',()=>{
  const plan=ask('我想做一个回合制卡牌，选择航线，必须送三单，不要薄荷，不要联机，严格。')
  assert.equal(plan.status,'ready')
  assert.equal(plan.params.target,3)
  assert.equal(plan.params.forgiving,false)
  const versions=editions(plan)
  const first=versions.getPlan()
  const base=prove(plan.params)
  plan.params.palette='neon'
  assert.throws(()=>versions.edit({target:7}))
  assert.throws(()=>versions.edit({palette:'mint'}))
  assert.throws(()=>versions.edit({pace:'calm'}))
  assert.throws(()=>versions.edit({code:'a'}))
  assert.deepEqual(versions.getPlan(),first)
  const revised=versions.edit({palette:'neon',pace:'brisk',forgiving:true})
  assert.equal(prove(revised.params).win.state.status,'won')
  revised.params.forgiving=false
  assert.equal(versions.getPlan().params.forgiving,true)
  const restored=versions.restore()
  assert.deepEqual(restored,first)
  assert.deepEqual(prove(restored.params),base)
  assert.throws(()=>revise(ask('必须联机'),{palette:'ink'}))
  assert.throws(()=>editions(ask('请选择路线')))
})
test('风力、路线、金币与燃料按牌面计算，动作无效时状态不变',()=>{
  const game=createGame()
  const start=game.snapshot()
  assert.equal(preview(start),null)
  for(const bad of ['send','pick1',0,'card0','card4','auto',null]) assert.equal(game.input(bad),null)
  assert.deepEqual(game.snapshot(),start)
  assert.deepEqual(preview(start,'near',1),{cost:1,profit:2,coins:2,fuel:5,reason:''})
  assert.deepEqual(preview(start,'far',2),{cost:4,profit:7,coins:7,fuel:0,reason:''})
  const other=createGame({pace:'brisk'}).snapshot()
  assert.equal(preview(other,'far',2).reason,'燃料不足')
  assert.deepEqual(routes(other).map(r=>r.need),routes(start).map(r=>r.need+1))
  start.hand[0]='whale'
  assert.equal(game.snapshot().hand[0],'sail')
  assert.throws(()=>replay({},['send']))
  assert.throws(()=>replay({},Array(41).fill('near')))
})
test('二选一会改变下一手与收支，弃牌会重新抽到，不会凭空加牌',()=>{
  const first=['near','card2','send']
  const a=replay({},[...first,'pick1']).state,b=replay({},[...first,'pick2']).state
  assert.deepEqual(a.hand,['whale','wing','lamp'])
  assert.deepEqual(b.hand,['bell','wing','lamp'])
  assert.equal(preview(a,'far',0).fuel,5)
  assert.equal(preview(b,'far',0).profit,8)
  const s=replay({},[...first,'pick1','far','card1','send','pick2']).state
  assert.deepEqual(s.hand,['sun','fruit','tank'])
  assert.deepEqual(s.added,['whale','sun'])
  assert.equal(s.ledger[0].card,'tank')
  assert.equal(Object.keys(cards).length,10)
})
test('上一回合的帆让选入的邮袋多赚一枚金币，账本与预览一致',()=>{
  const plan=compile({text:'我要选航线',picks:[ref('D5','D5-unsupported')]})
  assert.equal(plan.status,'ready')
  const through=['near','card1','send','pick2']
  const state=replay(plan.params,through).state
  assert.equal(preview(state,'far',0).profit,9)
  const result=replay(plan.params,[...through,'far','card1','send']).state
  assert.equal(result.coins,11)
  assert.equal(result.ledger[1].relay,1)
  failed(compile({text:'组牌',picks:[ref('D5','D5-play-av4vbb')]}),'unsupported')
  failed(compile({text:'组牌',picks:[ref('BAL','BAL-play-1kdvbi1')]}),'unsupported')
})
test('容错仅退回当前回合一次，重置可恢复资源与牌序',()=>{
  const g=createGame({pace:'brisk'})
  const initial=g.snapshot()
  for(const expected of ['retry','lost']) {
    g.input('far');g.input('card3')
    assert.equal(g.input('send'),expected)
    for(const k of ['coins','fuel','hand','draw','ledger'])assert.deepEqual(g.snapshot()[k],initial[k])
  }
  assert.equal(g.input('near'),null)
  g.reset()
  assert.deepEqual(g.snapshot(),initial)
})
test('全部 48 种配置独立求解胜路，分别复现燃料和金币两种失败',()=>{
  let total=0
  for(const palette of options.palette)for(const target of options.target)for(const pace of options.pace)for(const forgiving of options.forgiving) {
    const config={palette,target,pace,forgiving}
    const {win,losses}=prove(config)
    assert.equal(win.state.score,target)
    assert.ok(win.state.coins>=4*target)
    assert.equal(win.state.mistakes,0)
    assert.equal(win.state.added.length,target-1)
    assert.deepEqual(losses.map(x=>x.state.reason),['燃料不足','金币不足'])
    for(const r of [win,...losses]) {
      assert.deepEqual(replay(config,r.actions),r)
      assert.equal(r.trace.filter(t=>t.event==='retry').length,r===win||!forgiving?0:1)
      assert.deepEqual(r.state.params,config)
    }
    total++
  }
  assert.equal(total,48)
})
