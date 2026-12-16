// 仅使用公开的印记、收支、余量与光标。与玩家一样逐步选择、松开和确认。
export function makeDriver(config){
  const keys=(left=false,right=false,action=false)=>({left,right,up:false,down:false,action})
  return (snapshot,tick)=>{
    const s=snapshot
    if(s.status!=='playing'||s.confirming||s.held&4)return keys()
    let pick=1
    if(s.phase==='choice'){
      if(config.pattern==='switch'){
        const {pairs,mark,negative,reversed}=s.clue
        // 字面要求找或避开印记。反向纸条把条件再倒过来。
        const chosen=pairs.find(o=>(o.mark===mark)===(negative===reversed))
        pick=s.options.findIndex(o=>o.object===chosen.object)
      }else{
        const value=option=>{
          const a=s.stock,d=option.delta
          const oil=a.oil+d.oil,rope=a.rope+d.rope,fox=a.fox+d.fox,owl=a.owl+d.owl
          if(oil<0||rope<0||fox<1||owl<1)return -999
          if(config.pattern==='pulse'){
            // 下一站交付需要一份大宗物资，之前优先平衡两边的余量。
            return s.score===s.target-2?Math.max(oil,rope):Math.min(oil,rope)
          }
          return 4*Math.min(fox,owl,oil+1)+Math.min(fox,owl)+oil*.45-Math.abs(fox-owl)*.3
        }
        pick=Number(value(s.options[1])>value(s.options[0]))
      }
    }
    if(s.selected!==pick)return keys(pick===0,pick===1)
    if(s.settling>0||s.age<(s.phase==='choice'?.85:.65))return keys()
    return keys(false,false,true)
  }
}
