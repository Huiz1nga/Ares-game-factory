import test from 'node:test'
import assert from 'node:assert/strict'
import {extract} from './extract.mjs'
import {resolve} from './select.mjs'
import {describe} from './contract.mjs'
import {digest,valid,verifySources} from './corpus.mjs'
import {collect,position,verify} from './build.mjs'
import {candidates,supportsScene} from './index.mjs'
import {checkAll} from './replay.mjs'
import {records} from '../live-catalog.mjs'
import {linkedActions} from '../decision-links18/index.mjs'

const yes=[["cue","把握时机格挡，再决定下一步。"],
  ["cue","你需要掌握格挡的时机。"],
  ["cue","在攻击到来的瞬间闪避。"],
  ["beat","每个动作都要踩准节拍。"],
  ["beat","跟随音乐节奏移动。"],
  ["beat","配合鼓点点击。"],
  ["turn","载具在惯性中缓缓转向。"],
  ["turn","加速要时间，转向要预判。"],
  ["coast","松开方向键后仍会滑行。"],
  ["coast","控制基于动量的移动机制。"],
  ["charge","按住按钮蓄力，松开投出。"],
  ["charge","长按蓄力调整力度，松手击球。"],
  ["timed","抓准时机按下按钮。"],
  ["timed","当绿灯亮起时，点击屏幕。"],
  ["plan","你可以随时暂停并为每个小队成员下达指令。"],
  ["plan","暂停时间来规划下一步行动。"],
  ["scan","观察守卫的巡逻路线，等到空档穿过。"],
  ["scan","记住机关的移动规律，然后绕开。"],
  ["wait","敌人只有在你移动后才会行动。"],
  ["rapid","快速连续点击按钮即可挣脱。"],
  ["rapid","在几秒内反复按下按键。"],
  ["urgent","在几秒内必须避开障碍。"],
  ["urgent","限时操作，快速反应事件会影响结局。"],
  ["turn","Brake early to compensate for inertia."],
  ["turn","Master inertia-based steering."],
  ["coast","Practice momentum-based movement."],
  ["coast","You keep sliding after you release the key."],
  ["charge","Hold the button to charge and release to jump."],
  ["cue","Time your blocks to survive."],
  ["cue","Dodge at the last moment."],
  ["cue","Evade with precise timing."],
  ["beat","Tap the button to the beat."],
  ["beat","Every move must sync with the beat."],
  ["scan","Observe patrol routes and slip past."],
  ["scan","Study the attack patterns and find an opening."],
  ["timed","Press the button at the right time."],
  ["plan","Pause the game at any time to issue orders."],
  ["plan","Time stops while you plan."],
  ["wait","Enemies move only after you do."],
  ["urgent","You have a few seconds to react to each signal."],
  ["urgent","Respond quickly to incoming hazards."],
  ["rapid","Tap the button as fast as you can."],
  ["rapid","Quickly press the same button several times."]]
