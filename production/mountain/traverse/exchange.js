import {short,countMarks,missions,coaching,challenge} from './src/tour.js'
import {names} from './src/course.js'
export const secs=ms=>(ms/1000).toFixed(2)+' 秒'
export const interval=t=>'第 '+(t.source.index+1)+' – '+t.end+' 道'
export function cue(s,splits,side){
 const stage=s.zone
 if(s.lesson>s.t)return '◆ 本段达成　'+countMarks(s)+' / 5'
 const next=s.team[stage+1],lead=splits[stage+1]-s.d
 if(next&&lead<=s.speed*2.3)return '换项　'+short[next]+'　'+Math.ceil(lead)+' m'
 if(s.marks&(1<<stage))return '✓ '+short[s.sport]+'　'+countMarks(s)+' / 5'
 return missions[challenge(s)]
}
export function legend(s){
 return s.team.map((k,i)=>'<b>'+short[k]+'</b>').join('<i>›</i>')
}
export function trialLead(t){
 const guide=t.source.sport==='wing'?'左右穿环，按住俯冲，松开拉平。' :t.source.sport==='bike'?'短按转弯，按住油门加速。' :'短按转弯，跳台前蓄力。'
 const r=t.opponent
 return '<div class="passband"><b>'+names[t.source.zone]+'　·　'+short[t.source.sport]+'</b><span>'+interval(t)+'</span></div>'+
   '<p>从高光这一刻接手。'+guide+'只比接下来的三道，亲手通过两道就算完成。</p>'+
   '<div class="foe"><small>'+(t.entry.from==='team'?'AI 示范':t.own?'上局':'来稿')+'</small><b>'+r.score+' / 3</b><span>'+secs(r.ms)+'</span><span>花式 '+r.style+'</span></div>'
}
export function comparison(t,res,played){
 const prior=t.opponent
 const line=(title,r)=>'<div class="foe"><small>'+title+'</small><b>'+r.score+' / 3</b><span>'+secs(r.ms)+'</span><span>花式 '+r.style+'</span></div>'
 const diff=res.ms-prior.ms,gates=res.score-prior.score,style=res.style-prior.style
 const note=(gates?(gates>0?'多过 ':'少过 ')+Math.abs(gates)+' 道':'过门数相同')+'，'+
   (diff?(diff<0?'快了 ':'慢了 ')+secs(Math.abs(diff)):'用时相同')+'。'+(style?'花式分'+(style>0?'多 ':'少 ')+Math.abs(style)+'。':'')
 return line('本次',res)+line(t.entry.from==='team'?'示范':t.own?'上局':'来稿',prior)+'<p>'+(played?note:'刚才没有接管方向或动作。试着短按转弯，或按住动作键。')+'</p><p class="sub">含漏门与摔倒加时。接手练习不计入整场成绩。</p>'
}
export function rallyPanel(s){
 const miss=s.team.findIndex((_,i)=>!(s.marks&(1<<i)))
 const focus=miss===4?'finish':s.team[miss]
 return '<div class="rally-sheet"><div>'+s.team.map((k,i)=>'<span class="'+(s.marks&(1<<i)?'hit':'')+'">'+
   (s.marks&(1<<i)?'◆ ':'◇ ')+short[k]+'</span>').join('')+'</div>'+
   '<p>'+(miss===-1?'五段动作全部达成':names[miss]+'　·　'+coaching[focus])+'</p></div>'
}
