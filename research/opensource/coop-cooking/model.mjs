// 蜜梨接力。完全离线的两人共用设备模型，每次行动成本固定为一步。
export const pantry=Object.freeze({pear:'鲜梨',slice:'梨片',honey:'蜂蜜'})
export const buttons=Object.freeze({pear:'拿梨',honey:'拿蜜',slice:'切梨',mix:'合成',serve:'交单',drop:'退一份',pass:'等一拍'})
export const names=['甲','乙']
export const goal=8,last=9
export function orders({sliceDue=9,freshFrom=5}={}){
  if(![8,9].includes(sliceDue)||![5,9].includes(freshFrom))throw Error('仅有两档截单与到单条件')
  return [
    {id:'pair',title:'双梨盏',need:['pear','pear'],from:1,due:4,price:3},
    {id:'sliced',title:'蜜梨花',need:['slice','honey'],from:1,due:sliceDue,price:5},
    {id:'fresh',title:'鲜梨露',need:['pear','honey'],from:freshFrom,due:9,price:4}
  ]
}
export function open(s,o){
  return !s.done.includes(o.id)&&o.from<=s.used+1&&s.used+1<=o.due
}
export function fits(items,need){
  return items.length===need.length&&[...items].sort().join('|')===[...need].sort().join('|')
}
export function initial(settings={},round=1){
  return {orders:orders(settings),round,used:0,player:0,phase:'invite',status:'playing',tray:[],dish:null,done:[],score:0}
}
export function ticket(s){return [s.round,s.used,s.player,s.phase].join('/')}
export function hint(s){
  if(s.status==='won')return '接力完成。交换甲乙身份，再比较另一条订单路线。'
  if(s.status==='lost')return '今天收摊。合成后还得另留一步交单。'
  if(s.dish){
    const o=s.orders.find(o=>o.id===s.dish)
    return open(s,o)?'成品已装盘，交单才得 '+o.price+' 币。':'成品已过期。退盘腾出位置，这一步没有收入。'
  }
  if(s.used>=last-1)return '只剩 1 步。没有成品就来不及交单，可等一拍收摊。'
  if(!s.tray.length)return s.used===0?'先拿一份原料。两份梨做快单，梨片加蜜做高价单。':'两格都空着。先看截止步，合成和交单各用一步。'
  if(s.tray.length===1)return s.tray.includes('honey')?'再拿梨。是否切片会改变能交的订单。':s.tray.includes('slice')?'加蜜就能备好蜜梨花。':'再拿梨做双梨盏，或加蜜。切片会改变配方。'
  const match=s.orders.find(o=>fits(s.tray,o.need))
  if(!match)return '当前搭配没有配方，可退回最后一份再选。'
  if(open(s,match))return '可合成'+match.title+'。'+(match.due===s.used+1?'这单只剩一步，已来不及交。':'合成后留一步交单。')
  return match.from>s.used+1?'还未接单。可以等一拍，或切梨改配方。':'这单已关闭。可退回最后一份再选。'
}
export function advance(s,cmd){
  const reject=message=>({ok:false,state:s,message})
  if(s.status!=='playing'||cmd?.ticket!==ticket(s)||cmd.player!==s.player)return reject('请由当前接手人重新确认。')
  const action=cmd.action
  if(s.phase==='invite'){
    if(action!=='ready')return reject('先把设备交给'+names[s.player]+'，由本人接手。')
    return {ok:true,state:{...s,phase:'act'},message:names[s.player]+'已接手。'}
  }
  if(!Object.hasOwn(buttons,action))return reject('请选一项操作。')
  const n={...s,tray:[...s.tray],done:[...s.done]}
  let message=''
  if(s.dish){
    const o=s.orders.find(o=>o.id===s.dish)
    if(action!=='serve'&&action!=='drop')return reject('一次只放一盘，请先交单或退盘。')
    if(action==='serve'){
      if(!open(s,o))return reject('已经截单，请退盘。')
      n.done.push(o.id);n.score+=o.price
      message='交出'+o.title+'，收入 '+o.price+' 币。'
    }else message='退掉'+o.title+'，未收款。'
    n.dish=null
  }else if(action==='pear'||action==='honey'){
    if(s.tray.length===2)return reject('两格已满。核对加工状态，或退回最后一份。')
    n.tray.push(action);message='拿了'+pantry[action]+'。'
  }else if(action==='slice'){
    const i=s.tray.indexOf('pear')
    if(i<0)return reject('没有鲜梨可切。')
    n.tray[i]='slice';message='一份鲜梨切成梨片，不能复原。'
  }else if(action==='mix'){
    const o=s.orders.find(o=>fits(s.tray,o.need))
    if(!o)return reject(s.tray.length<2?'还缺原料，两份才可合成。':'种类或加工状态不符，请对照配方。')
    if(!open(s,o))return reject(o.from>s.used+1?'订单还未来，先备料或等一拍。':'这单已关闭，不消耗原料。')
    n.tray=[];n.dish=o.id;message='装好'+o.title+'，暂未收款。'
  }else if(action==='drop'){
    if(!n.tray.length)return reject('盘中没有可退的原料。')
    message='退回'+pantry[n.tray.pop()]+'。'
  }else if(action==='pass')message='等了一拍。'
  else return reject('还没有装盘。先合成，再交单。')
  n.used++
  const expired=s.orders.filter(o=>!n.done.includes(o.id)&&o.due===n.used)
  if(expired.length)message+=' '+expired.map(o=>o.title).join('、')+'已截单。'
  n.status=n.score>=goal?'won':n.used>=last?'lost':'playing'
  n.phase=n.status==='playing'?'invite':'end'
  if(n.phase==='invite')n.player=1-s.player
  return {ok:true,state:n,message}
}
export function send(s,action){return advance(s,{action,ticket:ticket(s),player:s.player})}
