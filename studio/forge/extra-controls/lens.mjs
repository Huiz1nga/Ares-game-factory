// 同一段屏幕时间，两边读同一组按键。不读答案或手感来决定何时松手。
export function makeDemo(config){
  const {engine,pattern}=config||{}
  if(!['dispatch','deduce'].includes(engine)||!['sweep','switch','pulse'].includes(pattern))return null
  const boats=engine==='dispatch'
  const frames=boats?88:96
  const name=boats?'看信使起飞':'翻看三张车票'
  const guide=boats?'轻按右，再按一次确认。看第一艘艇横移了多远，是否到站。':
    '按住右键，再轻按一次左键。只翻票，比较最后选中第几张。'
  function keys(tick){
    if(!Number.isInteger(tick)||tick<0||tick>=frames)return {}
    if(boats){
      if(tick>=12&&tick<17)return {right:true}
      if(tick>=40&&tick<46)return {action:true}
    }else{
      if(tick>=8&&tick<38)return {right:true}
      if(tick>=54&&tick<65)return {left:true}
    }
    return {}
  }
  function metric(s){
    if(!boats)return '选中第 '+(s.selected+1)+' 张票'
    const p=s.crew[0]
    if(p.mode==='idle')return '待发 · 选中第 '+(s.selected+1)+' 岛'
    const state=p.mode==='docked'?'到站':p.mode==='return'?'返航':'在途'
    return state+' · 横移 '+(Math.abs(p.x-418)/960*100).toFixed(1)+'% 画宽'
  }
  return {name,guide,frames,keys,metric}
}
