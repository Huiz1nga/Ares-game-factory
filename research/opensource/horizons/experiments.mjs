// 六个小局均为内部原创情境。参数是本地对照值，无外部运行时。
const validInt=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
function requireInput(ok){if(!ok)throw new RangeError('参数超出实验范围')}

// 两艇共用一座双泊位。仅到达才计数，交付后同一艇才可再派。
export function harbor(launch=2, travel=2) {
  requireInput(validInt(launch,0,5)&&validInt(travel,1,4))
  const arrive=[1,launch+travel]
  const crew=arrive.filter(t=>t<=4).length
  const side=launch>=2?2:0
  const main=crew===2?5:0
  return {arrive,crew,side,main,total:main+side}
}

// 先预检两种原料，再逐拍推进生产。只有成盒才消耗，过期库存不折现。
export function workshop(plan='果纸盒果纸盒',capacity=2) {
  requireInput(typeof plan==='string'&&/^[果纸盒]{1,9}$/.test(plan)&&validInt(capacity,1,3))
  const stock=[0,0],produced=[0,0],trace=[]
  let boxes=0,blocked=0
  for(const task of plan) {
    const i='果纸'.indexOf(task)
    let event=''
    if(i>=0 && stock[i]===capacity){blocked++;event='满仓'}
    else if(i>=0) {stock[i]++;produced[i]++;event=task+'入库'}
    else if(stock.includes(0)) {blocked++;event='缺料'}
    else {stock[0]--;stock[1]--;boxes++;event='出盒'}
    trace.push(event)
  }
  return {stock,produced,boxes,blocked,trace,net:boxes*4-(capacity-1)}
}

// 同一地点必须同时符合两个独立事实。去重、缺项和矛盾分别处理。
export function ledger(stamps=['wax','cord'],cord=2,destination='东渡') {
  const stations=[['东渡','圆',2],['茶巷','圆',3],['水门','方',2]]
  requireInput(Array.isArray(stamps)&&stamps.every(k=>['wax','cord'].includes(k))&&
    validInt(cord,1,3)&&stations.some(row=>row[0]===destination))
  const seen=new Set(stamps)
  const eligible=stations.filter(([,shape,n])=>
    (!seen.has('wax')||shape==='圆')&&(!seen.has('cord')||n===cord)).map(row=>row[0])
  const state=seen.size!==2?'缺证':eligible.length!==1?'记录冲突':eligible[0]===destination?'成立':'站点错误'
  return {eligible,state,charged:state==='站点错误',score:Number(state==='成立')}
}

// 一次长音由入拍和收尾共同决定。所有值为毫秒。晚松不能触发下一音。
export function sustain(start=-55,end=430,grace=80) {
  requireInput(validInt(start,-250,250)&&validInt(end,0,800)&&validInt(grace,0,140))
  const head=Math.abs(start)<=90
  const tail=end>=500-grace && end>start
  const score=head&&tail?(Math.abs(start)<=35?3:2):0
  return {head,tail,score,held:Math.max(0,end-start),state:!head?'起拍偏远':!tail?'松得太早':'长音完成'}
}

// 可选告知帮助和主线交接分开。重复问话不能重复获得帮助。
export function courier(order='访验交') {
  requireInput(typeof order==='string'&&/^[访验交]{1,8}$/.test(order))
  const facts=new Set(), trace=[]
  let help=false,complete=false,attempts=0
  for(const step of order) {
    if(complete)break
    if(step==='交'){
      complete=facts.size===2
      attempts++
      trace.push(complete?'交接完成':'缺少凭证')
    }else if(facts.has(step))trace.push('已记录')
    else {
      if(step==='访'&&!facts.has('验'))help=true
      facts.add(step)
      trace.push(step==='访'?(help?'获向导':'获得口供'):'取得票根')
    }
  }
  return {help,complete,attempts,trace,facts:[...facts],bonus:Number(help&&complete)}
}

// 带截止时间的简单路径枚举。保留当前节点的不同时间/成本组合，避免误剪枝。
export function itinerary(deadline=6,open=true) {
  requireInput(validInt(deadline,2,10)&&typeof open==='boolean')
  const graph={
    港:[['桥',1,3],['岭',3,1],['湾',1,5]],
    桥:open?[['市',2,3],['湾',2,1]]:[],
    岭:[['湾',2,1],['港',1,1]],
    湾:[['市',1,2]]
  }
  const valid=[]
  function search(path,time,fuel) {
    const here=path.at(-1)
    if(here==='市'){valid.push({route:path.join('→'),time,fuel});return}
    for(const [stop,t,f] of graph[here]||[]) {
      if(path.includes(stop)||time+t>deadline)continue
      search([...path,stop],time+t,fuel+f)
    }
  }
  search(['港'],0,0)
  valid.sort((a,b)=>a.fuel-b.fuel||a.time-b.time)
  return {count:valid.length,best:valid[0]||null,valid}
}