const no=["剧情有趣，动作很快，探索遗迹。",
  "操作流畅，回馈即时，战斗节奏快。",
  "完美格挡，高速反击，使用技能。",
  "看准时机投资股票。",
  "探索地图、观察图案。",
  "观察敌人的攻击模式，解锁更多故事。",
  "你可以闪避和格挡。",
  "节奏爽快，按下即可出招。",
  "连续按按钮使出连续技。",
  "可以暂停，也能调速。",
  "自动战斗会把握时机闪避。",
  "系统会看准时机格挡。",
  "NPC可以把握时机闪避。",
  "敌人总是抓准时机反击。",
  "敌方会抓准时机格挡。",
  "对手会观察守卫的巡逻路线，然后绕开。",
  "队友会跟随音乐节奏移动。",
  "守卫会踩准节拍移动。",
  "其他玩家可以按住按钮蓄力，松开投出。",
  "宣传片中每个动作都要踩准节拍。",
  "背景灯随着音乐节奏移动。",
  "平台随着音乐节奏移动。",
  "NPC的台词是“跟随节拍移动”。",
  "按自己的节奏移动。",
  "跟随战斗节奏移动。",
  "跟随剧情节奏移动。",
  "跟随节奏移动。",
  "不允许随时暂停并下达指令。",
  "点击暂停游戏后休息。",
  "暂停游戏以购买道具。",
  "暂停游戏选择选项。",
  "无须把握时机格挡。",
  "你不能把握时机格挡。",
  "计划加入按住按钮蓄力，松开投出。",
  "按住按钮蓄力，松开投出已经取消。",
  "按住按钮蓄力，松开投出功能已移除。",
  "按住按钮蓄力，松开投出。实际由系统完成。",
  "按住蓄力后自动释放。",
  "使用蓄力技能。",
  "长按鼠标跳过剧情。",
  "松开按键，技能不会释放。",
  "松开方向键后不会继续滑行。",
  "你的习惯性转向动作。",
  "基于动量的进攻。",
  "惯性转向参数更新。",
  "急于快速按下按钮。",
  "不需要快速连续点击屏幕。",
  "请快速连续点击按钮跳过剧情。",
  "快速反应，挑战自我。",
  "点按鼠标跳过对话。",
  "无需连续按键，也不用看准时机格挡。",
  "原本可以抓准时机格挡，后来取消了。",
  "不必做以下操作：\n抓准时机格挡。",
  "敌人能力：\n抓准时机格挡。",
  "观察守卫。\n根据巡逻路线绕开。",
  "你不能选择角色、暂停游戏下达命令。",
  "连续点击获得金币，无时间要求。",
  "看准时机格挡？",
  "在本作中无法实现按住蓄力再松手。",
  "你无需执行任何操作，系统替你抓准时机闪避。",
  "无需暂停游戏以评估你的策略并下达命令。",
  "通过按下对应按键触发闪光特效。",
  "按住蓄力后释放攻击。",
  "传闻指出未来可以把握时机格挡。",
  "快速连续点击按钮的功能尚未开放。",
  "核心功能包括快速连击和反击。",
  "这个角色的格挡伤害+10%。",
  "只需按住键，蓄力由电脑处理，松开投出。",
  "Fast-paced, intense action.",
  "A story with a steady tempo.",
  "Responsive gameplay and fluid movement.",
  "Explore while listening to the rhythm.",
  "No need to time your blocks.",
  "You do not have to dodge at the last moment.",
  "NPCs dodge at the last moment.",
  "Opponents can time their own attacks.",
  "Your enemies use well-timed parries.",
  "The enemy can block at the last moment.",
  "Teammates hold to charge and release to jump.",
  "Watch your enemies dodge at the last moment.",
  "Your robot companion will tap to the beat.",
  "Other players tap to the beat.",
  "She can dodge at the last moment.",
  "Lights move to the beat.",
  "The background will move to the beat.",
  "Move to the beat of the city.",
  "Move to the rhythm of your heart.",
  "Hold the key to your future.",
  "Hold to charge. Release the key in the menu.",
  "Tap the button repeatedly.",
  "Quickly press the button.",
  "Pause the game to save.",
  "Pause the action to shop and issue orders.",
  "A turn-based game. Study attack patterns to pick a card.",
  "Press a button to pause.",
  "Enemies always react to your every move.",
  "Time slows down in this village.",
  "Strive for perfect timing.",
  "Your heart will react quickly to danger.",
  "This feature was removed: time your blocks.",
  "A trailer shows well-timed dodges.",
  "Hold to charge and release is not available.",
  "Tap to the beat. This feature was removed.",
  "Automatic well-timed blocks.",
  "Time your block placement carefully.",
  "Time your rolls of the dice.",
  "Choose the right time to invest.",
  "Plan to add momentum-based movement.",
  "We might add momentum-based movement.",
  "A future update will let you tap to the beat.",
  "A cutscene shows a character who can move to the beat.",
  "Coming soon: pause the game to issue orders.",
  "Enemies can:\n- Dodge at the last moment.",
  "Pause the game to issue orders is disabled.",
  "Other players can react quickly to incoming hazards.",
  "A music video shows the crowd step to the beat.",
  "Beat your rival to the finish.",
  "Learn patterns, unlock scenes.",
  "No need to use momentum-based movement.",
  "A passive bonus grants well-timed parries.",
  "A steady increase in market momentum.",
  "Fast cars, high speed and perfect controls.",
  "Press a button at the right time to skip dialogue.",
  "Hold to charge. Then release to jump.",
  "Studio plans to add the ability to pause the game to issue orders.",
  "Hold to charge and let go automatically.",
  "You cannot pause the game, issue commands or slow time.",
  "Do not pause the game to issue orders."]
