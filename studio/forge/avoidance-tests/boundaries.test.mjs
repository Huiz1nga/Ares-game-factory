// 合成短句只走公开动作层，不加载百科、样本或工作台草稿。
import test from 'node:test'
import assert from 'node:assert/strict'
import {excludedMoves,blocksRule,automaticMovement} from '../boundaries.mjs'
import {operationSuggestions} from '../../../library/verb-index/index.mjs'
import {moveDirectory} from '../move-shelf.mjs'
import {relayActions} from '../../../production/forge/relay/bridge/index.mjs'
import {createScene as cards} from '../../../production/forge/deck/index.mjs'
const exact=(text,...rules)=>assert.deepEqual(excludedMoves(text),new Set(rules),text)
const check=(text,deny,allow)=>{
  const blocked=excludedMoves(text)
  for(const [codes,wanted] of [[deny,true],[allow,false]])for(const code of codes){
    const [engine,pattern]=code.split('.')
    for(const value of [{engine,pattern},{code},{key:'~'+code},code]){
      assert.equal(blocksRule(blocked,value),wanted,text+' → '+JSON.stringify(value))
    }
  }
}
const all=engine=>['sweep','switch','pulse'].map(p=>engine+'.'+p)

test('踢、击回和推杆对应三种不同的输入，场地不等于动作',()=>{
  for(const v of ['踢个球','别踢足球','点球','不想把球踢进门','拒绝蓄力射门'])exact(v,'sport.sweep')
  for(const v of ['别接球','不用网球玩法','跑到落点回击'])exact(v,'sport.switch')
  for(const v of ['不要推杆','不打高尔夫','让球入洞'])exact(v,'sport.pulse')
  for(const v of ['足球场','网球场','高尔夫球场','驾驶舱','卡牌贴图','足球队','抽卡通人物','《射门》'])exact(v)
  check('别给我打球那种玩法',all('sport'),['drive.sweep','aim.sweep','pulse.sweep'])
  check('不玩足球，保留网球和推箱的玩法',['sport.sweep'],['sport.switch','sport.pulse'])
})

test('补牌是三条牌路共有的结果，加换、回能和连锁分开处理',()=>{
  for(const v of ['抽取一张卡牌','不想再摸牌','别让我抽新牌','拒绝抽卡','不用卡牌类玩法','不想手动打牌','玩牌','不选牌','不用任何一种卡牌游戏','别拿卡牌当玩法'])exact(v,'deck')
  for(const v of ['回收手牌','弃牌换能'])exact(v,'deck.sweep')
  for(const v of ['别再换牌','替换一张旧牌','调整卡组','加新卡'])exact(v,'deck.switch')
  for(const v of ['不想按花色出牌','别要求出牌顺序'])exact(v,'deck.pulse')
  for(const pattern of ['sweep','switch','pulse']){
    const c={engine:'deck',seed:307,feel:'flow',world:'ink',difficulty:'normal',target:5,pattern}
    const game=cards(c),before=game.snapshot()
    game.step(1/60,{action:true})
    const after=game.snapshot()
    assert.equal(after.plays,before.plays+1)
    assert.equal(after.drawPile.length,before.drawPile.length-1)
    assert.equal(after.hand.length,before.hand.length)
    assert.ok(blocksRule(excludedMoves('不要自动补牌，但我还要手动出牌'),c))
  }
})

test('否定作用在本项，不能让同一句的窄限制削弱前面的整类拒绝',()=>{
  const terms=[['打牌','deck'],['回收手牌','deck.sweep'],['踢球','sport.sweep'],['开车','drive'],['消除','merge'],['玩经营类游戏','workshop idle']]
  for(const [x,a] of terms)for(const [y,b] of terms)for(const join of ['别','也别再','，不用','和']){
    exact(x+join+y,...(a+' '+b).split(' '))
  }
  exact('别让我开车别打点球也别让我摸牌','drive','sport.sweep','deck')
  exact('我想踢球，别来自动交货，别搞三消','merge')
  exact('拒绝抽卡，保留手动射门','deck')
  exact('不用出牌，推箱可以','deck')
  exact('别用脚射门别玩卡牌类游戏也别榨汁','sport.sweep','deck','workshop.pulse')
  exact('不要做成那种经营类型的玩法','workshop','idle')
  exact('不要使用建造玩法','construct','settle')
  exact('不要射门或开车','sport.sweep','drive')
  exact('别跳也必须跳','jump','quest.sweep')
  exact('别抢地，要守线','tactics.sweep')
})

