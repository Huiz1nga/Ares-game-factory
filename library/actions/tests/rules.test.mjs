import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {records} from '../../live-catalog.mjs'
import {actionsFor} from '../index.mjs'
import {verified} from '../build.mjs'
import {extract} from '../extract.mjs'
import {rules,transfers} from '../routes.mjs'
import {words} from '../english.mjs'
import {phrases} from '../chinese.mjs'
const convert=(source,archive={})=>extract(archive,source).map(([code])=>rules[code].engine+'.'+rules[code].pattern)
const tests={
  'duel.switch':'You can dodge and counterattack.',
  'duel.pulse':'Time your parries.',
  'survive.switch':'Dodge incoming attacks.',
  'tactics.switch':'Move your units across a grid.',
  'tactics.pulse':'Place towers along the path.',
  'quest.switch':'Recruit companions.',
  'quest.pulse':'You can spend skill points to upgrade your abilities.',
  'logic.sweep':'Push the boxes onto the marked spots.',
  'logic.switch':'Step on the pressure plates to open doors.',
  'settle.sweep':'Plan your city and build a village.',
  'settle.switch':'Build your own base.',
  'settle.pulse':'Arrange the flower beds.',
  'workshop.switch':'Set your prices and sell goods.',
  'workshop.pulse':'Turn crops into packaged goods.',
  'idle.switch':'Balance the production lines.',
  'story.sweep':'Your decisions will change the story.',
  'story.switch':'Compare the clues.',
  'traverse.switch':'Navigate through the maze.',
  'stealth.sweep':'Sneak past the guards.',
  'deck.switch':'Build your own deck of cards.',
  'jump.sweep':'Leap from platform to platform.',
  'drive.sweep':'Drive a car.',
  'fly.sweep':'Pilot a plane.',
  'aim.sweep':'Photograph the birds.',
  'merge.sweep':'Match three gems.',
  'collect.sweep':'Place the furniture.',
  'sport.pulse':'Putt the ball into the hole.',
  'pulse.pulse':'Tap to the beat.',
  'circuit.switch':'Turn the gears.'
}
test('三路线操作目标存在，独立短句覆盖 21 类',()=>{
  assert.equal(Object.keys(transfers).length,63)
  assert.equal(new Set(Object.keys(tests).map(k=>k.split('.')[0])).size,21)
  for(const name of Object.keys(rules))assert.ok(words[name]&&phrases[name],name)
  for(const [key,source] of Object.entries(tests))assert.ok(convert(source).includes(key),key)
})
test('拒绝非玩家、否定、使役、未来计划、营销及支线',()=>{
  const verbs=['build a city','recruit companions','pilot a plane','pick apples','sell goods','use pressure plates','dodge attacks','place towers']
  for(const action of verbs){
    for(const form of ['The enemies can','Companions automatically','You cannot','You can never','You do not have to',
      'Your orders let the workers','You may watch villagers','You can ask the crew to','In an optional mini-game, you can',
      'The trailer lets you','The NPCs can','Other players can','An upcoming feature will let you',
      'A new DLC allows you to','Side quest:','Without having to','We plan to','The AI will','Rather than','Watch your teammates',
      'You may hire assistants to','Your allies will','Enemies:','In the previous game, you could']){
      const source=form+' '+action+'.'
      assert.deepEqual(convert(source),[],source)
    }
  }
  for(const text of ['Build a city. You cannot build a city.','Crew members can fly the plane.','Counter Strike 9 goes on sale.',
    'See how the other players build a village.','Play your cards right, and win your date.','Jump into a world of innovation.',
    'Choose from a roster of heroes.','We have the privilege to unlock new skills.','Learn from various talents.',
    'Find your way through political intrigue.','Make sure orders are correct.','You can trade items with other players.',
    'Play card games together.','Take a bus and navigate the terrain.','Upgrade your base stats.',
    'Claim your base damage.','Build your fan base.','Take turns and choose wisely.','Parry and counter in a turn-based card game.',
    'Avoid detection in a bonus mode.','You can upgrade your skills in the tutorial.','Unlock the power of friendship.'])
    assert.deepEqual(convert(text),[],text)
})
test('百科仅取明确动作短语，不读取名称、提问、编号、题材或大类',()=>{
  assert.deepEqual(convert('',{title:'请招募伙伴',en:'Build a city',genre:'推箱子',question:'能建造基地吗？',
    play:['探索','基地建设','城市营造','解谜','管理','商店管理','角色扮演','战术','贸易','沙盒','多人','选择取向','卡牌游戏','多结局']}),[])
  for(const summary of ['派遣队友驾驶飞机。','敌人会闪避攻击。','玩家无法招募同伴。','玩家需要观察敌人建造基地。','在小游戏里布置家具。','不是让你驾驶车辆。','你只能看别人出售商品。','可让助手接受委托。','挑选英雄和卡牌组成套牌。','利用经验调整角色能力。'])
    assert.deepEqual(convert('',{summary}),[],summary)
  assert.deepEqual(convert('',{summary:'你可以建造基地，布置生产设施。'}),['settle.switch'])
  assert.deepEqual(convert('',{play:['连续跳跃','格子走位']}).sort(),['jump.sweep','tactics.switch'])
  assert.deepEqual(convert('',{play:['推箱子'],summary:'不支持推箱子。'}),[])
})
test('身份、语种、appid、来源哈希与运行时绑定，响应之间不共享可变引用',()=>{
  const r={steamId:1234,en:'Test name'}
  const item={id:1234,name:'Test name',lang:'english',summary:'',description:'Push the box.'}
  item.digest=createHash('sha256').update([item.name,item.summary,item.description].join('\n')).digest('hex')
  assert.equal(verified(r,item),true)
  for(const patch of [{id:12},{description:'build a city'},{lang:'foo'},{digest:''}])assert.equal(verified(r,{...item,...patch}),false)
  assert.equal(verified({...r,en:'Different'},item),false)
  const origin=records.find(r=>actionsFor(r).some(x=>x.store))
  const a=actionsFor(origin),b=actionsFor(structuredClone(origin))
  assert.deepEqual(a,b)
  a[0].cues.push('changed')
  a.find(x=>x.store).store.evidence.length=0
  assert.deepEqual(b,actionsFor(origin))
  for(const patch of [{id:'unknown'},{steamId:0},{play:['unknown']},{en:'fake'},{title:'unknown'},{summary:'new text'}])
    assert.deepEqual(actionsFor({...origin,...patch}),[])
  assert.deepEqual(actionsFor(null),[])
})
