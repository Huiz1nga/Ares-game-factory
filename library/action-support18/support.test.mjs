import assert from 'node:assert/strict'
import {test} from 'node:test'
import {records} from '../live-catalog.mjs'
import {recognize,leadsFor,supportFor} from './index.mjs'
import {probeInput} from './probe.mjs'
import {allRuns,repeats,setup} from './replay.mjs'

const positives=[
  ['jump','按住跳跃键就能跳得更高。'],['jump','Hold jump to reach higher platforms.'],
  ['power','按住空格键蓄力，松开即出手。'],['power','Hold the button to charge and release to jump.'],
  ['repeat','连续按按钮就能使出连击。'],['repeat','Repeatedly press the key to charge your meter.'],
  ['turn','松开油门后仍会滑行。'],['turn','Momentum-based movement takes practice.'],
  ['guard','抓准时机格挡、闪避。'],['guard','Use well-timed parries.'],
  ['beat','跟着节拍发动攻击。'],['beat','Jump to the beat.'],
  ['charge','蓄力后即可发动技能。'],['charge','Charge up your ability then release it.'],
  ['response','移动操作反馈即时响应。'],['response','Tight controls. Instant response.'],
  ['burst','几秒内连续点击获得得分。'],['burst','Within a few seconds tap repeatedly.']
]
const negatives=[
  '无需连续按攻击钮使出连击。','敌人可以精准格挡反击。','不能再跟着节拍发动攻击。','按住鼠标跳过对话。',
  'The enemy will parry at the last moment.','You can’t hold jump to go higher.',
  'Hold the key to your destiny.','格挡概率提升，玩家看准时机格挡。','这段过场展示如何踩准节拍攻击。',
  '菜单选项是按住蓄力松开击球。','你可以取消按住空格蓄力，松开击球。','有人宣称惯性转向，实则只是动画。',
  'You shouldn’t hold jump for a higher jump.','回合结算后角色自动跟着节拍攻击。',
  'Allies jump to the beat.','In the trailer you jump to the beat.','手柄支持，按键随意调整。',
  '冲刺按钮控制移动。','世界随音乐律动。','多种战术，精准布局，卡牌效果格挡。','一键登录，跳过动画。',
  '一次点击打开菜单。','A boss to beat.','切换背景的速度决定时机。','你可以连点跳过剧情。','回到城市后轻松开启冒险。',
  '快节奏动作，动量型经济，冲刺、闪避、招架。','重型卡车驾驶模拟。','玩家可以自动跟着节拍进攻。',
  '自动触发精准格挡反击。','你看似握有主动，但无法使用惯性转向。','支持按住蓄力，却不支持松开出手。'
]
test('双语合成动作只定位原文，含非 BMP 字符、重复调用和输入防护',()=>{
  for(const [rule,text] of positives){
    const x=recognize('🌕。'+text)
    assert.equal(x[0]?.rule,rule,text)
    assert.ok(x[0].at>=3&&x[0].size>0)
    assert.deepEqual(recognize('🌕。'+text),x)
    assert.ok(!('feel' in x[0])&&!('decision' in x[0]))
  }
  for(const s of [null,undefined,3,{},[],false,'',' '.repeat(40),'a'.repeat(200001)])assert.deepEqual(recognize(s),[])
})
test('自动、否定、对手、菜单、位置题材和设置等合成反例均弃权',()=>{
  for(const text of negatives)assert.deepEqual(recognize(text),[],text)
})
test('目录变化、语言缺失和现行 SHA 不符均失效，输出没有评级或共享可改引用',()=>{
  const hits=records.filter(r=>leadsFor(r).length)
  assert.equal(hits.length,26)
  for(const r of hits){
    const ref=leadsFor(r),e=ref[0].evidence
    const good={appid:r.steamId,[e.lang]:e.digest}
    assert.deepEqual(leadsFor(r,good),ref)
    for(const current of [null,{}, {...good,appid:r.steamId+1},{...good,[e.lang]:'0'.repeat(64)}])assert.deepEqual(leadsFor(r,current),[])
    for(const patch of [{id:'changed'},{title:'changed'},{url:'https://invalid.invalid/'},{aliases:null},{play:['不同动作']},{summary:'改过的资料'}]){
      assert.deepEqual(leadsFor({...r,...patch}),[])
    }
    assert.ok(!('proof' in ref[0])&&!('decision' in ref[0]))
    ref[0].pair.push('changed')
    e.at=-1
    assert.ok(leadsFor(r)[0].evidence.at>=0&&!leadsFor(r)[0].pair.includes('changed'))
  }
})
test('玩法、时钟与原选不匹配不发试验，单有手势不给响应偏好',()=>{
  for(const r of records){
    const x=leadsFor(r)[0]
    if(!x)continue
    const [engine,pattern]=x.scene.split('.')
    const c=Object.freeze(setup(engine,pattern,x.pair[0]||'snap'))
    assert.equal(supportFor(r,c).length,x.type==='ask'?1:0)
    for(const patch of [{engine:'story'},{pattern:'unknown'},{challenge:'extra'},{seed:0},{feel:'other'},{target:2},{composition:true}])assert.deepEqual(supportFor(r,{...c,...patch}),[])
    if(engine!=='pulse')assert.deepEqual(supportFor(r,{...c,tempo:'quick'}),[])
    if(!x.pair.length)assert.equal(probeInput(x,c,{status:'playing'},1),null)
    assert.deepEqual(supportFor(r,c,{}),[])
  }
})
test('同一输入轨迹在生产场景上真实分叉',()=>{
  const runs=allRuns()
  assert.equal(runs.reduce((n,v)=>n+v.count,0),228)
  for(const r of runs)assert.deepEqual(r.failures,[])
})
test('对照反例，按住和连按不同，换手感不改变积攒数',()=>{
  for(const r of repeats())assert.deepEqual([r.taps,r.held],[5,1])
})
