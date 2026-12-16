// 造场内部原创实验。仅接收值、返回新值。无 IO、随机全局、引擎依赖或玩家身份数据。
function range(value, min, max, label) {
  if (!Number.isFinite(value) || value < min || value > max) throw RangeError(label)
  return value
}
function whole(n, min=0, max=1e6) {
  if (!Number.isSafeInteger(n)) throw TypeError('需要安全整数')
  return range(n,min,max,'整数超出范围')
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))

// 1. 仅在一局结束后给建议。前一轮刚调过便留一局观察，死亡原因分开处理。
// history 按旧到新排列。调用方可拒绝，不能自动覆盖用户选择的 difficulty。
export function coachNext(history, rank=1, justChanged=false) {
  whole(rank,0,2)
  const recent=history.filter(v=>v.finished).slice(-4)
  for(const row of recent) {
    range(row.accuracy,0,1,'准确度')
    if(typeof row.won!=='boolean') throw TypeError('胜负')
  }
  const back=recent.slice(-2)
  const repeated=back.length===2 && back.every(r=>!r.won) && typeof back[0].reason==='string' && !!back[0].reason && back[0].reason===back[1].reason
  const problem=repeated?back[0].reason:null
  const stable=recent.length===4 && recent.every(r=>r.won && r.accuracy>=.85)
  const next=clamp(rank+(justChanged?0:stable?1:repeated?-1:0),0,2)
  const assist=problem==='timing'?'示范提前量':problem==='route'?'预览第一段路径':
    repeated?'提示一次目标':'无'
  return {next,assist,requiresConsent:next!==rank,observations:recent.length}
}

