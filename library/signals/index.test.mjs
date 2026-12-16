import test from 'node:test'
import assert from 'node:assert/strict'
import { records } from '../live-catalog.mjs'
import * as api from './index.mjs'
const { inspect } = api
const empty = { play: [], touch: [] }
const playKeys = ['engine','pattern','confidence','cues','reason','limit'].sort()
const touchKeys = ['feel','confidence','cues','reason','limit'].sort()

// Synthetic action phrases, independent of game identity and of any recipe set.
const examples = {
  drive:    { play:['漂移过弯'] },
  jump:     { summary:'从木桩跳上悬空的平台，再蹬墙跳。' },
  fly:      { play:['滑翔穿环'] },
  survive:  { art:['俯视'], play:['躲避追逐','拾取晶石'] },
  traverse: { art:['第三人称'], play:['山地探索','停步补给'] },
  circuit:  { play:['转动镜子','连接光路'] },
  story:    { play:['对话选择','多结局'] },
  workshop: { play:['加工原料','出售商品','升级设备'] },
  tactics:  { play:['回合战棋','六角格移动','布置防线'] },
  pulse:    { summary:'跟着节拍按键输入。' },
  duel:     { play:['读动向','翻滚闪避','连段反击'] },
  collect:  { play:['搜集家具','布置房间'] },
  deck:     { play:['手牌','费用管理'] }
}
const catalogueEngines = Object.keys(examples)
const feels = ['flow','snap','weight']
const patterns = ['sweep','switch','pulse']
const descriptions = r => [r.genre,...(r.play || []),r.summary,...(r.art || [])].filter(Boolean)
const none = r => assert.deepEqual(inspect(r),empty)

