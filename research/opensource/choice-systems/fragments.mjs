// 制作单候选。匹配只说明值得验收的决策，不断言生产引擎已支持。
const plans=[
 ['wave',['logic','circuit','deduce','tactics'],'bells',['neighbors','recall','ballot'],'点亮邻居后，下一拍谁能传声','玩家先根据两处问号和一条邻接线索点第一家，再决定第二家。','只读本拍开始时的亮灯和本次指定灯。每拍传播一条边，门槛 1 或 2。','第一夜按 1 只亮两家。再按 3 全亮。第二夜同按 1、3 失败。','不要按遍历顺序立即传播。免费线索必须唯一指向一处隐藏门槛。'],
 ['ending',['story','quest','deduce','logic'],'bells',['profile','join','empty','reason'],'相同通关进度，保留不同经历','记录两次主动邀请的门槛，只认主动发起者。','两次主动敲的都是高门槛店则给老铺领唱，否则给小巷合唱。','第一夜 1、3 与 5、2 都满灯，谢幕应不同。漏两灯不能提前放结局。','仅改谢幕文案不构成独立玩法。分流要与可解释的行动记录一起呈现。'],
 ['assist',['logic','deduce','merge','deck','quest'],'bells',['reserve','helper','mastery'],'允许求助，保住最后一次行动','自己读线索或直接揭示，两条路都能完成目标。','本实验求助不耗行动，但改颁排练章。若另用行动计费，扣费后至少留一次确认。','第一夜 1、2 后退一步改为 3，恢复到 6 灯，仍记排练。从头 1、3 得即兴。','撤步不洗掉本局求助。重开可凭记忆过关，奖章不能当作首次能力证明。'],
 ['mass',['drive','fly','sport','jump','traverse','expedition'],'post',['shift','reverse','glide'],'奖励改变下一趟的操控','拿一枚后轻装或拿两枚后负重。','速度上限 275 格每秒。减速度从每秒平方 440 格变成 225 格，满速滑行多约 82 格。','同样再按 1.8 秒，第二港停 540 或 622。第三港同按 1.6 秒，停 485 或 567。','靠泊判定看松手后的最终位置。横屏宽度不改变逻辑距离。'],
 ['guide',['aim','pulse','sport','fly','drive','traverse'],'post',['places','selection','steady','retry'],'可拆掉的落点引导','打开落点线练放手，关掉后按速度估计。','落点取当前位置加上滑行距离 v²/(2a)，其中 v 是当前速度，a 是正减速度大小。按格四舍五入。','同线同输入切换引导，四次实停位置和邮戳必须完全一致。','仅限恒定减速度且没有外部阻挡。指针取消不计伤，松手后滑行不可二次收件。'],
 ['closing',['dispatch','idle','workshop','settle','harvest','collect','construct'],'post',['queue','closing','register'],'完成动作后再结账','装货时先记承诺，靠岸才记实收。最后一次适用同样规则。','四次出航，五枚才赢。已经装上重件也要等本趟靠稳后结算。','四绿只有 4 戳。一橙三绿得 5 戳。第四趟滑行中仍未判赢。','批量经营另查在途队列是否为空。不能把排程结束当作交付完成。']
]
export function decisionsFor({engine}={}){
  return plans.filter(([,list])=>list.includes(engine)).map(([id,,demo,refs,title,action,rule,test,limit])=>({id,title,action,rule,test,limit,sources:[...refs],demo:demo+'.html'}))
}
export function fragments(){
  return plans.map(([id,engines])=>({...decisionsFor({engine:engines[0]}).find(c=>c.id===id),engines:[...engines]}))
}
// 接口外的小型判定函数，只消费本地数值，拒绝负数、分数和缺失量。
function units(...items){return items.every(v=>Number.isSafeInteger(v)&&v>=0)}
export function canHint(left,cost,confirm=1){
  return units(left,cost,confirm)&&confirm>0&&left-cost>=confirm
}
export function canClose({scheduled,arrived,waiting,inTransit,periodEnded}={}){
  return units(scheduled,arrived,waiting,inTransit)&&periodEnded===true&&arrived===scheduled&&!waiting&&!inTransit
}
export function forecast({position,speed,brake}={}){
  if(![position,speed,brake].every(Number.isFinite)||speed<0||brake<=0)return null
  return Math.round(position+speed*speed/(2*brake)+1e-9)
}
