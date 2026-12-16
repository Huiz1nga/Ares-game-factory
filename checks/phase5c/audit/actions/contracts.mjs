// All names denote observations, never candidate success flags. Common fields are required at every tick.
const def=(mode,fields,outcome,condition,control)=>({mode,fields:('status score target '+fields).split(' '),outcome,condition,control})
export const contracts={
  drive:def('move','distance speed offset roadLimit nextGate steering curvature offRoad lateralSpeed','gate','越过旧检查点且仍在路内','转向、松手后的横移'),
  fly:def('move','x y z vx vy gate gateIndex misses','gate','在旧门平面插值命中有效半径','侧向升降及松手'),
  jump:def('move','x y vx vy grounded platform jumps landings nextX nextY platforms','pickup','起跳后进入下一枚星印的实际范围','起跳和落地后的响应'),
  traverse:def('move','x z vx vz speed fuel charging capture next branches springs','stop','目标内低速连续停留后点亮','停步、回稳与蓄力'),
  survive:def('move','x y vx vy hp gold wind shield radius cores foes cooldown dash','pickup','触及先前光团，金色或青色库存变化','位移、闪避与恢复'),
  story:def('decision','phase selected selectionPosition settling options clue committed stock memory history revisions actor clues ending','commit','预览不入账，确认才改资源与历史，撤回答复不能增分','确认可生效的最早帧，指针动画仅旁证'),
  tactics:def('decision','cols rows turn cursor legal waitCell unit land buds foes lamps hp last shadow','turn','合法指令后局面、领地或对手变化，等待不能当作玩家落子','长按重复的真实格位'),
  circuit:def('decision','cols rows cursor moves limit tiles pattern','route','重算双向端口与电源可达，允许初始亮灯、同时点亮、退分','长按切格与可操作时点'),
  workshop:def('decision','selected move pending raw goods recipe picked produced shipped level coins spent revenue order available upgrade','trade','采办、加工、建造和售出须满足库存与金额守恒','长按切站与排队指令执行帧'),
  duel:def('mixed','phase tick hp lane goal airborne jumps dodges charge requiredCharge aim requiredAim ticksToBeat earlyWindow lateWindow buffered attempts beatOffset round','avoid','读预警换位，落台蓄力，窗口内回弹后抵达才计分','错时、反向和去回避键'),
  deck:def('decision','phase selected move pending hand deckSize drawPile discard energy light need overflow generated spent recovered plays offers swaps additions last','spend','选中牌离手、费用扣除、弃牌及目标结算匹配','切牌连发或可出牌时点'),
  aim:def('mixed','x y tick vx vy radius subject visible aligned ready focus focusFrames clicks misses captured','aim','按下前可见、对准、对焦，按下后留存对应目标的采集位置','禁移动、禁动作、转向响应'),
  collect:def('decision','cursor turn hp cols rows board selected available loose adjust held request decor album samples done last','place','委托摆放邻接、配对移除或整列正确验收','切格和放置的可接受时点'),
  pulse:def('timed','beatIndex beatFrame inputWindow lane cueLane hits misses combo','beat','输入升沿在目标节拍和正确列，错时或错列不计','提前、延后和异列输入的判定窗口')
}
export const current=['drive','fly','jump','traverse','survive','story','tactics','circuit','workshop']
export const pending=['duel','deck','aim','collect','pulse']
export const rules={
  id:'zaochang-11b-actions-v1',base:'1f2755b41c2711a93097aed3d50fd6acddb9e1d7',
  independent:true,originalUnchanged:true,syntheticOnly:true,blindAccess:false,
  order:['play','art','feel'],dt:1/60,cap:3600,target:5,seed:42,difficulty:'normal',
  playControl:{sweep:'switch',switch:'pulse',pulse:'sweep'},
  artControl:{alpine:'ink',ink:'neon',neon:'dusk',dusk:'alpine'},
  feelControl:{flow:'snap',snap:'weight',weight:'flow'},
  frames:[0,30,60],minChangedFrames:2,edgeDistance:0.25,
  minControlTicks:2,minDiscreteChanges:2,minContinuousRMS:.02,
  effect:'同一输入逐项对照，玩法有实质事件或规则差、画面有结构与实际渲染差、操控有可执行反馈差。三项缺一不计。',
  fails:'失败、缺测、混换、重排、待适配均保留原始分母。不得替代原结论。禁止靠文本、摘要、动画速度或颜色给分。',
  repeat:'以实际事件语义、因果对照与操作曲线去重，按同机制的邻接连通分量保守合并。视觉仅旁报。'
}
export function ensure(valid,why){if(!valid)throw Error(why)}
export function validate(engine,s){
  const def=contracts[engine]
  ensure(def&&s&&def.fields.every(k=>Object.hasOwn(s,k)&&s[k]!==undefined),'snapshot contract')
  ensure(['playing','won','lost'].includes(s.status)&&Number.isInteger(s.score)&&s.score>=0&&s.score<=5&&s.target===5,'score range')
  return s
}
