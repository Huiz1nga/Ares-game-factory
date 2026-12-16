import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {records} from '../../live-catalog.mjs'
import {handlingFor} from '../index.mjs'
import {fromStore} from '../english.mjs'
import {verify} from '../build.mjs'
import {rules} from '../rules.mjs'

const zh=(summary,play=[])=>handlingFor({summary,play})
const en=(description,summary='')=>fromStore({description,summary,lang:'english'})
const codes=v=>v.map(x=>x.code??x.rule.split('.').at(-1))
const phrases={
  response:['按键立即响应。','Responsive controls let you react to the changing terrain.'],
  reaction:['玩家需要快速闪避。','You must react quickly to incoming cues.'],
  impact:['玩家得分后短暂停顿。','Each hit briefly freezes the action.'],
  beat:['跟着鼓点移动。','Tap to the beat.'],
  accent:['跟着强拍点击。','Press on the downbeat.'],
  coast:['借助惯性滑行。','Use your momentum to jump over gaps.'],
  window:['把握起跳时机。','Time your jumps to cross the bridge.'],
  fluid:['连续变向穿过树林。','Keep moving to reach the gate.'],
  leisure:['按照自己的节奏建造房屋。','Explore at your own pace.'],
  mercy:['跳跃有容错窗口。','Use jump buffering to smooth out landing.'],
  watch:['观察巡逻路线再行动。','Study the movement patterns to avoid detection.'],
  turn:['每回合选择手中的牌。','Each turn, you draw two cards.'],
  live:['实时调整部署。','Deploy your units in real time.'],
  plan:['分配有限的行动点。','Allocate your resources wisely.'],
  choice:['不同的选择会影响后续剧情。','Your decisions change the outcome.'],
  retry:['失误后马上再试。','Retry instantly after falling.'],
  revise:['撤销上一步。','Undo your last move.'],
  chain:['跳跃和冲刺。','Run, jump and climb.'],
  inspect:['调查现场寻找线索。','Look for clues in each room.'],
  dodge:['避开障碍。','Dodge obstacles.'],
  invest:['用金币升级。','Spend your gold to upgrade.'],
  budget:['管理库存和补给。','Manage your inventory.'],
  fork:['决定是否交易。','Choose when to sell.'],
  sequence:['规划路线。','Choose your route.'],
  pause:['暂停后规划。','Pause the game to plan ahead.'],
  steer:['从高处滑翔。','Drive your car along the track.']
}
test('中英文按动作识别，拍点、重拍、瞬停互不借证',()=>{
  for(const [key,[a,b]] of Object.entries(phrases)){
    assert.ok(codes(zh(a)).includes(key),key+' 中文')
    assert.ok(codes(en(b)).includes(key),key+' 英文')
  }
  assert.ok(codes(en('Use checkpoints to recover from falls.')).includes('safety'))
  assert.ok(codes(en('Plan your next move.')).includes('compose'))
  assert.ok(codes(zh('换道后调整方向。')).includes('cadence'))
  assert.deepEqual(codes(zh('跟着鼓点移动。')),['beat'])
  assert.equal(zh('按弱拍点击。')[0].tempo,'steady')
  assert.equal(zh('得分时定格。')[0].tempo,'strike')
  assert.equal(zh('轮流走格子。')[0].feel,'flow')
})
test('名称、题材、问题、画面和通用标签都不足以推出节奏',()=>{
  const tags=['射击','经营管理','管理','动作类','动作角色扮演','格斗','策略','动作','射击游戏','模拟','速度','物理','卡牌','放松','音乐','快节奏','资源管理','回合制','即时战略','回合制战斗','战术','潜行','竞速','解谜','多结局','探索','战斗','平台跳跃']
  assert.deepEqual(handlingFor({genre:'连续跳跃',group:'快速闪避',title:'按强拍点击',en:'Time your jumps',question:'想要快速闪避吗',art:['连续变向'],play:tags}),[])
  for(const r of [null,false,0,{},undefined,{summary:[],play:[null,{}]}])assert.deepEqual(handlingFor(r),[])
})
export const badZh=[
 '玩家不需要快速闪避','没有连续跳跃','未开放按拍移动','不支持分配资源','没必要跟着节拍起跳','有人希望加入连续跳跃吗？',
 '管理交通信号，分配车辆进出车站','控制地图上的战略点来积累资源','穿过栅栏的分身操作机关','剧情片段展示角色快速闪避',
 '每回合敌人行动一次','主角自己会分配资源','守卫会闪避弹幕','AI 会快速闪避','全自动驾驶的车辆连续漂移','飞鸟在空中连续变向',
 '前进，移动场景物件','在高低画质之间即时切换','平台会不断移动','地形会不断移动','你让队友负责观察敌人的动作再闪避','观看机器人躲避障碍','系统替玩家分配物资','无人驾驶的赛车连续漂移',
 '村民自己会管理库存','指挥队友快速闪避','路人可以自己分配资源','敌人轮流出牌','对手连续跳跃，你只需观察','等待敌人露出破绽',
 '在愿望单中加入暂停规划','只是过场，主角连续跳跃','按键没有即时反馈','音轨节奏分明','快速反应吗？','如果将来能快速闪避就好了']
