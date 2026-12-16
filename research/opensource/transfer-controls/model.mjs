// 一维直道，内部长度为演练米，所有时间按秒计算。上游数据不进入模型。
export const goal=18, radius=0.4, rate=6
export const modes=[{label:'步行',cap:3},{label:'冲刺',cap:6}]
export function arrival(lead,cap){
  if(!Number.isFinite(lead)||lead<0||lead>6||![3,6].includes(cap))throw RangeError('试验只接受 0–6 米提前量与 3 或 6 米/秒速度上限')
  const release=goal-lead
  const ramp=cap/rate
  const rampLength=ramp*cap/2
  // 当前区间保证离开起点后，先达到速度上限再到松手线。
  const releaseTime=ramp+(release-rampLength)/cap
  const stop=release+rampLength
  const error=stop-goal
  return {lead,cap,release,releaseTime,ramp,stopTime:releaseTime+ramp,stop,error,
    status:Math.abs(error)<=radius+1e-10?'停准':error>0?'冲过':'提前停下'}
}
export function pose(row,elapsed){
  const t=Math.max(0,elapsed)
  if(t>=row.stopTime)return {position:row.stop,speed:0,phase:row.status}
  if(t<row.ramp)return {position:rate*t*t/2,speed:rate*t,phase:'起步'}
  if(t<row.releaseTime)return {position:row.release-(row.releaseTime-t)*row.cap,speed:row.cap,phase:'前进'}
  const remaining=row.stopTime-t
  return {position:row.stop-rate*remaining*remaining/2,speed:rate*remaining,phase:'滑行'}
}

// 只量化松手事件，其余仍使用连续积分，避免把帧率与积分误差混为一谈。
export function sampled(row,hz){
  if(![30,60,120].includes(hz))throw RangeError('采样仅接受 30、60、120 Hz')
  const tick=Math.ceil(row.releaseTime*hz-1e-9)
  const delay=Math.max(0,tick/hz-row.releaseTime)
  const stop=row.stop+row.cap*delay
  return {hz,tick,delay,stop,hit:Math.abs(stop-goal)<=radius+1e-10}
}
