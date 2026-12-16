// Fresh developer examples, independent of any evaluations or user records.
// Run with node library/action-context/check.mjs from the project directory.
import assert from 'node:assert/strict'
const before=Reflect.ownKeys(globalThis)
const {actionContext}=await import('./index.mjs')
assert.deepEqual(Reflect.ownKeys(globalThis),before)

const gestures=[
  ['推木箱到格子','logic.sweep'],
  ['按顺序踩踏板开门','logic.switch'],
  ['开车过弯','drive.sweep'],
  ['调高低穿环','fly.sweep'],
  ['按住跳键跳得更高','jump.pulse'],
  ['跟着鼓点轻点','pulse.pulse'],
  ['踢足球射门','sport.sweep'],
  ['推杆入洞','sport.pulse'],
  ['在码头搭桥连通两岸','construct.sweep'],
  ['捡贝壳回船','expedition.sweep'],
  ['比对证词找矛盾','deduce.switch'],
  ['按编号拍星星','aim.pulse'],
  ['按花色顺序出牌','deck.pulse'],
  ['看顾客预算给蛋糕报价','workshop.switch'],
  ['转齿轮让另一个反转','circuit.switch'],
  ['挑一位有特长的同伴','quest.switch'],
  ['按时限派飞艇送货','dispatch.sweep'],
  ['躲开探照灯','stealth.sweep']
]
let count=0
function check(raw,expected,flags={}){
  const r=actionContext(raw)
  assert.deepEqual(r.actions.map(p=>p.code),expected,JSON.stringify({raw,expected,r}))
  for(const [key,v] of Object.entries(flags))assert.deepEqual(r[key],v,raw+' '+key)
  for(const p of r.actions){
    assert.equal(p.strong,false)
    assert(!r.blocked.includes(p.code)&&!r.blocked.includes(p.code.split('.')[0]))
    assert(p.reason&&p.evidence.verb&&p.evidence.object)
    for(const q of [p.evidence,p.evidence.verb,p.evidence.object,p.evidence.constraint].filter(Boolean)){
      assert.equal(raw.slice(q.at,q.at+q.size),q.text)
      assert(!r.ignored.some(i=>q.at<i.at+i.size&&i.at<q.at+q.size),'wrong evidence in '+raw)
    }
  }
  for(const i of r.ignored)assert.equal(raw.slice(i.at,i.at+i.size),i.text)
  count++
  return r
}
for(const [i,[t,code]] of gestures.entries()){
  const [other,next]=gestures[(i+4)%gestures.length]
  check('我想亲手'+t,[code],{guarded:false})
  for(const context of [
    '上个版本是'+t,'我只想看别人'+t,'背景里有路人'+t,
    '借的是'+t+'的画风','朋友说“我希望'+t+'”','别让我'+t,
    '这段是教程，先'+t,'有人建议我'+t,'我之前做过'+t
  ]){
    check(context,[],{guarded:true})
    check(context+'，但我这次想自己'+other,[next],{guarded:true})
  }
  const refused=check('我拒绝'+t,[],{guarded:true})
  assert(refused.blocked.some(k=>k===code||code.startsWith(k+'.')),t)
  check('别让我'+t+'，我想亲自'+t,[],{ambiguous:true})
  check('我要'+t+'。算了，改成'+other,[next],{guarded:true})
  check('我本来想'+t+'，后来还是想'+other,[next],{guarded:true})
}
const sweep='logic.sweep',pedal='logic.switch',bridge='construct.sweep'
for(const raw of [
  '保留玩法，只换画风','不要换掉原来推木箱的玩法，只改手感',
  '别把推箱子改成搭桥','画面改换成开车过弯，玩法不变',
  '我想保留之前推箱子的玩法','手感沿用原来的，别改推箱子的玩法',
  '我想推箱子，但这其实是另外一个人说的','我想推箱子，但这是旧方案','我要搭桥，但这句只是举例','我想看 AI 开车过弯',
  '有人推箱子，我只看热闹','他们推箱子，我在旁边看','我想搜一款推箱子游戏',
  '让NPC推箱子，我看看就好','旧版里先推木箱，接着踩开关，最后搭桥',
  '配音里说“让玩家推箱子、搭桥”','我朋友说：我想推箱子',
  '我提到开车过弯，只借画面','标题《回家“先推箱子”》',
  '原作只有开车过弯，我就想要它的配色','我只是举个例子，先开车过弯，之后再搭桥'
])check(raw,[],{guarded:true,blocked:[]})
for(const raw of ['不是不想搭桥','想搭桥或者推箱子','没想好要不要开车过弯',
  '这次要“自己踩踏板','别替我选，就看看开车过弯','不确定要不要改成搭桥',
  '我想在开车过弯和搭桥里二选一','我不想“开车过弯”，我要开车过弯','我自己想推箱子，还是搭桥好呢？',
  '我想推箱子，但也不要推木箱',null,42,{},'','这'.repeat(1201)])check(raw,[],{guarded:true,ambiguous:true})
for(const [raw,code] of [
  ['我不想开车只想推箱子',sweep],
  ['我想推箱子，开车过弯还是算了',sweep],
  ['朋友推箱子，我来搭桥',bridge],
  ['路边有个小人在搭桥，玩家在驾驶赛车过弯','drive.sweep'],
  ['我看过有人推箱子，然后要开车过弯，我想做的是按编号拍星星','aim.pulse'],
  ['不是要你做推箱子，是踩踏板',pedal],
  ['原来在推箱子，我来踩踏板',pedal],
  ['我想推箱子，后来不想了',null],
  ['我没有想推箱子',null],
  ['在雪山背景下推木箱到指定格',sweep],
  ['我想推箱子，改成夜景',sweep],
  ['原来是开车过弯，现在我想推箱子',sweep],
  ['我想把旧版里推箱子改成踩踏板',pedal],
  ['不想开车，也别让我推木箱，我只想踩踏板',pedal],
  ['我想推木箱到格子，别让我踩踏板',sweep],
  ['我希望搭桥，别把玩法改成推箱子',null],
  ['我想推箱子，画风借夜景',sweep],
  ['我想推箱子，后来还是搭桥吧',bridge],
  ['我本来不想搭桥，现在想搭桥',bridge],
  ['不要让我自己来推箱子，我要踩踏板',pedal],
  ['别用自动驾驶，让我自己开车过弯','drive.sweep'],
  ['想给背景人物安排开车过弯，但我自己要推箱子',sweep],
  ['🌉 旧版是开车过弯。现在 我 想 亲自 把 木 箱 推 到 格 子！',sweep],
  ['让玩家压住踏板',pedal],['我想打拍子','pulse.pulse'],
  ['我想按住跳键，按得越久跳得越高','jump.pulse']
])check(raw,code?[code]:[])
const mutable=actionContext('不要开车，我想推箱子')
const copy=structuredClone(mutable)
mutable.ignored.length=0
mutable.actions[0].evidence.text='污染'
mutable.blocked.push(sweep)
assert.deepEqual(actionContext('不要开车，我想推箱子'),copy)
assert.deepEqual(Reflect.ownKeys(globalThis),before)
console.log(count+' developer inputs passed, including '+gestures.length+' gesture variants. No global properties added or shared mutable results.')
