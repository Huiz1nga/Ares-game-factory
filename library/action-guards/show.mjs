// Fixed in-module synthetic demonstration only. No log files or profile data.
import {actionGuards,checkAction} from './review.mjs'
const names={require:'必须',forbid:'禁止',keep:'不变',current:'当前',want:'提议',append:'后一步',other:'他人',background:'背景',uncertain:'待确认',correction:'更正',history:'旧稿',unresolved:'未定位',retract:'撤销'}
for(const [text,previous,candidates] of [
 ['把牌组里的旧牌换新牌',{current:'deck.switch'},['deck.switch']],
 ['必须留住搭桥，再做推箱子。我刚说错了，改成派人送货',{forbidden:['fly']},['construct.sweep','fly.switch']],
 ['朋友在开车，换牌只是背景。我必须踩踏板，别做推箱子',{},['logic.sweep','logic.switch']],
 ['把推箱子改成踩踏板',{current:'logic.sweep',kept:['logic.sweep']},['logic.switch']],
 ['不能拿掉射门',{current:'sport.sweep',forbidden:['drive']},['sport.sweep','drive.switch']]
]){
 const result=actionGuards(text,previous)
 console.log('\n'+text)
 for(const r of result.rules){
  const origin=r.origin==='previous'?'上版':'['+r.start+', '+r.end+') '+r.text
  console.log('#'+r.id,names[r.kind],r.code||'',r.state==='retired'?'已被 #'+r.retiredBy+' 取代':'',origin)
 }
 for(const x of result.links)console.log(x.kind,x.from,'→',x.to)
 for(const prompt of new Set(result.questions.map(x=>x.question)))console.log(prompt)
 for(const code of candidates)console.log(code,checkAction(result,code))
}
