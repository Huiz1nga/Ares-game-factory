// 独立合成同一动作在不同主体下的最小对照。
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fromStore} from '../english.mjs'
import {handlingFor} from '../index.mjs'
const templates=[
  ['jump and glide','跳跃和滑翔'],['dodge obstacles','躲避障碍'],['react quickly','快速闪避'],
  ['take turns moving pieces','轮流走格子'],['keep moving','连续移动'],['choose a route','选择路线'],
  ['manage resources','管理资源'],['spend gold to upgrade','用金币升级'],['allocate resources','分配资源'],
  ['press on the downbeat','按重拍点击'],['move to the beat','跟着节拍移动'],['find clues','寻找线索'],
  ['deploy units in real time','实时调整部署'],['pause to plan','暂停规划'],['make quick decisions','迅速做出决定'],
  ['undo the last move','撤销上一步'],['dodge with precision','精准跳跃'],['control a car','控制角色跳上平台']
]
const english=['Enemies will ','Robots can ','NPCs ','Your companions can ','Your pets will ','You watch them ','You let a teammate ','You cannot ','Players never need to ','We plan to add the ability to ']
const chinese=['敌人会','系统自动','村民会','机器人能','对手将','你的宠物会','观看守卫','玩家不能','不需要','将来计划支持']
test('同一动作替换玩家主体 18 组，360 条被动、非玩家、否定及未实装对照',()=>{
  const en=summary=>fromStore({lang:'english',summary,description:''})
  const zh=summary=>handlingFor({summary})
  for(const [a,b] of templates){
    assert.ok(en('You can '+a+'.').length,a)
    assert.ok(zh('玩家可以'+b+'。').length,b)
    for(const pre of english)assert.deepEqual(en(pre+a+'.'),[],pre+a)
    for(const pre of chinese)assert.deepEqual(zh(pre+b+'。'),[],pre+b)
  }
})