export const badEn=[
 'Action game. Shooter. Racing. Tactical management. Turn-based. Real-time strategy.',
 'There is no need to react quickly.', 'You cannot dodge attacks.', 'You never need to plan your next move.', 'Do not dodge obstacles.',
 'Watch as they tap to the beat.', 'In a future update players can move quickly.', 'We plan to add responsive controls.',
 'Your companion will continuously move.', 'Your pet will dodge incoming attacks.', 'You ask an ally to dodge attacks.',
 'The guards can quickly dodge your moves.', 'NPC villagers use momentum to jump over walls.', 'The enemy can react quickly.',
 'Each turn, enemies draw two cards.', 'You order your units to make quick decisions.', 'You see the enemy dodge attacks.',
 'AI-directed characters dodge traps.', 'Citizens manage their resources and carefully plan their next move.',
 'The crowd and the singer move to the rhythm.', 'You can command your allies to dodge attacks.',
 'Enemies watch your moves and react quickly.', 'The weather reacts to your actions in real time.',
 'Real-time lighting and animated scenery.', 'Time to beat: 20 hours.', 'Listen to an upbeat soundtrack.',
 'Jump to the upbeat music.', 'Vibe to the music.', 'Your choices are ignored.', 'Fly a camera through the menu.',
 'Relax and work at your own pace to improve productivity.', 'Quickly switch between designs.', 'Set the water temperature.', 'Navigate multiple planes of reality.',
 'No responsive controls.', 'Other games let you manage resources.', 'DLC: Keep moving!', 'Use financial momentum to grow the market.',
 'You watch a robot glide over water.', 'You can let your guard dog avoid traps.', 'You can observe a villager as they manage resources.',
 'The game gives you real-time weather.', 'The sequel has responsive controls.', 'Your attacks are not timed.']
test('否定句、被动背景、非玩家主体和广告不能变成玩家输入',()=>{
  assert.deepEqual(zh('敌人会快速闪避。',['快速闪避']),[])
  assert.deepEqual(zh('由系统自动管理资源。',['管理资源']),[])
  assert.deepEqual(zh('不支持连续跳跃。',['连续跳跃']),[])
  for(const line of badZh)assert.deepEqual(zh(line),[],line)
  for(const line of badEn)assert.deepEqual(en(line),[],line)
})
test('不能跨句拼证据，摘要非英语拒绝，UTF-16 偏移包含摘要换行和表情',()=>{
  assert.deepEqual(en('with the beat.','Tap'),[])
  assert.deepEqual(zh('控制角色。连续。变向。'),[])
  assert.deepEqual(fromStore({description:'Dodge obstacles.',summary:'',lang:'schinese'}),[])
  const summary='🍏 A quiet valley.',description='🟣 You can manage resources in town.'
  const [hit]=en(description,summary)
  assert.equal(hit.code,'budget')
  assert.equal((summary+'\n'+description).slice(hit.at,hit.at+hit.size),'manage resources')
})
test('商品核名和摘要任一有误都拒绝，前端同号异名不串用，重复读取无污染',()=>{
  const record={title:'演练',aliases:['Example Road'],steamId:12}
  const sample={name:'Example Road',lang:'english',id:12,summary:'Time your jumps.',description:'Play.'}
  sample.digest=createHash('sha256').update([sample.name,sample.summary,sample.description].join('\n')).digest('hex')
  assert.equal(verify(record,sample),true)
  for(const bad of [{name:'Side Road'},{id:123},{lang:'other'},{summary:'Plan your moves.'},{digest:''}])assert.equal(verify(record,{...sample,...bad}),false)
  const row=records.find(r=>handlingFor(r).some(x=>x.store))
  const a=handlingFor(row)
  assert.ok(a.length)
  assert.deepEqual(handlingFor({title:'演练',steamId:row.steamId}),[])
  a.find(x=>x.store).store.evidence[0].size=0
  a[0].cues[0]='改动'
  assert.ok(handlingFor(row).find(x=>x.store).store.evidence[0].size>0)
  assert.notEqual(handlingFor(row)[0].cues[0],'改动')
})
test('全库接口只输出合同字段，每种参数保留最有把握的来源，覆盖与构建记录相同',async()=>{
  const counts=JSON.parse(await readFile(new URL('../coverage.json',import.meta.url)))
  const total=records.map(handlingFor).filter(a=>a.length)
  assert.equal(total.length,counts.any)
  assert.equal(total.filter(a=>a[0].confidence==='strong').length,counts.strong)
  for(const options of total){
    assert.equal(new Set(options.map(x=>x.feel+x.tempo)).size,options.length)
    for(const c of options){
      assert.ok(rules[c.rule.split('.').at(-1)])
      assert.deepEqual(Object.keys(c).sort(),['confidence','cues','feel','limit','origin','reason','rule','tempo',...(c.store?['store']:[])].sort())
      assert.ok(c.cues.every(p=>/^[\u4e00-\u9fff]{2,9}$/.test(p)))
      assert.match(c.feel,/^(snap|flow|weight)$/)
      assert.match(c.tempo,/^(quick|steady|watch|relaxed|think|strike)$/)
      if(c.store){
        assert.match(c.store.digest,/^[0-9a-f]{64}$/)
        assert.equal(c.origin,'商店介绍')
        assert.equal(c.store.evidence.length,1)
        assert.equal(c.store.evidence[0].code,c.rule.split('.').at(-1))
      }else assert.equal(c.origin,'百科玩法')
    }
  }
})
