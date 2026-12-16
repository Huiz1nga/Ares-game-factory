// 输入按 60 Hz 逻辑步给出。两边必须共用从第一局生成的同一份轨迹。
// 仅供显式点击试手感的独立新局，不能注入正在玩的游戏。无需帧循环或生产依赖。
export function probeInput(offer,config,s,n){
  if(!offer?.evidence||offer.type!=='ask'||!config||offer.scene!==config.engine+'.'+config.pattern||
    !s||!Number.isSafeInteger(n)||n<1||n>600||s.status!=='playing')return null
  const {variant}=offer.evidence
  const toward=d=>d>0?{right:true}:{left:true}
  if(variant==='guard'){
    if(s.score||s.misses)return null
    if(s.phase==='cue'&&s.phaseTick===0)return toward(s.goal-s.lane)
    if(s.phase==='flight'&&!s.aimReady)return toward(s.requiredAim)
    return {action:s.ticksToBeat===s.earlyWindow+6}
  }
  if(variant==='beat'){
    const note=s.next
    if(!note||note.id!==0)return null
    const start=note.start-({easy:8,normal:6,hard:4}[config.difficulty]+1)
    if(!Number.isFinite(start)||!['left','right','action'].includes(note.key))return null
    return {[note.key]:note.start===note.end?n===start:n>=start&&n<note.end}
  }
  if(variant==='response'&&config.engine==='duel')return n===1?toward(s.goal-s.lane):n<=12?{}:null
  if(variant==='turn'||variant==='carry'||variant==='response')return n<=18?{right:n<=10}:null
  if(variant==='power')return n<=18?{action:n<=16}:null
  return null
}