test('ES module has a single, synchronous public entry', () => {
  assert.deepEqual(Object.keys(api),['inspect'])
  assert.deepEqual(inspect({}),empty)
})
for (const [engine,record] of Object.entries(examples)) {
  test('explicit action supports ' + engine, () => {
    const {play} = inspect(record)
    assert.equal(play.length,1)
    assert.equal(play[0].engine,engine)
    assert.equal(play[0].confidence,'strong')
    assert.ok(patterns.includes(play[0].pattern))
    if (['pulse','duel','collect','deck'].includes(engine)) assert.match(play[0].limit,/后续/)
  })
}
test('incomplete loops keep partial confidence and an explicit limit', () => {
  for (const [engine,record] of Object.entries({
    drive:{play:['驾驶','汽车模拟']}, jump:{genre:'平台游戏'}, fly:{play:['滑翔']},
    traverse:{play:['探索'],art:['第三人称']}, survive:{play:['走位','俯视']},
    circuit:{play:['旋转拼块']}, story:{genre:'视觉小说',play:['多结局']},
    workshop:{genre:'工坊经营'}, tactics:{genre:'塔防'},
    pulse:{play:['音乐','节奏']}, duel:{genre:'格斗'}, collect:{play:['摆放家具']},
    deck:{play:['卡牌对战']}
  })) {
    const [first] = inspect(record).play
    assert.equal(first?.engine,engine)
    assert.equal(first.confidence,'partial')
    assert.ok(first.limit.length > 10)
  }
})
test('phrases describe real actions, not bare genres, objects or route names', () => {
  for (const word of [
    '赛车','竞速','车辆','探险','冒险','旅行','独立游戏','动作','生存','开放世界','探索',
    '跳跃','平台','追逐','收集','制作','卡牌游戏','卡牌','选择取向','视觉小说','解谜',
    '经营模拟','策略','回合制','角色扮演','战斗','音乐','节奏','快节奏','精确平台','放松',
    '物理','动感','高难度','社交','多人合作','触摸屏','键盘操作','点击移动','按键移动'
  ]) none({genre:word,play:[word,word]})
  for (const record of [
    {genre:'竞速',play:['赛马','竞速']},
    {genre:'跑酷',play:['火车','驾驶','竞速']},
    {genre:'生活模拟',play:['驾驶','汽车模拟'],summary:'经营汽车经销商的店面。'},
    {genre:'航空公司',play:['驾驶飞机','管理']},
    {genre:'机场管理',summary:'给飞行模拟航线排班。'},
    {genre:'解谜',play:['推箱子','指向点击']},
    {genre:'生存',play:['采集','建造','制作']},
    {genre:'策略',play:['战术','即时战略','防御']},
    {genre:'自走棋',play:['自动战斗','回合制战术']},
    {genre:'城市营造',play:['选择取向','精确平台','管理']},
    {genre:'社交聚会游戏',play:['多人合作','玩家对战','在线合作','手柄','触屏操作','键鼠','虚拟摇杆','触摸转向','点击跳跃']},
    {genre:'治愈',play:['温馨','氛围','温柔','轻松'],art:['厚重','像素','卡通','电影式','写实','转向灵敏','平台跳跃']},
    {summary:'推荐阅读《平台跳跃与手感厚重》，打开 https://example.org/驾驶车辆 了解详情。'}
  ]) none(record)
})
test('negative, hypothetical, spectator and automatic clauses veto conflicting tags', () => {
  for (const prefix of ['没有','不能','不是','并非','并无','不提供','不含','不支持','尚未加入','取消','移除','缺乏','无','可能有','疑似','传闻有','也许会加入','计划增加','暂未开放','听说有','是否有','或许有']) {
    none({genre:'平台跳跃',summary:prefix+'平台跳跃。'})
    none({play:['手感厚重'],summary:prefix+'手感厚重。'})
  }
  for (const [tag,summary] of [
    ['驾驶车辆','车辆自动转向。'],['赛车竞速','玩家不能控制驾驶。'],
    ['跳跃闯关','自动跳跃，玩家选择背景。'],['滑翔穿环','滑翔穿环只是背景。'],
    ['回合战棋','不支持回合制。'],['转动镜子','不能转动镜子。'],
    ['追逐躲避','玩家无须躲避。'],['对话选择','剧情只有单一结局。'],
    ['工坊经营','不允许玩家经营。'],['节拍按键','没有按拍要求。'],
    ['闪避反击','无法闪避。'],['收集家具','不提供收集。'],
    ['组建卡组','牌组构建仅为概念。'],['第三人称探索','仅有过场，无法探索。'],
    ['滑翔探索','全程自动演示。'],['回合战棋','只能观看自动播放。'],
    ['响应迅速','响应未知。'],['即时反应','不需要快速反应。']
  ]) none({play:[tag],summary})
  none({summary:'有没有飞行模拟？驾驶车辆也许只是演示。'})
  none({play:['转向灵敏','明显惯性']})
})
test('a denied clause does not license another role or erase a separate positive action', () => {
  const result = inspect({play:['驾驶车辆'],summary:'没有驾车和转向，但可以平台跳跃。手感未知。'})
  assert.deepEqual(result.play.map(x=>x.engine),['jump'])
  assert.deepEqual(result.touch,[])
  assert.equal(inspect({summary:'不是自动驾驶，而是按节拍点击。'}).play[0].engine,'pulse')
  assert.equal(inspect({summary:'无尽的山谷里自由滑翔。'}).play[0].engine,'fly')
  assert.equal(inspect({summary:'这是非线性故事，对话选择改变结局。'}).play[0].engine,'story')
})
test('third role: distinguish literal responses, explicit timing, and slower pace proxies', () => {
  for (const [feel,summary] of [
    ['weight','松开之后车身仍然滑行。'],['weight','转向有明显的惯性。'],
    ['weight','手感厚重。'],['snap','转向非常灵敏。'],['snap','按下立即起跳。'],
    ['snap','必须迅速闪避。'],['flow','操控很平顺。'],['flow','判定宽松。']
  ]) {
    const [result] = inspect({summary}).touch
    assert.equal(result?.feel,feel,summary)
    assert.equal(result.confidence,'strong')
  }
  for (const [feel,play] of [
    ['snap',['精准平台跳跃']],['flow',['回合规划']],['weight',['平衡负重']],
    ['flow',['回合战略','回合制战术']],['weight',['驾驶','汽车模拟']],
    ['snap',['快节奏','格斗']],['snap',['节奏','音乐']]
  ]) {
    const [result] = inspect({play}).touch
    assert.equal(result?.feel,feel)
    assert.equal(result.confidence,'partial')
  }
  assert.deepEqual(inspect({summary:'转向很灵敏。'}).play,[])
  assert.deepEqual(inspect({play:['驾驶车辆']}).touch,[])
  assert.deepEqual(inspect({play:['驾驶车辆'],summary:'手感暂未确认。'}).touch,[])
})
test('visual smoothness, network responsiveness and playback are not control evidence', () => {
  for (const summary of ['镜头移动平顺。','服务器响应迅速。','画面动作流畅。','界面响应快。','设备响应灵敏。','屏幕操作顺滑。']) {
    assert.deepEqual(inspect({summary}).touch,[],summary)
  }
  none({play:['节奏','音乐'],summary:'没有按键判定。'})
  none({play:['自由滑翔'],summary:'自动飞行。'})
  assert.equal(inspect({summary:'动画流畅，但角色转向灵敏。'}).touch[0].feel,'snap')
})
test('generic evidence alone cannot promote a complete loop', () => {
  for (const [engine,play] of [
    ['tactics',['回合制','网格']],['workshop',['制作','贸易']],
    ['deck',['牌组构建']],['jump',['3D 平台','平台游戏']]
  ]) {
    const [first] = inspect({play}).play
    assert.equal(first.engine,engine)
    assert.equal(first.confidence,'partial')
  }
  assert.deepEqual(inspect({play:['音乐生成赛道','随曲生成','竞速']}).play,[])
  assert.deepEqual(inspect({play:['设计与插画','装饰']}).play,[])
  assert.deepEqual(inspect({play:['整理物件']}).play,[])
  assert.deepEqual(inspect({play:['开放世界'],art:['第三人称']}).play,[])
  assert.deepEqual(inspect({play:['挂机游戏','塔防']}).play,[])
  assert.equal(inspect({play:['开放世界','翻越山坡'],art:['第三人称']}).play[0].engine,'traverse')
  assert.deepEqual(inspect({genre:'竞速',play:['驾驶','漂移过弯']}).play[0].pattern,'switch')
  assert.deepEqual(inspect({genre:'竞速',play:['驾驶']}).play[0].pattern,'sweep')
})
test('identity, catalogue position, heading, controls and visual tags cannot invent evidence', () => {
  const value = {genre:'竞速',play:Object.freeze(['驾驶','汽车模拟']),art:Object.freeze(['像素'])}
  const expected = inspect(value)
  assert.equal(expected.play[0].engine,'drive')
  for (const key of ['id','title','zh','en','series','aliases','steamId','index','hash','origin','question','questions','moments','controls','source','platforms','year','feel']) {
    Object.defineProperty(value,key,{get(){throw new Error('forbidden read: '+key)}})
  }
  assert.deepEqual(inspect(Object.freeze(value)),expected)
  none({id:'平台跳跃',title:'竞速',series:'驾驶',aliases:['转向灵敏'],summary:'',questions:['手感厚重']})
  assert.deepEqual(inspect({genre:'探索',art:['第一人称']}).play,[])
  assert.deepEqual(inspect({genre:'探索',art:['第三人称']}).touch,[])
  assert.deepEqual(inspect({play:['走位生存'],art:['第三人称']}).play,[])
})
test('malformed, oversized and accessor fields safely yield no evidence', () => {
  for (const x of [null,undefined,42,'平台跳跃',[],true,{},Object.create({genre:'飞行'}),{genre:42,play:{},summary:false}]) none(x)
  none({genre:'飞行',play:Array(81).fill('滑翔')})
  none({genre:'竞速',play:['驾驶'],summary:'不支持'.repeat(601)})
  const obj = Object.defineProperty({},'summary',{get(){throw Error('bad getter')}})
  const guarded = Object.defineProperty([],'0',{get(){throw Error('bad getter')}})
  obj.play=guarded
  none(obj)
})
test('ordered alternatives use independent evidence, without repeated votes', () => {
  const r = {genre:'塔防',play:['塔防','平台跳跃','平台跳跃','塔防']}
  assert.deepEqual(inspect(r).play.map(v=>v.engine),['jump','tactics'])
  const tied = {genre:'滑翔穿环',play:['平台跳跃','平台跳跃','平台跳跃']}
  assert.deepEqual(inspect(tied).play.map(v=>v.engine),['fly','jump'])
  const changed = inspect(tied)
  changed.play[0].cues.pop()
  assert.deepEqual(inspect(tied).play[0].cues,['滑翔穿环'])
  none({play:['音乐','音乐']})
  none({genre:'管理',play:['管理','管理']})
})
test('whole catalogue: true substrings, confidence order, exact keys, repeatability and non-mutation', () => {
  assert.ok(records.length > 0)
  const seen = new Set()
  for (const record of records) {
    const raw = descriptions(record)
    const value = inspect(record)
    const minimal = {genre:record.genre, play:record.play, summary:record.summary, art:record.art}
    assert.deepEqual(value,inspect(minimal))
    assert.deepEqual(Object.keys(value).sort(),['play','touch'])
    for (const [slot,list] of Object.entries(value)) {
      const keys = new Set()
      let weakSeen = false
      for (const item of list) {
        const key = item.engine ?? item.feel
        assert.ok(!keys.has(key))
        keys.add(key)
        seen.add(key)
        assert.deepEqual(Object.keys(item).sort(),slot==='play'?playKeys:touchKeys)
        assert.ok((slot==='play'?catalogueEngines:feels).includes(key))
        assert.ok(['strong','partial'].includes(item.confidence))
        if (item.confidence==='partial') weakSeen=true
        else assert.equal(weakSeen,false)
        if (slot==='play') assert.ok(patterns.includes(item.pattern))
        else {
          assert.match(item.reason,/设计推演/)
          assert.match(item.limit,/未实测/)
          assert.deepEqual(value.touch,inspect({...minimal,art:[]}).touch)
        }
        assert.match(item.reason,/\p{Script=Han}/u)
        assert.match(item.limit,/\p{Script=Han}/u)
        assert.ok(item.cues.length>0)
        assert.equal(item.cues.length,new Set(item.cues).size)
        for (const clue of item.cues) {
          assert.ok(raw.some(piece=>piece.includes(clue)))
          assert.ok(item.reason.includes(clue))
        }
      }
    }
    assert.deepEqual(descriptions(record),raw)
  }
  assert.deepEqual(seen,new Set([...catalogueEngines,...feels]))
})
