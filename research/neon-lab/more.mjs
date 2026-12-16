// Independent design probes for four more families. No upstream implementation is used.
// Keep stamina as thousandths per millisecond. A frame may straddle the delay.
export function replenish(ticks,rate=15){
  let previous=0,units=0
  return ticks.map(t=>{
    if(!Number.isSafeInteger(t)||t<previous)throw RangeError('ticks must increase')
    const dt=Math.max(0,t-Math.max(previous,600))
    units=Math.min(100000,units+rate*dt)
    previous=t
    return {t,units,ready:units>=20000}
  })
}
export function inquiry(proofRequired=true){
 let trust=0,found=false,opened=false
 const used=new Set()
 return ['交谈','再问一遍','请求进入','查找证物','请求进入','再次请求'].map((act,i)=>{
   if(i===0||i===1){if(!used.has('reply'))trust++;used.add('reply')}
   if(i===3)found=true
   if([2,4,5].includes(i)&&trust>0&&(!proofRequired||found))opened=true
   return [act,trust,found,opened]
 })
}
export function footwork(gapMs){
 let lead='',last=-Infinity,steps=0
 return [[0,'左'],[gapMs,'右'],[420,'左']].map(([ms,side])=>{
   const same=lead===side,near=ms-last<200,ok=!(same||near)
   if(ok){lead=side;last=ms;steps++}
   return {ms,side,steps,ok}
 })
}
export function landmark(follow){
 // World point is 2 squares north. Screen y grows downwards, player turns clockwise.
 return [0,90,180,270,360].map(degrees=>{
   const r=(follow?degrees:0)*Math.PI/180
   const x=Math.round(-2*Math.sin(r)),y=Math.round(-2*Math.cos(r))
   return {degrees,x:x||0,y:y||0,where:x<0?'左方':x>0?'右方':y>0?'下方':'上方'}
 })
}
export function more(){
 const at=[599,600,601,1933,1934,2600],regular=replenish(at),slow=replenish(at,10)
 const normal=inquiry(),relaxed=inquiry(false),locked=landmark(false),follow=landmark(true)
 return [
 {family:'react-spacing',state:'example',flag:'独立算例通过',name:'体力耗光后，什么时候才能再加速？',
  premise:'从耗尽的一刻计时，前 600 毫秒暂停恢复，满 20 点才可再加速。普通组每秒恢复 15 点，慢组恢复 10 点。',
  headings:['经过时间','普通体力','慢组体力','可加速'],
  rows:regular.map((r,i)=>[r.t+' ms',(r.units/1000).toFixed(3),(slow[i].units/1000).toFixed(3),slow[i].ready?'两组':r.ready?'仅普通组':'均不可']),
  outcome:'第 1,933 毫秒仍不足 20 点。第 1,934 毫秒普通组才可以加速，慢组要等到第 2,600 毫秒。',
  repair:'同样一段时间，分成几帧计算都应相同。只检查等待和回升，没验证追逐是否好玩。'},
 {family:'story-choice',state:'example',flag:'独立算例通过',name:'同一句话多问几次，可以代替证据吗？',
  premise:'交谈可以获得信任，重复交谈不再加分。对照两种规则，一种只看信任，另一种还需要证物。',
  headings:['操作','信任','仅信任','还要证物'],rows:normal.map(([act,t,f,open],i)=>[act,t,relaxed[i][3]?'已开':'未开',open?'已开':'未开']),
  outcome:'第一次请求时只有宽松组能进入。严格组找到证据后可以重新请求，既不能靠重复对话绕过条件，也不会因为之前失败而卡住。',
  repair:'只验证一条因果关系，真实对话内容、叙事节奏和分支结局还需另做。'},
 {family:'party-role',state:'example',flag:'独立算例通过',name:'两人接力，早一点落脚会发生什么？',
  premise:'模拟左右脚交替。两次有效落脚必须相隔至少 200 毫秒。失败的落脚不改变轮到哪只脚。只把第二脚从第 199 毫秒挪到第 200 毫秒。',
  headings:['落脚','早组步数','准时组步数'],rows:footwork(199).map((e,i)=>[(i+1)+' · '+e.side,e.steps,footwork(200)[i].steps]),
  outcome:'早组第二脚没被接住，第三脚又与上次有效落脚同侧，最终只走 1 步。准时组走 3 步。',
  repair:'这是输入顺序的对照。未模拟网络，也没有真人合作测试。'},
 {family:'view-objective',state:'example',flag:'独立算例通过',name:'角色转身，地标该不该跟着转？',
  premise:'地标在正北方。人物站在原地向右转，分别用北向固定和镜头跟随两种视角。',
  headings:['人物右转','北向固定','镜头跟随'],rows:locked.map((r,i)=>[r.degrees+'°',r.where,follow[i].where]),
  outcome:'向右转 90 度后，固定地图的地标仍在上方，跟随镜头里它到了左边。转完一圈，两组回到原样。',
  repair:'这里只检验方向，不能证明多角色切换、合作或任务已经实现。'}
 ]
}
