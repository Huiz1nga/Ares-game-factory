// Browser vocabulary. The first phrase is the narrow source proposition. The second
// describes a different, playable consequence. Do not transfer the invented cost upstream.
const air='短局只用氧气表现返程压力，省略组队、对抗、交易和局外成长。'
const turn='短局只比较路程和补给，地形、载具、挖掘和原有地点效果都不沿用。'
const gaze='只用亮格模拟暴露，不含听觉、开关灯、道具、追兵智能或原场景互动。'
const tap='只保留输入时机，另加换位和回弹，省略原作招式和伤害结算。'
export const relations={
  retreat:['expedition.sweep','继续冒险或带着收获撤离','带珠返船或多采一颗，耗尽氧气会损失货物',air],
  depth:['expedition.sweep','越深入回报越高，没带回的收获会丢','比较深浅两处的货值和返船耗氧',air],
  deadline:['expedition.sweep','搜集后赶在危险逼近前撤到安全处','采珠后留氧返船，到船边停稳才入账',air],
  loss:['expedition.sweep','带着收获脱身才能保住它','采珠后决定何时返船，缺氧会损失货物',air],
  direct:['traverse.pulse','在直达目标与绕行间选择','走短路省时或绕到泉边补油，再到同一盏灯前停下',turn],
  speed:['traverse.pulse','找最快的路抵达终点','比较直达灯前与绕路补油的耗时','只借择路省时，不计竞速名次、撞墙判负或车辆性能。'],
  benefits:['traverse.pulse','按沿途地点的收益选路','比较短路省时与绕路取油，抵达同一个终点',turn],
  wait:['stealth.pulse','等监视出现空隙再行动','等梦灯熄灭再穿越亮格，走早会暴露',gaze],
  hide:['stealth.sweep','借藏身避开视线','绕开移动亮格，在暗处避开暴露',gaze],
  timing:['duel.pulse','按准时机能增加输出','先换位，再在判定圈内按键回弹得分',tap],
  parry:['duel.pulse','抓住防御时机触发反击','先换位，再按准光圈回弹得分',tap],
  direction:['pulse.switch','按来音的方向作出回应','在拍点按左或右接住对应轨道的音符','只借方向与拍点，省略颜色输入、体感和原曲。'],
  gap:['jump.pulse','起跳越过缺口','控制起跳位置与按住时长，越过平台间的缺口','只借越过缺口，省略墙面移动、特殊能力和原关卡。']
}