const locale=s=>/\p{Script=Han}/u.test(s)?'schinese':'english'
test('43 条人工构造的时机、操作先后及选择对象，逐词回投，含 UTF-16 位置',()=>{
  assert.equal(yes.length,43)
  const types=new Set()
  for(const [rule,s] of yes){
    const text='🎮。'+s,lang=locale(text)
    const matches=extract(text,lang)
    const hit=matches.find(x=>x.type===rule)
    assert.ok(hit,s)
    assert.ok(hit.at>=3&&hit.words.length>=2&&describe(rule))
    position({text},hit)
    assert.deepEqual(extract(text,lang),matches)
    types.add(rule)
  }
  assert.equal(types.size,11)
})
test('128 条背景、快节奏宣传、语境否定、弱时序、非玩家和自动代办反例',()=>{
  assert.equal(no.length,128)
  for(const text of no)assert.deepEqual(extract(text,locale(text)),[],text)
  for(const text of [null,{},[],0,'','a'.repeat(400001)])assert.deepEqual(extract(text,'english'),[])
  assert.deepEqual(extract('Tap to the beat.','schinese'),[])
  assert.deepEqual(extract('Tap to the beat.','none'),[])
  assert.deepEqual(extract('Tap to\nthe beat.','english'),[])
  assert.deepEqual(extract('观察守卫的巡逻路线。\n随后绕开。','schinese'),[])
})
test('顺序与大小写必须保留，虚构原词、位置偏移和跨摘要片段拒绝',()=>{
  const text='🎮。Press on every beat.'
  const [hit]=extract(text,'english')
  assert.deepEqual(hit.words,['Press','beat'])
  for(const patch of [{words:['press','beat']},{words:['Press','节拍']},{words:['beat','Press']},{at:hit.at+1},{size:0}])
    assert.throws(()=>position({text},{...hit,...patch}))
  assert.throws(()=>position({text:'Press\nbeat'},{at:0,size:10,words:hit.words}))
})
test('同应用双来源合并，反向证据可否决，关系语义和正文次序不借票数',()=>{
  const en={locale:'english',text:'Time your blocks.'}
  const zh={locale:'schinese',text:'看准时机格挡。'}
  assert.equal(resolve([en,zh]).all.length,2)
  assert.equal(resolve([en,zh]).selected.source,zh)
  assert.equal(resolve([zh,en]).selected.source,zh)
  assert.equal(resolve([zh,{...en,text:'You cannot time your blocks.'}]).selected,null)
  assert.equal(resolve([en,{...zh,text:'不用看准时机格挡。'}]).selected,null)
  assert.equal(resolve([{...en,text:'Time your blocks. You cannot time your blocks.'}]).selected,null)
  assert.equal(resolve([en,{...zh,text:'长按蓄力松手击球。'}]).selected.source,en)
  assert.equal(resolve([]).selected,null)
})
test('原始名称、语种、应用与正文摘要失效时弃权，不能以另一产品担保',()=>{
  const id=101,record={title:'内部审阅',en:'Review Only',steamId:id,aliases:[],url:'https://store.steampowered.com/app/101/'}
  const snap=(name,lang,app=id,summary='Test',description='A')=>({id:app,name,lang,summary,description,digest:digest([name,summary,description].join('\n'))})
  const en=snap('Review Only','english'),zh=snap('内部审阅','schinese')
  const other=snap('语言不同','schinese')
  assert.equal(verifySources(record,en,other)[1].nameCheck,'same-app-english')
  assert.equal(verifySources(record,en,zh)[1].nameCheck,'direct')
  assert.deepEqual(verifySources(record,snap('Different','english'),other),[])
  assert.deepEqual(verifySources(record,snap('Review Only','english',102),other),[])
  assert.deepEqual(verifySources({...record,url:record.url+'?l=english'},null,null),[])
  assert.deepEqual(verifySources({...record,url:'https://store.steampowered.com/app/102/'},en,zh),[])
  for(const patch of [{lang:'schinese'},{id:0},{digest:'f'.repeat(64)},{name:'Review Only!'},{summary:'new'},{description:'new'}]){
    assert.equal(valid({...en,...patch},id,'english'),false)
    assert.deepEqual(verifySources(record,{...en,...patch},other),[])
  }
})
test('全量离线复算、语法冻结、规则唯一、只给 C 且只允许已复验的场景',()=>{
  const build=collect()
  verify(build)
  assert.equal(build.stats.grammarHash,'88c0d73a088238d55908a8f993dac3bdd07c0f8b1d4706c33b4af6b171aa638f')
  const schema=Object.keys(records.flatMap(linkedActions)[0]).map(k=>({engine:'feel',pattern:'tempo'})[k]||k).sort()
  const seen=new Set()
  for(const {record:r,hit,source,rule} of build.cases){
    const items=candidates(r)
    assert.equal(items.length,1)
    const c=items[0],reference=describe(hit.type)
    assert.equal(c.rule,rule)
    assert.deepEqual(Object.keys(c).sort(),schema)
    assert.ok(!seen.has(c.rule)&&/^(?:zh|en)\.beat19\./.test(c.rule))
    seen.add(c.rule)
    assert.equal(c.extractor,'localized')
    assert.equal(c.store.locale,source.locale)
    assert.equal(c.store.digest,source.digest)
    assert.equal(c.store.evidence[0].code,rule)
    assert.equal(c.witness.relation,hit.type)
    assert.deepEqual(c.witness.words,hit.words)
    assert.ok(!('proof' in c)&&!('engine' in c)&&!('look' in c)&&c.rank===0&&!['strike','relaxed'].includes(c.tempo))
    const [engine,pattern]=reference.scene.split('.')
    assert.ok(supportsScene(c,{engine,pattern}))
    for(const cfg of [null,{}, {engine:'unknown',pattern},{engine,pattern,challenge:'test'},{engine,pattern,composition:{}}])
      assert.equal(supportsScene(c,cfg),false)
    for(const patch of [{steamId:r.steamId+1},{url:r.url+'other'},{id:'wrong'},{title:'更名'},{en:'changed'},{summary:'changed'},{genre:'X'},{play:['X']},{aliases:['X']}]){
      assert.deepEqual(candidates({...r,...patch}),[])
    }
    c.witness.words.push('extra')
    c.store.evidence[0].at=-1
    assert.deepEqual(candidates(r)[0].witness.words,hit.words)
    assert.equal(candidates(r)[0].store.evidence[0].at,hit.at)
  }
  for(const x of [null,{},0,[],false,''])assert.deepEqual(candidates(x),[])
  assert.equal(seen.size,build.stats.products)
  assert.equal(records.flatMap(candidates).length,seen.size)
})
test('真实本地时钟、按下与松手、同输入差异、节拍时钟例外和重置可复现',()=>{
  assert.equal(checkAll().length,9)
})