// 2. 四邻地图的可达面积、最短路径和可回放的一个解。只处理静态等权地面。
export function inspectFloor(rows) {
  if(!Array.isArray(rows) || !rows.length || rows.length>64) throw RangeError('行数')
  const w=whole(rows[0].length,1,64)
  if(rows.some(row=>typeof row!=='string'||row.length!==w||/[^.#SG]/.test(row)))throw TypeError('格盘')
  const grid=rows.join(''), start=grid.indexOf('S'), goal=grid.indexOf('G')
  if(start<0||goal<0||start!==grid.lastIndexOf('S')||goal!==grid.lastIndexOf('G'))throw Error('需要唯一起终点')
  const q=[start], parent=new Map([[start,null]])
  for(let i=0;i<q.length;i++) {
    const here=q[i], x=here%w
    for(const v of [here-w,x+1<w?here+1:-1,here+w,x?here-1:-1]){
      if(v>=0&&v<grid.length&&grid[v]!=='#'&&!parent.has(v)){
        parent.set(v,here)
        q.push(v)
      }
    }
  }
  const path=[]
  if(parent.has(goal))for(let k=goal;k!==null;k=parent.get(k))path.push(k)
  const fraction=q.length/grid.replaceAll('#','').length
  return {path:path.reverse(),fraction,steps:path.length?path.length-1:null}
}

function randomIndex(seed) {
  let z=whole(seed,1,9999)
  return limit=>{
    z=(Math.imul(1103515245,z)+12345)>>>0
    return Math.floor((z/4294967296)*limit)
  }
}

// 先保障起点的两个邻格安全，每个随机地块有局部预算。整图重试耗尽就返回随种子变化的双闸保底图。
// 仅以模拟整数和 seed 演算，位置编号为 y*宽+x。失败时不会把不可达图当成功。
export function buildCourse(seed,{tries=12,walls=17,localBudget=4}={}) {
  const pick=randomIndex(seed)
  whole(tries,0,20);whole(walls,0,48);whole(localBudget,1,16)
  let draws=0
  for(let attempt=1;attempt<=tries;attempt++){
    const grid=Array(54).fill('.')
    grid[0]='S';grid[53]='G'
    for(let n=0;n<walls;n++){
      for(let j=0;j<localBudget;j++){
        draws++
        const i=pick(grid.length)
        if(grid[i]!=='.'||i===1||i===9||i===52)continue
        grid[i]='#'
        break
      }
    }
    const rows=Array.from({length:6},(_,y)=>grid.slice(y*9,y*9+9).join(''))
    const route=inspectFloor(rows)
    if(route.steps!==null&&route.steps<=21&&route.fraction>=.85)
      return {rows,...route,attempt,draws,fallback:false}
  }
  // 隔墙只留一个缺口，左门在第 1 至 4 行，右门在第 2 至 5 行。
  // 即使右门更靠上，额外折返至多 4 步，两侧及中间区域均连通。
  const l=2+pick(2),r=5+pick(2),a=pick(4),b=1+pick(4)
  const rows=gates(l,r,a,b)
  return {rows,...inspectFloor(rows),attempt:tries,draws,fallback:true}
}

function gates(l,r,a,b) {
  return Array.from({length:6},(_,y)=>Array.from({length:9},(_,x)=>{
    if(!x&&!y)return 'S'
    if(x===8&&y===5)return 'G'
    return (x===l&&y!==a)||(x===r&&y!==b)?'#':'.'
  }).join(''))
}

// 若要求特定绕行量，先确定两扇门的相对高度。最短路 = 8 横 + 5 纵 + 2 × 回爬行数。
// 另加至多 7 堵墙，每次试放必须维持长度且全部可达。不靠筛选种子实现长路线。
export function buildDetour(seed,climb=2) {
  const pick=randomIndex(seed)
  whole(climb,0,4)
  const top=pick(6-climb)
  const rows=gates(2+pick(2),5+pick(2),top+climb,top)
  let route=inspectFloor(rows), placed=0,draws=0
  while(placed<7 && draws<42) {
    const k=pick(54), x=k%9,y=Math.floor(k/9)
    draws++
    if(rows[y][x]!=='.'||k===1||k===9||k===52)continue
    const prev=rows[y]
    rows[y]=prev.slice(0,x)+'#'+prev.slice(x+1)
    const candidate=inspectFloor(rows)
    if(candidate.steps===13+2*climb && candidate.fraction===1) {
      route=candidate
      placed++
    } else rows[y]=prev
  }
  return {rows,...route,placed,draws,climb}
}

// 3. 一根指针拥有一次手势。输入是 CSS 坐标和单调毫秒时间，cancel 不发动作。
// 方向要同时满足位移、速度、主轴优势，慢拖与斜拖不会意外变成点按。
export function touchIntent(previous, event, width=352) {
  range(width,1,8192,'控件宽')
  const {type,id,x,y,ms}=event
  if(!['start','move','end','cancel'].includes(type))throw TypeError('手势事件')
  whole(id,0,2147483647)
  if(previous && id!==previous.id) return {state:previous,action:null}
  if(type==='cancel') return {state:null,action:null}
  if(![x,y,ms].every(Number.isFinite)||ms<0)throw TypeError('时间或位置')
  if(!previous) return {state:type==='start'?{id,x,y,ms,last:ms,travel:0}:null,action:null}
  if(ms<previous.last)throw RangeError('时间倒退')
  const dx=x-previous.x, dy=y-previous.y, total=ms-previous.ms
  const peak=Math.max(previous.travel,Math.hypot(dx,dy))
  if(type!=='end')return {state:{...previous,last:ms,travel:peak},action:null}
  const far=Math.max(Math.abs(dx),Math.abs(dy)), near=Math.min(Math.abs(dx),Math.abs(dy))
  let action=null
  if(total<=230&&peak<=clamp(width*.024,6,12))action='action'
  else if(total>0 && total<=320 && far>=clamp(width*.09,24,54) && far/total>=.24 && far>=near*1.25) {
    action=far===Math.abs(dx)?(dx<0?'left':'right'):(dy<0?'up':'down')
  }
  return {state:null,action}
}

// 4. 提示有滞回，可交互仍取严格半径与高差，绝不以视觉高亮作实际许可。
export function reachCue(distancePx,heightPx,wasVisible=false,lineOpen=true) {
  range(distancePx,0,1e7,'水平距离')
  range(heightPx,-1e7,1e7,'相对高度')
  if(!lineOpen || distancePx>(wasVisible?136:124))return {visible:false,ready:false,reason:'hidden'}
  const reason=distancePx>60?'nearer':Math.abs(heightPx)>18?'height':'ready'
  return {visible:true,ready:reason==='ready',reason}
}

// 5. 按成交件分配加价配额，只存最后已结算的序号。限同一局、顺序执行的交易。
// 失败尝试不占序号。价格用整数，bonusBp 的 10000 代表原价的 100%。
export function settleLot(ledger, deal) {
  const {coins,quota,last}=ledger
  const {id,price,count,bonusBp=2500,ok}=deal
  whole(coins,0,Number.MAX_SAFE_INTEGER)
  whole(last);whole(id,1);whole(quota);whole(price);whole(count,1);whole(bonusBp,0,10000)
  if(typeof ok!=='boolean')throw TypeError('缺少成交状态')
  if(!ok || id<=last)return {ledger,paid:0,extraUnits:0,reason:ok?'duplicate':'failed'}
  if(id!==last+1)throw Error('交易序号不连续')
  const extraUnits=Math.min(count,quota)
  const paid=price*count+Math.floor(price*bonusBp/1e4)*extraUnits
  return {ledger:{coins:whole(coins+paid,0,Number.MAX_SAFE_INTEGER),quota:quota-extraUnits,last:id},
          paid,extraUnits,reason:'posted'}
}

// 6. 一次逻辑拍。先接收至上限，再把队首交给下一条有容量的线路。
// incoming 是有序的物品标记。拒收的尾部必须退回上游。
export function routeBatch(buffer,incoming,free,{capacity=8,rate=2}={}) {
  whole(capacity,1,1024);whole(rate,0,capacity)
  if(![buffer.items,incoming,free].every(Array.isArray))throw TypeError('仓储输入')
  whole(buffer.items.length,0,capacity);whole(incoming.length,0,4096)
  whole(free.length,1,32)
  let cursor=whole(buffer.cursor,0,free.length-1)
  const out=Array.from(free, n=>{whole(n);return []})
  const take=Math.min(capacity-buffer.items.length,incoming.length)
  const queue=buffer.items.concat(incoming.slice(0,take))
  let sent=0
  while(sent<rate && sent<queue.length){
    let next=cursor, checked=0
    while(checked<free.length && out[next].length===free[next]){
      next=(next+1)%free.length
      checked++
    }
    if(checked===free.length)break
    out[next].push(queue[sent++])
    cursor=(next+1)%free.length
  }
  return {buffer:{items:queue.slice(sent),cursor},out,returned:incoming.slice(take),sent}
}

// 7. 记忆节奏在第二次复述时忽略整句起始偏移，逐音检查相邻间隔和长音时长。
// 每项 [按下毫秒, 放开毫秒]，仅支持单声部。不能替代绝对时钟的落点判定。
export function judgePhrase(reference, echo, {floorMs=55,ratio=.12,holdMs=220}={}) {
  whole(reference.length,2,64);whole(echo.length,0,128)
  range(floorMs,0,200,'最小误差窗');range(ratio,0,.4,'相对误差窗');range(holdMs,1,1e4,'长音门槛')
  const bad=(reason,index)=>({passed:false,reason,index})
  if(echo.length!==reference.length)return bad('count',-1)
  for(const seq of [reference,echo]){
    for(let i=0;i<seq.length;i++){
      const [a,b]=seq[i]
      if(!Number.isFinite(a)||a<0||!Number.isFinite(b)||b<=a||
         (i>0&&(a<seq[i-1][1]||a<=seq[i-1][0]))){
        if(seq===reference)throw TypeError('示范段时序无效')
        return bad('edge',i)
      }
    }
  }
  const within=(want,got)=>Math.abs(got-want)<=Math.max(floorMs,want*ratio)
  for(let i=0;i<reference.length;i++){
    const [a,b]=reference[i], [c,d]=echo[i]
    if(i && !within(a-reference[i-1][0],c-echo[i-1][0]))return bad('spacing',i)
    if(b-a>=holdMs ? !within(b-a,d-c) : d-c>=holdMs+floorMs)return bad('duration',i)
  }
  return {passed:true,reason:'ok',index:-1}
}

// 8. 距离归一化取样。输入真实折线采样点，合并相邻重复点。
// 固定曲线只预处理一次。每次取样二分查弧长，不改变游戏计时。
export function prepareTrail(points) {
  whole(points.length,1,2048)
  const arc=[]
  let length=0
  for(const [x,y] of points){
    range(x,-1e6,1e6,'x');range(y,-1e6,1e6,'y')
    const p=arc.at(-1)
    if(p){
      const delta=Math.hypot(x-p.x,y-p.y)
      if(length+delta===length)continue
      length+=delta
    }
    arc.push({x,y,length})
  }
  return {length,at(progress) {
    const position=length*clamp(range(progress,-1e6,1e6,'进度'),0,1)
    if(position===0)return [arc[0].x,arc[0].y]
    if(position===length)return [arc.at(-1).x,arc.at(-1).y]
    let left=0,right=arc.length-1
    while(right-left>1){
      const middle=(left+right)>>1
      if(arc[middle].length<=position)left=middle
      else right=middle
    }
    const a=arc[left],b=arc[right], t=(position-a.length)/(b.length-a.length)
    return [a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t]
  }}
}
