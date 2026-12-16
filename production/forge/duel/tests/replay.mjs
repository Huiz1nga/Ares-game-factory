// 可见信息驱动。看到亮台再起跳，落地后按提示转身，在拍心前后轻按一次。
export const idle=()=>({left:false,right:false,up:false,down:false,action:false})
export function makeDriver(config){
  const wait=config.difficulty==='hard'?11:16
  return (snapshot,tick)=>{
    const s=snapshot,input=idle()
    if(s.status!=='playing')return input
    let dir=0
    if(s.phase==='cue'&&s.phaseTick>=wait&&!s.airborne){
      dir=Math.sign(s.goal-s.lane)
    }else if(s.phase==='flight'&&s.phaseTick>=wait&&s.requiredAim!==s.aim){
      dir=s.requiredAim
    }else if(s.canReturn&&!s.actionHeld&&s.ticksToBeat<=1){
      input.action=true
    }
    input.left=dir<0;input.right=dir>0
    return input
  }
}
