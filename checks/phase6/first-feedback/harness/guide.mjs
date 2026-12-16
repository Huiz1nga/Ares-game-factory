import {games} from '../../../../fusion/weave/components.mjs'
import {controlScheme} from '../../../../studio/forge/runtime.mjs'

// Three descriptions in sweep, switch, pulse order, or one common description.
// "分段" means a separate intermediate event can be witnessed, not a time limit.
const rows={
  drive:['过门计分','过门计分'],
  jump:['取得星印','取得星印'],
  fly:['穿环成功','穿环成功'],
  traverse:['蓝泉补油或点灯','停在灯旁点亮'],
  survive:['拾取光团或闪过追兵','拾到光团'],
  circuit:['线路改变并消耗步数，或新增通电格','点亮终点灯'],
  story:['确认回信并推进一幕','确认回信并推进一幕'],
  workshop:[['木料入库','买到原料并入库','采果入库'],'加工后交单'],
  tactics:[['占领新地或摘花','拦截成功','布灯占位或拦截成功'],['摘花','拦截成功','拦截成功']],
  deck:['出牌产光或回收换能','光量达标'],
  collect:[['相邻搭配成立','物品实际换位','配对入册'],['相邻搭配成立','摆回对应位置','配对入册']],
  duel:['闪过一轮并蓄能','成功回弹'],
  pulse:[['长音按住再松开命中','按对轨道命中','轻点命中'],'凑齐一组音符'],
  stealth:[['投递成功','盖印或投递成功','投递成功'],'投递成功'],
  quest:[['接下委托','招募旅伴','训练、补充体力、收星果或完成一站'],'完成一站'],
  idle:[['升级设备或开启双产','升级设备或卖晶入账','手动蓄力、爆发或扩仓'],'支付资源建成一层'],
  sport:[['弧线球进门','回击得分','球入洞'],['弧线球进门','回击得分','球入洞']],
  merge:[['实际消除','合并升级','连线消除'],['消掉指定果子','合出皇冠','交付指定颜色']],
  settle:['建筑实际落地',['居民入住','形成生产输出','住宅或街道加分']],
  logic:[['箱子移动或点亮机关','踩对踏板','滑到正确落点'],['推进金圈','踩对踏板','滑到正确落点']],
  dispatch:[['配齐飞艇并开始工作','物料实际入库','当班所需艇到站'],'完成一单'],
  construct:['落下一块并扣材料',['连桥发货','交付岛形','交付水池']],
  expedition:['采得贝并占用背包',['回船卸珠','回船凑成日月对','回船卸珠']],
  deduce:['成功核对一条证据','完成整件核对'],
  aim:['成功拍摄','成功拍摄']
}
// Semantic rule, independent of display text and measured lag.
const single=new Set(['drive','jump','fly','story','sport','aim','collect.sweep','collect.pulse',
  'stealth.sweep','stealth.pulse','tactics.switch','logic.switch','logic.pulse'])
export const engines=Object.freeze(Object.keys(rows))
export const patterns=Object.freeze(['sweep','switch','pulse'])
export function describe({engine,pattern}){
  const i=patterns.indexOf(pattern)
  if(!engines.includes(engine)||i<0)throw new RangeError('未知玩法或分支')
  const game=games[engine]
  const [action,controls]=controlScheme({engine,pattern})
  const [feedback,point]=rows[engine].map(x=>Array.isArray(x)?x[i]:x)
  return {engine,pattern,label:game.label,task:game.variants[pattern],action,controls,
    feedback,point,unit:game.unit,mechanism:single.has(engine)||single.has(engine+'.'+pattern)?'同一事件':'可分段观察'}
}
export function listGuides(){
  return engines.flatMap(engine=>patterns.map(pattern=>describe({engine,pattern})))
}
