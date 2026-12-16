// Only the first clause is attributed to the source. The input and loss are local.
const shadow='选暗处绕过巡光，在亮处停留会损失机会'
const shadowLimit='巡光是本局提示。没有声音模拟、追踪者或藏身交互。'
const tempo='先换到提示的落点，再按节拍确认得分'
export const relations={
  cargo:['expedition.sweep','氧气耗尽会丢下采集物','带着收获回船才计分，缺氧获救会掉货','只借缺氧丢货。短局没有捕鱼、交易或装备升级。'],
  returnair:['expedition.sweep','趁氧气还有余量带收获回船','选继续采集或折返交货，晚归会掉货','只借看氧回船。丢货是本局代价，不含采矿、出售和升级。'],
  fork:['traverse.pulse','更稳的路线与高风险高回报路线分开','选近路省灯油，或多走一段去泉边补油','只借分路取舍。风险变成多耗油，回报只补油，不开战、不升级。'],
  supplies:['traverse.pulse','长途赶路会持续消耗物资','选近路省灯油，或绕到泉边补油再前进','食物和水合为灯油，不模拟天气、背包和寻食。'],
  sprint:['traverse.pulse','跑动会消耗有限体力','按冲刺更快，但额外耗灯油，要决定何时绕路补给','只借提速的代价。灯油用尽本局结束，没有体力恢复或跳跃。'],
  forecast:['tactics.switch','预判对手行动再安排站位','每回合看预告，抢先走到对手下一格拦截','预告直接给出下一格。只移动一枚棋子，不含地形高差和多队调度。'],
  lanes:['pulse.switch','分轨辨认落下的音符并演奏','看提示选左或右，正拍按错方向也算失误','轨道缩为左右两向，按错会损失机会，没有原曲和完整谱面。'],
  evade:['duel.pulse','主动闪避迎面而来的攻势',tempo,'只借闪避。节拍确认是本局新增，不还原招式或角色能力。'],
  timing:['duel.pulse','移动站位后把握出手时机',tempo,'只借走位和择时。节拍与固定落点为本局设置，不含角色技能。'],
  step:['stealth.sweep','潜行时走错一步可能引来注意',shadow,shadowLimit],
  conceal:['stealth.sweep','绕开视线，保持隐蔽',shadow,shadowLimit],
  hide:['stealth.sweep','找地方躲开追踪以脱身',shadow,shadowLimit],
  supplyrisk:['stealth.sweep','规划路线绕开视线，藏好携带物',shadow,'只借绕开威胁。本局扣机会，不携带实物，也没有追逐。']
}
export const keyOf=type=>relations[type][0]
// For this batch the current author UI has no scope mapping for new air-return rules.
export const menuKey=key=>key!=='expedition.sweep'
