import test from 'node:test'
import assert from 'node:assert/strict'
import {find} from './extract.mjs'
import {operations} from './operations.mjs'
const source=(text,locale=/[\u4e00-\u9fff]/.test(text)?'schinese':'english')=>({locale,text,cut:text.length})
const evaluate=(...texts)=>find(Object.fromEntries(texts.map(t=>{const d=source(t);return [d.locale,d]})))
const valid=[
 ['Gather raw materials to craft useful items.','craft'],
 ['Your choices will affect your relationships.','bond'],
 ['Your decisions will shape the story.','ending'],
 ['选择具有不同能力的伙伴。','party'],
 ['使用技能点解锁新的技能。','learn'],
 ['通过升级可以学习新能力。','develop'],
 ['你需要通过收集资源来制作道具。','craft'],
 ['你需要避开巡逻队的视线。','sneak'],
 ['Spend your skill points to upgrade your character.','invest'],
 ['Choose from five characters, each with unique abilities.','trait'],
 ['卖出农产品来赚取金币。','sale'],
 ['Pay energy to play cards.','energy'],
 ['Jump across gaps.','leap'],
 ['Push the boxes onto the targets.','box'],
 ['躲避一波又一波的怪物。','waves'],
 ['按住跳跃键就能跳得更高。','height'],
 ['Merge two identical items to get a higher level item.','fuse'],
 ['Send your drivers to deliver orders on time.','send'],
 ['Collect resources to build a shelter.','product'],
 ['Rotate the mirrors to redirect the light.','beam']
]
test('动作与条件在同句分开定位，保留 UTF-16 偏移',()=>{
 for(const [t,k] of valid){
  const s='🌊。'+t
  const v=evaluate(s)
  assert.equal(v.hit?.code,k,k+' '+t)
  const {at,size,to,len}=v.hit
  assert.ok(at>=3&&size>0&&len>0&&to>=at+size&&to+len<=s.length)
 }
})
test('排除背景、非玩家主语、否定、问句、商业推广和标签列表',()=>{
 for(const t of [
  'Enemies gather resources to craft armor.',
  'Your workers collect materials to craft items.',
  'You can watch other people gather resources to craft equipment.',
  'You do not gather resources to craft anything.',
  'Buy the Deluxe Edition and gather resources to craft items.',
  'Imagine a world where your choices shape the story.',
  'Will your choices shape the story?',
  'The castle guards jump across gaps.',
  'Collect resources. Craft items.',
  'Deck building, skill trees, automatic crafting.',
  'The company will build a shelter for its staff.',
  '没有选择会影响关系。','你不需要收集资源来制作道具。','你让工人收集资源来制作药剂。',
  '村民收集资源来制作物品。','前作中你的选择会影响剧情。','就像你的选择会改变故事一样。',
  '本资料片中收集材料来制作道具。','在购物页面购买可解锁专属角色。',
  '招募、制作、成长、经营、冒险。','某角色的技能具有特殊效果。','有多个可供探索的结局。'
 ])assert.equal(evaluate(t).hit,undefined,t)
})
test('两种语言只作一次证据，多个分支不擅自选',()=>{
 const en='Gather resources to craft items.',zh='收集资源来制作物品。'
 assert.equal(evaluate(en,zh).hit.locale,'schinese')
 assert.equal(evaluate(en,'你不能收集资源来制作物品。').status,'conflict')
 assert.equal(evaluate(en+' Your choices shape the story.').status,'mixed')
})
test('同一规则不会按作品、标题、标签分配分支',()=>{
 const d=source('Use skill points to unlock abilities.')
 const a=find({english:d})
 assert.deepEqual(a,find({english:{...d,title:'fiction',id:9999999,genre:'驾驶'}}))
 assert.equal(operations[a.hit.code][0],'quest.pulse')
})
