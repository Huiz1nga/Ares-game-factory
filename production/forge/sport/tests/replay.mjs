// 仅看公开快照，以一次松手后的预计滑行距离决定何时停杆。
export function makeDriver(config){
  const tennis=config.pattern==='switch'
  return (s,tick)=>{
    if(s.status!=='playing'||s.phase==='result')return {}
    if(tennis&&s.receive.canSwing&&s.receive.inReach&&s.age>=s.receive.duration){
      return {left:s.receive.open<0,right:s.receive.open>0,action:true}
    }
    if(tennis?!['ready','serve','receive'].includes(s.phase):!['aim','charge'].includes(s.phase))return {}
    const coast=s.velocity/(60*Math.expm1(s.brake/60))
    const error=s.aimTarget-(tennis?s.player:s.aim)-coast
    const left=error<-.094,right=error>.094
    if(tennis)return {left,right}
    const action=s.phase==='charge'?s.power<(s.green[0]+s.green[1])*.5:s.aligned&&Math.abs(s.velocity)<.2
    return {left,right,action}
  }
}
