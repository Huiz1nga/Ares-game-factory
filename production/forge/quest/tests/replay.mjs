// 只从队伍板、委托单和前方路标决策。方向键在营地切换方案，在岛上持续行走。
export const idle=()=>({left:false,right:false,up:false,down:false,action:false})
export function makeDriver(config){
  const preferred=config.feel==='snap'?105:config.feel==='weight'?100:106
  return (s,tick)=>{
    const keys=idle()
    if(s.status!=='playing')return keys
    if(s.phase==='run'){
      keys.right=true
      if(!s.next||s.held&4)return keys
      const dx=s.next.x-s.x
      const remaining=s.nodes.length-s.cursor
      const demand=s.mission.stars-s.stars
      const restore=s.stamina<2&&remaining>demand
      if(!s.grounded&&s.charges&&!s.activated&&s.vy>0&&s.height>18&&dx<108&&dx>4){
        keys.action=true
      }else if(s.grounded&&demand>0&&!restore&&dx<=preferred&&dx>30){
        keys.action=true
      }
      return keys
    }
    if(s.phaseTick<22||s.held&4)return keys
    if(s.phase==='report'){keys.action=true;return keys}
    let target=0
    if(s.phase==='contract')target=s.options.findIndex(o=>o.kind===(s.score%2?'star':'fruit'))
    if(s.phase==='supply'){
      const train=s.options.find(o=>o.kind==='train')
      target=s.options.findIndex(o=>o.kind===(s.experience>=train.cost&&s.stamina>=3?'train':'rest'))
    }
    if(s.phase==='recruit')target=s.options.findIndex(o=>o.kind==='recruit')
    if(s.phase==='pair'){
      const value=o=>o.skills.capacity+o.skills.restore+2*o.skills.link
      for(let i=1;i<s.options.length;i++)if(value(s.options[i])>value(s.options[target]))target=i
    }
    if(s.selected===target)keys.action=true
    else if(!(s.held&3)){
      if(target<s.selected)keys.left=true
      else keys.right=true
    }
    return keys
  }
}