test('拒绝代操作保留手动动作，拒绝自动前进时避开固定前进的两类',()=>{
  for(const v of ['自动移动','替我走路','自动向前跑','让角色自己往前走','主角自行前进','自动帮我走路','代我行进']){
    assert.ok(automaticMovement.test(v),v)
    exact(v,'drive','fly')
  }
  for(const v of ['自主操作','自己控制移动','自己走路','自动选牌','自动开车','帮我推箱子','自动交货','替我射门','不要自动出牌，我想手动打牌','别替我开车，自己来']){
    assert.ok(!automaticMovement.test(v),v)
    exact(v)
  }
  exact('别自动挖矿','idle')
  exact('不允许自动向前跑','drive','fly')
  exact('不能接受卡牌玩法','deck')
  exact('拒绝自动补牌','deck')
  exact('我不用开车，保留手动推箱','drive')
  exact('自动前进别玩接力','drive','fly','relay')
  for(const v of ['别取消开车','不拒绝卡牌','不要去掉打牌','不是不踢球','保留自己打牌','别的玩法不变'])exact(v)
})

test('显式自选的接力能拒绝，交灯、踩盘、划桨和工序分开',()=>{
  check('不用同屏接力玩法',all('relay'),['dispatch.switch','logic.switch'])
  exact('拒绝接力','relay')
  exact('不做踩盘开门','relay.sweep')
  exact('不让两人同列交灯','relay.switch')
  exact('拒绝轮流划桨','relay.pulse')
  exact('不要工序接力','dispatch.switch')
  exact('不用轮流交灯，只让信使干活','relay.switch')
  const rejected=excludedMoves('不想同屏轮流，也别开车、踢球、抽卡')
  const visible=[...moveDirectory(),...relayActions].filter(row=>!blocksRule(rejected,row))
  for(const hit of [...all('relay'),...all('drive'),...all('deck'),'sport.sweep'])assert.ok(!visible.some(x=>x.code===hit),hit)
  for(const keep of ['sport.switch','sport.pulse','dispatch.switch','logic.sweep'])assert.ok(visible.some(x=>x.code===keep),keep)
})

test('控制字段优先，缺席时才读建议 code 或选择键；拒绝相似字符串',()=>{
  const no=excludedMoves('别踢球别让我抽卡')
  for(const v of [null,undefined,{}, {key:'~sport.sweep.extra'},{code:'decking.switch'},{code:'deck.sweep',engine:'drive',pattern:'pulse'},{reason:'抽卡'},{engine:'sport'}])
    assert.equal(blocksRule(no,v),false)
  for(const v of [{engine:'deck'},{key:'@sport.sweep'},{key:'?deck.switch'},'~sport.sweep'])
    assert.equal(blocksRule(no,v),true)
  for(const v of [null,undefined,42,''])exact(v)
})

test('可选兜底仅作用于拒绝的动作，不能把场地和代操作重新当成手动玩法',()=>{
  const calls=[]
  const got=excludedMoves('不要足球场，别替我射门，也别推箱，别让我跟拍金鸟',s=>{
    calls.push(s)
    return operationSuggestions(s)
  })
  assert.deepEqual(calls,['跟拍金鸟'])
  assert.deepEqual(got,new Set(['logic.sweep','aim.sweep']))
  assert.deepEqual(excludedMoves('自动交货',operationSuggestions),new Set())
  assert.deepEqual(excludedMoves('替我开车',operationSuggestions),new Set())
})
