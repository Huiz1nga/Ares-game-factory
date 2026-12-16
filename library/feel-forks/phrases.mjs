// Short text comes from the current measured trace. Coordinates use the
// same units as makeDemo; "frame" always says which clock it refers to.
import {clockRate} from '../../studio/forge/runtime.mjs'

export const levels={easy:'轻松',normal:'标准',hard:'挑战'}
export const names={flow:'平顺',snap:'灵敏',weight:'惯性'}
export const pace=['standard','steady','quick','relaxed','watch','think','strike']
const labels={standard:'原速',steady:'连贯',quick:'紧凑',relaxed:'舒缓',watch:'观察',think:'留白',strike:'顿挫'}
export function clockText(c){
 const prefix=levels[c.difficulty]+'难度，'
 if(c.engine==='pulse')return prefix+'固定拍速，快慢档无效'
 const head=prefix+labels[c.tempo]+'，'
 const speed=(active,award)=>Number(clockRate(c,active,award).toFixed(2))
 if(c.tempo==='strike')return head+'得分后短暂降至'+speed(true,100)+'倍速'
 if(speed(false)!==speed(true))return head+'松键且点选结束后降至'+speed(false)+'倍速'
 return head+'全程'+speed(true)+'倍速'
}
export const changeKey={
 circuit:'cursor',tactics:'cursor',collect:'cursor',settle:'cursor',merge:'cursor',
 deck:'selected',workshop:'selected',idle:'selected',deduce:'selected',logic:'turn',stealth:'steps'
}
export const controlLimit={
 circuit:'只选位置，没转动或平移机关',tactics:'只选格，不推进回合',collect:'只选格，不放下物件',
 merge:'只移光标，不确认消除',settle:'只选地，不盖房或花材料',deck:'只选牌，不出牌',
 workshop:'只选工位，不加工或报价',idle:'只换选项，自动生产仍继续',deduce:'只翻票，不提交答案',
 logic:'走出的步数与按键尝试分开统计',stealth:'只数走完的格子，折返也算一步',
 quest:'只看出发后的移动，不比较任务奖励',sport:'未击球，不能推断落点',
 story:'改向取消尚未生效的选择，改口另计',jump:'只比起跳横移，空中位置不算落点',
 drive:'车还在向前行驶，偏移包含弯道影响',traverse:'只比步行路程，未用冲刺',
 aim:'只移取景框，没按快门',survive:'只走位，未用闪避',fly:'只移方向，未开加速',
 dispatch:'到港不等于已完成订单',duel:'按方向的次数不等于实际起跳次数',
 pulse:'只统计这段谱面，错轨也会失误'
}
const secs=n=>Number((n/60).toFixed(2))+'秒'
export function movement(c,intervals){
 const e=c.engine,p=c.pattern
 const [a,b]=intervals.map(([x,y])=>secs(y-x))
 if(['deck','workshop','idle','deduce'].includes(e))return '按住右键'+a+'，再按左键'+b
 if(['circuit','tactics','collect','merge','settle'].includes(e))return '按住左键'+a+'，再按右键'+b
 if(e==='pulse')return p==='sweep'?'长音稍早按住，提前松开':p==='switch'?
   (b?'先点左轨，再点右轨':'提前点一次左轨'):(b?'连续两拍都稍早轻点':'稍早轻点一次')
 return {
   drive:'先按右'+a+'，再按左'+b,jump:'同时按右和跳跃，先松右再松跳跃',
   fly:'先按右，再按住上，先松右后松上',traverse:'向前再斜向右走，一起松开',
   survive:'向右走，松开后再向上走',aim:'取景框先向右再向上，最后松开',
   quest:'确认出发，向右跑并跳一次',sport:(p==='switch'?'球员':'准线')+'向右按'+a+'后松开',
   duel:'从右开始，左右交替点五次',stealth:'按上'+a+'，再按下'+b,
   logic:'依次按住右、上、左、下',story:'选右确认后立刻改左，再确认改右',
   dispatch:'点右选岛，再点一次确认派艇'
 }[e]
}
const compact=s=>s.replaceAll(' ','').replaceAll('·','，')
export function reading(c,s,demo){
 if(c.engine==='logic')return '走了'+s.turn+'步，第'+(Math.floor(s.player/s.cols)+1)+'行第'+(s.player%s.cols+1)+'列'
 if(c.engine==='story')return compact(demo.metric(s)).replace('可改口','还可改口')
 if(c.engine==='quest'&&s.phase!=='run')return '仍在营地'
 return compact(demo.metric(s))
}
const pct=(x)=>Math.abs(x*100/960).toFixed(1)+'%画宽'
function coast(v,wide){
 const unit=wide?pct(v):Math.abs(v).toFixed(2)+'米'
 return '松开右键后又'+(v>=0?'右移':'左移')+unit
}
export function trade(c,x){
 const {engine:e,pattern:p}=c
 const {initial:first,end:s,release:r,tap}=x
 if(tap){
   if(e==='logic'||e==='stealth')return '改成轻点，合计走完'+tap.moves+(e==='logic'?'步':'格')
   return '轻点共移'+tap.moves+'次，按住共移'+x.moves+'次'
 }
 if(e==='pulse'){
   const early=Math.round(first.earlyTicks*1000/60),late=Math.round(first.lateTicks*1000/60)
   return '最多早约'+early+'毫秒、晚约'+late+'毫秒'+(p==='sweep'?'，松手也判定':p==='switch'?'，还要按对边':'')
 }
 if(e==='story')return first.confirmWindow?'改向撤回限局内约'+Math.round(first.confirmWindow*1000/60)+'毫秒':'确认即生效，不能靠改向撤回'
 if(e==='dispatch')return '起飞到靠岸约用'+secs(first.flight)+'局内时间'
 if(e==='duel')return '每跳约占用'+secs(first.jumpFrames)+'局内时间'
 if(e==='drive'){
   if(!r||!x.six||!r.steering)return null
   const ratio=Math.round(100*Math.abs(x.six.steering/r.steering))
   return '首次松开右键0.1秒后，转向量剩'+ratio+'%'
 }
 if(e==='traverse')return '松手后又走了'+(s.travel-r.travel).toFixed(2)+'米'
 if(e==='sport')return p==='switch'?coast(s.player-r.player,false):coast(s.aim-r.aim,false)
 if(e==='quest'&&(s.phase!=='run'||r?.phase!=='run'))return null
 return coast(s.x-r.x,e!=='fly')
}
