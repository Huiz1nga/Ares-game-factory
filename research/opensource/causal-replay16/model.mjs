// 所有坐标、帧数、委托和收益均是本地演练参数。第 k 帧读一次持续状态。
export const tape=Object.freeze([[5,true],[18,false],[35,true],[48,false]].map(pair=>Object.freeze(pair)))
export const horizon=60
export const dock=342
export const radius=10
const base=()=>({tick:0,x:0,speed:0,down:false,pulses:0})
function rules(boost){
  if(![18,19].includes(boost))throw RangeError('速度档须为 18 或 19')
  return 'boat/v1/60/'+boost
}
export function run(boost=18,events=tape,checkpoint=null){
  const tag=rules(boost)
  let last=0
  for(const [n,d] of events){
    if(!Number.isInteger(n)||n<last||n<1||n>horizon||typeof d!=='boolean')throw RangeError('帧号或按键无效')
    last=n
  }
  const origin=checkpoint?{...checkpoint}:base()
  let state=origin,down=false,index=0
  while(index<events.length&&events[index][0]<=origin.tick)down=events[index++][1]
  const frames=[origin]
  while(state.tick<horizon){
    const tick=state.tick+1
    while(index<events.length&&events[index][0]===tick)down=events[index++][1]
    const edge=down&&!state.down
    const v=edge?boost:state.speed
    state={tick,x:state.x+v,speed:Math.max(0,v-1),down,pulses:state.pulses+Number(edge)}
    frames.push(state)
  }
  return {tag,frames,final:state,arrived:state.speed===0&&Math.abs(state.x-dock)<=radius}
}
export function compare(mark=10,boost=18){
  if(!Number.isInteger(mark)||mark<0||mark>horizon)throw RangeError('帧号越界')
  const truth=run(boost)
  const old=run()
  const saved=JSON.parse(JSON.stringify(old.frames[mark]))
  const snapshot=JSON.parse(JSON.stringify(truth.frames[mark]))
  const full=run(boost,tape,snapshot)
  // 有意仿造只存可见量的错误路径。事件流仍知道按键按下，但接手点丢了上一帧的锁存值。
  const partial=run(boost,tape,{...snapshot,down:false})
  const changed=truth.tag!==old.tag
  const stale=run(boost,tape,saved)
  const collapsed=run(boost,tape.map(pair=>[1,pair[1]]))
  const summarize=r=>{
    const first=r.frames.find(s=>JSON.stringify(s)!==JSON.stringify(truth.frames[s.tick]))
    const visible=r.frames.find(s=>s.x!==truth.frames[s.tick].x)
    return {end:r.final.x,pulses:r.final.pulses,arrived:r.arrived,first:first?.tick??null,visible:visible?.tick??null,steps:r.frames.length-1}
  }
  // 不信任跨版本旧档，重新执行输入。stale 保留用于独立反例。
  return {mark,boost,changed,at:truth.frames[mark],reference:summarize(truth),complete:summarize(full),
    partial:summarize(partial),stale:summarize(stale),flat:summarize(collapsed),
    guarded:summarize(changed?truth:stale)}
}

export const names=Object.freeze({
  weigh:'查秤单',meet:'见船长',fruit:'答应果园独运',book:'答应书屋独运',
  pair:'两箱合运',sendFruit:'运水果',sendBook:'运书箱'
})
export const setupActions=Object.freeze(['weigh','meet','fruit','book'])
const destinations=['sendFruit','sendBook']
const exclusive={fruit:'sendFruit',book:'sendBook'}
export function start(){
  return {weighed:false,visited:false,permit:false,promise:null,shipped:null,coins:0,clients:0}
}
export function menu(s){
  if(s.shipped)return []
  if(s.promise)return [exclusive[s.promise]]
  return s.weighed&&s.permit?['pair',...destinations]:[...destinations]
}
export function act(s,key){
  if(!Object.hasOwn(names,key))throw TypeError('未知动作')
  const keep=why=>({state:s,ok:false,why})
  const accept=(patch,why)=>({state:{...s,...patch},ok:true,why})
  if(s.shipped)return keep('船已离港，不能再次交货')
  if(key==='weigh'){
    if(s.weighed)return keep('已查过，仍是同一张秤单')
    return accept({weighed:true},s.visited?'秤单齐了，但船长已离开':'两箱没超重，现在见船长可拿许可')
  }
  if(key==='meet'){
    if(s.visited)return keep('船长已经离开，不能补签')
    return accept({visited:true,permit:s.weighed},s.weighed?'出示秤单，拿到合运许可':'没带秤单，船长未签就离开了')
  }
  if(key==='fruit'||key==='book'){
    if(s.promise)return keep('独运已承诺，不能反悔')
    return accept({promise:key},'承诺独运，交付多得 3 币')
  }
  if(!menu(s).includes(key))return keep(s.promise?'独运承诺已锁定舱位':'尚无合运许可')
  return accept({shipped:key,coins:key==='pair'?6:s.promise?7:4,clients:key==='pair'?2:1},'已交货')
}
export function trace(inputs){
  let state=start()
  const log=[]
  for(const key of inputs){
    const result=act(state,key)
    state=result.state
    log.push({key,ok:result.ok,why:result.why,menu:menu(state)})
  }
  return {state,log,options:menu(state)}
}
// 将旧菜单中第 index 项移到新菜单。只允许稳定动作标识仍然存在时继续。
export function relocate(before,after,index=0){
  if(!Number.isInteger(index)||index<0||index>=before.length)throw RangeError('旧选项不存在')
  const key=before[index]
  return {sameLength:before.length===after.length,expected:key,bySeat:after[index]??null,byId:after.includes(key)?key:null}
}
