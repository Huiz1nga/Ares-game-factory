import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as guard from './index.mjs'
const {assess}=guard
const action=(engine,codes=[])=>({engine,codes})
const look=name=>({look:name})
const pace=tempo=>({tempo})
const record=(genre,...play)=>({genre,play})
const picture=(...art)=>({art})
const cases=[
 ['veto','非玩家驾驶',record('飞行','交通运输','管理'),0,action('fly')],
 ['veto','经营车队',record('车队经营','竞速'),0,action('drive')],
 ['veto','自动战斗不够支撑对招',record('自走棋','动作角色扮演'),0,action('duel')],
 ['veto','自走棋地图没有主动步行线索',record('自走棋','地牢探索'),0,action('traverse')],
 ['veto','文字生存未给出移动',record('文字冒险','生存恐怖'),0,action('survive')],
 ['veto','热带内陆缺少水域',picture('热带植物园'),1,look('ocean')],
 ['veto','超自然不能推出自然环境',picture('超自然'),1,look('field')],
 ['veto','水下外星生物不等于星空',picture('水下','外星生物'),1,look('cosmos')],
 ['veto','驾驶调度与平稳飞行',record('交通运输','管理','战术'),2,pace('steady')],
 ['veto','运动类型中的探索支线',record('球赛','探索'),2,pace('watch')],
 ['confirm','额外牌局不是核心构筑',{genre:'奇幻故事',play:['卡牌对局'],summary:'空闲时也能收集材料。'},0,action('deck')],
 ['confirm','只有泛动作标签',record('动作冒险'),0,action('duel')],
 ['confirm','缺少空间操作',record('解谜','合作'),0,action('circuit')],
 ['confirm','缺少网格布局',record('回合战斗','卡牌'),0,action('tactics')],
 ['confirm','未知行走依据',record('探索','射击'),0,action('traverse')],
 ['confirm','恐怖题材未给出躲避',record('生存恐怖'),0,action('survive')],
 ['confirm','建造不保证收纳',record('基地建设','经营'),0,action('collect')],
 ['confirm','管理不保证产销',record('管理模拟'),0,action('workshop')],
 ['confirm','卡牌类型缺出牌动作',record('卡牌游戏'),0,action('deck')],
 ['confirm','小说不保证选择',record('视觉小说'),0,action('story')],
 ['confirm','多色剪影',picture('高饱和','剪影'),1,look('mono')],
 ['confirm','动漫未提及花瓣',picture('动漫'),1,look('anime')],
 ['confirm','糖果色调缺少色彩依据',picture('卡通','彩色'),1,look('candy')],
 ['confirm','题材不保证画面',picture('钓鱼'),1,{look:'ocean',field:'题材'}],
 ['confirm','孤立的暖光',picture('烛光'),1,look('pastel')],
 ['confirm','动作标签不等于快节奏',record('动作角色扮演'),2,pace('quick')],
 ['confirm','音乐判定不宜随意插停顿',record('音乐游戏','节拍'),2,pace('strike')],
 ['confirm','物理标签不代表控制惯性',record('物理','建造'),2,pace('steady')],
 ['confirm','挂机不代表操作慢',record('桌面伴侣','挂机游戏'),2,pace('relaxed')],
 ['pass','亲自操作飞机',record('飞行','飞机驾驶','驾驶飞机','交通运输','管理'),0,action('fly')],
 ['pass','直接操控车辆',{genre:'车队经营',summary:'亲自驾驶测试车辆。'},0,action('drive')],
 ['pass','招架反击',record('动作','招架反击'),0,action('duel')],
 ['pass','明确步行',record('卡牌游戏','徒步探路'),0,action('traverse')],
 ['pass','明确追逐',record('生存恐怖','躲避追逐'),0,action('survive')],
 ['pass','操纵对应的机关',record('解谜','拼接光路'),0,action('circuit')],
 ['pass','明确的牌组操作',record('卡牌游戏','手牌管理'),0,action('deck')],
 ['pass','明确建筑布局',record('营造','布置装饰'),0,action('collect')],
 ['pass','明确海岛',picture('热带海岛'),1,look('ocean')],
 ['pass','自然植被',picture('自然光','森林'),1,look('field')],
 ['pass','星际背景',picture('水下','外星人','星空'),1,look('cosmos')],
 ['pass','雪峰基础档案',picture('冰川'),1,{world:'alpine'}],
 ['pass','指定的花瓣',picture('樱花'),1,look('anime')],
 ['pass','真实惯性线索',record('物理','重心'),2,pace('steady')],
 ['pass','直接的速度词',record('高速竞速'),2,pace('quick')],
 ['pass','直接的观察需求',record('运动','赛前观察'),2,pace('watch')]
]
for(const [result,name,raw,slot,offer] of cases) test(name,()=>{
  const r=Object.freeze(raw),x=Object.freeze(offer)
  const one=assess(r,slot,x)
  assert.equal(one.decision,result)
  assert.equal(Boolean(one.issue),result!=='pass')
  assert.deepEqual(one,assess(r,slot,x))
})
test('主要人物与玩家分开，英文上下文按原始偏移读取',()=>{
  for(const [description,expect] of [['Your crew will pilot it.','veto'],['You pilot it.','pass']]){
    const item={summary:'简短🌿',description}
    const x={engine:'fly',store:{evidence:[{at:description.indexOf('pilot')+item.summary.length+1,size:5}]}}
    assert.equal(assess(record('飞行'),0,x,item).decision,expect)
    assert.equal(assess(record('飞行'),0,x).decision,'pass')
  }
})
test('商店回合线索需区分话语和真实回合',()=>{
  const item={summary:'What will the next turn bring?',description:''}
  const x={tempo:'think',store:{evidence:[{at:14,size:9}]}}
  assert.equal(assess(record('冒险'),2,x,item).decision,'veto')
  assert.equal(assess(record('回合制'),2,x,item).decision,'pass')
})
test('拒绝跨槽或缺失输入，检查函数不读取作品身份',()=>{
  assert.deepEqual(Object.keys(guard),['assess'])
  const r=record('节奏游戏')
  for(const key of ['id','gameId','title','series','steamId','aliases','en','url']) Object.defineProperty(r,key,{get(){throw Error(key)}})
  assert.equal(assess(r,0,action('pulse')).decision,'pass')
  for (const args of [[null,0,{}],[r,3,action('pulse')],[r,0,look('pixel')],[r,1,null],[r,2,{}]]) assert.equal(assess(...args).decision,'veto')
})
test('快照只含聚合，不含样本原文、身份或配方',()=>{
  const data=JSON.parse(readFileSync(new URL('./snapshot.json',import.meta.url),'utf8'))
  const {snapshot:s,review,diagnostics,wholeCatalogueGuard}=data
  const sum=o=>o.有效+o.偏弱+o.错误
  assert.equal(s.productsSampled,sum(review.totals))
  assert.equal(s.strata.reduce((n,x)=>n+x.drawn,0),s.productsSampled)
  assert.ok(s.stageNames[0]>=13 && s.stageNames[1]===21 && s.stageNames[2]===6)
  for(const {slot,eligible,empty} of s.summary){
    const bucket=wholeCatalogueGuard[slot]
    assert.equal(bucket.pass+bucket.veto+bucket.confirm,eligible)
    assert.equal(eligible+empty,s.records)
    assert.equal(sum(review.roles[slot]),review.strata.filter(k=>k.slot===slot).reduce((a,b)=>a+b.drawn,0))
  }
  for(const kind of ['catalogue','withVerifiedExcerpt']){
    for(const name of ['有效','偏弱','错误']){
      const n=['pass','confirm','veto'].reduce((a,d)=>a+diagnostics.filters[kind+'/'+d][name],0)
      assert.equal(n,review.totals[name])
    }
  }
  assert.doesNotMatch(JSON.stringify(data),/"(?:title|r|id|appid|steamId|description|aliases|cues|items|available|questions|record|url|en|text)"\s*:/i)
})
